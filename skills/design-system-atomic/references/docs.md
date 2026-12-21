# Doc page: everything sorted

Goal: anyone reads the DS page like a painter's swatch book, nothing in bulk.

## Read values, write words
- The page reads every value from the token file at build time: it can never show an old value.
- Names and uses are written in the page, in the reader's language (one dictionary: token -> name, use).
- Build fails if a token is shown nowhere, shown twice, or has no name: nothing slips into a raw list.
- Each piece shown the way the site uses it (FAQ as separate cards if the site does so): the doc never shows a version the site doesn't have.
- No history or decisions section on the page: it shows the DS as it is now, git keeps the history.

## Page shell (every DS, same structure)
- Start from `starter/doc-page.html`; link the project's tokens: the shell reads only DS tokens, so it takes each project's look. No project style yet: the starter tokens are the generic look.
- One side nav, no top nav. Phone: drawer behind one Menu button.
- Nav top: project logo + "Design system · version", then a search field (Cmd/Ctrl+K).
- Groups, in this order: Get started (overview, rules) · Foundations · Components · Blocks · Layout · For developers (tokens, `DESIGN.md`, Exceptions with its count).
- Accordion: on load only the current group is open; each group shows its item count.
- Clicking a link never folds the nav: groups the reader opened stay open, scroll stays (never rebuild the nav on navigation). No separator lines: spacing and bold titles split groups.
- Icons on items only, never on group titles.
- Active item: muted fill, readable text (never a color under 4.5:1 as text).
- Nav built from one list fed by the DS: an element missing from the nav = build fails.
- Footer of the nav: update date + light/dark switch (a real switch, `role="switch"`, not a button; choice remembered).
- One page per element, same order inside: name, class, role, when not to use, live demo, code.
- Components group: buttons first (the piece everyone looks for), then the others.
- Several themes: one theme picker in the nav footer, applied to the whole page and remembered; the colors page puts the chosen theme first.

## Colors
- Palette first: one row per hue, light -> dark. Each swatch: name, hex, the roles that read it (computed).
- Roles next, by family, each with a title and a one-line rule:
  - surfaces and lines, text, brand, status, on photo, focus.
- Rest and hover of the same role: side by side in one card.
- Each role: plain name, token, the palette color it uses with its hex and %, never the formula (`color-mix(...)`).
- Text roles: "Aa" sample on its real background + contrast computed from the hexes, written as plain text (`4.8:1`), never a pass/fail badge (below 4.5: never for small text).
- Status roles: shown in the component that uses them (alert, tag). On-photo roles: shown over a real photo.

## Other foundations
- Families sorted as a scale: small -> big, low -> high, transparent -> opaque.
- Each row: name, readable value (rem -> px, `clamp` -> "24 -> 32 px, fluid", alias -> its value and target), use, preview.
- Type size row carries its line height. A step no component uses yet says so.
- Max 4 columns (phone).
