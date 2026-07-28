/**
 * ESLint preset for the Expo/React Native mobile app (apps/mobile).
 */
module.exports = {
  ...require('./base.cjs'),
  root: true,
  extends: [
    ...require('./base.cjs').extends,
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    'plugin:react-native/all',
  ],
  plugins: [...require('./base.cjs').plugins, 'react', 'react-hooks', 'react-native'],
  env: {
    'react-native/react-native': true,
  },
  settings: {
    react: { version: 'detect' },
  },
  rules: {
    ...require('./base.cjs').rules,
    'react/react-in-jsx-scope': 'off',
    'react-native/no-raw-text': 'off',
    'react-native/no-inline-styles': 'warn',
    'react-native/split-platform-components': 'off',
  },
};
