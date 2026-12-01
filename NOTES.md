# Development notes

Handoff notes for whoever continues the work. The design source of truth is [SPEC.md](SPEC.md).

## Conventions

- Work only on `main`, no branches.
- One self-contained HTML file, always named `killer-bots-arena.html` (no version in the filename, so bookmarks and reloads keep working). The version lives in the `<title>`, the `<small>` in the control bar and the README version table. `index.html` is the GitHub Pages entry point and just redirects to it.
- `localStorage` key `kba.v3` stores scripts, presets and map; bump the key when the format changes (no compatibility needed during development).
- Readability matters: the owner uses 4K monitors at 150 % scaling. Keep code/register text ≥ 16 px, other text ≥ 14 px (`--fs`, `--fs-code` CSS variables).
- During development, no backward compatibility is needed for saved files or JSON formats.

## Code structure (single file)

1. **Simulation core**, between `// ==SIM START==` and `// ==SIM END==`. Deterministic: no DOM, no `Math.random`, fixed `DT = 1/30`. All randomness comes from `w.rng` (mulberry32, seeded per match and round). The sim emits `w.events` (`scrape`, `ram`, `dmg`, `death`) for the renderer.
   - `SCRIPTS`, `DEFAULT_SCRIPT`: the script library.
   - `derive(spec)`: SPEC section 3 formulas.
   - `MAPS`: point-symmetric layouts; `Random` uses its own rng from the seed.
   - `castRay()`: `LOOK` and the `SCAN` line of sight (`{dist, type}` with SPEC section 5 type codes).
   - `compile(source)` → `{prog, labels, errors, count}`; each instruction keeps its source `line`. `execute(w, b)` runs one step; `busy` counts the extra steps of `SCAN` (result at the end of its 2nd step) and `WAIT`. `currentLine(b)` = the line about to run (or the busy one).
   - Sensor values live in `b.cpu.s`; `readSensor()` serves all `$` registers. `$BUMP` is collected in `markBump()` during collisions, `$HIT` in the damage phase.
   - Weapons: `WSTATS` (numbers), `fireSlot()` (FIRE), `updateWeapons()` (cooldowns, laser heat + beam, flamer, saw, shield regen, burning), `updateShots()` (projectiles, rocket steering, sub-tick ray test via `castRay`), `updateMines()`, `splash()`. All damage goes into `b.pending` (`halfArmour`, `pierce` flags) and is applied in the damage phase (shield → armour → HP).
   - EMP: `cpu.frozen` makes `execute()` skip steps.
   - `step(w)`: tick order from SPEC section 7 (scripts → physics/collisions → weapons/projectiles/mines → damage/deaths).
2. **UI and rendering**: effects use `Math.random` only, never the sim rng. `stepAndObserve()` wraps `step()` and turns events into effects; `guardedStep()` adds the breakpoint check (`ui.bpSkip` lets the paused line run on Run/Step). The render interpolates between ticks. Monitors are rebuilt by `buildMonitor(i)` (listing or editor) and refreshed at 20 Hz by `updateMonitors()`.

## Testing

`node` can run the sim headless by extracting the code between the SIM markers into `new Function(...)`. Checks used so far: compiler error messages, instruction semantics (arithmetic, `WAIT`/`SCAN` timing, `CALL`/`RET` overflow, `LOOK`, `BRG`, `$BUMP`), determinism (same seed twice = identical result), no NaN, bots never outside the arena, no permanent stuck states, across all maps × presets × seeds × library scripts. Browser checks with Playwright + Chrome: breakpoint stop and step-over, editor errors, Apply, persistence after reload.

## Next: milestone 5

Bot editor: stat sliders with the 20-point budget (1–8 each), two weapon slots (duplicates allowed, max one EMP), turret toggle, live derived values, custom bot names; save/load bots (stats + weapons + script) as JSON files. Presets become starting points.

Known: balance is off (Tank ~90% win rate with the library scripts in a 600-match test). Milestone 6 adds an in-game tournament mode to tune it.
