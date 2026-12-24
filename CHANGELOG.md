# Changelog

## 0.3.1

No longer reported:

- `pressable-role`: a part of an app's own component, such as `<Row.Pressable>`, which may set the role itself.
- `pressable-role`: a pressable inside a view hidden from screen readers. The two other rules already left it alone.
- `no-nested-pressables`: an outer `Pressable` that is the app's own, which may be a plain view. Add its name to
  `components` to check it again. An outer with `asChild` is left alone too.
- `pressable-name` and `no-nested-pressables` do not look through an app's own component called `View`, `ScrollView` and
  so on, only through the ones from React Native and known packages.
- `pressable-name`: an app's own pressable with only blank text or a comment inside, which counts as no children, and an
  app's own `Pressable` made in the same file.
- `pressable-role` and `pressable-name`: a pressable on a condition inside a parent with `asChild`, such as
  `<Link asChild>{ready && <Pressable />}</Link>`.
- `TouchableNativeFeedback` and `TouchableWithoutFeedback` keep their exceptions under another name and when animated.

New reports:

- `pressable-name`: a class name (`className`) is not a name, `alt` does not name a React Native pressable or view, and
  `accessibilityLabel={false}` is no label. An animated `Image` or icon counts as a picture.
- `asChild={false}` is not `asChild`. `role` on a parent with `asChild` does not count for a `Touchable*`, which drops it.
- `components` works the same in all three rules: a name matches as it is written in the JSX or as it is exported, also
  from the app's own files and when animated. `KeyCap` matches `<UI.KeyCap>` after `import * as UI`, but `Row` no longer
  matches `<Table.Row>`, which is another component. List that one as `Table.Row`.
- `import { "Pressable" as Tap }`, with the name as a string, counts as a `Pressable`.

All three rules were run over the source of 13 open-source React Native apps in December 2026. An AI assistant read up to
25 role and 25 name reports per app, and every nested report, against the source. For this release:

| Rule | Reports | Read | Right | Wrong | Unclear |
| --- | --- | --- | --- | --- | --- |
| `pressable-role` | 1,252 | 255 | 240 | 0 | 15 |
| `pressable-name` | 287 | 160 | 147 | 1 | 12 |
| `no-nested-pressables` | 38 | 38 | 37 | 0 | 1 |

0.3.0 made 1,580 reports on the same source, and 4 of the 456 read were wrong. This release drops three of those, and with
them one that was right. It adds one, which is right. The wrong one that is left is a name report: the component around
that pressable adds the label with `cloneElement`, which the rule can't see. The other 1,124 reports were not read. "Right"
for `pressable-role` includes 17 backdrops, where `accessible={false}` is usually a better fix than a role. "Unclear" is
mostly test screens, and pressables that do nothing when pressed. The two newer rules still only warn.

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
