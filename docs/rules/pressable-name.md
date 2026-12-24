# pressable-name

Every pressable has something for a screen reader to say.

In the recommended config: **warn**.

A pressable takes its name from `accessibilityLabel` (or `aria-label`), or else from the text inside it. One that
holds only an icon or an image has neither, so a screen reader can say "button" but not which one.

```jsx
import { X } from 'lucide-react-native';

<Pressable accessibilityRole="button" onPress={close}>   // ✗ only an icon
  <X />
</Pressable>

<Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close}>   // ✓
  <X />
</Pressable>

<Pressable accessibilityRole="button" onPress={close}>   // ✓ the text is the name
  <X />
  <Text>Close</Text>
</Pressable>
```

A pressable with nothing inside is reported too. If it is a control, such as a color swatch, give it a label. If it is
a backdrop, mark it `accessible={false}`.

The rule has no autofix: only you know what the button does.

## What it reports

It reports only when everything inside is known to have no words:

- layout views: `View`, `ScrollView`, `SafeAreaView`, `KeyboardAvoidingView`, `LinearGradient` and `BlurView` from React
  Native, Reanimated, Tamagui, Expo or the usual package, and fragments. One from your own files may draw text.
- `Image` and `ImageBackground` from `react-native` or `expo-image`, and `Animated.Image`, without `alt` or a label
- icons from `@expo/vector-icons`, `react-native-vector-icons`, `@react-native-vector-icons/*`,
  `lucide-react-native`, `phosphor-react-native`, `react-native-heroicons`, `react-native-feather`,
  `@tabler/icons-react-native`, `@fortawesome/react-native-fontawesome` and `expo-symbols`
- shapes from `react-native-svg` (not its `Text`, `SvgXml` or `SvgUri`), and imported `.svg` files
- any component named `Icon` or ending in `Icon`, unless it has children, is given a prop such as `label`, `title`,
  `textStyle` or `alt`, or has a name that suggests words, such as `TextWithIcon`

If one state has words and the other only an icon (`{small ? <X /> : <Text>Close</Text>}`), it is reported, because the
icon state has no name.

## What is left alone

- Anything that may hold text: `{children}`, a call, a component the rule doesn't know.
- Text shown only sometimes: `<X />{label && <Text>{label}</Text>}`.
- `accessibilityLabelledBy`, `aria-labelledby`, `accessibilityValue` and `aria-valuetext`, which may give it something
  to say.
- `accessible={false}`, and anything hidden from screen readers, by itself or by a view around it.
- Any spread, on the pressable or on what is inside it.
- Your own component that is also called `Pressable` or `Touchable*`, when it has no children or is given a prop such as
  `label`, `title` or `alt`. It may name itself. A `className` does not count.
- A pressable in a parent with `asChild` that has a label or a spread, such as `<Link asChild accessibilityLabel="Close">`.

## Options

- `components`: names of your own pressable wrappers to check as well, e.g. `['KeyCap', 'Chip']`. A wrapper with no
  children, or with a prop such as `label` or `title`, is left alone, because it may name itself.

## What it can't check

- Whether the label reads well, or is right.
- `aria-label` on a `TouchableWithoutFeedback`. The rule accepts it, but React Native (0.88) drops it there. Write
  `accessibilityLabel`.
- Text that is only a symbol, like `<Text>✕</Text>`. It counts as text.
- An icon that your own component hides inside: `<RoundButton icon="x" />`.
- A label that the component around it adds with `cloneElement`. The pressable is reported even though it has a name when
  the app runs. Turn the rule off for that line.
