# no-nested-pressables

No pressable inside another pressable, or inside a view marked `accessible`.

In the recommended config: **warn**.

React Native makes every `Pressable` and `Touchable*` one accessibility element, and iOS does not look inside one. A
VoiceOver user hears the card, but can't get to the heart button on it. This is about iOS only.

```jsx
<Pressable role="button" onPress={openCourse}>          // ✗ VoiceOver can't reach the heart
  <Text>Sunset walk</Text>
  <Pressable role="button" accessibilityLabel="Save" onPress={save}><Heart /></Pressable>
</Pressable>

<View>                                             // ✓ side by side
  <Pressable role="button" onPress={openCourse}><Text>Sunset walk</Text></Pressable>
  <Pressable role="button" accessibilityLabel="Save" onPress={save}><Heart /></Pressable>
</View>

<Pressable                                         // ✓ the card offers "Save" as an action
  role="button"
  onPress={openCourse}
  accessibilityActions={[{ name: 'save', label: 'Save' }]}
  onAccessibilityAction={save}
>
  <Text>Sunset walk</Text>
  <Pressable role="button" accessibilityLabel="Save" onPress={save}><Heart /></Pressable>
</Pressable>
```

Two common cases have an outer that is not a control: a backdrop around a sheet, and
`<TouchableWithoutFeedback onPress={Keyboard.dismiss}>` around a form. Mark the outer one `accessible={false}`, and
VoiceOver can reach everything inside.

## What is left alone

- An outer with `accessible={false}`, or `accessible` set by an expression.
- An outer with `accessibilityActions` or `experimental_accessibilityOrder`. The rule does not check that they cover
  the inner pressable.
- An outer called `Pressable` or `Touchable*` that is your own component. It may be a plain view, which VoiceOver does
  look inside. If yours wraps React Native's, add its name to `components`.
- An outer with `asChild`: it hands its props to its child and draws nothing itself.
- An inner that is `accessible={false}`, or hidden, by itself or by a view around it. `accessibilityElementsHidden` is
  enough, because it hides on iOS.
- Any spread on either one.
- A component the rule doesn't know in between, such as `Modal` or a menu: it may draw its children somewhere else.
  Layout views (`View`, `ScrollView`, `SafeAreaView`, `KeyboardAvoidingView`, `LinearGradient`, `BlurView`) and
  fragments are looked through, when they come from React Native or a package the rule knows, not from your own files.
- A pressable passed as a prop: `<Row right={<Pressable />} />`.
- Files ending in `.android.*` or `.web.*`, and `TouchableNativeFeedback`, which is Android only.

## Options

- `components`: names of your own pressable wrappers to check as well, e.g. `['Card']`.

## What it can't check

- Nesting across files: a `Card` that is a pressable inside, with a button passed in as a child. Add `Card` to
  `components` for that.
- `Platform.OS`. A pressable inside `{Platform.OS === 'web' && ...}` is reported, though iOS never draws it.
