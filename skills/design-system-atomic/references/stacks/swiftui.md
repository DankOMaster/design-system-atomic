# Adapter: SwiftUI (macOS, iOS, iPadOS), AppKit, UIKit

Read `../apps.md` first.

## Where things live
- Tokens: ONE Swift file (`DS.swift` or `Theme.swift`) in the app or a shared package; new project: `starter/DS.swift`.
- Components: one folder (`DesignSystem/`), one component per file: `ButtonStyle`, `ViewModifier`, small `View`s.
- Several targets (app, widget, extension): the token file in a shared package or target, never copied.

## Tokens
- Spacing, radius, sizes: `enum DS { enum Space { static let md: CGFloat = 12 } }`. Caseless enums: no instance, just names.
- Text: map roles to Apple text styles (`Font.body`, `.headline`, `.caption`). A custom size: `Font.system(size: 15, weight: .semibold)` in the token file only; on iOS use `relativeTo:` (custom fonts) or `@ScaledMetric` so it follows Dynamic Type.
- Colors: role names as `static let` on `Color` (`Color.dsTextMuted`), light/dark resolved by the system:
  - asset catalog colors with Any/Dark appearances, or
  - a dynamic `NSColor(name:dynamicProvider:)` / `UIColor { traits in }` (the starter does this).
  - Never `colorScheme == .dark ? a : b` in a screen.
- Accent: `Color.accentColor` follows the user's macOS accent; a brand accent goes in the asset catalog `AccentColor`.
- Several palettes the user can pick: one struct per palette with the same role names, the current one passed through `@Environment`. Screens read roles, never a palette.
- Motion: named `Animation` values (`DS.Motion.fast`); one curve per kind of movement.

## Components
- Buttons: a `ButtonStyle` with a `Variant` enum, exposed as `.buttonStyle(.dsPrimary)`. Hover on macOS: `@State` + `.onHover` inside the style.
- Repeated look (card, row, panel): a `ViewModifier` (`.dsCard()`) or a small container view. Screens never stack `.padding().background().overlay()` to rebuild it.
- System controls (`Toggle`, `Picker`, `Menu`, `TextField`): keep them, style through their style protocols (`.toggleStyle`, `.textFieldStyle`) in the DS folder.
- AppKit / UIKit code: same token file; `NSColor`/`UIColor` roles exposed next to the SwiftUI ones, never redefined.

## Recipes (`../recipes.md` translated)
- Settings or form: a title, then `DSCard`s holding `DSRow`s (label, help, control on the right); rows split by space, no divider.
- Button row: `HStack { Spacer(); Button("Cancel").buttonStyle(.dsSecondary); Button("Save").buttonStyle(.dsPrimary) }`, primary last (right), `.keyboardShortcut(.defaultAction)` on it.
- Empty state: `ContentUnavailableView` (macOS 14, iOS 17) with an SF Symbol and one primary action; older targets: a `VStack` with the same parts.
- Icons: SF Symbols sized by the text style next to them (`.font(DS.Text.body)`) or `.imageScale`; a fixed size only through `DS.Size.icon*`.
- Window: a `minWidth`/`minHeight` on the root view from `DS.Size`; page content keeps a max width so a wide window doesn't stretch rows.

## Screens
- Only `DS.*` and role colors: `.padding(DS.Space.lg)`, `.font(DS.Text.body)`, `.foregroundStyle(Color.dsTextMuted)`.
- Allowed raw values: `0`, layout math (`geometry.size.width * 0.4`), a frame computed from content.
- `#Preview` per component, light and dark: it is the live doc and the screenshot source.

## Raw values to find
- `audit.mjs --tokens DS.swift --app <sources>` (`audit.md`, `apps.md` Audit). Quick check without Node:
```sh
grep -rnoE --include='*.swift' '\.font\(\.system\(size: *[0-9.]+|cornerRadius: *[0-9.]+|\.padding\([^D)]*[0-9]|spacing: *[0-9.]+|Color\((red|white|hue)|Color\(#|NSColor\(|UIColor\((red|white)|\.opacity\([^D)]*[0-9]|\.(white|black)\b' . | grep -v 'DS.swift:'
```
- Run it from the app's source folder; replace `DS.swift` by the token file's name.
- Count per family (font sizes, radii, paddings, colors, opacities): the baseline. Many distinct values in one family (12, 12.5, 13, 13.5) = drift to fold.
