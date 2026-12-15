// Runs before every test file, before app modules are required.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-slotwise-do-not-use-in-production';
process.env.JWT_EXPIRES_IN = '1h';
