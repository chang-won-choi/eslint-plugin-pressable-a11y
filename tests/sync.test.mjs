/** How studio/scripts/sync-into.mjs vendors this package: one rule file, only into apps that ask for it. */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Linter } from 'eslint'
import { afterEach, describe, expect, it } from 'vitest'

const SYNC = fileURLToPath(new URL('../../../scripts/sync-into.mjs', import.meta.url))
const VENDORED = 'src/vendor/studio/rn-a11y/pressable-role.cjs'
const apps = []

function makeApp(packageJson) {
  const dir = mkdtempSync(join(tmpdir(), 'rn-a11y-sync-'))
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'demo', ...packageJson }))
  apps.push(dir)
  return dir
}

const sync = (dir, ...flags) => execFileSync('node', [SYNC, dir, ...flags], { encoding: 'utf8' })

afterEach(() => {
  for (const dir of apps.splice(0)) rmSync(dir, { recursive: true, force: true })
})

// Only inside the studio: the published copy of this package has no sync-into script next to it.
describe.skipIf(!existsSync(SYNC))('sync-into with rn-a11y', () => {
  it('vendors the rule into an app that opts in, with the do-not-edit header, and it still lints', () => {
    // Arrange
    const app = makeApp({ studio: { packages: ['rn-a11y'] } })

    // Act
    sync(app)

    // Assert
    const vendored = join(app, VENDORED)
    expect(readFileSync(vendored, 'utf8')).toMatch(/^\/\* Vendored from studio\/packages\/rn-a11y\/rules\/pressable-role\.cjs/)
    const rule = createRequire(import.meta.url)(vendored)
    const messages = new Linter().verify('<Pressable onPress={go} />', {
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
      plugins: { studio: { rules: { 'pressable-role': rule } } },
      rules: { 'studio/pressable-role': 'error' },
    })
    expect(messages.map((m) => m.ruleId)).toEqual(['studio/pressable-role'])
    expect(sync(app, '--check')).toMatch(/up to date/)
  })

  it('leaves the rule out of an app that does not ask for it', () => {
    // Arrange
    const app = makeApp({})

    // Act
    sync(app)

    // Assert
    expect(existsSync(join(app, VENDORED))).toBe(false)
  })
})
