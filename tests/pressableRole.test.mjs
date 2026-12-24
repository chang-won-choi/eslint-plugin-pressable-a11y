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
    { name: "a part of an app's own component, which may set the role itself", code: `import Row from './Row'; <Row><Row.Pressable item={item} /></Row>` },
    { name: 'a Link that hands its link role down', code: '<Link href="/a" asChild><Pressable><Text>Go</Text></Pressable></Link>' },
    { name: 'a trigger that hands its role down', code: '<Dialog.Trigger asChild><Pressable><Text>Go</Text></Pressable></Dialog.Trigger>' },
    { name: 'a touchable whose asChild parent has a role', code: '<Link href="/a" asChild accessibilityRole="link"><TouchableOpacity><Text>Go</Text></TouchableOpacity></Link>' },
    { name: 'a role on the view inside TouchableWithoutFeedback', code: `<TouchableWithoutFeedback onPress={go}>
      <View accessibilityRole="button"><Text>Go</Text></View>
    </TouchableWithoutFeedback>` },
    { name: 'a spread on the view inside TouchableWithoutFeedback', code: '<TouchableWithoutFeedback onPress={go}><View {...a11y} /></TouchableWithoutFeedback>' },
    { name: 'a role', code: '<Pressable accessibilityRole="button" onPress={go} />' },
    { name: 'the newer role prop', code: '<Pressable role="button" onPress={go} />' },
    { name: 'a role from an expression', code: '<TouchableOpacity accessibilityRole={kind} />' },
    { name: 'a non-empty string expression role', code: '<Pressable accessibilityRole={"button"} onPress={go} />' },
    { name: 'a non-empty template literal role', code: '<Pressable accessibilityRole={`button`} onPress={go} />' },
    { name: 'TouchableNativeFeedback with a role', code: '<TouchableNativeFeedback accessibilityRole="button" onPress={go} />' },
    { name: 'a backdrop marked as not a control', code: '<Pressable accessible={false} onPress={close} />' },
    { name: 'props spread in, which may carry the role', code: '<Pressable {...rest} onPress={go} />' },
    { name: 'a backdrop hidden with aria-hidden', code: '<Pressable aria-hidden tabIndex={-1} onPress={close} />' },
    { name: 'a backdrop hidden with aria-hidden={true}', code: '<Pressable aria-hidden={true} onPress={close} />' },
    {
      name: 'a backdrop hidden on both iOS and Android with the older props',
      code: `<TouchableWithoutFeedback accessibilityElementsHidden={true} importantForAccessibility='no-hide-descendants' onPress={close} />`,
    },
    {
      name: 'a renamed import with a role',
      code: `import { Pressable as NativePressable } from 'react-native'; <NativePressable accessibilityRole="button" />`,
    },
    {
      name: 'an animated pressable with a role',
      code: `const Fade = Animated.createAnimatedComponent(Pressable); <Fade role="button" onPress={go} />`,
    },
    {
      name: 'an animated component that is not a pressable',
      code: 'const Fade = Animated.createAnimatedComponent(View); <Fade onTouchEnd={go} />',
    },
    {
      name: 'something else renamed',
      code: `import { View as Pressables } from 'react-native'; <Pressables />`,
    },
    { name: 'components the rule does not know', code: '<Button title="Go" onPress={go} />' },
    { name: 'a member name that is not a pressable', code: '<Animated.View onTouchEnd={go} />' },
    { name: 'a namespaced name', code: '<svg:Pressable onPress={go} />' },
    {
      name: 'an extra component named in the options, with a role',
      code: '<KeyCap accessibilityRole="button" />',
      options: [{ components: ['KeyCap'] }],
    },
    {
      name: 'a dotted custom component in options, with a role',
      code: '<Foo.Button accessibilityRole="button" />',
      options: [{ components: ['Foo.Button'] }],
    },
    {
      name: 'an unrelated component sharing the suffix of a dotted custom option',
      code: '<Bar.Button onPress={go} />',
      options: [{ components: ['Foo.Button'] }],
    },
  ],
  invalid: [
    { name: 'a member of React Native itself', code: `import * as RN from 'react-native'; <RN.Pressable><Text>Go</Text></RN.Pressable>`, errors: [{ messageId: 'missingRole' }] },
    { name: "an app's own Pressable under the same name", code: `import { Pressable } from './ui'; <Pressable onPress={go}><Text>Go</Text></Pressable>`, errors: [{ messageId: 'missingRole' }] },
    { name: 'a touchable in a Link, which drops the role it is handed', code: '<Link href="/a" asChild><TouchableOpacity><Text>Go</Text></TouchableOpacity></Link>', errors: [{ messageId: 'missingRole' }] },
    { name: 'a parent without asChild', code: '<Row role="link"><Pressable><Text>Go</Text></Pressable></Row>', errors: [{ messageId: 'missingRole' }] },
    { name: 'no role on the view inside TouchableWithoutFeedback', code: '<TouchableWithoutFeedback onPress={go}><View><Text>Go</Text></View></TouchableWithoutFeedback>', errors: [{ messageId: 'missingRole' }] },
    { name: 'a role on the view inside a Pressable, which keeps its own', code: '<Pressable onPress={go}><View role="button"><Text>Go</Text></View></Pressable>', errors: [{ messageId: 'missingRole' }] },
    { name: 'Pressable with no role', code: '<Pressable onPress={go}><Text>Go</Text></Pressable>', errors: [missing('Pressable')] },
    { name: 'a label is not a role', code: '<Pressable accessibilityLabel="Back" onPress={back} />', errors: [missing('Pressable')] },
    { name: 'TouchableOpacity', code: '<TouchableOpacity onPress={go} />', errors: [missing('TouchableOpacity')] },
    { name: 'TouchableHighlight', code: '<TouchableHighlight onPress={go} />', errors: [missing('TouchableHighlight')] },
    { name: 'TouchableWithoutFeedback', code: '<TouchableWithoutFeedback onPress={go} />', errors: [missing('TouchableWithoutFeedback')] },
    { name: 'TouchableNativeFeedback', code: '<TouchableNativeFeedback onPress={go} />', errors: [missing('TouchableNativeFeedback')] },
    { name: 'empty accessibilityRole string', code: '<Pressable accessibilityRole="" onPress={go} />', errors: [missing('Pressable')] },
    { name: 'whitespace-only accessibilityRole string', code: '<Pressable accessibilityRole="   " onPress={go} />', errors: [missing('Pressable')] },
    { name: 'empty role string', code: '<Pressable role="" onPress={go} />', errors: [missing('Pressable')] },
    { name: 'accessibilityRole set to undefined', code: '<Pressable accessibilityRole={undefined} onPress={go} />', errors: [missing('Pressable')] },
    { name: 'role set to undefined', code: '<Pressable role={undefined} onPress={go} />', errors: [missing('Pressable')] },
    { name: 'accessibilityRole set to null', code: '<Pressable accessibilityRole={null} onPress={go} />', errors: [missing('Pressable')] },
    { name: 'accessibilityRole set to empty string expression', code: '<Pressable accessibilityRole={""} onPress={go} />', errors: [missing('Pressable')] },
    { name: 'accessibilityRole set to empty template literal', code: '<Pressable accessibilityRole={``} onPress={go} />', errors: [missing('Pressable')] },
    { name: 'boolean shorthand accessibilityRole', code: '<Pressable accessibilityRole onPress={go} />', errors: [missing('Pressable')] },
    { name: 'accessible left on', code: '<Pressable accessible onPress={go} />', errors: [missing('Pressable')] },
    { name: 'accessible={true}', code: '<Pressable accessible={true} onPress={go} />', errors: [missing('Pressable')] },
    { name: 'dynamic accessible expression', code: '<Pressable accessible={isControl} onPress={go} />', errors: [missing('Pressable')] },
    { name: 'aria-hidden={false}', code: '<Pressable aria-hidden={false} onPress={go} />', errors: [missing('Pressable')] },
    { name: 'aria-hidden that depends on something', code: '<Pressable aria-hidden={busy} onPress={go} />', errors: [missing('Pressable')] },
    {
      name: 'hidden on iOS only: TalkBack still reads it',
      code: '<Pressable accessibilityElementsHidden={true} onPress={go} />',
      errors: [missing('Pressable')],
    },
    {
      name: 'hidden on Android only: VoiceOver still reads it',
      code: '<Pressable importantForAccessibility="no-hide-descendants" onPress={go} />',
      errors: [missing('Pressable')],
    },
    {
      name: 'importantForAccessibility="no", which leaves the text inside readable',
      code: '<Pressable accessibilityElementsHidden importantForAccessibility="no" onPress={go} />',
      errors: [missing('Pressable')],
    },
    {
      name: 'a renamed import',
      code: `import { Pressable as NativePressable } from 'react-native'; <NativePressable onPress={go} />`,
      errors: [missing('NativePressable')],
    },
    {
      name: 'an animated pressable',
      code: 'const AnimatedPressable = Animated.createAnimatedComponent(Pressable); <AnimatedPressable onPress={go} />',
      errors: [missing('AnimatedPressable')],
    },
    {
      name: 'an animated pressable used above its declaration, made from a renamed import with the bare function',
      code: `import { TouchableOpacity as Touch } from 'react-native'; const A = () => <Fade onPress={go} />; const Fade = createAnimatedComponent(Touch);`,
      errors: [missing('Fade')],
    },
    {
      name: 'an animated version of a component named in the options',
      code: 'const Fade = Animated.createAnimatedComponent(UI.KeyCap); <Fade onPress={go} />',
      options: [{ components: ['KeyCap'] }],
      errors: [missing('Fade')],
    },
    { name: 'a namespaced import', code: '<RN.Pressable onPress={go} />', errors: [missing('RN.Pressable')] },
    {
      name: 'an extra component named in the options',
      code: '<KeyCap onPress={go} />',
      options: [{ components: ['KeyCap'] }],
      errors: [missing('KeyCap')],
    },
    {
      name: 'default Pressable still checked when options.components is set',
      code: '<Pressable onPress={go} />',
      options: [{ components: ['KeyCap'] }],
      errors: [missing('Pressable')],
    },
    {
      name: 'a dotted custom component in options without a role',
      code: '<Foo.Button onPress={go} />',
      options: [{ components: ['Foo.Button'] }],
      errors: [missing('Foo.Button')],
    },
  ],
})
