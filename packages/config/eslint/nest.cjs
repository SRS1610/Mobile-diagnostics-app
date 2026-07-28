/**
 * ESLint preset for the NestJS API app (apps/api).
 */
module.exports = {
  ...require('./base.cjs'),
  root: true,
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    project: './tsconfig.json',
  },
  env: {
    node: true,
    es2022: true,
    jest: true,
  },
  rules: {
    ...require('./base.cjs').rules,
    '@typescript-eslint/interface-name-prefix': 'off',
    '@typescript-eslint/no-empty-interface': 'off',
    // Nest relies heavily on constructor-parameter DI; disabling this avoids
    // false positives on injected-but-unused-in-body providers.
    '@typescript-eslint/no-useless-constructor': 'off',
  },
};
