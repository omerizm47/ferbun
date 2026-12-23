// Flat ESLint config using Expo's shared rules (React Native + TypeScript aware).
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'node_modules/*', '.expo/*', 'web-build/*', '.selfcheck/*'],
  },
  {
    files: ['generate-assets.js', 'jest.globalSetup.js'],
    languageOptions: { globals: { __dirname: 'readonly' } },
  },
  {
    files: ['jest.setup.js'],
    languageOptions: { globals: { jest: 'readonly' } },
  },
  {
    // jest.mock calls are hoisted above imports, so the tests write them first.
    files: ['__tests__/**'],
    rules: { 'import/first': 'off' },
  },
]);
