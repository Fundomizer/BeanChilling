module.exports = {
  preset: '@react-native/jest-preset',
  // The preset only transpiles react-native itself. Navigation, Paper, SVG and
  // the map packages all ship untranspiled ESM, so any test that renders a
  // screen dies on `Unexpected token 'export'` without these.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native[^/]*|@react-navigation|react-native-.*|@maplibre)/)',
  ],
  // Native modules the app pulls in have no implementation under jest. Each
  // ships or needs a mock; without them a screen test dies in
  // TurboModuleRegistry before it renders anything.
  setupFiles: [
    './node_modules/@react-native/jest-preset/jest/setup.js',
    './node_modules/react-native-gesture-handler/jestSetup.js',
    '<rootDir>/jest.native-mocks.js',
  ],
};
