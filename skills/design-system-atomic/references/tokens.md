# Tokens

## 3 layers, never skipped
1. **Base** (primitives): the raw palette and scales. `--blue-500`, `--space-4`. No component reads them.
2. **Role** (semantic): what it means. `--bg`, `--surface`, `--text`, `--text-muted`, `--border`, `--action`, `--danger`, `--focus`. The theme (light/dark, brand) changes HERE, only here.
3. **Component** (if reused): `--button-h`, `--row-h`. Reads roles, never bases.

Test: switching to dark or changing the brand touches only the Role layer. A `.dark .card {}` or an `oklch(...)` inside a component = defect.

## Closed scales
- Each scale is a short written list: text sizes (with line height and weight), spacing (base 4), radii, shadows, control heights, icon sizes, durations, z-index, **breakpoints (3 at most)**.
- Value off the scale = defect. A real need for a new value = added to the scale (governance), not a local value.
- Aim for the default scales of the devs' stack (Tailwind: `text-sm`, `p-4`, `rounded-lg`); if a default changes, change it in `@theme`, once, documented.
- Accepted computed values: width of a bar, position of a menu. They go through a variable (`style={{"--w": "40%"}}`), never a color or a text size.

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
