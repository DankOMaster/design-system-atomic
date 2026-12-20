# Extract a DS from a site (inspiration, never a copy)

Analogy: take the measurements of a house you like (ceiling height, door width, wall palette) to build your own, not its facade. Keep the scales and proportions, change everything that says "this brand".

When: "a DS inspired by <site>", "same feel as <site>", "start from this logo", "make it look like these 3 sites".

## 1. Measure
- `node <skill folder>/scripts/extract.mjs <url> --out <folder>` (Playwright, same install as `fetch-pages.mjs`). Writes `summary.md` (one screen), `extract.json`, screenshots at 1440 and 390 px.
- Home page that is only an intro (one button, almost no text): measure an inner page instead (product, article, about). Several references: one run each.
- Read `summary.md` WITH `desktop.png`, `mobile.png` and `desktop-full.jpg` (sections and bands only show on the full page). Role hints are guesses; the screenshot wins.
- `pixels` = everything drawn (photos, canvas, effects); `css background` = what the code sets. A color seen only in pixels comes from a photo or a canvas: mood, not a token.
- `site variables on :root`: the site's own tokens, if it has some (`extract.json`). Read them for names and structure, never copy their values as a brand.

## 2. Read the feel
Write a short table, measured value → what it says:
- Colors: light or dark; neutrals warm or cool (hue of the grays); one accent or bands of color; soft or hard contrast.
- Type: one family or two (serif + sans); headline size vs body size; weights; caps; tight headline line height; letter spacing.
- Rhythm: share of spacing on a 4 or 8 grid; big gaps between sections (80 px and more = airy).
- Shapes: radii (square, small, pill), shadows (none, soft), borders (hairline or none).
- Widths: content max width; the 3 breakpoints that matter.

## 3. Snap to closed scales (`tokens.md`)
- Text: as many steps as the reference really uses (often 4 to 7). No display step the reference does not have: a quiet site stays quiet.
  - Names past `xl`: `2xl`, `3xl`, `display`.
  - Phone sizes (`summary.md` gives both): large steps (display, H1, H2, section gap) become fluid, phone size as min, desktop size as max (`tokens.md`, Fluid sizes). Reading width: in ch (`tokens.md`).
- Letter spacing, content max width, section gap, border width: base tokens when the reference uses them (`--tracking-tight`, `--content-max`, `--space-section`, `--border-width`).
- Body text: the step the reference uses for paragraphs (14 px = `sm`); set it on `body` and say so in DESIGN.md.
- Spacing: base 4; keep the measured large steps (section gaps).
- Radii 4 at most plus `--radius-full` for pills; shadows 3 at most.
- Breakpoints: 3. Keep the measured ones nearest phone / tablet / desktop (about 640, 768, 1024) where the two screenshots show the layout really changes; unclear: the starter's.
- Odd values (13 px, weight 652 of a variable font, 42 px): round to the nearest step unless used a lot.

## 4. Name by role
- `bg`, `surface`, `surface-muted`, `text`, `text-muted`, `border`, `action` / `on-action`, `focus`, statuses: the starter's names (`starter/`).
- The brand color goes on `action` (with `action-hover`, `on-action`). A second color used only as decoration: `--color-brand` (+ `--color-on-brand`); never `--color-accent` (shadcn uses it for hover gray).
- Bands of color (each section its own background): one token per band, named by use (`--color-band-warm`, `--color-band-deep`), each with its text color and a button variant that reaches 3:1 on it.
- Check every text / background pair: 4.5:1 for text, 3:1 for large text and icons. A contrast fault of the site is not copied: darken or lighten.
- Statuses (success, warning, danger, info) rarely show on a site: take the starter's, adjust lightness to fit.
- Light or dark only: derive the other theme from the same hues; or, if the user wants one theme only, delete the starter's other theme blocks and set `color-scheme` to that theme.

## 5. Change the brand (never skipped)
Keep: scales, proportions, rhythm, kind of contrast, kind of type (serif, grotesque, mono).
Change:
- Brand color: a new hue (40° or more away on the OKLCH wheel) at about the same lightness and chroma, so the feel stays. Bands that carry the brand change hue the same way. Neutral site (black, white, grays only): `action` = its dark neutral (light theme) as on the site; the user's brand hue goes to `--color-brand`, used sparingly.
- Logo, name, texts, photos, icons, illustrations: never reused. Placeholders, or the user's own.
- Fonts: check the license on the foundry's page.
  - Free (SIL Open Font License, Google Fonts): may stay, unless it is the brand's signature font (custom, display, the logo's letters).
  - Paid, license not found, or foundry page unreadable: treat as paid. A free font of the same kind (grotesque for grotesque, close width and x-height). Say which and why.
- A signature layout (a unique hero, a known animation): not copied.
- Test: next to the site, someone who knows it says "same family", never "it's them".

## 6. Write it in the stack
- Stack: `detect.md`. Start from `starter/` (`tokens.css` or `tailwind-shadcn.css`): keep the names, replace the values, add the band tokens if any.
- Fonts loaded from a free source (Google Fonts, the font's own package), with a fallback stack.
- `DESIGN.md` (`handoff.md`): Overview says what was kept from the reference and what changed.

## 7. Demo page, compared
- One page built only with the tokens: header, hero, a list or cards, buttons, a form field, footer. Same kind of content as the reference, new texts.
- Audit it: `audit.mjs --tokens <tokens.css> --ds <demo component CSS> --app <demo folder> --ignore DESIGN.md` (the demo's own component CSS is DS, not screen; DESIGN.md holds the values on purpose). 0 blocking defects.
- Screenshot at 1440 and 390 px, full page; put each next to the reference screenshot (one HTML page with the images side by side, screenshotted) and show it. Feel off: fix the tokens, not the page.

## From a logo or a few words
- Logo: read its colors (ask for the hex, or read the image's pixels). Main color = the most saturated one.
  - As `action` it needs 4.5:1 with `on-action`; otherwise a darker shade for `action` and the logo color for decoration.
  - Neutrals tinted with the logo's hue (OKLCH chroma 0.005 to 0.015).
  - The letters of the logo choose the type: geometric logo, geometric sans; serif logo, serif headlines and sans body.
- A few words ("calm, premium, for lawyers"): radius, density, contrast and type family set from the words; or one reference site per word, measured as above. Show 2 options, the user picks.
- Then steps 3, 4, 6 and 7.
