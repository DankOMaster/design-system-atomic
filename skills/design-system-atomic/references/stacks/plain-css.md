# Adapter: plain CSS, CSS Modules, Sass, CSS-in-JS

## Where things live
- Tokens: ONE file (`tokens.css`), imported once at the app root. New project: `starter/tokens.css`.
- Sass: the token file stays CSS custom properties (they switch with the theme at runtime); Sass variables only for build-time things (breakpoints in `@media`).
- DS components: one folder (`src/ds/` or `src/components/ui/`), one component per file with its styles (`Button.tsx` + `Button.module.css`).
- Audit: `ds.config.json` with `"tokens": ["src/tokens.css"], "ds": ["src/ds"], "app": ["src"]`.
- Audit of a Sass project: `.scss` is read (nesting, `//`, `@include media-breakpoint-up(md)` counted as a breakpoint). Top-level `$vars` count as tokens: in a screen partial they are "tokens defined outside token files"; in a DS file they are the component's own settings.
- Tokens built by Sass loops (`@each` → `--gray-900`) can't be read without building: give the built CSS (`dist/*.css`) as `tokens`, or as `tokens` and `ds` for a library used as is. Its own rules are then not audited.

## Tokens
- Base, role, component layers (`tokens.md`). Components read `var(--color-*)`, `var(--space-*)`, `var(--font-size-*)`; never a raw value.
- Dark theme: same role names redefined under `prefers-color-scheme: dark` and `[data-theme="dark"]` (the starter does both; keep them identical).
- Breakpoints: custom properties don't work in `@media`; write the 3 widths as written in the token file comment, nowhere else. Sass: `$bp-sm/md/lg` in one partial.
- CSS-in-JS (styled-components, Emotion): the theme object reads the CSS variables (`color: var(--color-text)`), so the light/dark switch stays in CSS.

## Components
- Class names: `.button`, `.button--primary`, `.button--sm` (or module classes `styles.primary`). Variant = modifier class, never a new component.
- States in the component file: `:hover`, `:focus-visible`, `:disabled`, `[aria-busy="true"]`, `[aria-invalid="true"]`.
- Screens never style a DS component from outside (`.page .button {}` = defect); need a look = variant in the DS.
- Static HTML: `<style>` blocks in pages are read as screen CSS; a page only sees the DS files it links (`<link href>`, build hashes like `site-3f2a9c.css` matched to `site.css`). A standalone page (internal tool, email preview) that links no DS file is not restyling the DS, but its palette and pasted blocks still count.
- Scoped styles (Astro, Vue, Svelte `<style>`): fine for what only that screen has. A block pasted into several screens (breadcrumb, section, FAQ, CTA) is a DS component in disguise: the copies drift apart one fix at a time. Make it a component (`Breadcrumb.astro`) or a class in the DS CSS, then delete the copies.
- Restyled DS component: only a class the DS defines on its own (`.btn {}`) counts; a scoped DS component cannot be restyled from outside, and a DS rule written only in context (`.hero .title`) is not a component.

## Screens
- Layout classes only (one small `layout.css`: stack, row, grid, page) reading `--space-*`.
- `style=` only for computed values through a variable: `style={{ "--progress": "40%" }}`.
- Recipes: `../recipes.md`.
