import { createRequire } from 'node:module'
import { RuleTester } from 'eslint'
import { afterAll, describe, it } from 'vitest'

const require = createRequire(import.meta.url)
const rule = require('../rules/pressable-role.cjs')

RuleTester.afterAll = afterAll
RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only

const tester = new RuleTester({
  languageOptions: { ecmaVersion: 2024, sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
})

const missing = (name) => ({ messageId: 'missingRole', data: { name } })

tester.run('pressable-role', rule, {
  valid: [
    { name: 'a role', code: '<Pressable accessibilityRole="button" onPress={go} />' },
    { name: 'the newer role prop', code: '<Pressable role="button" onPress={go} />' },
    { name: 'a role from an expression', code: '<TouchableOpacity accessibilityRole={kind} />' },
    { name: 'a backdrop marked as not a control', code: '<Pressable accessible={false} onPress={close} />' },
    { name: 'props spread in, which may carry the role', code: '<Pressable {...rest} onPress={go} />' },
    { name: 'components the rule does not know', code: '<Button title="Go" onPress={go} />' },
    { name: 'a member name that is not a pressable', code: '<Animated.View onTouchEnd={go} />' },
    { name: 'a namespaced name', code: '<svg:Pressable onPress={go} />' },
    {
      name: 'an extra component named in the options, with a role',
      code: '<KeyCap accessibilityRole="button" />',
      options: [{ components: ['KeyCap'] }],
    },
  ],
  invalid: [
    { name: 'Pressable with no role', code: '<Pressable onPress={go}><Text>Go</Text></Pressable>', errors: [missing('Pressable')] },
    { name: 'a label is not a role', code: '<Pressable accessibilityLabel="Back" onPress={back} />', errors: [missing('Pressable')] },
    { name: 'TouchableOpacity', code: '<TouchableOpacity onPress={go} />', errors: [missing('TouchableOpacity')] },
    { name: 'TouchableHighlight', code: '<TouchableHighlight onPress={go} />', errors: [missing('TouchableHighlight')] },
    { name: 'TouchableWithoutFeedback', code: '<TouchableWithoutFeedback onPress={go} />', errors: [missing('TouchableWithoutFeedback')] },
    { name: 'accessible left on', code: '<Pressable accessible onPress={go} />', errors: [missing('Pressable')] },
    { name: 'accessible={true}', code: '<Pressable accessible={true} onPress={go} />', errors: [missing('Pressable')] },
    { name: 'a namespaced import', code: '<RN.Pressable onPress={go} />', errors: [missing('RN.Pressable')] },
    {
      name: 'an extra component named in the options',
      code: '<KeyCap onPress={go} />',
      options: [{ components: ['KeyCap'] }],
      errors: [missing('KeyCap')],
    },
  ],
})
