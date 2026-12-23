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
  to do the same thing.
- `aria-hidden`, or `accessibilityElementsHidden` together with `importantForAccessibility="no-hide-descendants"`.
  One of those two alone hides it on only iOS or only Android, so it is still reported.
- Any spread (`{...props}`), because it may carry the role.

## Options

- `components`: names of your own pressable wrappers to check as well, e.g. `['KeyCap', 'Chip']`.

## What it can't check

Whether the role is the right one (`none` passes).
