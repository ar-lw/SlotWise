const request = require('supertest');
const {
  app,
  futureDate,
  registerMember,
  createAdmin,
  createResource,
  createBooking,
} = require('./helpers');
const { connectTestDatabase, clearTestDatabase, closeTestDatabase } = require('./setup');

beforeAll(connectTestDatabase);
afterEach(clearTestDatabase);
afterAll(closeTestDatabase);

let admin;
let owner;
let otherMember;
let resource;
let booking;
const date = futureDate();

beforeEach(async () => {
  admin = await createAdmin();
  owner = await registerMember();
  otherMember = await registerMember();
  resource = await createResource(admin.token);

  const response = await createBooking(owner.token, {
    resourceId: resource.id,
    date,
    startTime: '10:00',
    endTime: '11:00',
    purpose: 'Booking owned by the first member',
  });
  booking = response.body.data.booking;
});

describe('booking ownership', () => {
  test('a member cannot cancel another member booking', async () => {
    const response = await request(app)
      .patch(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${otherMember.token}`)
      .send({});

    expect(response.status).toBe(403);

    const stillConfirmed = await request(app)
      .get(`/api/bookings/${booking.id}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(stillConfirmed.body.data.booking.status).toBe('confirmed');
  });

  test('a member cannot reschedule another member booking', async () => {
    const response = await request(app)
      .put(`/api/bookings/${booking.id}`)
      .set('Authorization', `Bearer ${otherMember.token}`)
      .send({ date, startTime: '15:00', endTime: '16:00' });
    expect(response.status).toBe(403);
  });

  test('a member cannot read another member booking', async () => {
    const response = await request(app)
      .get(`/api/bookings/${booking.id}`)
      .set('Authorization', `Bearer ${otherMember.token}`);
    expect(response.status).toBe(403);
  });

  test('the owner can cancel, and cancelling twice fails', async () => {
    const first = await request(app)
      .patch(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ reason: 'Plans changed' });
    const second = await request(app)
      .patch(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({});

    expect(first.status).toBe(200);
    expect(first.body.data.booking.status).toBe('cancelled');
    expect(second.status).toBe(400);
  });

  test('an admin can cancel any booking', async () => {
    const response = await request(app)
      .patch(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ reason: 'Maintenance shutdown' });

    expect(response.status).toBe(200);
    expect(response.body.data.booking.status).toBe('cancelled');
  });
});

describe('booking listing permissions', () => {
  test('the member list only contains the caller bookings', async () => {
    await createBooking(otherMember.token, {
      resourceId: resource.id,
      date,
      startTime: '12:00',
      endTime: '13:00',
      purpose: 'Another member booking',
    });

    const mine = await request(app)
      .get('/api/bookings/my')
      .set('Authorization', `Bearer ${owner.token}`);
    const upcoming = await request(app)
      .get('/api/bookings/my?scope=upcoming')
      .set('Authorization', `Bearer ${owner.token}`);

    expect(mine.body.data.bookings).toHaveLength(1);
    expect(mine.body.data.bookings[0].user.id).toBe(owner.user.id);
    expect(upcoming.body.data.bookings).toHaveLength(1);
  });

  test('members cannot use the admin booking list', async () => {
    const response = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(response.status).toBe(403);
  });

  test('admins can list all bookings and filter', async () => {
    const all = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${admin.token}`);

    expect(all.status).toBe(200);
    expect(all.body.data.bookings).toHaveLength(1);

    const byStatus = await request(app)
      .get('/api/bookings?status=cancelled')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(byStatus.body.data.bookings).toHaveLength(0);
  });

  test('members cannot read admin statistics', async () => {
    const asMember = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${owner.token}`);
    const asAdmin = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${admin.token}`);

    expect(asMember.status).toBe(403);
    expect(asAdmin.status).toBe(200);
    expect(asAdmin.body.data.totals.bookings).toBe(1);
  });
});

describe('rescheduling', () => {
  test('moves a booking to a free slot', async () => {
    const response = await request(app)
      .put(`/api/bookings/${booking.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ date, startTime: '15:00', endTime: '16:00' });

    expect(response.status).toBe(200);
    expect(response.body.data.booking.startTime).toBe('15:00');
  });

  test('rejects a reschedule into an occupied slot', async () => {
    await createBooking(owner.token, {
      resourceId: resource.id,
      date,
      startTime: '15:00',
      endTime: '16:00',
      purpose: 'Existing booking in the target slot',
    }).expect(201);

    const response = await request(app)
      .put(`/api/bookings/${booking.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ date, startTime: '15:30', endTime: '16:30' });

    expect(response.status).toBe(409);
  });

  test('allows a booking to keep its own slot when only the purpose changes', async () => {
    const response = await request(app)
      .put(`/api/bookings/${booking.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ date, startTime: '10:00', endTime: '11:00', purpose: 'Updated purpose text' });

    expect(response.status).toBe(200);
    expect(response.body.data.booking.purpose).toBe('Updated purpose text');
  });
});

describe('concurrent booking requests', () => {
  test('two identical simultaneous requests produce exactly one booking', async () => {
    const concurrentDate = futureDate(12);
    const payload = {
      resourceId: resource.id,
      date: concurrentDate,
      startTime: '09:00',
      endTime: '10:00',
      purpose: 'Concurrent request test',
    };

    const results = await Promise.all([
      createBooking(owner.token, payload),
      createBooking(otherMember.token, payload),
      createBooking(owner.token, payload),
    ]);
    const statuses = results.map((r) => r.status).sort();

    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(2);

    const all = await request(app)
      .get(`/api/bookings?date=${concurrentDate}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(all.body.data.bookings).toHaveLength(1);
  });
});
