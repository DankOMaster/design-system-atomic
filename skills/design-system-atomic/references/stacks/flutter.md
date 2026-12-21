# Adapter: Flutter (iOS, Android, desktop, web)

Read `../apps.md` first.

## Where things live
- Tokens: one folder `lib/theme/` (`tokens.dart` for scales, `app_theme.dart` for `ThemeData` light and dark). Nothing else defines a color or size.
- Components: `lib/ui/` (or a `design_system` package in a monorepo), one widget per file.

## Tokens
- `ThemeData` first: `colorScheme` (from `ColorScheme.fromSeed` or written by role), `textTheme`, component themes (`filledButtonTheme`, `cardTheme`, `inputDecorationTheme`). Material widgets read them.
- What `ThemeData` lacks (spacing, success, muted text): a `ThemeExtension` subclass with its fields, `copyWith` and `lerp` (api.flutter.dev `ThemeExtension`), added in `ThemeData(extensions: [...])`, read with `Theme.of(context).extension<AppSpacing>()!`. Light and dark: two instances.
- Scales that never change with the theme (spacing steps): `abstract final class Space { static const md = 12.0; }` is enough.
- Cupertino look on iOS: `CupertinoThemeData` reads the same role colors; never two palettes.

## Components
- Wrap Material or Cupertino widgets to fix DS choices (`AppButton.primary(...)`); screens call the wrapper.
- Look used twice = a widget in `lib/ui/`; screens never rebuild it with `Container(padding:, decoration: BoxDecoration(...))`.

## Screens
- `EdgeInsets.all(Space.lg)`, `Theme.of(context).colorScheme.onSurface`, `Theme.of(context).textTheme.bodyLarge`.
- Allowed raw values: `0`, flex factors, sizes computed from `LayoutBuilder`.

## Raw values to find
- `audit.mjs --tokens lib/theme --app lib` counts them per family (`apps.md` Audit). Quick check without Node:
```sh
grep -rnoE 'Color\(0x[0-9A-Fa-f]+\)|Colors\.[a-z]+[A-Za-z0-9]*|fontSize: *[0-9.]+|EdgeInsets\.[a-zA-Z]+\([^)]*[0-9]|BorderRadius\.circular\([0-9.]+\)|SizedBox\((height|width): *[0-9.]+' lib --include='*.dart' | grep -v 'lib/theme/'
```
