const request = require('supertest');
const createApp = require('../app');
const User = require('../models/User');
const Resource = require('../models/Resource');
const { todayKey, addDays } = require('../utils/dateTime');
const { config } = require('../config/env');

const app = createApp();

/** A date far enough ahead that "future" rules always pass. */
const futureDate = (days = 7) => addDays(todayKey(new Date(), config.timeZone), days);

async function registerMember(overrides = {}) {
  const payload = {
    name: 'Test Member',
    email: `member${Date.now()}${Math.random().toString(16).slice(2, 8)}@example.com`,
    password: 'Password@123',
    ...overrides,
  };
  const response = await request(app).post('/api/auth/register').send(payload);
  if (response.status !== 201) {
    throw new Error(`registerMember failed: ${JSON.stringify(response.body)}`);
  }
  return { ...response.body.data, password: payload.password };
}

async function login(email, password) {
  return request(app).post('/api/auth/login').send({ email, password });
}

/** Create an admin directly (registration cannot produce one). */
async function createAdmin(overrides = {}) {
  const email = overrides.email || `admin${Date.now()}@example.com`;
  const password = overrides.password || 'TestAdmin@123';
  await User.create({
    name: overrides.name || 'Test Admin',
    email,
    passwordHash: await User.hashPassword(password),
    role: 'admin',
  });
  const response = await login(email, password);
  return { token: response.body.data.token, user: response.body.data.user, password };
}

async function createResource(adminToken, overrides = {}) {
  const payload = {
    name: 'Test Hall',
    description: 'A hall used in automated tests with enough text to pass validation.',
    category: 'Seminar Hall',
    location: 'Main Block',
    capacity: 100,
    openTime: '09:00',
    closeTime: '18:00',
    ...overrides,
  };
  const response = await request(app)
    .post('/api/resources')
    .set('Authorization', `Bearer ${adminToken}`)
    .send(payload);
  if (response.status !== 201) {
    throw new Error(`createResource failed: ${JSON.stringify(response.body)}`);
  }
  const resource = response.body.data.resource;
  return { ...resource, id: resource.id || resource._id };
}

// Returns the Supertest chain (a thenable), so tests can either await it or
// call .expect(...) on it.
function createBooking(token, body) {
  return request(app)
    .post('/api/bookings')
    .set('Authorization', `Bearer ${token}`)
    .send(body);
}

module.exports = {
  app,
  request,
  futureDate,
  registerMember,
  login,
  createAdmin,
  createResource,
  createBooking,
  User,
  Resource,
};
