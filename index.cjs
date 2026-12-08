'use strict'
/**
 * ESLint 9 plugin entry, for using the package as an ordinary plugin rather than a vendored rule file:
 *
 *   const rnA11y = require('@studio/rn-a11y')
 *   module.exports = [rnA11y.configs.recommended]
 *
 * Apps inside the studio still vendor rules/pressable-role.cjs with sync-into; this file is for everyone else.
 */

const { name, version } = require('./package.json')
const pressableRole = require('./rules/pressable-role.cjs')

const PREFIX = 'rn-a11y'

const plugin = {
  meta: { name, version },
  rules: { 'pressable-role': pressableRole },
  configs: {},
}

plugin.configs.recommended = {
  name: `${PREFIX}/recommended`,
  files: ['**/*.jsx', '**/*.tsx'],
  plugins: { [PREFIX]: plugin },
  rules: { [`${PREFIX}/pressable-role`]: 'error' },
}

module.exports = plugin
