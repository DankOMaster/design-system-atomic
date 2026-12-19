# Adapter: existing component library (MUI, Chakra, Mantine, Ant Design, Vuetify...)

The library IS the component layer. The DS = its theme + rules on how screens use it. Never add a 2nd library or a homemade `ui/` folder that redoes its components.

## Before writing
- Read the installed version (`package.json`) and that version's theming docs: theme APIs change between majors (MUI v5/v6/v7, Chakra v2/v3). Don't write theme code from memory.

## Tokens: in the theme, once
- Theme entry points: MUI `createTheme`, Chakra `createSystem`, Mantine `createTheme`, Ant Design `ConfigProvider` `theme.token`, Vuetify `createVuetify({ theme })`.
- Map the layers: base scales → the theme's scales (typography, spacing, radius, breakpoints); role colors → the theme's semantic slots (`primary`, `error`, `success`, `text.secondary`, `background.paper`...) or semantic tokens; light/dark → the theme's color schemes.
- Turn on CSS variables output when the library has it: devs and the audit can then read them.
- Scales: set the library's own scales to the DS values (text sizes, spacing unit 4, radius); don't add a parallel set.
- Theme file = the token file in `ds.config.json`.

## Components
- Customize in the theme (default props, variants, style overrides per component), never in screens.
- New look = a variant declared in the theme (MUI `variants`, Chakra recipes, Mantine `classNames` in theme), used by name.
- Wrapper components only to fix props (e.g. `<StatusChip status="success">`), not to restyle.

## Screens
- `sx` / `style` / `css` props: layout only (margin, gap, grid, width), using theme values (`sx={{ mt: 2 }}`, `p: 'md'`). A color, font size or px in `sx` = defect.
- Audit: give the theme file as `tokens` (`"tokens": ["src/theme.ts"]`), its raw values are allowed. The audit reads every line of `sx={{ }}` and `styled(X)({ })` objects; `0px`, a `1px` border and colors built from the theme (`rgba(${theme.vars...})`) are fine. Library classes (`Mui-selected`, `chakra-*`) are not unknown. `.js` files that import React or the library are read as components.
- No `!important` against the library: change its theme.
- Recipes: `../recipes.md` (map each part to the library's component).
