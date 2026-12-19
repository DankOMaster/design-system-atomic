---
name: design-system-atomic
description: Create, audit, extend or hand off a web project's design system so 100% of screens use it, in the project's own stack. Triggers: "design system", "DS", "tokens", "audit the DS", "add to the DS", "exception", "hand off to devs", "DESIGN.md", "hardcoded colors".
---

# Design system: everything built with it, nothing on the side

Analogy: a box of Lego. Every screen is built from the pieces in the box. Missing piece = add it to the box (with its instructions), never carve a custom piece in a corner.

## Golden rules
1. **100% DS**: every screen uses only DS tokens and components. Zero hardcoded values, zero one-off classes, zero `style=` (except computed values: bar width, position).
2. **Missing = DS first**: a need the DS lacks goes into the DS (rule + docs + at least 2 planned uses), then gets used. Never created for a single screen.
3. **Otherwise, a written exception**: Exceptions page (what, where, why, how to fold it in later). Target: 0. An unwritten exception is a defect.
4. **Single source**: each value is defined in ONE place. Two files defining the same token = defect, even if the cascade "works".
5. **The DS speaks the devs' language**: tokens and components in their stack (e.g. Tailwind `@theme` + shadcn components with variants). Translation is where exceptions are born.
6. **Checked by a machine**: `scripts/audit.mjs` (+ the project's linter). A rule only reviewed by eye ends up bypassed.

## Pick the job
| Request | Do |
|---|---|
| Create a DS | `references/detect.md` (stack, or default stack if empty), the stack's adapter in `references/stacks/`, then `references/tokens.md` and `references/components.md` |
| Build a screen | the stack's adapter + `references/recipes.md` (form, table, empty, error, loading, dashboard); then look at it at phone width (390 px): a table of more than 3 columns becomes cards |
| Audit, "is it clean?" | audit script (below) + rules vs code contradictions; report (see Report) |
| Add to the DS, new screen | `references/governance.md` |
| Hand off to devs | `references/handoff.md` |

Script: `node <this folder>/scripts/audit.mjs`, run from the project root.
- Paths: `ds.config.json` at the root (`{"tokens": [...], "ds": [...], "app": [...], "themes": [...], "ignore": [...], "icons": [16, 20]}`; `app` may contain `ds`, DS files are read as DS), or `--tokens <files> --ds <files or folders> --app <folders> --themes <files> --ignore <files or folders>`; shadcn project with neither: read from `components.json`. A path that does not exist stops the script (exit 2).
- `ignore`: pages that are not screens (DS docs, inspiration or mockup pages), and parts the user put out of the DS on purpose (a frozen old site). Ask the user which ones before leaving them out.
- `themes`: alternate theme files that redefine the same tokens on purpose (brand or color variants). Not counted as duplicates; the report lists base tokens a theme lacks (broken if the theme replaces the base instead of layering on it).
- `<style>` blocks of `.vue`, `.svelte`, `.astro` files are read as screen CSS. A class defined in several of them is a copied component: it belongs in the DS. Scoped blocks with the same name but unrelated rules are not copies. DS components written as `.vue` / `.svelte` files count as DS CSS.
- Named themes (`[data-theme="blue"]`, `.theme-blue`) are not duplicates of the base tokens.
- Tailwind is detected (`package.json`): its utilities and variants are not reported, only hardcoded values (`w-[13px]`, `bg-[#fff]`, `bg-blue-500`) and classes off a closed scale (`text-lg` once `--text-*: initial`).
- No source, only the live site (Webflow, Framer, a client's site before a redesign): `node scripts/fetch-pages.mjs <url> [--pages 4]` saves pages and the CSS they link, then `--built --app <site>/pages <site>/css` (or `"built": true` in `ds.config.json`).
  - Rules shipped in every page count once; the headline is the share of design values written through a token. DS vs screen checks need the source: shown n/a.
  - Builders (Framer, Cargo, Readymag, Squarespace) size every frame in px and write inline styles: report it as how the tool works, not as the team's fault.
  - The builder's engine CSS (Readymag `viewer.css`) or a platform app's CSS (Shopify checkout, reviews) is not the team's: name it, or `--ignore` it to see the team's own share.
  - Pages are rendered with JS by default (Playwright): the audit then sees what visitors see, including content drawn by scripts (SPA, Readymag, links made by JS).
  - Playwright missing: before fetching, offer to install it and say why. Without it, content drawn by JS is missed and the scores can be wrong. Cost: one browser download (about 200 MB), once. Command: `npm i -D playwright && npx playwright install chromium`.
  - The user declines: `--no-js` (raw HTML); the report header says pages were saved without JS.
  - Noise from rendering is left out by the audit: animation states in `style=`, CSS injected by JS libraries (Sonner, Radix, cmdk, Vaul, React Aria), the builder's editor bar, visually hidden text. Tokens set only on click (theme switch) stay "to review".
- Options: `--md` markdown report; `--icons 16,20` allowed icon sizes; `--strict` exit 1 on blocking defects (default: report only, exit 0).
- Write `ds.config.json` once paths are known, so every later audit uses the same ones.

## Before anything
- Read the project's design rules and current plan (project notes: `CLAUDE.md`, `DESIGN.md`, design docs, plan files).
- A decision the user validated is never undone silently; contradiction = flag it, the user decides.
- Read the devs' stack (`references/detect.md`): it decides the format; follow its adapter (`references/stacks/`).
- New DS: start from `starter/` (`tailwind-shadcn.css` or `tokens.css`): closed scales, role colors with contrast checked, light and dark.
- Never change the stack: work with what is there.
- Unvalidated proposal: shown as an option, never applied.

## Audit: what to look for
- Hardcoded values (px, colors, font weights, line heights) outside token files.
- Token defined more than once (different files or selectors, different values).
- Open scales: sizes, radii, shadows, breakpoints (aim for 3), z-index.
- One-off classes and `style=` in screens; a 2nd component library on top of the DS.
- The same class copied in several screens (scoped `<style>` blocks), DS components restyled by a screen (`.page .btn`).
- Tailwind arbitrary values (`w-[13px]`), `!important`, icon sizes off the scale.
- Written rules the code contradicts, and the reverse.
- Inconsistent names (`--text-3` next to `--ui-fill`, "legacy" aliases).
- Components missing states (hover, focus, disabled, loading, empty, error) or accessibility (visible focus, 4.5:1 contrast, keyboard).
- Catch-all buckets ("Patterns", "Misc") that grow by one case per screen.

## Report
- First what is done well, in 3 lines: don't break what works.
- Table: defect, evidence (`file:line` or count), severity, fix.
- Severity: **blocking** (a dev will build something other than the design), **debt** (works but will drift), **minor**.
- A project's defects go to its task notes; fixed only with a plan the user approved.

## Done when (DS "complete")
- Audit: 0 hardcoded values outside tokens, 0 duplicate tokens, 0 one-off classes not listed in Exceptions.
- Each component has its spec (`references/components.md`).
- Dev test: a fresh subagent with only the DS rebuilds an existing screen without questions or new classes.
