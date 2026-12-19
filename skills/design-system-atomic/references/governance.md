# Governance: additions, exceptions, versions

## New screen or missing need
1. **Search**: does an existing component, variant or block do the job as is? Yes = use it, even if it is "not exactly the same"; the visual gap is discussed with the user, not in the code.
2. **Generalize**: the smallest extension of an existing piece (a variant, a token) that serves 2+ places.
3. **Add to the DS**: spec (`components.md`), docs, tokens; a line in "Added rules" (rule, page, date).
4. **Otherwise an exception**: a line in Exceptions (what, where, why, how to fold it in later). Reviewed at each audit: a 2nd use appeared = fold it in.
5. Claude's proposal: shown as an option (Proposals page or screenshot), the user picks, only then is it written into the DS.

## Entry criteria for a piece
Tokens only, complete states, accessibility checked, responsive described, 2 uses, docs written. One missing = not in the DS yet.

## Versions
- Number (semver) + a short changelog, delivered to devs with each release.
- Fix = x.y.**z**; compatible addition = x.**y**; rename, removal, change of meaning = **x** (with the old to new mapping).
- Removal: mark "deprecated" with its replacement, remove at the next major version.

## Continuous checks
- `scripts/audit.mjs` on every batch of work that touches the UI; note the counts in the project plan, they may only go down.
- Linting on the devs' side (handoff): block values outside tokens and arbitrary values.
