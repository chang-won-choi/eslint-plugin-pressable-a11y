# eslint-plugin-pressable-a11y

An ESLint 9 rule for React Native: every `Pressable`, `TouchableOpacity`, `TouchableHighlight`,
`TouchableWithoutFeedback` and `TouchableNativeFeedback` must say what it is to screen readers with
`accessibilityRole` (or `role`).

Without a role, VoiceOver and TalkBack read the text inside a pressable but never say "button". People
using a screen reader then have no way to know it can be tapped.

```jsx
<Pressable onPress={save}>                               // ✗ pressable-a11y/pressable-role
<Pressable accessibilityRole="button" onPress={save}>    // ✓
<Pressable role="button" onPress={save}>                 // ✓
<Pressable accessible={false} onPress={closeSheet}>      // ✓ a backdrop is not a control
<Pressable {...props}>                                   // ✓ the spread may carry the role
```

## Install

```bash
npm install --save-dev eslint-plugin-pressable-a11y
```

ESLint 9 with flat config is required.

## Use

```js
// eslint.config.js
const pressableA11y = require('eslint-plugin-pressable-a11y');

module.exports = [
  // ...your other config (TypeScript files need your TypeScript parser in an earlier entry)
  pressableA11y.configs.recommended, // pressable-a11y/pressable-role: 'error' on .jsx and .tsx
];
```

Or wire the rule yourself:

```js
const pressableA11y = require('eslint-plugin-pressable-a11y');

module.exports = [
  {
    files: ['src/**/*.tsx'],
    plugins: { 'pressable-a11y': pressableA11y },
    rules: { 'pressable-a11y/pressable-role': ['error', { components: ['KeyCap'] }] },
  },
];
```

### Options

- `components`: names of your own pressable wrappers to check as well, e.g. `['KeyCap', 'Chip']`. Member
  names work too: `<RN.Pressable>` counts as a `Pressable`.

## What it can't check

A static rule sees whether a role is there, not whether the rest is right. It can't tell whether:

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
