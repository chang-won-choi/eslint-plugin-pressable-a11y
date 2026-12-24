import { jsxTester, require } from './helpers.mjs'

const rule = require('../rules/no-nested-pressables.cjs')

const nested = (name = 'Pressable', parent = 'Pressable') => ({ messageId: 'nested', data: { name, parent } })

jsxTester().run('no-nested-pressables', rule, {
  valid: [
    { name: "an app's own Pressable as the outer, which may be a plain view", code: `import { Pressable } from './ui'; <Pressable onPress={open}><Pressable onPress={like} /></Pressable>` },
    { name: 'an inner hidden on iOS, which is all this rule is about', code: '<Pressable onPress={open}><Pressable accessibilityElementsHidden onPress={like} /></Pressable>' },
    { name: 'an inner inside a view hidden on iOS', code: '<Pressable onPress={open}><View accessibilityElementsHidden><Pressable onPress={like} /></View></Pressable>' },
    { name: 'side by side', code: '<View><Pressable onPress={open} /><Pressable onPress={like} /></View>' },
    { name: 'an outer that is not a control', code: '<Pressable accessible={false} onPress={close}><Pressable onPress={like} /></Pressable>' },
    { name: 'an inner that is not a control', code: '<Pressable onPress={open}><Pressable accessible={false} onPress={like} /></Pressable>' },
    { name: 'an inner hidden from screen readers', code: '<Pressable onPress={open}><Pressable aria-hidden onPress={like} /></Pressable>' },
    { name: 'both inside something hidden', code: '<View aria-hidden><Pressable onPress={open}><Pressable onPress={like} /></Pressable></View>' },
    { name: 'an outer that offers the same thing as an action', code: '<Pressable accessibilityActions={actions} onAccessibilityAction={run}><Pressable onPress={like} /></Pressable>' },
    { name: 'an outer that lists what inside can be reached', code: '<Pressable experimental_accessibilityOrder={ids}><Pressable nativeID="like" onPress={like} /></Pressable>' },
    { name: 'an outer with a spread', code: '<Pressable {...props}><Pressable onPress={like} /></Pressable>' },
    { name: 'an inner with a spread', code: '<Pressable onPress={open}><Pressable {...props} /></Pressable>' },
    { name: 'an outer that is a control only sometimes', code: '<Pressable accessible={!editing}><Pressable onPress={like} /></Pressable>' },
    { name: 'an inner that is a control only sometimes', code: '<Pressable><Pressable accessible={editing} onPress={like} /></Pressable>' },
    { name: 'a modal, which opens in its own window', code: '<Pressable onPress={open}><Modal><Pressable onPress={close} /></Modal></Pressable>' },
    { name: 'a component the rule does not know in between', code: '<Pressable onPress={open}><Menu><Pressable onPress={close} /></Menu></Pressable>' },
    { name: 'a pressable passed as a prop', code: '<Pressable onPress={open}><View right={<Pressable onPress={like} />} /></Pressable>' },
    { name: 'a pressable handed to a function', code: '<Pressable onPress={open}>{inPortal(<Pressable onPress={like} />)}</Pressable>' },
    { name: 'a pressable made in a handler', code: '<Pressable onPress={() => show(<Pressable onPress={like} />)} />' },
    { name: 'a view that is not accessible', code: '<View><Pressable onPress={like} /></View>' },
    { name: 'a view that is said not to be accessible', code: '<View accessible={false}><Pressable onPress={like} /></View>' },
    { name: 'a namespaced parent', code: '<svg:Pressable><Pressable onPress={like} /></svg:Pressable>' },
    { name: 'a file only Android uses', filename: 'Card.android.jsx', code: '<Pressable onPress={open}><Pressable onPress={like} /></Pressable>' },
    { name: 'a file only the web uses', filename: 'Card.web.jsx', code: '<Pressable onPress={open}><Pressable onPress={like} /></Pressable>' },
    { name: 'a touchable only Android has', code: '<TouchableNativeFeedback onPress={open}><View><Pressable onPress={like} /></View></TouchableNativeFeedback>' },
    { name: 'a component the rule was not asked to check', code: '<Card onPress={open}><Pressable onPress={like} /></Card>' },
    // (6) Android-only and app-own exemptions through renamed imports and createAnimatedComponent
    {
      name: 'a renamed TouchableNativeFeedback as the outer',
      code: `import { TouchableNativeFeedback as NativeTap } from 'react-native'; <NativeTap onPress={open}><View><Pressable onPress={like} /></View></NativeTap>`,
    },
    {
      name: 'a renamed TouchableNativeFeedback as the inner',
      code: `import { TouchableNativeFeedback as NativeTap } from 'react-native'; <Pressable onPress={open}><NativeTap onPress={like} /></Pressable>`,
    },
    {
      name: 'an animated TouchableNativeFeedback as the outer',
      code: `const AnimNative = Animated.createAnimatedComponent(TouchableNativeFeedback); <AnimNative onPress={open}><View><Pressable onPress={like} /></View></AnimNative>`,
    },
    {
      name: 'an animated TouchableNativeFeedback as the inner',
      code: `const AnimNative = Animated.createAnimatedComponent(TouchableNativeFeedback); <Pressable onPress={open}><AnimNative onPress={like} /></Pressable>`,
    },
    {
      name: 'an animated renamed TouchableNativeFeedback as the outer',
      code: `import { TouchableNativeFeedback as NativeTap } from 'react-native'; const A = () => <AnimNative onPress={open}><View><Pressable onPress={like} /></View></AnimNative>; const AnimNative = Animated.createAnimatedComponent(NativeTap);`,
    },
    {
      name: "an animated version of an app's own Pressable as the outer",
      code: `import { Pressable } from './ui'; const AnimPressable = Animated.createAnimatedComponent(Pressable); <AnimPressable onPress={open}><Pressable onPress={like} /></AnimPressable>`,
    },
    // (8) app's own View is not a React Native layout view
    {
      name: "an app's own View in between",
      code: `import { View } from './ui'; <Pressable onPress={open}><View><Pressable onPress={like} /></View></Pressable>`,
    },
    {
      name: "an app's own View marked accessible",
      code: `import { View } from './ui'; <View accessible><Pressable onPress={like} /></View>`,
    },
    // (9) alias counts only for its import, and string export names do not crash
    {
      name: 'a member sharing the name of a renamed pressable import',
      code: `import { Pressable as Tap } from 'react-native'; <Pressable onPress={open}><Foo.Tap onPress={like} /></Pressable>`,
    },
    {
      name: 'a non-pressable imported under the name Pressable',
      code: `import { View as Pressable } from 'react-native'; <Pressable onPress={open}><Pressable onPress={like} /></Pressable>`,
    },
    {
      name: 'a string export name import does not crash',
      code: `import { "a-b" as Foo } from './mod'; <Foo><Pressable onPress={like} /></Foo>`,
    },
    { name: 'a Pressable made in the same file as the outer, which may be a plain view', code: 'const Pressable = (props) => <View {...props} />; <Pressable onPress={open}><TouchableOpacity onPress={like} /></Pressable>' },
    { name: 'an outer with asChild, which draws nothing itself', code: '<Card asChild onPress={open}><Pressable onPress={like} /></Card>', options: [{ components: ['Card'] }] },
    { name: 'a part of another component, with the same name as a listed one', code: `import List from './List'; <List.Card><Pressable onPress={like} /></List.Card>`, options: [{ components: ['Card'] }] },
  ],
  invalid: [
    { name: "an app's own Pressable as the outer, when the app lists it", code: `import { Pressable } from './ui'; <Pressable onPress={open}><Pressable onPress={like} /></Pressable>`, options: [{ components: ['Pressable'] }], errors: [nested()] },
    { name: "an app's own Pressable as the inner", code: `import { Pressable } from './ui'; import { TouchableOpacity } from 'react-native'; <TouchableOpacity onPress={open}><Pressable onPress={like} /></TouchableOpacity>`, errors: [nested('Pressable', 'TouchableOpacity')] },
    { name: 'the gesture handler Pressable as the outer', code: `import { Pressable } from 'react-native-gesture-handler'; <Pressable onPress={open}><Pressable onPress={like} /></Pressable>`, errors: [nested()] },
    { name: 'an inner hidden on Android only', code: '<Pressable onPress={open}><Pressable importantForAccessibility="no-hide-descendants" onPress={like} /></Pressable>', errors: [nested()] },
    { name: 'one per row of a list that may be missing', code: '<Pressable>{tags?.map((t) => <Pressable key={t} onPress={t.go} />)}</Pressable>', errors: [nested()] },
    { name: 'a file only iOS uses', filename: 'Card.ios.jsx', code: '<Pressable onPress={open}><Pressable onPress={like} /></Pressable>', errors: [nested()] },
    { name: 'a heart on a card', code: '<Pressable onPress={open}><View><Text>Title</Text><Pressable accessibilityLabel="Like" onPress={like} /></View></Pressable>', errors: [nested()] },
    { name: 'different touchables', code: '<TouchableOpacity onPress={open}><TouchableHighlight onPress={like} /></TouchableOpacity>', errors: [nested('TouchableHighlight', 'TouchableOpacity')] },
    { name: 'the tap-away wrapper round a form', code: '<TouchableWithoutFeedback onPress={Keyboard.dismiss}><View><Pressable onPress={send} /></View></TouchableWithoutFeedback>', errors: [nested('Pressable', 'TouchableWithoutFeedback')] },
    { name: 'a view read as one element', code: '<View accessible><Pressable onPress={like} /></View>', errors: [nested('Pressable', 'View')] },
    { name: 'an animated view read as one element', code: '<Animated.View accessible={true}><Pressable onPress={like} /></Animated.View>', errors: [nested('Pressable', 'Animated.View')] },
    { name: 'shown only sometimes', code: '<Pressable>{mine && <Pressable onPress={remove} />}</Pressable>', errors: [nested()] },
    { name: 'one of two', code: '<Pressable>{mine ? <Pressable onPress={remove} /> : null}</Pressable>', errors: [nested()] },
    { name: 'one per row', code: '<Pressable>{tags.map((t) => <Pressable key={t} onPress={t.go} />)}</Pressable>', errors: [nested()] },
    { name: 'one per row, with a body', code: '<Pressable>{tags.map((t) => { return <Pressable key={t} onPress={t.go} />; })}</Pressable>', errors: [nested()] },
    { name: 'a children function', code: '<Pressable>{({ pressed }) => <><Pressable onPress={like} /></>}</Pressable>', errors: [nested()] },
    { name: 'past an outer that is not a control, to one that is', code: '<Pressable onPress={a}><Pressable accessible={false} onPress={b}><Pressable onPress={c} /></Pressable></Pressable>', errors: [nested()] },
    { name: 'three deep: each inner one is reported once', code: '<TouchableOpacity><Pressable><TouchableHighlight /></Pressable></TouchableOpacity>', errors: [nested('Pressable', 'TouchableOpacity'), nested('TouchableHighlight', 'Pressable')] },
    { name: 'a renamed import', code: `import { Pressable as Tap } from 'react-native'; <Tap><Tap onPress={like} /></Tap>`, errors: [nested('Tap', 'Tap')] },
    { name: 'an animated pressable', code: 'const Fade = Animated.createAnimatedComponent(Pressable); <Fade><Pressable onPress={like} /></Fade>', errors: [nested('Pressable', 'Fade')] },
    { name: 'an extra component', code: '<Card onPress={open}><Pressable onPress={like} /></Card>', options: [{ components: ['Card'] }], errors: [nested('Pressable', 'Card')] },
    // (2)(3) components option renamed on import, dotted, and animated from an app file
    {
      name: 'a custom component used as a member of an app import',
      code: `import * as UI from './ui'; <UI.Card onPress={open}><Pressable onPress={like} /></UI.Card>`,
      options: [{ components: ['Card'] }],
      errors: [nested('Pressable', 'UI.Card')],
    },
    {
      name: 'a custom component renamed on import from an app file',
      code: `import { Card as Tile } from './ui'; <Tile onPress={open}><Pressable onPress={like} /></Tile>`,
      options: [{ components: ['Card'] }],
      errors: [nested('Pressable', 'Tile')],
    },
    {
      name: 'a dotted custom component whose root is renamed on import',
      code: `import { UI as Kit } from './ui'; <Kit.Card onPress={open}><Pressable onPress={like} /></Kit.Card>`,
      options: [{ components: ['UI.Card'] }],
      errors: [nested('Pressable', 'Kit.Card')],
    },
    {
      name: 'an animated version of a dotted custom component',
      code: `import * as UI from './ui'; const Fade = Animated.createAnimatedComponent(UI.Card); <Fade onPress={open}><Pressable onPress={like} /></Fade>`,
      options: [{ components: ['UI.Card'] }],
      errors: [nested('Pressable', 'Fade')],
    },
    // (8) View from react-native is still a layout view
    {
      name: 'a View imported from react-native marked accessible',
      code: `import { Pressable, View } from 'react-native'; <View accessible><Pressable onPress={like} /></View>`,
      errors: [nested('Pressable', 'View')],
    },
    // (9) string export name for a pressable
    {
      name: 'a pressable imported via a string export name',
      code: `import { "Pressable" as Tap } from 'react-native'; <Tap onPress={open}><Tap onPress={like} /></Tap>`,
      errors: [nested('Tap', 'Tap')],
    },
    { name: 'a Tamagui View in between', code: `import { View } from 'tamagui'; <Pressable onPress={open}><View><Pressable onPress={like} /></View></Pressable>`, errors: [nested()] },
    {
      name: 'an animated custom component listed by its own name',
      code: `import { Card } from './ui'; const AnimatedCard = Animated.createAnimatedComponent(Card); <AnimatedCard onPress={open}><Pressable onPress={like} /></AnimatedCard>`,
      options: [{ components: ['AnimatedCard'] }],
      errors: [nested('Pressable', 'AnimatedCard')],
    },
  ],
})
