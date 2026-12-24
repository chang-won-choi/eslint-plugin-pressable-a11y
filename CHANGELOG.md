# Changelog

## 0.3.1

No longer reported:

- `pressable-role`: a part of an app's own component, such as `<Row.Pressable>` (and an animated version of it), which
  may set the role itself.
- `no-nested-pressables`: an outer `Pressable` imported from the app's own files (including through a renamed import or
  `createAnimatedComponent`), which may be a plain view. Add its name to `components` to check it again.
- `no-nested-pressables`: `TouchableNativeFeedback` exemptions now hold through renamed imports and
  `createAnimatedComponent`.
- `pressable-name` and `no-nested-pressables`: an app's own component called `View` (not imported from `react-native`)
  is no longer treated as a React Native layout box.
- `pressable-name`: blank text and comments inside an app's own pressable wrapper no longer count as children.
- All three rules: a renamed import alias only matches that import (not unrelated `<Foo.Alias>` members, nor a
  non-pressable imported as `Pressable`).

Fixed:

- `pressable-name`: styling props such as `className`, `textStyle` and `labelStyle` no longer count as words that name
  a control; `alt` names only `Image` and `ImageBackground`, not `Pressable` or `View`; `false` and empty template
  literals no longer count as labels.
- `pressable-role` and `pressable-name`: `asChild={false}` no longer counts as `asChild`.
- `pressable-role`: `role` on an `asChild` parent no longer counts for `Touchable*` (which drops `role`), and
  `Touchable*` / `TouchableWithoutFeedback` checks use the imported name (and follow `createAnimatedComponent`).
- All three rules: `components` now matches dotted names (`UI.KeyCap`), renamed imports, `createAnimatedComponent`, and
  components from app files consistently, and ES2022 string export names (`import { "Pressable" as Tap }`) are resolved.

The first two were found by running all three rules of 0.3.0 over the source of 13 open-source React Native apps in December 2026.
An AI assistant read up to 25 role and 25 name reports per app, and every nested report, against the source:

| Rule | Reports | Read | Right | Wrong | Unclear |
| --- | --- | --- | --- | --- | --- |
| `pressable-role` | 1,253 | 256 | 240 | 1 | 15 |
| `pressable-name` | 286 | 159 | 146 | 1 | 12 |
| `no-nested-pressables` | 41 | 41 | 38 | 2 | 1 |

This release fixes the wrong role report and the two wrong nested ones. The wrong name report is still there: the component
around that pressable adds the label with `cloneElement`, which the rule can't see. "Right" for `pressable-role` includes 17
backdrops, where `accessible={false}` is usually a better fix than a role. "Unclear" is mostly test screens, and pressables
that do nothing when pressed. The two newer rules still only warn.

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
