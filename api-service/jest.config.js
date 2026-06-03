/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^@oceaniclab/shared$': '<rootDir>/../shared/src',
    '^@oceaniclab/shared/(.*)$': '<rootDir>/../shared/src/$1',
  },
  testPathIgnorePatterns: [
    "/node_modules/",
    "/dist/"
  ],
  setupFilesAfterEnv: ["<rootDir>/src/tests/setup.ts"]
};
