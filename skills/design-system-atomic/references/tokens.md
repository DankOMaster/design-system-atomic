# Tokens

## 3 layers, never skipped
1. **Base** (primitives): the raw palette and scales. `--blue-500`, `--space-4`. No component reads them.
2. **Role** (semantic): what it means. `--bg`, `--surface`, `--text`, `--text-muted`, `--border`, `--action`, `--danger`, `--focus`. The theme (light/dark, brand) changes HERE, only here.
3. **Component** (if reused): `--button-h`, `--row-h`. Reads roles, never bases.

Test: switching to dark or changing the brand touches only the Role layer. A `.dark .card {}` or an `oklch(...)` inside a component = defect.

## Closed scales
- Each scale is a short written list: text sizes (with line height and weight), spacing (base 4), radii, shadows, control heights, icon sizes, durations, z-index, **breakpoints (3 at most)**.
- Few spacing steps, each with a written use (`8`: inside a control, `24`: card padding). A step with no use ends up picked at random: remove it.
- Value off the scale = defect. A real need for a new value = added to the scale (governance), not a local value.
- Aim for the default scales of the devs' stack (Tailwind: `text-sm`, `p-4`, `rounded-lg`); if a default changes, change it in `@theme`, once, documented.
- Accepted computed values: width of a bar, position of a menu. They go through a variable (`style={{"--w": "40%"}}`), never a color or a text size.

## Line heights: ratios
- Unitless ratio (`1.5`), never px, rem or %: a child with another size recomputes it (MDN `line-height`, 11/08/2026: unitless is "the preferred way"). Figma 150% = `1.5`.
- Each text size carries its ratio; it falls as size grows. Starter: 12 px 1.33, 14 px 1.43, 16 px 1.5, 20 px 1.4, 24 px 1.33, H2 1.25, H1 1.15, display 1.1 (Tailwind v4.3 and Material 3 scales agree). Plus `reading` 1.6 for long articles.
- `audit.mjs` flags a line-height token with a unit.

## Fluid sizes (large steps only)
- Display, H1, H2 sizes and the section gap grow smoothly with the screen: `clamp(min rem, rem + vw, max rem)`, from a 360 px screen (min) to a 1240 px screen (max). Why: fewer rules per breakpoint, no sudden jump.
  - Formula: slope = (max − min) / 880; `vw` = slope × 100; `rem` = (min − slope × 360) / 16 (sizes in px).
  - Example 32 → 56 px: `clamp(2rem, 1.386rem + 2.727vw, 3.5rem)`.
- Body text, labels and small spacing stay fixed.
- The clamp lives in the token, never in screen CSS.
- Export that refuses `clamp()` (lint, `DESIGN.md`): write the desktop size.

## Reading width in ch
- Width of running text (article, intro, form, search) in `ch`, never in px: it follows the text size. One token (`--measure`).
- 1ch = width of the digit "0", wider than an average letter. Inter (sans serif): 56ch ≈ 75 letters per line, 68ch ≈ 90 (measured 20/12/2026 at 18 px: 73 and 87). System font on a Mac is wider per ch: 50ch ≈ 70 letters (starter value).
- Aim for 45 to 75 letters per line (WCAG 1.4.8, level AAA: 80 at most).
- Before validating: count letters per line on the page, not ch in the code.

## Single source
- One token file per layer (or just one). Never a 2nd file that redefines tokens further down the cascade (the `html:root` trick = symptom).
- Changing what a name means (`--fs-md` 16 to 14) = rename, don't reuse.
- No "legacy" aliases (`--r-xl` = `--r-lg`): migrate, then remove.

## Naming
- One scheme: `--<category>-<role>-<variant>-<state>` (e.g. `--color-text-muted`, `--color-action-hover`). No meaningless numbers (`--s2`, `--text-3`).
- Role names, not color names: `--danger`, not `--red`.
- Check collisions with the devs' stack (shadcn: `--accent` = hover gray, not the brand).

## Color
- OKLCH to compute shades; contrast checked: text 4.5:1, large text and icons 3:1 (WCAG 2.2 AA).
- Each background has its text color (`--action` / `--on-action`).
- Statuses: info, success, warning, risk (+ neutral), each with background / text / border.

## Focus
- Always visible with the keyboard (WCAG 2.4.7, level AA). The style can change (outline, ring), its visibility cannot: check it by keyboard on light and dark backgrounds.
