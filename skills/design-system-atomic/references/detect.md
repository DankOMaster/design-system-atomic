# Detect the stack

Read before writing any token or component: the stack decides the format. Never change it.

## Where to look (in this order)
1. Project notes: `CLAUDE.md`, `DESIGN.md`, `README`, design docs. A stated stack wins.
2. `package.json` (each one in a monorepo: `apps/*`, `packages/*`), `dependencies` and `devDependencies`.
3. Config files at the root of each package (table below).
4. The code itself: open 2-3 screens and see how they are styled.

## Signals
| Found | Stack | Adapter |
|---|---|---|
| `components.json` | shadcn (read `tailwind.css`, `aliases.ui`, `iconLibrary`) | `stacks/tailwind-shadcn.md` |
| `tailwindcss` or `@tailwindcss/*`, `@import "tailwindcss"` | Tailwind (v4 if `@import`, v3 if `tailwind.config.*` + `@tailwind base`) | `stacks/tailwind-shadcn.md` |
| `@mui/material`, `@chakra-ui/react`, `@mantine/core`, `antd`, `vuetify`, `@radix-ui/themes` | component library | `stacks/component-library.md` |
| `*.module.css`, `.scss`, `styled-components`, `@emotion/*`, `<style>` in `.vue` / `.svelte` / `.astro` | plain CSS (or CSS-in-JS) | `stacks/plain-css.md` |
| nothing (empty folder, or `package.json` without UI deps) | empty project | default stack below |

- Two signals (Tailwind + MUI): the one most screens use is the main stack; the other is a defect to report (2nd styling system), not removed without the user.
- Framework (React, Vue, Svelte, Next, Nuxt, Astro) changes the file extensions, not the adapter.
- Icons: whatever is installed (`lucide-react`, `@heroicons/*`, `@tabler/icons-*`, `@mui/icons-material`). One set only.

## Empty project: default stack
- Tailwind v4 + shadcn (Base UI), icons lucide: what `shadcn init` sets up.
- Ask once before installing ("default stack Tailwind + shadcn, OK?"); the user may prefer plain CSS.
- Setup: follow shadcn's current install page for the framework (ui.shadcn.com/docs/installation), then merge `starter/tailwind-shadcn.css` into the CSS file it created.
  - Vite: Tailwind (`tailwindcss`, `@tailwindcss/vite`) and the `@` alias (tsconfig `paths` + Vite `resolve.alias`) come BEFORE `shadcn init`.
  - TypeScript 7 rejects `baseUrl` (error TS5102): write `paths` only.
  - No prompts: `npx shadcn@latest init -d -y`, `npx shadcn@latest add -y <names>`.
- Template leftovers (Vite `App.css`, demo `:root` colors, logos): empty them or stop importing them; deleting files needs the user's OK.
- Plain CSS chosen: copy `starter/tokens.css`, import it once at the app root.

## Then
- Write `ds.config.json` at the root (token file, DS folder, app folders, icon sizes) and run the audit once: it is the starting count.
- Several token files with the same names (`theme-green.css`, `theme-dark.css` loaded instead of or after the base) = alternate themes: put them in `themes`, not `tokens`.
- `.mdx` and `.md` pages (docs sites, VitePress) are read like components; their ``` blocks and inline `code` (shown to readers) are skipped. A file listed under "Files holding many colors" is usually palette data or a demo: ask, then `ignore` it.
- "Tokens used but defined in no given file": often a theme shipped in a package (VitePress `@vue/theme`, a UI kit). A name renamed by a major version (`--bs-body-color` → `--fg-body`) shows up here too. Add its CSS to `tokens` if it is in the repo; otherwise note it as outside the DS. A name used nowhere else and set nowhere is dead CSS or a bug.
- Pages that are not screens (DS docs, inspiration or mockups copied from other sites) go in `ignore`, after asking the user: they hold hundreds of raw values on purpose and drown the real count.
