# Recipes: recurring screens

Each recipe = DS components only. Names below are shadcn's; other stacks: the matching component. Each state is designed, not left to chance.

## Form
- Field = label above, control, help or error text below (`text-sm`, error in `destructive`). Label always visible (placeholder is not a label).
- Error: message under the field, `aria-invalid` on the control, `aria-describedby` to the message; first invalid field gets focus on submit (custom controls like a Select trigger need the `id` too).
- Required: mark the optional fields ("optional"), or all required ones, one rule per product.
- Actions at the bottom: primary on the right (or full width on phone), secondary next to it. Submit shows loading and is disabled while sending.
- Width: one column, max about 40rem; two columns only for short paired fields (first / last name) from `md:`.

## Table
- Header: title, count, filters, primary action. Numbers right-aligned with tabular figures (`tabular-nums`).
- Row actions: a menu button (`aria-label`) at the end of the row, or row click to open.
- Long text: truncate with the full value in a tooltip or the detail view.
- Phone: more than 3 columns = below `md:`, a list of cards (2-3 key fields); otherwise horizontal scroll inside the card, never the page.
- States: loading (skeleton rows, same height), empty, error, no results for the filter (different from empty: offer "clear filters").

## Empty state
- Icon (`size-5`, muted), one line saying what goes here, one action that fills it. No illustration unless the DS has a set.
- "No results" after a search or filter: say so and offer to clear it.

## Error
- Say what failed and what to do, in plain words; a "Retry" action if retrying can work.
- Inline (a block failed) inside the block; whole page only when nothing can show.
- Keep what the user typed. Never only a red color: icon + text.
- Toast for background actions only (saved, sent); never for a form error.

## Loading
- Under ~300 ms: nothing. Longer: skeletons with the final layout (no layout jump); a spinner only inside a button or for an unknown shape.
- Button: keeps its width, shows a spinner, `aria-busy`, disabled.

## Dashboard
- Top: KPI cards (label `text-sm` muted, value `text-2xl`, change vs previous period with a status color + arrow + text).
- Then charts and tables in a grid: 1 column on phone, 2 from `md:`, 3-4 from `lg:` for KPI cards.
- Each card handles its own loading, empty and error.
- Charts: series colors from tokens (shadcn `--chart-1…5`), never hardcoded; legend and axis text `text-xs`.
