const {
  assertAdminPassword,
  assertConfig,
  config,
  isStrongJwtSecret,
  JWT_SECRET_MIN_LENGTH,
} = require('../config/env');

describe('security configuration', () => {
  test('rejects missing and placeholder administrator passwords', () => {
    const originalPassword = config.admin.password;
    config.admin.password = undefined;
    expect(() => assertAdminPassword()).toThrow(/ADMIN_PASSWORD/);
    config.admin.password = originalPassword;

    expect(() => assertAdminPassword('<admin_password>')).toThrow(/ADMIN_PASSWORD/);
    expect(() => assertAdminPassword('   ')).toThrow(/ADMIN_PASSWORD/);
  });

  test('accepts an explicitly configured administrator password', () => {
    expect(() => assertAdminPassword('Configured-Admin-Password-123')).not.toThrow();
  });

  test('requires a long, varied, non-placeholder JWT secret', () => {
    expect(isStrongJwtSecret('replace-with-a-long-random-secret')).toBe(false);
    expect(isStrongJwtSecret('a'.repeat(JWT_SECRET_MIN_LENGTH))).toBe(false);
    expect(isStrongJwtSecret('short-secret')).toBe(false);
    expect(isStrongJwtSecret('r4nd0m-Long_JWT.Secret.Value_2026!')).toBe(true);
  });

  test('startup validation rejects a placeholder JWT secret', () => {
    const originalUri = config.mongoUri;
    const originalSecret = config.jwtSecret;

    try {
      config.mongoUri = 'mongodb://127.0.0.1:27017/slotwise';
      config.jwtSecret = '<generate-a-long-random-secret>';
      expect(() => assertConfig()).toThrow(/JWT_SECRET/);
    } finally {
      config.mongoUri = originalUri;
      config.jwtSecret = originalSecret;
    }
  });
});
