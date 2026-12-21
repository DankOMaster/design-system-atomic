# Detect the stack

Read before writing any token or component: the stack decides the format. Never change it.

## Where to look (in this order)
1. Project notes: `CLAUDE.md`, `DESIGN.md`, `README`, design docs. A stated stack wins.
2. App projects: `Package.swift`, `*.xcodeproj`, `build.gradle(.kts)`, `*.csproj`, `pubspec.yaml` (table below, `apps.md`).
3. `package.json` (each one in a monorepo: `apps/*`, `packages/*`), `dependencies` and `devDependencies`.
4. Config files at the root of each package (table below).
5. The code itself: open 2-3 screens and see how they are styled.

## Signals
| Found | Stack | Adapter |
|---|---|---|
| `components.json` | shadcn (read `tailwind.css`, `aliases.ui`, `iconLibrary`) | `stacks/tailwind-shadcn.md` |
| `tailwindcss` or `@tailwindcss/*`, `@import "tailwindcss"` | Tailwind (v4 if `@import`, v3 if `tailwind.config.*` + `@tailwind base`) | `stacks/tailwind-shadcn.md` |
| `@mui/material`, `@chakra-ui/react`, `@mantine/core`, `antd`, `vuetify`, `@radix-ui/themes` | component library | `stacks/component-library.md` |
| `*.module.css`, `.scss`, `styled-components`, `@emotion/*`, `<style>` in `.vue` / `.svelte` / `.astro` | plain CSS (or CSS-in-JS) | `stacks/plain-css.md` |
| `*.xcodeproj` or `Package.swift` with `.swift` files using `SwiftUI`, `AppKit` or `UIKit` | Apple app (Mac, iOS) | `stacks/swiftui.md` |
| `build.gradle(.kts)` with `androidx.compose`, or `res/layout/*.xml` | Android app | `stacks/compose.md` |
| `*.csproj` with `UseWinUI`, `UseWPF` or `UseMaui`, or `*.xaml` files | Windows (or MAUI) app | `stacks/xaml.md` |
| `pubspec.yaml` with `flutter` | Flutter app | `stacks/flutter.md` |
| `react-native` or `expo` in `package.json` | React Native app | `stacks/react-native.md` |
| nothing (empty folder, or `package.json` without UI deps) | empty project | default stack below |

- Two signals (Tailwind + MUI): the one most screens use is the main stack; the other is a defect to report (2nd styling system), not removed without the user.
- Framework (React, Vue, Svelte, Next, Nuxt, Astro) changes the file extensions, not the adapter.
- Icons: whatever is installed (`lucide-react`, `@heroicons/*`, `@tabler/icons-*`, `@mui/icons-material`). One set only.

## Empty app project
- The platform's own toolkit: SwiftUI (Mac, iOS), Jetpack Compose (Android), WinUI 3 (Windows). Several platforms from one code base: ask (Flutter, React Native, or one native app per platform).
- Starter: `starter/DS.swift` (SwiftUI) or `starter/Theme.kt` (Compose); others: the adapter's Tokens section.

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
- Write `ds.config.json` at the root (token file, DS folder, app folders, theme files, pages to ignore, icon sizes) and run the audit once: it is the starting count. What goes in each key: `audit.md`.
