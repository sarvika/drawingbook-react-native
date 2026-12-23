module.exports = {
  preset: '@react-native/jest-preset',
  roots: ['<rootDir>/src'],
  // The first test in a file also pays for compiling it, which takes longer on CI runners than the default 5s allows.
  testTimeout: 20000,
  testPathIgnorePatterns: ['/node_modules/', '/example/', '/dist/'],
}
