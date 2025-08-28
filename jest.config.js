/** @type {import('jest').Config} */
module.exports = {
  // Entorno de testing
  testEnvironment: 'jsdom',

  // Directorios de tests
  testMatch: ['<rootDir>/tests/**/*.test.js', '<rootDir>/src/scripts/**/*.test.js'],

  // Archivos a ignorar
  testPathIgnorePatterns: [
    '<rootDir>/node_modules/',
    '<rootDir>/src-tauri/target/',
    '<rootDir>/dist/'
  ],

  // Configuración de cobertura
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  collectCoverageFrom: [
    'src/scripts/**/*.js',
    '!src/scripts/**/*.test.js',
    '!src/scripts/vendor/**',
    '!**/node_modules/**'
  ],

  // Umbrales de cobertura
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  },

  // Setup files
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],

  // Module mapping
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@scripts/(.*)$': '<rootDir>/src/scripts/$1',
    '^@components/(.*)$': '<rootDir>/src/components/$1'
  },

  // Transformaciones
  transform: {
    '^.+\\.js$': 'babel-jest'
  },

  // Globals
  globals: {
    __TAURI__: true,
    TauriAPI: true
  },

  // Configuración de timeout
  testTimeout: 10000,

  // Configuración de reporters
  reporters: [
    'default',
    [
      'jest-junit',
      {
        outputDirectory: 'test-results',
        outputName: 'junit.xml'
      }
    ]
  ],

  // Configuración de mocks
  clearMocks: true,
  restoreMocks: true,

  // Configuración de verbose
  verbose: true,

  // Configuración de watch
  watchPathIgnorePatterns: [
    '<rootDir>/node_modules/',
    '<rootDir>/src-tauri/target/',
    '<rootDir>/dist/'
  ]
};
