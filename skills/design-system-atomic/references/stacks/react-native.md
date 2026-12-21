# Adapter: React Native (Expo or bare)

Read `../apps.md` first. Styling libraries change the format, not the rules:

| Found in `package.json` | Tokens live in |
|---|---|
| `nativewind` | `tailwind.config` / CSS `@theme`: follow `tailwind-shadcn.md` for tokens (no shadcn) |
| `tamagui`, `@shopify/restyle`, `react-native-unistyles`, `react-native-paper` | the library's theme (`createTamagui`, `createTheme`, `UnistylesRegistry`, Paper `MD3Theme`): follow `component-library.md` |
| only `StyleSheet` | `src/theme/tokens.ts` (below) |

## Plain StyleSheet
- `tokens.ts`: `export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const`, `radius`, `fontSize` (with `lineHeight` per size), and two role palettes `light` / `dark` with the same keys.
- Current palette from `useColorScheme()` through one hook (`useTheme()`); screens never call `useColorScheme` to pick colors.
- Components in `src/ui/`, one per file, variants as a prop (`<Button variant="primary">`).
- Screens: `StyleSheet.create({ card: { padding: space.lg, borderRadius: radius.md } })`; colors from `useTheme()`.
- Text follows the user's font size by default (`allowFontScaling`): never turn it off to fix a layout.

## Raw values to find (until the audit reads React Native styles)
```sh
grep -rnoE '(padding|margin|gap|fontSize|borderRadius|width|height)[A-Za-z]*: *[0-9]+|#[0-9A-Fa-f]{3,8}\b|rgba?\(' src --include='*.tsx' --include='*.ts' | grep -v 'src/theme/'
```
