const mongoose = require('mongoose');
const { config } = require('../config/env');
const loginRateLimiter = require('../middleware/loginRateLimiter');

/**
 * Connect to the dedicated test database, wipe collections between tests, and
 * disconnect at the end. Imported by each test file.
 */
async function connectTestDatabase() {
  if (!process.env.MONGODB_TEST_DB) {
    throw new Error('Run tests through `npm test` so the test database is configured.');
  }
  await mongoose.connect(config.mongoUri, {
    dbName: process.env.MONGODB_TEST_DB,
    serverSelectionTimeoutMS: 20000,
  });
}

async function clearTestDatabase() {
  const { collections } = mongoose.connection;
  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({}))
  );
  await loginRateLimiter.resetAllForTests();
}

async function closeTestDatabase() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

module.exports = { connectTestDatabase, clearTestDatabase, closeTestDatabase };
