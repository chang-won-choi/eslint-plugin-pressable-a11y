# Changelog

## 0.3.1

No longer reported:

- `pressable-role`: a part of an app's own component, such as `<Row.Pressable>`, which may set the role itself.
- `no-nested-pressables`: an outer `Pressable` imported from the app's own files, which may be a plain view. Add its name
  to `components` to check it again.

Both were found by running all three rules over the source of 13 open-source React Native apps in December 2026 and
reading up to 25 reports per rule and app by hand:

| Rule | Reports | Read | Right | Wrong | Unclear |
| --- | --- | --- | --- | --- | --- |
| `pressable-role` | 1,209 | 256 | 240 | 1 | 15 |
| `pressable-name` | 283 | 156 | 144 | 0 | 12 |
| `no-nested-pressables` | 41 | 41 | 38 | 2 | 1 |

The three wrong ones are what this release fixes. "Unclear" is mostly test screens, and pressables that do nothing when
pressed. The two newer rules still only warn.

## 0.3.0

Two new rules. The recommended config turns both on as **warnings**, so an update does not fail a passing project
unless it runs ESLint with `--max-warnings`. To leave them out, set them to `'off'` after the recommended config.

- [`pressable-name`](docs/rules/pressable-name.md): a pressable that holds only an icon or image, or nothing, needs
  `accessibilityLabel` (or `aria-label`).
- [`no-nested-pressables`](docs/rules/no-nested-pressables.md): a pressable inside another pressable, or inside a view
  marked `accessible`, can't be reached with VoiceOver.

Before release, the two new rules were run over nine React Native apps, including their earlier revisions. They reported 13 different
pressables. Each report was read by hand, and none was a false alarm. That is a small sample, which is why they only
warn for now.

`pressable-role` no longer reports:

- A `Pressable` in a parent with `asChild`, such as expo-router's `<Link asChild>`, which gives it `role="link"`.
- A `TouchableWithoutFeedback` whose child view has the role.

## 0.2.0

New reports (real misses in 0.1.0, so a passing project may see new errors):

- Renamed imports: `import { Pressable as NativePressable } from 'react-native'`.
- Animated pressables made in the same file: `Animated.createAnimatedComponent(Pressable)`.
- The recommended config also covers `.js` files.

No longer reported:

- Pressables hidden from screen readers with `aria-hidden`, or with `accessibilityElementsHidden` and
  `importantForAccessibility="no-hide-descendants"` together.

Fixed:

- The recommended config turns on JSX parsing itself, so plain `.js` and `.jsx` files work without a parser
  or `parserOptions`.

## 0.1.0

First release.
