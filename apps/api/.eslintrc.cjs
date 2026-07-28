// Referenced by relative path rather than the "@diagnostics/config" package
// specifier — ESLint's `extends` resolution only auto-prefixes/resolves
// bare specifiers that look like shareable-config package names, not a
// scoped package name with an explicit file subpath like this one.
module.exports = {
  root: true,
  extends: ['../../packages/config/eslint/nest.cjs'],
};
