# Working on Killer Bots Arena

Read these first: `SPEC.md` (the design), `NOTES.md` (code structure, conventions, what's next), `README.md` (status, version history).

## Owner's rules

- Work only on the `main` branch. No branches, no pull requests.
- Commit and push to `main` at the end of each milestone (or when asked), after the tests pass.
- End every long reply with a short **"What changes for you"** note: file names, anything to install or run, or "nothing changes".
- Prefer lists labelled a), b), c) (sub-items b.1, b.2) over bullet points in replies, so items can be referred to.
- During development, backward compatibility is not needed for saved files, `localStorage` or JSON formats (bump the storage key instead).
- The owner uses two 28" 4K monitors at 150 % scaling: keep code/register text ≥ 16 px and other text ≥ 14 px; no tiny captions.

## Project conventions

- Single self-contained file `killer-bots-arena.html`. Never put the version in the filename (reloads and bookmarks must keep working). `index.html` is the GitHub Pages entry point and only redirects to it.
- Version bump = `<title>`, the `<small>` in the control bar, the README version table (format `v005.0`).
- The simulation core (between `// ==SIM START==` and `// ==SIM END==`) must stay deterministic: no DOM, no `Math.random`, fixed 30 ticks/s; cosmetic effects use `Math.random` outside it.
- Keep `SPEC.md` in sync when numbers or rules change.
- Keep `BOTASM.md` (the BotASM reference manual) in sync with every change to the language, registers, weapons' script behaviour, error messages or library scripts, and bump its "Language version" with the game version. `tests/doctest.js` (part of `run-all.sh`) fails when it drifts.

## Before and after changes

```
sh tests/run-all.sh                 # headless suites, ~1 minute
python3 tests/browser-check.py      # optional: Playwright + Chrome screenshots
```

Look at the page in a real browser (screenshots) after UI changes.
