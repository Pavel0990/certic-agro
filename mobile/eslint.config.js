const expo = require('eslint-config-expo/flat');
const prettier = require('eslint-config-prettier');

module.exports = [
  ...expo,
  prettier,
  {
    ignores: ['dist/*', '.expo/*', 'node_modules/*', 'android/*', 'ios/*'],
  },
  {
    rules: {
      // La app no debe dejar rastros en consola: los errores van a Sentry,
      // y Sentry nunca recibe datos personales (RNF-OPE-01).
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
];
