# Adapter: Tailwind v4 + shadcn

## Where things live
- Tokens: the ONE CSS file from `components.json` > `tailwind.css` (often `src/index.css` or `app/globals.css`). No 2nd token file.
- `:root` / `.dark`: values of the role layer. `@theme inline`: maps them to classes (`--color-primary: var(--primary)` gives `bg-primary`). `@theme`: scales.
- DS components: `components.json` > `aliases.ui` (often `src/components/ui`). Blocks and layout next to it (`components/blocks`, `components/layout`), never inside screens.
- Audit: `ds.config.json` with `"ds": ["src/components/ui", "src/components/blocks"]`.

## Tokens
- New project: merge `starter/tailwind-shadcn.css` (closed text scale 12-24, 3 breakpoints, status colors, 2 contrast fixes). Its `@theme` blocks go after shadcn's `@theme inline`; new variables go into shadcn's existing `:root` / `.dark`; the 2 values marked EDIT IN PLACE replace shadcn's line, never a 2nd definition.
- Close a scale with `--<namespace>-*: initial;` in `@theme`, then list the allowed values: classes off the list are not generated at all (checked with Tailwind 4.3.5). Silent: no build error, the text just loses its size. The audit reports them (blocking).
- Role colors use shadcn's names: `background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `border`, `input`, `ring`. Each with its `-foreground`.
- Name traps: `accent` = hover gray, not the brand (brand = `primary`); `secondary` = gray button; `muted` = quiet background.
- New role color: value in `:root` AND `.dark`, mapping line in `@theme inline`, then use the class. Never `bg-blue-500` in a screen.
- Spacing: Tailwind's base 4 (`p-1` = 4px). Values: `1 2 3 4 6 8 12`; odd steps (`p-5`, `gap-7`) are a smell.
- Radii: `--radius` drives `rounded-sm … rounded-4xl`. Use `md` controls, `lg` cards, `xl` dialogs.
- Tailwind v3 (`tailwind.config.*`): same layers, in `theme.extend`; to close a scale, set `theme.fontSize` (not `extend`).
- Tailwind without shadcn (no `components.json`): tokens = the CSS file with `@import "tailwindcss"`; DS = the shared components folder. Often no role colors at all: screens write `text-gray-900 dark:text-white` everywhere. The audit lists these light/dark pairs by count: each frequent pair becomes one role token (value in `:root` and `.dark`, mapped in `@theme inline`), so `text-gray-900 dark:text-white` becomes `text-fg`. Start with the top pairs; they cover most screens.

## Components
- shadcn copies source into the project: those files ARE the DS. Edit them; don't wrap them in a 2nd layer.
- Variants with `cva` (`variant`, `size`), named like the DS spec. New look = new variant here, not `className` in a screen.
- `className` on a DS component in a screen: layout only (`mt-4`, `w-full`, `col-span-2`), never color, size or radius.
- Add a component: `npx shadcn@latest add -y <name>`, then run the audit: off-scale classes block; arbitrary values inside `ui/` are listed for review (shadcn ships some, e.g. `ring-[3px]`): keep them as shipped, or fold the repeated ones into tokens. Never edit them one by one to silence the audit.
- Read each generated file before using it: the API depends on the style. `base-*` styles use Base UI (`render={<Button />}` where Radix styles use `asChild`).
- Statuses: in `badge.tsx`, one variant per status, replacing shadcn's `destructive` one:
  `success: "bg-success-muted text-success border-success-border"`, same for `warning`, `info`, `destructive`; `outline` = neutral.
- Data status to variant (`active` → `success`, `pending` → `warning`): one map in one file (e.g. `lib/status.ts`), never per screen.
- Icons: lucide; `size-4` in buttons and inline, `size-5` alone. Icon-only button: `aria-label`.

## Screens
- Only DS components + layout utilities (`flex`, `grid`, `gap-*`, `p-*`, `w-*`, breakpoints `sm: md: lg:`).
- No arbitrary values (`w-[13px]`, `bg-[#fff]`), no `!`, no `style` except computed variables.
- Recipes: `../recipes.md`.
