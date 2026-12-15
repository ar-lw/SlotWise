const BookingLock = require('../models/BookingLock');
const {
  ensureBookingLockIndex,
  hasRequiredBookingLockIndex,
} = require('../config/db');
const { connectTestDatabase, clearTestDatabase, closeTestDatabase } = require('./setup');

beforeAll(connectTestDatabase);
afterEach(clearTestDatabase);
afterAll(closeTestDatabase);

describe('BookingLock unique index', () => {
  test('creates and verifies the unique resource/date index', async () => {
    await ensureBookingLockIndex();
    const indexes = await BookingLock.collection.indexes();

    expect(hasRequiredBookingLockIndex(indexes)).toBe(true);
  });

  test('does not accept a missing or non-unique resource/date index', () => {
    expect(hasRequiredBookingLockIndex([])).toBe(false);
    expect(
      hasRequiredBookingLockIndex([
        { key: { resource: 1, date: 1 }, unique: false },
      ])
    ).toBe(false);
    expect(
      hasRequiredBookingLockIndex([
        { key: { resource: 1, date: 1, status: 1 }, unique: true },
      ])
    ).toBe(false);
  });
});
