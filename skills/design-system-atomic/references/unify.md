# Unify an existing site

Analogy: tidy the garage with the tools already in it. Sort what is there, keep the good ones, give each a place; don't buy a new set.

App (Mac, iOS, Android, Windows): same steps, screens instead of URLs (`apps.md`, Screenshots).

When: the site or app is already built and drifts (3 card styles, 2 grays, 6 breakpoints) and the user wants it consistent: "unify", "clean up the design", "put my site on a DS", "make it consistent".

## Promise
- Visitors see no change during the work, except the changes the user approved in writing (step 3).
- Old CSS and DS live side by side until the last batch. Never a big-bang rewrite.

## 1. Starting point
- Stack: `detect.md`. Audit: `audit.md` on the whole code (shared CSS reaches every page); save its counts in the project plan (the baseline, they may only go down). No DS yet: `"ds": []` in `ds.config.json`.
- Serve the site locally and use the URL the server prints (a busy port moves it silently). Add `snaps/` and `harvest/` to `.gitignore`: screenshots weigh tens of MB.
  - A preview server that refuses to start because another one runs (Astro lock): pick a free port and its own-instance flag (`astro preview --port 4393 --ignore-lock`); never stop a server you did not start.
- Pages: one per template (home, list, detail, article, form, legal, 404). A 200-page site has 6 to 10 templates; this list is used for every screenshot and the harvest.
  - `<skill folder>` = the folder holding this skill's `SKILL.md`. Write the URLs as separate arguments, never one quoted string (zsh does not split it: the scripts get one URL and stop on HTTP 404).
- Find what moves on its own (carousel, random order, date, ad): `node <skill folder>/scripts/snap.mjs <urls> --out snaps/try-1`, then the same with `--out snaps/try-2 --against snaps/try-1`. Red areas = moving content: find the element under the red in `*.diff.png` (slider, `data-random…`), add `--hide "<selector>"`, run a fresh pair (`try-3`, then `try-4 --against try-3`) until it says "No change".
- `try-*` folders are only for this: move them to the trash once stable.
- Then the reference, with those `--hide`: `snap.mjs <urls> --hide ... --out snaps/before` (1440 and 390 px). Keep the same `--hide` for every later run.
- A page cut at `--max-height` (warning in the report) is not compared below the cut: raise it.

## 2. Harvest what the site already uses
- `node <skill folder>/scripts/extract.mjs <template urls> --out harvest`: values as drawn on all those pages, counted together, close colors merged. Moving content found above is counted too: the counts are a guide, the code decides.
- The audit gives where each raw value sits in the code (`file:line`).
- **Tokens are not a DS.** A site can write everything through variables and still hold 5 weights, 17 spacing steps and 8 shadows. Read the audit section "Token scales": each family marked OVER is drift to fold, even with 0 hardcoded values. "Same value under several token names": merge names that mean the same thing.
- Go through every family, from the audit and the harvest together: colors, font families, weights, text sizes (with line height), letter spacing, spacing, radii, shadows, borders, widths, opacities, durations and easings, z-index, breakpoints, icon and logo sizes, link style (underline, weight, hover).
- Group into closed scales (`tokens.md`):
  - near colors become one (`#767676` and `#727272`: one muted text);
  - spacing off the 4 grid goes to the nearest step (6 and 9 → 8, 28 → 24 or 32);
  - radii, shadows, widths, opacities, breakpoints: keep the frequent ones, fold the rare ones in;
  - text sizes: one step per real use, each with its line height.
- Name by role (`--color-text-muted`), never by value.

## 3. Three lists, approved before any code
In the project plan file, source of truth for every batch:
- **Values**: old value (count, where) → token.
- **Pieces**: today's classes and components → DS component and variant. Example: `tool-card`, `blog-card`, `pick-card` → `.card` + `--media`. Same rules as `governance.md`: generalize, 2 uses.
  - For each family, write how today's versions differ (3 shadows, 3 paddings, 3 title styles, 2 hovers): one base for all, a variant only for a difference used twice. Each difference dropped is a visible change.
