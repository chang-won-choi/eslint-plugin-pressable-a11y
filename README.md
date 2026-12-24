# eslint-plugin-pressable-a11y

ESLint rules for React Native that find pressables a screen reader user can't understand or reach. They check
`Pressable`, `TouchableOpacity`, `TouchableHighlight`, `TouchableWithoutFeedback` and `TouchableNativeFeedback`.

| Rule | What it asks | Recommended |
| --- | --- | --- |
| [`pressable-role`](docs/rules/pressable-role.md) | Every pressable has `accessibilityRole` (or `role` on `Pressable`), so it is announced as a button, link or tab. | error |
| [`pressable-name`](docs/rules/pressable-name.md) | A pressable with only an icon or image has `accessibilityLabel` (or `aria-label`). | warn |
| [`no-nested-pressables`](docs/rules/no-nested-pressables.md) | No pressable inside another one, where VoiceOver can't reach it. | warn |

```jsx
<Pressable onPress={save}><Text>Save</Text></Pressable>              // ✗ pressable-role
<Pressable role="button" onPress={close}><CloseIcon /></Pressable>   // ✗ pressable-name

<Pressable role="button" onPress={openCard}>
  <Text>Sunset walk</Text>
  <Pressable role="button" onPress={like}><Text>Like</Text></Pressable>   // ✗ no-nested-pressables
</Pressable>
```

When a rule can't tell, it says nothing: a spread, `{children}`, or a component it doesn't know is left alone.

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
  pressableA11y.configs.recommended, // all three rules, on .js, .jsx and .tsx
];
```

- **`.js` and `.jsx`** work as they are: the recommended config turns on JSX parsing.
- **`.tsx`** needs a TypeScript parser set in another entry, for example by `typescript-eslint`.

Or set the rules yourself. ESLint does not read JSX until you ask for it, so files without a TypeScript or Babel
parser need `parserOptions.ecmaFeatures.jsx`, or you get `Parsing error: Unexpected token <`:

```js
const pressableA11y = require('eslint-plugin-pressable-a11y');

module.exports = [
  {
    files: ['src/**/*.jsx'],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { 'pressable-a11y': pressableA11y },
    rules: {
      'pressable-a11y/pressable-role': ['error', { components: ['KeyCap'] }],
      'pressable-a11y/pressable-name': 'error',
      'pressable-a11y/no-nested-pressables': 'error',
    },
  },
];
```

### Options

All three rules take the same option:

- `components`: names of your own pressable wrappers to check as well, e.g. `['KeyCap', 'Chip']`.

### What counts as a pressable

- The five React Native components above, also as members (`<RN.Pressable>`) and under another name
  (`import { Pressable as NativePressable }`).
- Animated versions made in the same file: `const Fade = Animated.createAnimatedComponent(Pressable)`.
- Anything in `components`, in all the same forms: `KeyCap` also covers `<UI.KeyCap>` after `import * as UI`, and
  `import { KeyCap as Cap }`. A part of another component needs its full name, such as `Table.Row`.

An animated or styled pressable imported from another file is not recognised. Add its name to `components`.

`RectButton`, `BorderlessButton` and `BaseButton` from `react-native-gesture-handler` are left out on purpose:
[their docs](https://docs.swmansion.com/react-native-gesture-handler/docs/2.x/components/buttons) put the role on a
`View` inside the button, not on the button.

## What it can't check

A static rule sees whether a role or a name is there, not whether it is right. It can't tell whether:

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

## License

MIT, see [LICENSE](LICENSE).
