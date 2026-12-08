# @studio/rn-a11y

One ESLint 9 rule for the studio's React Native apps: every `Pressable`, `TouchableOpacity`, `TouchableHighlight` and `TouchableWithoutFeedback` needs an `accessibilityRole` (or `role`). Without one, VoiceOver and TalkBack read the text inside but never say "button", so people don't know it can be tapped.

- A backdrop that only closes a sheet is not a control: mark it `accessible={false}`.
- A spread (`{...props}`) may carry the role, so it is left alone.
- An app's own pressable wrappers can be added: `['error', { components: ['KeyCap'] }]`.

A static check can't tell whether a chip reports `selected` or a long action reports `busy`. Cover those with `getByRole(..., { selected, busy })` tests, then listen on a real phone.

## Use it in an app

1. Opt in in the app's `package.json`: `"studio": { "packages": ["rn-a11y"] }`, then `npm run studio:sync`.
2. Load it in `eslint.config.js`:

```js
const pressableRole = require('./src/vendor/studio/rn-a11y/pressable-role.cjs');

module.exports = defineConfig([
  expoConfig,
  {
    files: ['src/**/*.tsx'],
    plugins: { studio: { rules: { 'pressable-role': pressableRole } } },
    rules: { 'studio/pressable-role': 'error' },
  },
]);
```

## Use it as a plugin (outside the studio)

`index.cjs` is an ordinary ESLint 9 plugin with a recommended flat config, so the package can stand on its own if it is ever released:

```js
const rnA11y = require('@studio/rn-a11y');

module.exports = [
  rnA11y.configs.recommended, // rn-a11y/pressable-role: 'error' on .jsx and .tsx
];
```

TypeScript files still need the app's own TypeScript parser in an earlier config entry.

## Develop

```bash
npm install
npm test          # RuleTester cases + the sync-into round trip
npm run coverage
```
