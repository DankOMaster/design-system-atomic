# Components

## Spec per component (in the DS docs)
- **Role**: what it is for, in one sentence; **when not to use it** (and which one to use instead).
- **Variants**: closed list (e.g. `primary | secondary | ghost | danger`). Each variant has at least 2 real uses.
- **Sizes**: closed list (e.g. `sm | md`), tied to the height scale.
- **States**: rest, hover, pressed, keyboard focus, disabled, loading; for lists and data also empty, error, very long text.
- **Accessibility**: role, accessible name, keyboard, contrast.
- **Responsive**: what changes below each breakpoint.
- **Tokens read**: only role or component tokens.
- **Do / don't**: 2-4 lines, with the reason.

## Levels
- **Foundations**: tokens, type, colors, icons, motion.
- **Components**: building blocks (button, input, status, tabs, table, menu...).
- **Blocks** (patterns): a fixed assembly of components for a recurring need (KPI card, filter bar, side panel). A block adds no styling: it assembles.
- **Layout**: page, grid, stack, row, app shell.
An element that fits no level = a more general piece is missing, or it is an exception.

## Traps
- A 2nd library inside the app (the product's own `ui.tsx`) that redoes Avatar, Status... = duplicate: merge it into the DS.
- Per-screen variant (`is-transactions`, "5-column grid"): look for the general rule (`is-cols` + a variable), otherwise Exceptions.
- A component that accepts free `className` / `style`: an open door to exceptions; limit to variants.
- Stacking boolean props (`big`, `bold`, `red`): replace with `variant` and `size`.
