/**
 * ESLint preset for the Next.js admin app (apps/admin).
 */
module.exports = {
  ...require('./base.cjs'),
  root: true,
  extends: [...require('./base.cjs').extends, 'next/core-web-vitals'],
  // next/core-web-vitals pulls in eslint-import-resolver-typescript, whose
  // get-tsconfig dependency doesn't realpath pnpm's symlinked workspace
  // packages before resolving a tsconfig's "extends" — it fails trying to
  // walk from @diagnostics/config/tsconfig/react.json to the root
  // tsconfig.base.json. Forcing the plain node resolver sidesteps that
  // parse entirely; we don't rely on import/namespace's type-aware checks.
  settings: {
    'import/resolver': {
      node: { extensions: ['.js', '.jsx', '.ts', '.tsx'] },
    },
  },
  rules: {
    ...require('./base.cjs').rules,
    'react/react-in-jsx-scope': 'off',
    'react-hooks/exhaustive-deps': 'warn',
    'import/namespace': 'off',
  },
};
