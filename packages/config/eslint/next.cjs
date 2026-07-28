/**
 * ESLint preset for the Next.js admin app (apps/admin).
 */
module.exports = {
  ...require('./base.cjs'),
  root: true,
  extends: [...require('./base.cjs').extends, 'next/core-web-vitals'],
  rules: {
    ...require('./base.cjs').rules,
    'react/react-in-jsx-scope': 'off',
    'react-hooks/exhaustive-deps': 'warn',
  },
};
