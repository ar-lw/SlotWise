module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  setupFiles: ['<rootDir>/tests/env.js'],
  globalSetup: '<rootDir>/tests/globalSetup.js',
  testTimeout: 30000,
  verbose: true,
  clearMocks: true,
  collectCoverageFrom: ['services/**/*.js', 'controllers/**/*.js', 'middleware/**/*.js'],
};
