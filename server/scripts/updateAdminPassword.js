/**
 * Update the existing administrator's password to match ADMIN_PASSWORD.
 *
 *   npm run admin:set-password
 *
 * This does not create, delete or promote any account. It only changes the
 * stored bcrypt hash for the admin account in server/.env (ADMIN_EMAIL).
 * Passwords and hashes are never printed.
 */
const { connectDatabase, disconnectDatabase } = require('../config/db');
const { config, assertConfig, assertAdminPassword } = require('../config/env');
const User = require('../models/User');

async function updateAdminPassword() {
  assertConfig();
  assertAdminPassword();
  await connectDatabase();

  try {
    const email = config.admin.email.toLowerCase();
    const existing = await User.findOne({ email }).select('+passwordHash');

    if (!existing) {
      throw new Error('No administrator account found. Run seed:admin first, then retry.');
    }
    if (existing.role !== 'admin') {
      throw new Error('The configured account is not an administrator. Refusing to change its password.');
    }

    const alreadyMatches = await existing.comparePassword(config.admin.password);
    if (alreadyMatches) {
      console.log('[admin] password already matches ADMIN_PASSWORD, nothing to do.');
      return;
    }

    existing.passwordHash = await User.hashPassword(config.admin.password);
    await existing.save();
    console.log('[admin] password updated with bcrypt.');
  } finally {
    await disconnectDatabase();
  }
}

updateAdminPassword()
  .then(() => process.exit(0))
  .catch(async (error) => {
    console.error('[admin] failed:', error.message);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });
