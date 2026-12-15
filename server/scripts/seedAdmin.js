/**
 * Create (or promote) the initial administrator.
 *
 *   npm run seed:admin
 *
 * Credentials come from server/.env (ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD).
 * This is the only way an admin account appears: registration always creates
 * members. The script is idempotent — running it twice does not duplicate.
 */
const { connectDatabase, disconnectDatabase } = require('../config/db');
const { config, assertConfig, assertAdminPassword } = require('../config/env');
const User = require('../models/User');

async function seedAdmin() {
  assertConfig();
  assertAdminPassword();
  await connectDatabase();

  const email = config.admin.email.toLowerCase();
  const existing = await User.findOne({ email }).select('+passwordHash');

  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
      console.log('[seed] existing account promoted to administrator.');
    } else {
      console.log('[seed] administrator already exists, nothing to do.');
    }
    await disconnectDatabase();
    return;
  }

  await User.create({
    name: config.admin.name,
    email,
    passwordHash: await User.hashPassword(config.admin.password),
    role: 'admin',
  });

  console.log('[seed] administrator created.');
  await disconnectDatabase();
}

seedAdmin()
  .then(() => process.exit(0))
  .catch(async (error) => {
    console.error('[seed] failed:', error.message);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });
