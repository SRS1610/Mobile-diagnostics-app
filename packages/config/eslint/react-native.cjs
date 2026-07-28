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
  ],
  // Deliberately NOT extending 'plugin:react-native/all' — it's the
  // plugin's only preset, but it enables every rule including overly
  // opinionated ones (sort-styles, no-color-literals) that fight a design
  // token system. Cherry-pick the rules that actually catch real bugs.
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
    'react-native/no-inline-styles': 'warn',
    'react-native/no-unused-styles': 'error',
    'react-native/no-single-element-style-arrays': 'warn',
    // react-native's own package entry (index.js) is Flow-typed and isn't
    // valid TS/ESM — eslint-plugin-import's namespace check tries to parse
    // it anyway and fails. Namespace-import correctness for a third-party
    // package isn't worth chasing here.
    'import/namespace': 'off',
  },
};
