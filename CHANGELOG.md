# Changelog

## 0.2.0

New reports (real misses in 0.1.0, so a passing project may see new errors):

- Renamed imports: `import { Pressable as NativePressable } from 'react-native'`.
- Animated pressables made in the same file: `Animated.createAnimatedComponent(Pressable)`.
- `TouchableNativeFeedback`.
- A role with no value: `accessibilityRole=""`, `{undefined}`, `{null}` or the bare prop.
- The recommended config also covers `.js` files.

No longer reported:

- Pressables hidden from screen readers with `aria-hidden`, or with `accessibilityElementsHidden` and
  `importantForAccessibility="no-hide-descendants"` together.

Fixed:

- The recommended config turns on JSX parsing itself, so plain `.js` and `.jsx` files work without a parser
  or `parserOptions`.

## 0.1.0

First release.
