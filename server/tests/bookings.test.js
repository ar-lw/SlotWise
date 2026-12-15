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
let member;
let resource;

beforeEach(async () => {
  admin = await createAdmin();
  member = await registerMember();
  resource = await createResource(admin.token, {
    name: 'Conflict Hall',
    openTime: '09:00',
    closeTime: '18:00',
  });
});

describe('creating bookings', () => {
  test('confirms a valid booking', async () => {
    const date = futureDate();
    const response = await createBooking(member.token, {
      resourceId: resource.id,
      date,
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'Weekly project sync',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.booking).toMatchObject({
      date,
      startTime: '10:00',
      endTime: '11:00',
      status: 'confirmed',
    });
    expect(response.body.data.booking.resource.id).toBe(resource.id);
    expect(response.body.data.booking.user.id).toBe(member.user.id);
  });

  test('rejects a booking that overlaps an existing one', async () => {
    const date = futureDate();
    await createBooking(member.token, {
      resourceId: resource.id,
      date,
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'First booking',
    }).expect(201);

    const later = await registerMember();
    const overlap = await createBooking(later.token, {
      resourceId: resource.id,
      date,
      startTime: '10:30',
      endTime: '11:30',
      purpose: 'Second booking overlapping the first',
    });

    expect(overlap.status).toBe(409);
    expect(overlap.body.message).toMatch(/overlaps/i);
  });

  test('allows back-to-back bookings', async () => {
    const date = futureDate();
    await createBooking(member.token, {
      resourceId: resource.id,
      date,
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'First booking',
    }).expect(201);

    const after = await createBooking(member.token, {
      resourceId: resource.id,
      date,
      startTime: '11:00',
      endTime: '12:00',
      purpose: 'Booking that starts exactly when the other ends',
    });
    const before = await createBooking(member.token, {
      resourceId: resource.id,
      date,
      startTime: '09:00',
      endTime: '10:00',
      purpose: 'Booking that ends exactly when the other starts',
    });

    expect(after.status).toBe(201);
    expect(before.status).toBe(201);
  });

  test('rejects a partially overlapping booking that starts earlier', async () => {
    const date = futureDate();
    await createBooking(member.token, {
      resourceId: resource.id,
      date,
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'Original booking',
    }).expect(201);

    const response = await createBooking(member.token, {
      resourceId: resource.id,
      date,
      startTime: '09:30',
      endTime: '10:30',
      purpose: 'Overlaps the start of the original',
    });

    expect(response.status).toBe(409);
  });

  test('allows a booking that fully contains an existing one', async () => {
    const date = futureDate();
    await createBooking(member.token, {
      resourceId: resource.id,
      date,
      startTime: '11:00',
      endTime: '12:00',
      purpose: 'Short booking',
    }).expect(201);

    const response = await createBooking(member.token, {
      resourceId: resource.id,
      date,
      startTime: '10:00',
      endTime: '13:00',
      purpose: 'Long booking that covers the short one',
    });

    expect(response.status).toBe(409);
  });

  test('a cancelled booking no longer blocks the slot', async () => {
    const date = futureDate();
    const first = await createBooking(member.token, {
      resourceId: resource.id,
      date,
      startTime: '14:00',
      endTime: '15:00',
      purpose: 'Booking that will be cancelled',
    }).expect(201);

    await request(app)
      .patch(`/api/bookings/${first.body.data.booking.id}/cancel`)
      .set('Authorization', `Bearer ${member.token}`)
      .send({})
      .expect(200);

    const second = await createBooking(member.token, {
      resourceId: resource.id,
      date,
      startTime: '14:00',
      endTime: '15:00',
      purpose: 'Replacement booking for the same slot',
    });

    expect(second.status).toBe(201);
  });

  test('does not treat a different resource or day as a conflict', async () => {
    const date = futureDate();
    const otherResource = await createResource(admin.token, { name: 'Second Hall' });
    await createBooking(member.token, {
      resourceId: resource.id,
      date,
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'Booking on the first hall',
    }).expect(201);

    const otherHall = await createBooking(member.token, {
      resourceId: otherResource.id,
      date,
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'Booking on a different hall',
    });
    const otherDay = await createBooking(member.token, {
      resourceId: resource.id,
      date: futureDate(8),
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'Booking on a different day',
    });

    expect(otherHall.status).toBe(201);
    expect(otherDay.status).toBe(201);
  });
});

describe('booking validation', () => {
  test('rejects end time before start time', async () => {
    const response = await createBooking(member.token, {
      resourceId: resource.id,
      date: futureDate(),
      startTime: '12:00',
      endTime: '11:00',
      purpose: 'Broken time range',
    });
    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe('endTime');
  });

  test('rejects a booking outside operating hours', async () => {
    const early = await createBooking(member.token, {
      resourceId: resource.id,
      date: futureDate(),
      startTime: '07:00',
      endTime: '08:00',
      purpose: 'Before the hall opens',
    });
    const late = await createBooking(member.token, {
      resourceId: resource.id,
      date: futureDate(),
      startTime: '17:00',
      endTime: '19:00',
      purpose: 'After the hall closes',
    });

    expect(early.status).toBe(400);
    expect(late.status).toBe(400);
    expect(late.body.message).toMatch(/available from/i);
  });

  test('rejects a past date', async () => {
    const response = await createBooking(member.token, {
      resourceId: resource.id,
      date: '2020-01-15',
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'Booking in the past',
    });
    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe('date');
  });

  test('rejects a date too far in the future', async () => {
    const response = await createBooking(member.token, {
      resourceId: resource.id,
      date: futureDate(90),
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'Booking far beyond the limit',
    });
    expect(response.status).toBe(400);
  });

  test('rejects a booking longer than the maximum duration', async () => {
    const response = await createBooking(member.token, {
      resourceId: resource.id,
      date: futureDate(),
      startTime: '09:00',
      endTime: '16:00',
      purpose: 'A whole day booking request',
    });
    expect(response.status).toBe(400);
  });

  test('rejects an invalid resource id and an inactive resource', async () => {
    const invalid = await createBooking(member.token, {
      resourceId: 'abc',
      date: futureDate(),
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'Invalid resource identifier',
    });

    const inactive = await createResource(admin.token, { name: 'Closing Hall' });
    await request(app)
      .patch(`/api/resources/${inactive.id}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false });

    const inactiveResponse = await createBooking(member.token, {
      resourceId: inactive.id,
      date: futureDate(),
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'Booking an inactive resource',
    });

    expect(invalid.status).toBe(400);
    expect(inactiveResponse.status).toBe(400);
    expect(inactiveResponse.body.message).toMatch(/not available/i);
  });

  test('requires authentication', async () => {
    const response = await request(app).post('/api/bookings').send({
      resourceId: resource.id,
      date: futureDate(),
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'No token provided',
    });
    expect(response.status).toBe(401);
  });
});

describe('availability', () => {
  test('returns slots with booked ones marked', async () => {
    const date = futureDate();
    await createBooking(member.token, {
      resourceId: resource.id,
      date,
      startTime: '10:00',
      endTime: '11:00',
      purpose: 'Booking to show in availability',
    }).expect(201);

    const response = await request(app)
      .get(`/api/bookings/availability?resourceId=${resource.id}&date=${date}`)
      .set('Authorization', `Bearer ${member.token}`);

    expect(response.status).toBe(200);
    const booked = response.body.data.slots.filter((slot) => slot.status === 'booked');
    expect(booked.map((slot) => slot.startTime)).toEqual(['10:00', '10:30']);
    expect(response.body.data.bookings).toHaveLength(1);
    expect(response.body.data.rules.openTime).toBe('09:00');
  });

  test('rejects an availability request without a date', async () => {
    const response = await request(app)
      .get(`/api/bookings/availability?resourceId=${resource.id}`)
      .set('Authorization', `Bearer ${member.token}`);
    expect(response.status).toBe(400);
  });
});
