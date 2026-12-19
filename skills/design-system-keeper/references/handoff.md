# Handoff to devs

Goal: devs have nothing to translate or guess.

## Deliver in their stack
- Read their stack (`package.json`, project notes). Example React + shadcn/ui + Tailwind v4:
  - tokens in `@theme` (CSS): each token becomes a Tailwind class; the default scale is changed here only.
  - role colors on shadcn's variables (`--background`, `--foreground`, `--primary`, `--muted`, `--border`, `--ring`...); a mapping table for name collisions.
  - each DS component = a shadcn component with its variants (cva) named like the DS variants; nothing else exposed.
  - data grid (ag-grid...): theme parameters read from the same tokens.
- If the prototype uses custom classes (`ui-*`), give the full class to component/variant mapping (the audit script lists the classes).

## DESIGN.md (Google, open format, "alpha")
- One file at the root of the code: tokens first in YAML (the values of record), then the sections Overview, Colors, Typography, Layout, Elevation, Shapes, Motion, Components, Do's and Don'ts (the why).
- Generated from the token file, never typed by hand next to it (single source).
- Check: `npx @google/design.md lint DESIGN.md` (contrast, broken references); between two versions: `npx @google/design.md diff`.
- Also read by the devs' AI agents (Claude Code, Cursor) like their CLAUDE.md.

## Guardrails on the devs' side (suggest, don't impose)
- Lint: no Tailwind arbitrary values, no color or px outside tokens in CSS, no `style` except computed variables.
- Review: every new piece goes through governance (Exceptions otherwise).

## The delivered package
Link to the DS docs, DESIGN.md, token file, old to new mapping, version + changelog, Exceptions page. Message to devs: through the person the project designates, in the devs' language.
