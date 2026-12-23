import { existsSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { Linter } from 'eslint'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const plugin = require('../index.cjs')
const rule = require('../rules/pressable-role.cjs')
const { version } = require('../package.json')

/** Lint one snippet as a .jsx file under the given flat config and return the rule ids that fired. */
function ruleIds(config, code, filename = 'src/Screen.jsx') {
  const linter = new Linter({ configType: 'flat' })
  return linter
    .verify(code, config, { filename })
    .map((message) => message.ruleId)
}

describe('plugin entry', () => {
  it('exposes every rule file under its own name, with a docs page', () => {
    // Arrange
    const files = readdirSync(new URL('../rules', import.meta.url)).filter((file) => file.endsWith('.cjs'))
    const names = files.map((file) => file.replace('.cjs', ''))

    // Act / Assert
    expect(Object.keys(plugin.rules).sort()).toEqual(names.sort())
    for (const name of names) {
      expect(plugin.rules[name]).toBe(require(`eslint-plugin-pressable-a11y/rules/${name}`))
      expect(existsSync(new URL(`../docs/rules/${name}.md`, import.meta.url))).toBe(true)
    }
  })

  it('recommended config warns, and does not fail, on the two newer rules', () => {
    // Arrange
    const code = `import { X } from 'lucide-react-native'
      const a = <Pressable role="button" onPress={open}><Pressable role="button" onPress={close}><X /></Pressable></Pressable>`
    const linter = new Linter({ configType: 'flat' })

    // Act
    const messages = linter.verify(code, [plugin.configs.recommended], { filename: 'src/Card.jsx' })

    // Assert
    expect(messages.map(({ ruleId, severity }) => [ruleId, severity]).sort()).toEqual([
      ['pressable-a11y/no-nested-pressables', 1],
      ['pressable-a11y/pressable-name', 1],
    ])
  })

  it('exposes the rule under its short name, with the package name and version', () => {
    // Arrange / Act / Assert
    expect(plugin.rules['pressable-role']).toBe(rule)
    expect(plugin.meta).toEqual({ name: 'eslint-plugin-pressable-a11y', version })
  })

  it('recommended config reports a Pressable with no role as an error', () => {
    // Arrange
    const code = 'const a = <Pressable onPress={go}>Go</Pressable>'

    // Act
    const ids = ruleIds([plugin.configs.recommended], code)

    // Assert
    expect(ids).toEqual(['pressable-a11y/pressable-role'])
    expect(plugin.configs.recommended.rules['pressable-a11y/pressable-role']).toBe('error')
  })

  it('recommended config reads JSX in .js files too, with no parser set up', () => {
    // Arrange / Act / Assert
    expect(ruleIds([plugin.configs.recommended], 'const a = <Pressable onPress={go}>Go</Pressable>', 'src/Screen.js')).toEqual([
      'pressable-a11y/pressable-role',
    ])
  })

  it('recommended config stays quiet when the role is there', () => {
    // Arrange
    const code = 'const a = <Pressable accessibilityRole="button" onPress={go}>Go</Pressable>'

    // Act / Assert
    expect(ruleIds([plugin.configs.recommended], code)).toEqual([])
  })

  it('recommended config registers the plugin under the same prefix its rules use', () => {
    // Arrange / Act / Assert
    expect(plugin.configs.recommended.plugins['pressable-a11y']).toBe(plugin)
  })

  it('loads via ESM import and lints with its recommended config', async () => {
    // Act
    const { default: esmPlugin } = await import('../index.cjs')

    // Assert
    expect(esmPlugin.meta).toEqual({ name: 'eslint-plugin-pressable-a11y', version })
    expect(ruleIds([esmPlugin.configs.recommended], 'const a = <Pressable onPress={go}>Go</Pressable>')).toEqual([
      'pressable-a11y/pressable-role',
    ])
    const withRole = 'const a = <Pressable accessibilityRole="button" onPress={go}>Go</Pressable>'
    expect(ruleIds([esmPlugin.configs.recommended], withRole)).toEqual([])
  })
})
