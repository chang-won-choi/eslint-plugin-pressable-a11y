'use strict'
/**
 * ESLint 9 plugin entry, for using the package as an ordinary plugin rather than a vendored rule file:
 *
 *   const pressableA11y = require('eslint-plugin-pressable-a11y')
 *   module.exports = [pressableA11y.configs.recommended]
 *
 * Apps inside the studio still vendor rules/pressable-role.cjs with sync-into; this file is for everyone else.
 */

const { name, version } = require('./package.json')
const pressableRole = require('./rules/pressable-role.cjs')

const PREFIX = 'pressable-a11y'

const plugin = {
  meta: { name, version },
  rules: { 'pressable-role': pressableRole },
  configs: {},
}

plugin.configs.recommended = {
  name: `${PREFIX}/recommended`,
  files: ['**/*.js', '**/*.jsx', '**/*.tsx'],
  // ESLint's own parser refuses JSX unless told otherwise; a TypeScript parser set elsewhere is not affected.
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
  plugins: { [PREFIX]: plugin },
  rules: { [`${PREFIX}/pressable-role`]: 'error' },
}

module.exports = plugin
