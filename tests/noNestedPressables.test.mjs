import { jsxTester, require } from './helpers.mjs'

const rule = require('../rules/no-nested-pressables.cjs')

const nested = (name = 'Pressable', parent = 'Pressable') => ({ messageId: 'nested', data: { name, parent } })

jsxTester().run('no-nested-pressables', rule, {
  valid: [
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
  ],
  invalid: [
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
  ],
})
