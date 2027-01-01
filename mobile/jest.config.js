/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "node",
  transform: {
    "^.+\\.[jt]sx?$": ["babel-jest", { configFile: "./babel.config.js" }],
  },
  transformIgnorePatterns: [
    "node_modules/(?!(@clerk/.*|@tanstack/.*|expo(nent)?|@expo(nent)?/.*|lucide-react-native|react-native|@react-native(-community)?/.*|zod|react-hook-form|@hookform/.*))",
  ],
  setupFiles: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^@listing-shared/(.*)$": "<rootDir>/../shared/listing/$1",
    "^react-native$": "<rootDir>/jest.mocks/react-native.js",
    "^expo-linking$": "<rootDir>/jest.mocks/expo-linking.js",
    "^expo-router$": "<rootDir>/jest.mocks/expo-router.js",
    "^expo-notifications$": "<rootDir>/jest.mocks/expo-notifications.js",
    "^lucide-react-native$": "<rootDir>/jest.mocks/lucide-react-native.js",
  },
  testPathIgnorePatterns: ["/node_modules/", "/e2e/"],
  collectCoverageFrom: [
    "src/services/**/*.ts",
    "src/schemas/**/*.ts",
    "src/lib/api/**/*.ts",
    "src/lib/errors/**/*.ts",
    "src/lib/device/**/*.ts",
  ],
  coverageDirectory: "coverage",
  coverageReporters: ["text", "lcov"],
};