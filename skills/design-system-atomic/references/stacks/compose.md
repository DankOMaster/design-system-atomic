# Adapter: Jetpack Compose (Android), Android Views

Read `../apps.md` first.

## Where things live
- Tokens: ONE theme file (`ui/theme/Theme.kt`, plus `Color.kt` / `Type.kt` if the project splits them); new project: `starter/Theme.kt`.
- Components: one package (`ui/components`), one composable per file.
- Multi-module app: the theme in a `:core:designsystem` module, every feature module depends on it.

## Tokens
- Material 3 first: `MaterialTheme(colorScheme, typography, shapes)` holds colors, text and radius; Material components read them.
- What Material lacks (spacing, success color, muted text), pattern from developer.android.com "Custom design systems in Compose":
  - an `@Immutable data class` and a `staticCompositionLocalOf`, provided in the theme with `CompositionLocalProvider`;
  - read through `object AppTheme { val spacing @Composable get() = LocalSpacing.current }`;
  - one value only: an extension property on `ColorScheme` is enough.
- Light/dark: two color schemes chosen in the theme (`isSystemInDarkTheme()`); dynamic color (Android 12+) only if the brand allows it.
- Text: `Typography(...)` set once in the theme; screens use `MaterialTheme.typography.bodyLarge`. Sizes in `sp` (they scale with the user's setting), never `dp`.
- Radius: `Shapes(extraSmall … extraLarge)` set once.
- Android Views (XML): tokens in `res/values/` (`dimens.xml`, `colors.xml` with `values-night/`), styles and theme attributes (`?attr/colorPrimary`); layouts read `@dimen/space_md`, never `16dp`.

## Components
- Wrap Material components to fix the DS choices: `AppButton(variant = Primary)` calling `Button` with the DS colors. Screens call the wrapper.
- Look used twice = a composable in `ui/components`; screens never rebuild it with `Modifier.padding().background().border()`.
- `@Preview` per component, light and dark (`uiMode = UI_MODE_NIGHT_YES`).

## Screens
- `Modifier.padding(AppTheme.spacing.lg)`, `color = MaterialTheme.colorScheme.onSurface`, `style = MaterialTheme.typography.titleMedium`.
- Allowed raw values: `0.dp`, weights in `Row`/`Column`, sizes computed from constraints.

## Raw values to find
- `audit.mjs --tokens <theme folder> --app app/src` counts them per family (`apps.md` Audit). Quick check without Node:
```sh
grep -rnoE '[0-9.]+\.(dp|sp)|Color\(0x[0-9A-Fa-f]+\)|fontSize *= *[0-9]|RoundedCornerShape\([0-9]' --include='*.kt' app/src | grep -v '/theme/'
grep -rnoE '"[0-9.]+(dp|sp)"|"#[0-9A-Fa-f]{6,8}"' --include='*.xml' app/src/main/res/layout
```
- Hits in the theme files are tokens; everywhere else they count.
