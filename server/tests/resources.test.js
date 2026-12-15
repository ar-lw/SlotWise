const request = require('supertest');
const { app, registerMember, createAdmin, createResource } = require('./helpers');
const { connectTestDatabase, clearTestDatabase, closeTestDatabase } = require('./setup');

beforeAll(connectTestDatabase);
afterEach(clearTestDatabase);
afterAll(closeTestDatabase);

describe('resource authorisation', () => {
  test('unauthenticated users cannot create resources', async () => {
    const response = await request(app).post('/api/resources').send({ name: 'X' });
    expect(response.status).toBe(401);
  });

  test('members cannot create, edit or deactivate resources', async () => {
    const member = await registerMember();
    const admin = await createAdmin();
    const resource = await createResource(admin.token);

    const create = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${member.token}`)
      .send({
        name: 'Member Hall',
        description: 'Members should not be able to do this at all.',
        category: 'Seminar Hall',
        location: 'Block A',
        capacity: 20,
        openTime: '09:00',
        closeTime: '17:00',
      });
    const update = await request(app)
      .put(`/api/resources/${resource.id}`)
      .set('Authorization', `Bearer ${member.token}`)
      .send({ name: 'Hijacked' });
    const deactivate = await request(app)
      .patch(`/api/resources/${resource.id}/status`)
      .set('Authorization', `Bearer ${member.token}`)
      .send({ isActive: false });

    expect(create.status).toBe(403);
    expect(update.status).toBe(403);
    expect(deactivate.status).toBe(403);
  });
});

describe('admin resource management', () => {
  test('admin creates a resource with all fields', async () => {
    const admin = await createAdmin();
    const response = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'Design Studio',
        description: 'Studio with drawing tables and a plotter for design reviews.',
        category: 'Laboratory',
        location: 'Design Block, Floor 2',
        capacity: 30,
        openTime: '09:00',
        closeTime: '18:00',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.resource).toMatchObject({
      name: 'Design Studio',
      category: 'Laboratory',
      capacity: 30,
      isActive: true,
    });
  });

  test('admin update changes editable fields', async () => {
    const admin = await createAdmin();
    const resource = await createResource(admin.token);
    const response = await request(app)
      .put(`/api/resources/${resource.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ capacity: 55, openTime: '10:00' });

    expect(response.status).toBe(200);
    expect(response.body.data.resource.capacity).toBe(55);
    expect(response.body.data.resource.openTime).toBe('10:00');
  });

  test('rejects closing time before opening time', async () => {
    const admin = await createAdmin();
    const response = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'Bad Hours Room',
        description: 'Invalid operating hours to test server validation.',
        category: 'Meeting Room',
        location: 'Block C',
        capacity: 8,
        openTime: '18:00',
        closeTime: '09:00',
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/Closing time/);
  });

  test('rejects an invalid category', async () => {
    const admin = await createAdmin();
    const response = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'Swimming Pool',
        description: 'Not one of the allowed categories in this system.',
        category: 'Swimming Pool',
        location: 'Block D',
        capacity: 10,
        openTime: '09:00',
        closeTime: '18:00',
      });

    expect(response.status).toBe(400);
  });
});

describe('resource browsing', () => {
  test('lists only active resources to members', async () => {
    const admin = await createAdmin();
    await createResource(admin.token, { name: 'Active Hall' });
    const hidden = await createResource(admin.token, { name: 'Hidden Hall' });
    await request(app)
      .patch(`/api/resources/${hidden.id}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false })
      .expect(200);

    const member = await registerMember();
    const response = await request(app)
      .get('/api/resources')
      .set('Authorization', `Bearer ${member.token}`);

    expect(response.status).toBe(200);
    const names = response.body.data.resources.map((r) => r.name);
    expect(names).toContain('Active Hall');
    expect(names).not.toContain('Hidden Hall');
  });

  test('admins can list inactive resources when asked', async () => {
    const admin = await createAdmin();
    const hidden = await createResource(admin.token, { name: 'Archived Hall' });
    await request(app)
      .patch(`/api/resources/${hidden.id}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false });

    const response = await request(app)
      .get('/api/resources?includeInactive=true')
      .set('Authorization', `Bearer ${admin.token}`);

    expect(response.body.data.resources.map((r) => r.name)).toContain('Archived Hall');
  });

  test('members cannot list inactive resources explicitly', async () => {
    const member = await registerMember();
    const response = await request(app)
      .get('/api/resources?includeInactive=true')
      .set('Authorization', `Bearer ${member.token}`);
    expect(response.status).toBe(403);
  });

  test('search filters by name and location', async () => {
    const admin = await createAdmin();
    await createResource(admin.token, { name: 'Aurora Hall', location: 'Main Block' });
    await createResource(admin.token, { name: 'Nebula Lab', location: 'Science Block' });

    const response = await request(app).get('/api/resources?search=nebula');
    expect(response.body.data.resources).toHaveLength(1);
    expect(response.body.data.resources[0].name).toBe('Nebula Lab');
  });

  test('inactive resource details are hidden from members', async () => {
    const admin = await createAdmin();
    const resource = await createResource(admin.token);
    await request(app)
      .patch(`/api/resources/${resource.id}/status`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ isActive: false });

    const member = await registerMember();
    const asMember = await request(app)
      .get(`/api/resources/${resource.id}`)
      .set('Authorization', `Bearer ${member.token}`);
    const asAdmin = await request(app)
      .get(`/api/resources/${resource.id}`)
      .set('Authorization', `Bearer ${admin.token}`);

    expect(asMember.status).toBe(404);
    expect(asAdmin.status).toBe(200);
  });

  test('invalid resource id returns 400', async () => {
    const response = await request(app).get('/api/resources/not-an-id');
    expect(response.status).toBe(400);
  });
});
