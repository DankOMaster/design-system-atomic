# Doc page: everything sorted

Goal: anyone reads the DS page like a painter's swatch book, nothing in bulk.

## Read values, write words
- The page reads every value from the token file at build time: it can never show an old value.
- Names and uses are written in the page, in the reader's language (one dictionary: token -> name, use).
- Build fails if a token is shown nowhere, shown twice, or has no name: nothing slips into a raw list.

## Colors
- Palette first: one row per hue, light -> dark. Each swatch: name, hex, the roles that read it (computed).
- Roles next, by family, each with a title and a one-line rule:
  - surfaces and lines, text, brand, status, on photo, focus.
- Rest and hover of the same role: side by side in one card.
- Each role: plain name, token, the palette color it uses with its hex and %, never the formula (`color-mix(...)`).
- Text roles: "Aa" sample on its real background + contrast computed from the hexes (below 4.5: never for small text).
- Status: show a real badge. On-photo roles: shown over a real photo.

## Other foundations
- Families sorted as a scale: small -> big, low -> high, transparent -> opaque.
- Each row: name, readable value (rem -> px, `clamp` -> "24 -> 32 px, fluid", alias -> its value and target), use, preview.
- Type size row carries its line height. A step no component uses yet says so.
- Max 4 columns (phone).
