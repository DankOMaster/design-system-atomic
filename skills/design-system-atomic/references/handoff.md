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
- Written from the token file: values copied from it, never invented; updated in the same change as the tokens (no generator exists, the lint catches drift in references, not in values).
- Lint needs: the main action color named `primary` in `colors`; plain values (no `clamp()`: give the desktop size, the phone size in prose).
- YAML `components:` links tokens to components: one entry per DS component and state (`button-primary`, `button-primary-hover`), values as references (`backgroundColor: "{colors.primary}"`, `rounded: "{rounded.md}"`).
  - Properties: `backgroundColor`, `textColor`, `typography`, `rounded`, `padding`, `size`, `height`, `width`.
  - Without it the lint checks no contrast and flags every color as `orphaned-tokens`. A color used by no component: drop it or say where it goes.
  - Prose `## Components` can point to the source: `` `@src/components/ui/button.tsx` ``. (Checked on @google/design.md 0.5.0, 19/12/2026.)
- Check: `npx @google/design.md lint DESIGN.md` (contrast, broken references); between two versions: `npx @google/design.md diff`.
- Also read by the devs' AI agents (Claude Code, Cursor) like their CLAUDE.md.

## Guardrails on the devs' side (suggest, don't impose)
- Lint: no Tailwind arbitrary values, no color or px outside tokens in CSS, no `style` except computed variables.
- Review: every new piece goes through governance (Exceptions otherwise).
- Audit in their repo: copy `scripts/audit.mjs` to the project (e.g. `scripts/ds-audit.mjs`) with a `ds.config.json` at the root. Start report only; add `--strict` once the blocking count is 0.

Pre-commit hook (`.git/hooks/pre-commit`, executable, or the same line in husky / lefthook):
```sh
#!/bin/sh
node scripts/ds-audit.mjs --strict > /dev/null || { node scripts/ds-audit.mjs | tail -40; exit 1; }
```

GitHub Action (`.github/workflows/ds-audit.yml`, checked 2026-12: checkout v7, setup-node v7):
```yaml
name: DS audit
on: [pull_request]
jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: lts/*
      - run: node scripts/ds-audit.mjs --md --strict >> "$GITHUB_STEP_SUMMARY"
```

## The delivered package
Link to the DS docs, DESIGN.md, token file, old to new mapping, version + changelog, Exceptions page. Message to devs: through the person the project designates, in the devs' language.
