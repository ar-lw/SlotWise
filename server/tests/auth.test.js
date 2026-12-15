const request = require('supertest');
const { app, registerMember } = require('./helpers');
const { connectTestDatabase, clearTestDatabase, closeTestDatabase } = require('./setup');
const User = require('../models/User');

beforeAll(connectTestDatabase);
afterEach(clearTestDatabase);
afterAll(closeTestDatabase);

describe('POST /api/auth/register', () => {
  test('registers a new member and returns a token', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password@123',
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toEqual(expect.any(String));
    expect(response.body.data.user).toMatchObject({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      role: 'member',
    });
    // The password hash must never leave the server.
    expect(JSON.stringify(response.body)).not.toContain('passwordHash');
  });

  test('rejects a duplicate email', async () => {
    await registerMember({ email: 'duplicate@example.com' });
    const response = await request(app).post('/api/auth/register').send({
      name: 'Someone Else',
      email: 'duplicate@example.com',
      password: 'Password@123',
    });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.errors[0].field).toBe('email');
  });

  test('never allows self-assigned admin role', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Sneaky User',
      email: 'sneaky@example.com',
      password: 'Password@123',
      role: 'admin',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('member');
    const stored = await User.findOne({ email: 'sneaky@example.com' });
    expect(stored.role).toBe('member');
  });

  test('validates weak password and bad email', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Weak Password',
      email: 'not-an-email',
      password: 'abc',
    });

    expect(response.status).toBe(400);
    const fields = response.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'password']));
  });

  test('stores a bcrypt hash, not the plain password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Hash Check',
      email: 'hash@example.com',
      password: 'Password@123',
    });
    const user = await User.findOne({ email: 'hash@example.com' }).select('+passwordHash');
    expect(user.passwordHash).not.toBe('Password@123');
    expect(user.passwordHash).toMatch(/^\$2[aby]\$/);
  });
});

describe('POST /api/auth/login', () => {
  test('logs in with valid credentials', async () => {
    const member = await registerMember({ email: 'login@example.com' });
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@example.com', password: member.password });

    expect(response.status).toBe(200);
    expect(response.body.data.token).toEqual(expect.any(String));
    expect(response.body.data.user.email).toBe('login@example.com');
  });

  test('rejects wrong password and unknown email with the same message', async () => {
    const member = await registerMember({ email: 'wrong@example.com' });

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wrong@example.com', password: 'Nope@12345' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: member.password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
  });

  test('limits repeated login attempts from one client', async () => {
    const originalTrustProxy = app.get('trust proxy');
    app.set('trust proxy', 1);
    const attempts = [];
    try {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        attempts.push(
          await request(app)
            .post('/api/auth/login')
            .set('X-Forwarded-For', '192.0.2.10')
            .send({ email: 'unknown@example.com', password: 'WrongPassword123' })
        );
      }

      expect(attempts.every((response) => response.status === 401)).toBe(true);

      const limited = await request(app)
        .post('/api/auth/login')
        .set('X-Forwarded-For', '192.0.2.10')
        .send({ email: 'unknown@example.com', password: 'WrongPassword123' });

      expect(limited.status).toBe(429);
      expect(limited.body).toMatchObject({
        success: false,
        message: expect.stringMatching(/too many login attempts/i),
      });
    } finally {
      app.set('trust proxy', originalTrustProxy);
    }
  });
});

describe('GET /api/auth/me', () => {
  test('requires a token', async () => {
    const response = await request(app).get('/api/auth/me');
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  test('rejects a malformed token', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-real-token');
    expect(response.status).toBe(401);
  });

  test('returns the current user', async () => {
    const member = await registerMember();
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${member.token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.user.id).toBe(member.user.id);
  });
});
