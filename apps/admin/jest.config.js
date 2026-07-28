const nextJest = require('next/jest');

// next/jest handles the SWC transform, CSS/asset stubbing, and env loading
// consistently with `next build`/`next dev` — hand-rolling babel-jest here
// would silently drift from how the app actually compiles.
const createJestConfig = nextJest({ dir: './' });

/** @type {import('jest').Config} */
const customJestConfig = {
  testEnvironment: 'jest-environment-jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};

module.exports = createJestConfig(customJestConfig);
