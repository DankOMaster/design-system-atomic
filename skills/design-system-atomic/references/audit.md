# Audit: script, checklist, report

## Run the script
`node <skill folder>/scripts/audit.mjs`, from the project root.
- Paths: `ds.config.json` at the root, written once paths are known so every later audit uses the same ones:
  `{"tokens": [...], "ds": [...], "app": [...], "themes": [...], "ignore": [...], "icons": [16, 20]}`.
  `app` may contain `ds`: DS files are read as DS.
- Or on the command line: `--tokens <files> --ds <files or folders> --app <folders> --themes <files> --ignore <files or folders>`.
- shadcn project with neither: paths read from `components.json`.
- A path that does not exist stops the script (exit 2).
- Options: `--md` markdown report; `--icons 16,20` allowed icon sizes; `--strict` exit 1 on blocking defects (default: report only, exit 0).
- First run on a project = the starting count (`governance.md`: counts may only go down).

## What goes where in the config
- `tokens`: files where raw values are allowed (token file, Tailwind `@theme`, a library theme file).
- `themes`: alternate theme files that redefine the same tokens on purpose (`theme-green.css`, `theme-dark.css` loaded instead of or after the base).
  - Not counted as duplicates. Named themes in CSS (`[data-theme="blue"]`, `.theme-blue`) are not duplicates either.
  - The report lists base tokens a theme lacks: broken if the theme replaces the base instead of layering on it.
- `ignore`: pages that are not screens (DS docs, inspiration or mockups copied from other sites) and parts the user put out of the DS on purpose (a frozen old site).
  - They hold hundreds of raw values and drown the real count. Ask the user which ones first.

## What the script reads
- `<style>` blocks of `.vue`, `.svelte`, `.astro` = screen CSS. A class defined in several of them = a copied component, it belongs in the DS.
  - Scoped blocks with the same name but unrelated rules are not copies. DS components written as `.vue` / `.svelte` files count as DS CSS.
- Tailwind detected (`package.json`): utilities and variants are not reported, only hardcoded values (`w-[13px]`, `bg-[#fff]`, `bg-blue-500`) and classes off a closed scale (`text-lg` once `--text-*: initial`).
- App code (`.swift`, `.kt`, `.xaml`, `.dart`): raw values per family, classed by the call around them (`.padding(.horizontal, 12)` = spacing, `RoundedCornerShape(12.dp)` = radius). Rules: `apps.md` Audit.
- `.mdx` and `.md` pages (docs sites, VitePress) are read like components; their ``` blocks and inline `code` are skipped.
- "Token scales": distinct values per family inside the token files (weights, spacing, shadows…), aim beside each. OVER = too many steps even if every value is a token; fold them (`tokens.md`, closed scales). Aliases and `calc(var(…))` are not counted. Never blocks.
- "Same value under several token names": info only. Distinct roles may share a value (shadcn `--card` = `--background`); merge names that mean the same thing (`--border`, `--border-strong`).
- "Files holding many colors": usually palette data or a demo. Ask, then `ignore` it.
- "Tokens used but defined in no given file": often a theme shipped in a package (VitePress `@vue/theme`, a UI kit), or a name renamed by a major version (`--bs-body-color` → `--fg-body`).
  - In the repo: add its CSS to `tokens`; otherwise note it as outside the DS. Used once and set nowhere = dead CSS or a bug.

## Live site, no source (Webflow, Framer, a client's site before a redesign)
- `node scripts/fetch-pages.mjs <url> [--pages 4]` saves pages and the CSS they link; then `--built --app <site>/pages <site>/css` (or `"built": true` in `ds.config.json`).
- Pages are rendered with JS by default (Playwright): the audit sees what visitors see, including content drawn by scripts (SPA, Readymag, links made by JS).
- Playwright missing: before fetching, offer to install it and say why (without it, JS content is missed and scores can be wrong).
  - Cost: one browser download, about 200 MB, once. `npm i -D playwright && npx playwright install chromium`.
  - User declines: `--no-js` (raw HTML); the report header says so.
- Rules shipped in every page count once; the headline is the share of design values written through a token. DS vs screen checks need the source: shown n/a.
- Builders (Framer, Cargo, Readymag, Squarespace) size every frame in px and write inline styles: report it as how the tool works, not the team's fault.
- The builder's engine CSS (Readymag `viewer.css`) or a platform app's CSS (Shopify checkout, reviews) is not the team's: name it, or `--ignore` it to see the team's own share.
- Rendering noise is left out by the script: animation states in `style=`, CSS injected by JS libraries (Sonner, Radix, cmdk, Vaul, React Aria), the builder's editor bar, visually hidden text.
  - Tokens set only on click (theme switch) stay "to review".

## The script is a floor
- Its count says how much escapes the DS, not what blocks the next pages. Read the structure too:
  - Pieces the next pages need, stuck in one page (a card, a section, a drawing helper defined in one page's CSS or JS).
  - Markup copied by hand in every page (header, menu, footer): one change = N edits that drift.
  - Shared JS or assets in double (same script, same illustration twice), pages that skip the shared CSS or redefine it.
- These come first in the report, before the counts: they decide the order of work.

## Checklist (script + reading the code)
- Hardcoded values (px, colors, font weights, line heights) outside token files.
- Token defined more than once (different files or selectors, different values).
- Open scales: sizes, radii, shadows, breakpoints (aim for 3), z-index.
- One-off classes and `style=` in screens; a 2nd component library on top of the DS.
- The same class copied in several screens (scoped `<style>`), DS components restyled by a screen (`.page .btn`).
- Tailwind arbitrary values (`w-[13px]`), `!important`, icon sizes off the scale.
- Written rules the code contradicts, and the reverse (the script can't see these).
- Inconsistent names (`--text-3` next to `--ui-fill`, "legacy" aliases).
- Components missing states (hover, focus, disabled, loading, empty, error) or accessibility (visible focus, 4.5:1 contrast, keyboard).
- Catch-all buckets ("Patterns", "Misc") that grow by one case per screen.

## Report
- First what is done well, in 3 lines: don't break what works.
- Then structural defects (above), then the counts.
- Table: defect, evidence (`file:line` or count), severity, fix.
- Severity: **blocking** (a dev will build something other than the design), **debt** (works but will drift), **minor**.
- A project's defects go to its task notes; fixed only with a plan the user approved.