- **Visible changes**: every change a visitor would notice, in plain words ("small labels 11 → 12 px", "links no longer underlined at rest").
  - Format: one numbered line each (`C1`, `C2`…), so the user answers "OK except C4". Tiny shifts of the same kind (1 to 2 px off the grid) go in one line.
  - The user approves or refuses line by line. Refused = the old look stays, as a variant (2 uses) or an exception.

## 4. Build the DS next to the old CSS
- Tokens and components in the stack (`stacks/`). Old CSS untouched.
- The old CSS must win until a page is migrated:
  - Plain CSS: put the DS in a cascade layer (`@layer ds { ... }`). Unlayered CSS beats any layer, so pages not migrated yet don't move.
  - Same trap the other way: a DS class or token with the same name as an old one (`.card`, `--shadow-md`) is silently beaten or overwritten by the old CSS. New names only until step 6.
  - Renaming a class: grep scripts and selectors for the old name first (`querySelector`, `classList`, `:not(.x)`); they break silently.
  - An old unlayered rule that still beats a migrated piece: delete it in the same batch, or a commented bridge.
- Borders and lines: a `--hairline` (1px) token, so they are not hardcoded again.
- Pending changes: every DS token whose approved value differs from today starts at today's value, commented `pending C4: 20px`. The DS first reproduces the site exactly; approved changes come after (step 5).
  - Tailwind or a component library: nothing to do, a page changes only when its markup does.
- Doc page (`docs.md`); check each piece on it at 390 px before migrating pages.
- `snap.mjs --out snaps/ds-loaded --against snaps/before`: must say "No change" (DS loaded, nothing migrated yet).

## 5. Migrate in batches
- Order: shared pieces first (header, footer, buttons, cards: one change fixes every page), then templates by group, last the lock (step 6).
- One batch = one family of pieces or one group of templates; one batch at a time, shipped and checked before the next.
- Why two passes: a change of height (padding, line height) shifts everything below it. `snap.mjs` matches shifted rows, so only changed bands are red ("rest same, shifted"); but with many changes in one run, an unapproved one hides among the approved ones.
- In each batch, pass 1, move without changing:
  - replace classes and values following the lists, tokens still at today's values; remove page styles that became useless;
  - audit: counts go down, never up;
  - `snap.mjs --out snaps/batch-N --against snaps/before` must say "No change". Any red = regression (a lost shadow, a merged letter spacing): fix it, never wave it through;
  - by hand (screenshots don't see states): hover, keyboard focus, open menus and drawers. Not optional: write in the batch commit what was checked.
- Pass 2, once pages are moved: apply approved changes one line at a time (mostly one token value, `pending` comment removed).
  - Each run against the previous run, not against `before`: `snap.mjs --out snaps/C4 --against snaps/C3`. Red must sit only where that line acts: read the "changed rows" bands, each must match a place that line touches.
  - Unplanned red = a change nobody approved: undo it, or add it to the list and ask.
- Shared pieces also change pages outside the current batch: name those pages in the visible-changes list.
- Temporary bridge (a width kept for pages not migrated yet): comment `bridge: remove at batch N`, listed in the plan.
- A need the DS lacks: `governance.md` (search, generalize, add, else exception).

## 6. Last batch: the lock
- Old CSS files removed (with the user's OK), bridges and the `ds` layer removed.
- Audit `--strict` at 0 (or only written exceptions), wired into the build or CI (`handoff.md`).
- Last `snap.mjs --out snaps/final --against snaps/before`: only the approved changes are red.

## Traps
- Line heights per size and padding snapped to the grid change many heights: the largest source of red. Apply them in pass 2, each alone.
- A container rule beats a DS component (`.prose a` beats `.button`): keep components out of such containers, or lower the container rule with `:where()`.
- A custom property set on a parent flows into the same component nested inside (`--stack-gap` reaches nested `.stack`): set it on the element itself, or use a separate class.
- A change of height high on the page paints everything below it red: read the first changed row in the table, fix that one first, re-run.
- Comparing element lists instead of pixels breaks as soon as the number of elements changes: pixels are the check, the element list only helps to find a cause.

## Done when
- Audit at 0 outside written exceptions, lock in the build.
- Last diff shows only approved changes, at 1440 and 390 px.
- Doc page seen in a real browser, link given (golden rule 6).
