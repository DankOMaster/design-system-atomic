# Adapter: Windows apps in XAML (WinUI 3, WPF, .NET MAUI)

Read `../apps.md` first.

## Where things live
- Tokens: ONE `ResourceDictionary` (`Styles/Tokens.xaml`), merged once in `App.xaml` (`<ResourceDictionary.MergedDictionaries>`).
- Components: styles and templates in `Styles/Controls.xaml` (merged after the tokens), user controls in one folder.

## Tokens
- Base and role values as resources: `<x:Double x:Key="SpaceMd">12</x:Double>`, `<Thickness x:Key="CardPadding">16</Thickness>`, `<CornerRadius x:Key="RadiusCard">8</CornerRadius>`, brushes by role (`TextMutedBrush`).
- Light/dark: `ResourceDictionary.ThemeDictionaries` with `Light`, `Dark` and `HighContrast` entries holding the same keys.
  - Screens read them with `{ThemeResource …}` so they switch live; `{StaticResource}` for values that never change with the theme.
- WinUI 3 platform values first:
  - system brushes (`TextFillColorPrimaryBrush`, `CardBackgroundFillColorDefaultBrush`…) and text styles (`BodyTextBlockStyle`, `TitleTextBlockStyle`…);
  - corners `ControlCornerRadius` (4) and `OverlayCornerRadius` (8): override them in `App.xaml` to change every control at once, never per screen.
- WPF has no Fluent defaults unless the project uses its Fluent theme (.NET 9+) or a library (ModernWpf, WPF UI): read which one before writing keys.
- MAUI: `Resources/Styles/Colors.xaml` + `Styles.xaml`, `AppThemeBinding` for light/dark.

## Components
- Look of a control = an implicit or keyed `Style` in `Controls.xaml` (`BasedOn` the platform style); variants = keyed styles (`PrimaryButtonStyle`).
- Repeated block (card, list row): a `UserControl` or a `ContentControl` with a template.

## Screens
- `Margin="{StaticResource SpaceMd}"`, `Foreground="{ThemeResource TextMutedBrush}"`, `Style="{StaticResource BodyTextBlockStyle}"`.
- Allowed raw values: `0`, `*` and `Auto` in grids.

## Raw values to find
- `audit.mjs --tokens Styles --app .` counts them per family (`apps.md` Audit). Quick check without Node:
```sh
grep -rnoE '(Margin|Padding|FontSize|CornerRadius|Spacing|Width|Height)="[0-9][0-9., ]*"|="#[0-9A-Fa-f]{6,8}"' --include='*.xaml' . | grep -v 'Styles/'
```
