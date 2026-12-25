# Contributing

Thanks for taking a look. Bug reports, small fixes and new cases for the audit are all welcome, and so is a first pull request.

## Find something to do

- Issues labeled [`good first issue`](https://github.com/adam-atomic-git/design-system-atomic/labels/good%20first%20issue) are small. Each one says which file to open and how to check the result.
- Leave a comment before you start, so two people don't do the same work.
- For anything bigger, open an issue first and describe what you want to change.

## Run it

You need Node 18 or newer. The audit has nothing to install:

```
git clone https://github.com/adam-atomic-git/design-system-atomic
cd design-system-atomic
node skills/design-system-atomic/scripts/audit.mjs --help
```

`extract.mjs`, `snap.mjs` and `fetch-pages.mjs` open web pages, so they need Playwright: `npm i --no-save playwright && npx playwright install chromium`.

To try your copy of the skill in Claude Code, start it with `claude --plugin-dir .` from this folder.

## Run the tests

From the root of the repo (Node 18 or newer):

```
node --test tests/audit.test.mjs
```

## Where things are

| Folder in `skills/design-system-atomic/` | What it holds |
|---|---|
| `SKILL.md` | The entry point Claude reads first |
| `references/` | Rules Claude opens when it needs them, with one file per stack in `stacks/` |
| `scripts/` | The audit, the page measurements, the screenshots |
| `starter/` | Token files to start a project from |

## Rules for the scripts

- `audit.mjs` has no dependencies, reads files only and never uses the network.
- A false alarm is worse than a miss: untouched shadcn components must still come out at 0.
- If you change what a script opens, writes or downloads, update "What runs on your computer" in the README.

## Send a pull request

- One change per pull request.
- Show the audit output before and after on a small example.
- Leave the version number alone. It changes at release time.
- Code written with an AI is fine if you ran it and can explain it.

Your contribution is published under the [MIT license](LICENSE), like the rest of the project.
