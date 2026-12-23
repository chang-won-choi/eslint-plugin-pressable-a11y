# eslint-plugin-pressable-a11y

An ESLint rule for React Native: every `Pressable`, `TouchableOpacity`, `TouchableHighlight`,
`TouchableWithoutFeedback` and `TouchableNativeFeedback` must say what it is to screen readers with
`accessibilityRole` (or `role`).

Without a role, VoiceOver and TalkBack read the text inside a pressable but never say "button". People
using a screen reader then have no way to know it can be tapped.

```jsx
<Pressable onPress={save}>                               // ✗ pressable-a11y/pressable-role
<Pressable accessibilityRole="button" onPress={save}>    // ✓
<Pressable role="button" onPress={save}>                 // ✓
<Pressable accessible={false} onPress={closeSheet}>      // ✓ a backdrop is not a control
<Pressable aria-hidden onPress={closeSheet}>             // ✓ screen readers never reach it
<Pressable {...props}>                                   // ✓ the spread may carry the role
```

## Install

```bash
npm install --save-dev eslint-plugin-pressable-a11y
```

ESLint 9 or 10 with flat config is required.

## Use

```js
// eslint.config.js
const pressableA11y = require('eslint-plugin-pressable-a11y');

module.exports = [
  // ...your other config
  pressableA11y.configs.recommended, // pressable-a11y/pressable-role: 'error' on .js, .jsx and .tsx
];
```

- **`.js` and `.jsx`** work as they are: the recommended config turns on JSX parsing.
- **`.tsx`** needs a TypeScript parser set in another entry, for example by `typescript-eslint`.

Or wire the rule yourself. ESLint does not read JSX until you ask for it, so files without a TypeScript or Babel
parser need `parserOptions.ecmaFeatures.jsx`, or you get `Parsing error: Unexpected token <`:

```js
const pressableA11y = require('eslint-plugin-pressable-a11y');

module.exports = [
  {
    files: ['src/**/*.jsx'],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { 'pressable-a11y': pressableA11y },
    rules: { 'pressable-a11y/pressable-role': ['error', { components: ['KeyCap'] }] },
  },
];
```

### Options

- `components`: names of your own pressable wrappers to check as well, e.g. `['KeyCap', 'Chip']`.

### What counts as a pressable

- The five React Native components above, also as members (`<RN.Pressable>`) and under another name
  (`import { Pressable as NativePressable }`).
- Animated versions made in the same file: `const Fade = Animated.createAnimatedComponent(Pressable)`.
- Anything in `components`, in all the same forms.

An animated or styled pressable imported from another file is not recognised. Add its name to `components`.

`RectButton`, `BorderlessButton` and `BaseButton` from `react-native-gesture-handler` are left out on purpose:
[their docs](https://docs.swmansion.com/react-native-gesture-handler/docs/2.x/components/buttons) put the role on a
`View` inside the button, not on the button.

### What is left alone

- `accessible={false}`: not a control, such as a backdrop that closes a sheet. Give screen reader users another way
  to do the same thing.
- `aria-hidden`, or `accessibilityElementsHidden` together with `importantForAccessibility="no-hide-descendants"`.
  One of those two alone hides it on only iOS or only Android, so it is still reported.
- Any spread (`{...props}`), because it may carry the role.

## What it can't check

A static rule sees whether a role is there, not whether the rest is right. It can't tell whether:

- the role is the right one (`none` passes),
- a chip reports `selected`,
- a long action reports `busy`,
- the label reads well aloud.

Cover those with tests that query the way a screen reader does, for example React Native Testing
Library's `getByRole('button', { name, selected, busy })`. Then listen on a real phone.

## Develop

```bash
npm install
npm test
npm run coverage
```

Inside the studio monorepo this package also lives at `packages/rn-a11y`, and `scripts/sync-into.mjs` vendors
the rule file into apps that ask for it. That round-trip test is skipped when the script isn't present.

## License

MIT, see [LICENSE](LICENSE).
