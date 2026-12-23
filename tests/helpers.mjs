import { createRequire } from 'node:module'
import { RuleTester } from 'eslint'
import { afterAll, describe, it } from 'vitest'

RuleTester.afterAll = afterAll
RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only

export const require = createRequire(import.meta.url)

/** A RuleTester that reads JSX with ESLint's own parser, as the recommended config does. */
export const jsxTester = () =>
  new RuleTester({
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
  })
