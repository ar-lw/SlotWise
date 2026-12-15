const mongoose = require('mongoose');
const { config } = require('./env');
const BookingLock = require('../models/BookingLock');

const BOOKING_LOCK_INDEX = { resource: 1, date: 1 };

function hasRequiredBookingLockIndex(indexes) {
  return indexes.some(({ key, unique }) => {
    if (!key || unique !== true) return false;
    const fields = Object.keys(key);
    return (
      fields.length === 2 &&
      fields[0] === 'resource' &&
      key.resource === 1 &&
      fields[1] === 'date' &&
      key.date === 1
    );
  });
}

async function ensureBookingLockIndex() {
  await BookingLock.collection.createIndex(BOOKING_LOCK_INDEX, { unique: true });
  const indexes = await BookingLock.collection.indexes();
  if (!hasRequiredBookingLockIndex(indexes)) {
    throw new Error('Required unique BookingLock index { resource: 1, date: 1 } is missing.');
  }
}

/** Collect the first line of each distinct server error in a topology. */
function collectServerErrors(error) {
  const servers = error && error.reason && error.reason.servers;
  if (!servers) return [];
  const messages = new Set();
  for (const description of servers.values()) {
    const message = description && description.error && description.error.message;
    if (message) messages.add(message.split('\n')[0].trim());
  }
  return [...messages];
}

/** Turn a raw driver error into a short, actionable hint. Never includes the URI. */
function connectionHint(error, serverErrors) {
  const text = [error && error.message, ...serverErrors].filter(Boolean).join(' ');

  if (/bad auth|Authentication failed/i.test(text)) {
    return 'Authentication failed. Check the database username and password in server/.env against Atlas > Database Access for this cluster.';
  }
  if (/tlsv1 alert internal error|SSL alert number 80|alert internal error/i.test(text)) {
    return 'Atlas rejected the TLS handshake. This usually means the current public IP is not in the IP Access List (Atlas > Network Access) of the project that owns this cluster, or the saved cluster hostname is stale.';
  }
  if (/ENOTFOUND|getaddrinfo|querySrv|DNSHostNotFound/i.test(text)) {
    return 'DNS lookup failed. Check the cluster hostname in server/.env and confirm the cluster exists and is not paused.';
  }
  if (/ECONNREFUSED|ETIMEDOUT|connection timed out|Server selection timed out/i.test(text)) {
    return 'The cluster could not be reached. Check the network, firewall or VPN, and confirm the cluster is running.';
  }
  if (/replica set|setName|does not match/i.test(text)) {
    return 'The cluster reported a different replica set name than the connection string. Copy a fresh connection string from Atlas > Cluster > Connect > Drivers.';
  }
  return null;
}

/**
 * Build an Error that keeps Mongoose's message and adds the underlying cause
 * and a safe hint. Credentials are never logged or included.
 */
function buildConnectionError(error) {
  const serverErrors = collectServerErrors(error);
  const hint = connectionHint(error, serverErrors);
  const lines = [error.message || 'Could not connect to MongoDB.'];

  if (serverErrors.length > 0) {
    lines.push(`Cause: ${serverErrors[0]}`);
  }
  if (hint) {
    lines.push(`Hint: ${hint}`);
  }

  const wrapped = new Error(lines.join('\n'));
  wrapped.name = error.name || 'MongoConnectionError';
  wrapped.cause = error;
  return wrapped;
}

/**
 * Connect Mongoose to MongoDB. Called once by server.js (and by tests with
 * their own URI). `autoIndex` is disabled in production so indexes are only
 * built by an explicit deploy step, not on every cold start.
 */
async function connectDatabase(uri = config.mongoUri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy server/.env.example to server/.env.');
  }
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    throw new Error('MONGODB_URI must start with mongodb:// or mongodb+srv://.');
  }

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
      autoIndex: config.env !== 'production',
    });
  } catch (error) {
    throw buildConnectionError(error);
  }

  try {
    await ensureBookingLockIndex();
  } catch (error) {
    await mongoose.disconnect();
    throw new Error(`Failed to verify required BookingLock index: ${error.message}`, {
      cause: error,
    });
  }

  const { host, name } = mongoose.connection;
  return `mongodb://${host}/${name}`;
}

async function disconnectDatabase() {
  await mongoose.disconnect();
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  buildConnectionError,
  ensureBookingLockIndex,
  hasRequiredBookingLockIndex,
};
