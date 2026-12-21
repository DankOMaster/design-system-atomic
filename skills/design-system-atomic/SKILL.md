---
name: design-system-atomic
description: Create, audit, extend or hand off the design system of a website or an app (Mac, iOS, Android, Windows, Flutter, React Native) so 100% of screens use it, in the project's own stack; or unify an existing site or app onto one without visual drift. Triggers: "design system", "DS", "unify my site", "make it consistent", "clean up the design", "tokens", "audit the DS", "add to the DS", "exception", "hand off to devs", "DESIGN.md", "hardcoded colors", "theme", "dark mode", inconsistent spacing or font sizes, "design system for my app", SwiftUI / Compose / XAML theme, "a DS inspired by <site>", "same feel as <site>", DS from a logo.
---

# Design system: everything built with it, nothing on the side

Analogy: a box of Lego. Every screen is built from the pieces in the box. Missing piece = add it to the box (with its instructions), never carve a custom piece in a corner.

## Golden rules
1. **100% DS**: every screen uses only DS tokens and components. Zero hardcoded values, zero one-off classes, zero `style=` (except computed values: bar width, position).
2. **Missing = DS first**: a need the DS lacks goes into the DS (rule + docs + at least 2 planned uses), then gets used. Never created for a single screen.
3. **Otherwise, a written exception**: Exceptions page (what, where, why, how to fold it in later). Target: 0. An unwritten exception is a defect.
4. **Single source**: each value is defined in ONE place. Two files defining the same token = defect, even if the cascade "works".
5. **The DS speaks the devs' language**: tokens and components in their stack (e.g. Tailwind `@theme` + shadcn components with variants; SwiftUI `DS.swift` + `ButtonStyle`s). Never change the stack: translation is where exceptions are born.
6. **Always seen**: creating or changing a DS ends with its doc page open in a real browser (live `noindex` page on the project site if it has one, else local) and its link given to the user. Unseen = not done.
7. **Checked by a machine**: `scripts/audit.mjs` (+ the project's linter). A rule only reviewed by eye ends up bypassed.

## Before anything
- Read the project's design rules and current plan (`CLAUDE.md`, `DESIGN.md`, design docs, plan files).
- A decision the user validated is never undone silently; contradiction = flag it, the user decides.
- Unvalidated proposal: shown as an option, never applied.
- Read the stack (`references/detect.md`), then follow its adapter in `references/stacks/`.

## Pick the job
| Request | Read |
|---|---|
| Create a DS (new project) | `references/detect.md` (empty project: ask before installing the default stack, then `starter/`), the adapter, `references/tokens.md`, `references/components.md` |
| Unify an existing site (already built, inconsistent): harvest its values, migrate in batches, screenshots before/after | `references/unify.md` |
| An app (Mac, iOS, Android, Windows, Flutter, React Native): create, unify, screenshots | `references/apps.md`, then the adapter in `references/stacks/` |
| Build a screen | the adapter + `references/recipes.md`; then check it at phone width (390 px): a table of more than 3 columns becomes cards |
| Audit, "is it clean?", a live site without source | `references/audit.md` (script, checklist, report) |
| A DS inspired by a site, a logo or a few words (inspiration, never a copy of the brand) | `references/extract.md` |
| Add to the DS, new screen, exception | `references/governance.md` |
| Hand off to devs, `DESIGN.md`, CI check | `references/handoff.md` |
| Doc page of the DS (`/design-system`), "colors in bulk", side nav | `references/docs.md` + `starter/doc-page.html` |

## Done when (DS "complete")
- Audit: 0 hardcoded values outside tokens, 0 duplicate tokens, 0 one-off classes not listed in Exceptions.
- Each component has its spec (`references/components.md`).
- Doc page built on `starter/doc-page.html`, checked in a browser (desktop + 390 px), link given.
- Dev test: a fresh subagent with only the DS rebuilds an existing screen without questions or new classes.
- App: the same, with the adapter's raw-value search in place of the script until it reads the app's language.
