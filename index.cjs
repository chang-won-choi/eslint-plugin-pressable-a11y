'use strict'
/**
 * Plugin entry for ESLint's flat config:
 *
 *   const pressableA11y = require('eslint-plugin-pressable-a11y')
 *   module.exports = [pressableA11y.configs.recommended]
 *
 * The two rules added in 0.3.0 only warn in the recommended config, so an update does not fail a passing project.
 */

const { name, version } = require('./package.json')
const noNestedPressables = require('./rules/no-nested-pressables.cjs')
const pressableName = require('./rules/pressable-name.cjs')
const pressableRole = require('./rules/pressable-role.cjs')

const PREFIX = 'pressable-a11y'

const plugin = {
  meta: { name, version },
  rules: {
    'pressable-role': pressableRole,
    'pressable-name': pressableName,
    'no-nested-pressables': noNestedPressables,
  },
  configs: {},
}

plugin.configs.recommended = {
  name: `${PREFIX}/recommended`,
  files: ['**/*.js', '**/*.jsx', '**/*.tsx'],
  // ESLint's own parser refuses JSX unless told otherwise; a TypeScript parser set elsewhere is not affected.
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
  plugins: { [PREFIX]: plugin },
  rules: {
    [`${PREFIX}/pressable-role`]: 'error',
    [`${PREFIX}/pressable-name`]: 'warn',
    [`${PREFIX}/no-nested-pressables`]: 'warn',
  },
}

module.exports = plugin
