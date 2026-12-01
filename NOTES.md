# Development notes

Handoff notes for whoever continues the work. The design source of truth is [SPEC.md](SPEC.md).

## Conventions

- Work only on `main`, no branches.
- One self-contained HTML file named `killer-bots-arena-vNNN_N.html`. On a version bump, `git mv` the file to the new name, so only one version exists in the tree, and update the title, the `<small>` version in the control bar, the README version table and **`index.html`** (GitHub Pages entry point; it redirects to the current file).
- `localStorage` key `kba.v2` stores scripts, presets and map; bump the key when the format changes (no compatibility needed during development).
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
   - `step(w)`: tick order from SPEC section 7 (scripts → physics/collisions → projectiles (todo) → damage/deaths).
2. **UI and rendering**: effects use `Math.random` only, never the sim rng. `stepAndObserve()` wraps `step()` and turns events into effects; `guardedStep()` adds the breakpoint check (`ui.bpSkip` lets the paused line run on Run/Step). The render interpolates between ticks. Monitors are rebuilt by `buildMonitor(i)` (listing or editor) and refreshed at 20 Hz by `updateMonitors()`.

## Testing

`node` can run the sim headless by extracting the code between the SIM markers into `new Function(...)`. Checks used so far: compiler error messages, instruction semantics (arithmetic, `WAIT`/`SCAN` timing, `CALL`/`RET` overflow, `LOOK`, `BRG`, `$BUMP`), determinism (same seed twice = identical result), no NaN, bots never outside the arena, no permanent stuck states, across all maps × presets × seeds × library scripts. Browser checks with Playwright + Chrome: breakpoint stop and step-over, editor errors, Apply, persistence after reload.

## Next: milestone 4

Weapons (SPEC section 4): projectiles, hitscan laser with heat, rockets steering, mines, flamethrower cone + burning, saw contact damage, EMP freeze (skips script steps, monitor glitch), shield arc; ammo, cooldowns (`$CD1/2`, `$HEAT`), turret aiming already in place (`b.turretHeading`). Damage goes through `b.pending` so the existing damage phase applies armour and `$HIT`.
