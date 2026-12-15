/**
 * Jest global setup: make sure the connection string points at a dedicated
 * test database, never at the application database.
 *
 * Tests use a separate database name (slotwise_test) on the same MongoDB
 * instance. That keeps integration tests realistic while never touching the
 * data you see in the app.
 */
const path = require('path');
const dotenv = require('dotenv');

module.exports = async () => {
  dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

  if (!process.env.MONGODB_URI) {
    throw new Error(
      'MONGODB_URI is not set. Copy server/.env.example to server/.env before running tests.'
    );
  }

  process.env.MONGODB_TEST_DB = process.env.MONGODB_TEST_DB || 'slotwise_test';
};
