# pressable-role

Every pressable says what it is to screen readers, with `accessibilityRole` (or `role`).

In the recommended config: **error**.

Without a role, VoiceOver and TalkBack read the text inside a pressable but never say "button". People using a
screen reader then have no way to know it can be tapped.

```jsx
<Pressable onPress={save}>                               // ✗
<Pressable accessibilityRole="button" onPress={save}>    // ✓
<Pressable role="button" onPress={save}>                 // ✓
<Pressable accessible={false} onPress={closeSheet}>      // ✓ a backdrop is not a control
<Pressable aria-hidden onPress={closeSheet}>             // ✓ screen readers never reach it
<Pressable {...props}>                                   // ✓ the spread may carry the role
```

## What is left alone

- `accessible={false}`: not a control, such as a backdrop that closes a sheet. Give screen reader users another way
  to do the same thing. On Android the backdrop can still take focus, because React Native keeps it clickable; add
  `focusable={false}` too.
- `aria-hidden`, or `accessibilityElementsHidden` together with `importantForAccessibility="no-hide-descendants"`.
  One of those two alone hides it on only iOS or only Android, so it is still reported. All of this also counts on a
  view around the pressable.
- Any spread (`{...props}`), because it may carry the role.
- A `Pressable` in a parent with `asChild`, which hands its props down. In expo-router, `<Link asChild>` gives it
  `role="link"`. `asChild={false}` does not count. A `Touchable*` there is still reported, unless the parent has
  `accessibilityRole` or a spread.
- A part of your own component, such as `<Row.Pressable>` with `Row` imported from your files. It may set the role
  itself. Your own component called just `Pressable` is still reported.
- `TouchableWithoutFeedback` with a role, or a spread, on the view inside it. That view is the control.

## Options

- `components`: names of your own pressable wrappers to check as well, e.g. `['KeyCap', 'Chip']`.

## What it can't check

- Whether the role is the right one (`none` passes).
- **`role` on a `Touchable*`.** The rule accepts it, but React Native (0.88) drops it there: only `Pressable` passes
  `role` on. Write `accessibilityRole` on `TouchableOpacity`, `TouchableHighlight`, `TouchableWithoutFeedback` and
  `TouchableNativeFeedback`.
