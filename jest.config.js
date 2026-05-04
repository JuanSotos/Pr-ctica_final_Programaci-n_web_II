export default {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  transform: {},
  moduleFileExtensions: ['js', 'json'],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/index.js',
    '!src/config/swagger.js'
  ],
  coverageThreshold: {
    global: { branches: 50, functions: 60, lines: 70, statements: 70 }
  },
  testTimeout: 30000,
  verbose: true
};
