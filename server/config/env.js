const path = require('path');
const dotenv = require('dotenv');

// Load server/.env once, before anything reads process.env.
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

/**
 * Central place for configuration so the rest of the code never
 * touches process.env directly. This makes tests and deploys easier.
 */
const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Wall-clock times in the app belong to this timezone. Bookings store the
  // matching UTC instants so "past" and "upcoming" are always correct.
  timeZone: process.env.APP_TIMEZONE || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  // Both spellings of localhost are allowed because Vite may be opened
  // through either one.
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  admin: {
    name: process.env.ADMIN_NAME || 'SlotWise Admin',
    email: process.env.ADMIN_EMAIL || 'admin@slotwise.local',
    password: process.env.ADMIN_PASSWORD,
  },
};

const JWT_SECRET_MIN_LENGTH = 32;
const PLACEHOLDER_SECRET_PATTERN =
  /^(?:<[^>]+>|(?:replace|change|set|your|example|placeholder)[-_ ]?(?:this[-_ ]?)?(?:secret|key|value)?|secret|password|changeme)(?:[-_ ].*)?$/i;

function isStrongJwtSecret(secret) {
  if (typeof secret !== 'string' || secret.length < JWT_SECRET_MIN_LENGTH) return false;
  if (PLACEHOLDER_SECRET_PATTERN.test(secret.trim())) return false;
  return new Set(secret).size >= 16;
}

function assertAdminPassword(password = config.admin.password) {
  if (
    typeof password !== 'string' ||
    password.trim().length === 0 ||
    /^<[^>]+>$/.test(password.trim())
  ) {
    throw new Error('ADMIN_PASSWORD must be explicitly configured before running this command.');
  }
}

// Fail fast when required configuration is missing.
function assertConfig() {
  const missing = [];
  if (!config.mongoUri) missing.push('MONGODB_URI');
  if (!isStrongJwtSecret(config.jwtSecret)) {
    missing.push(`JWT_SECRET (at least ${JWT_SECRET_MIN_LENGTH} characters of non-placeholder, varied text)`);
  }
  if (missing.length > 0) {
    throw new Error(
      `Missing or invalid environment variables: ${missing.join(', ')}. Configure server/.env with secure values.`
    );
  }
}

module.exports = {
  config,
  assertConfig,
  assertAdminPassword,
  isStrongJwtSecret,
  JWT_SECRET_MIN_LENGTH,
};
