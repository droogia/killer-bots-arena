# Development notes

Handoff notes for whoever continues the work. The design source of truth is [SPEC.md](SPEC.md).

## Conventions

- Work only on `main`, no branches.
- One self-contained HTML file, always named `killer-bots-arena.html` (no version in the filename, so bookmarks and reloads keep working). The version lives in the `<title>`, the `<small>` in the control bar and the README version table. `index.html` is the GitHub Pages entry point and just redirects to it.
- The player's BotASM reference is [BOTASM.md](BOTASM.md): update it in the same commit as any language, register, weapon-behaviour, error-message or library-script change, and bump its "Language version" with the game version; `tests/doctest.js` checks it (every `botasm` code block must compile, so keep examples complete and under 40 instructions). The game links to it on GitHub from the **Manual** link in each monitor.
- `localStorage` key `kba.v6` stores scripts, presets, map, sudden death on/off, volume and mute; bump the key when the format changes (no compatibility needed during development).
- Readability matters: the owner uses 4K monitors at 150 % scaling. Keep code/register text ≥ 16 px, other text ≥ 14 px (`--fs`, `--fs-code` CSS variables).
- During development, no backward compatibility is needed for saved files or JSON formats.

## Code structure (single file)

1. **Simulation core**, between `// ==SIM START==` and `// ==SIM END==`. Deterministic: no DOM, no `Math.random`, fixed `DT = 1/30`. Also no `Math.sin/cos/atan/atan2/hypot`: use `sinDeg()`, `dirX/dirY()`, `atanR()`, `atan2R()`, `bearing()`, `hyp()` (only + − × ÷ and `Math.sqrt`, identical in every engine; before v006.0 about 6% of games ended differently in Chrome and Node). All randomness comes from `w.rng` (mulberry32, seeded per match and round). The sim emits `w.events` (`scrape`, `ram`, `dmg`, `death`) for the renderer.
   - `SCRIPTS`, `DEFAULT_SCRIPT`: the script library.
   - `derive(spec)`: SPEC section 3 formulas.
   - `MAPS`: point-symmetric layouts; `Random` uses its own rng from the seed.
   - `castRay()`: `LOOK` and the `SCAN` line of sight (`{dist, type}` with SPEC section 5 type codes).
   - `compile(source)` → `{prog, labels, errors, count}`; each instruction keeps its source `line`. `execute(w, b)` runs one step; `busy` counts the extra steps of `SCAN` (result at the end of its 2nd step) and `WAIT`. `currentLine(b)` = the line about to run (or the busy one).
   - Sensor values live in `b.cpu.s`; `readSensor()` serves all `$` registers. `$BUMP` is collected in `markBump()` during collisions, `$HIT` in the damage phase.
   - Weapons: `WSTATS` (numbers), `fireSlot()` (FIRE), `updateWeapons()` (cooldowns, laser heat + beam, flamer, saw, shield regen, burning), `updateShots()` (projectiles, rocket steering, sub-tick ray test via `castRay`), `updateMines()`, `splash()`. All damage goes into `b.pending` (`halfArmour`, `pierce` flags) and is applied in the damage phase (shield → armour → HP).
   - EMP: `cpu.frozen` makes `execute()` skip steps.
   - Balance constants: `BALANCE` (chassis formulas, turret rate) and `WSTATS` (weapons). Every damage entry carries `src` (weapon code, `RAM`, `BURN`) for statistics.
   - `runGame(cfgA, cfgB, seed, map, round)`: one headless game, used by the tournament (~10 ms per game).
   - Sudden death: `SD_START`, `SD_RATE`, `suddenInset(tick)`; `createWorld({suddenDeath})` sets `w.suddenDeath`, `step()` updates `w.inset` at the start of the tick (emits a `sudden` event once) and drops shots/mines outside it; `collideStatic()` and `castRay()` use `w.inset` for the arena edges. `runGame(..., suddenDeath)`.
   - Bot specs: `validateBot(spec)` (budget, ranges, weapons, one EMP, name), `specFromPreset()`. `makeBot()` takes a full spec (`name, stats, weapons, turret`) or `{preset}`.
   - `step(w)`: tick order from SPEC section 7 (scripts → physics/collisions → weapons/projectiles/mines → damage/deaths).
2. **UI and rendering**: `ui.cfg[i]` = `{name, stats, weapons, turret, scriptName, source}` per bot. Builder: `buildBuilder(i)`, `builderInfo(i)` (live values), `drawPreview()` (reuses `drawBot` by swapping the global `ctx`), `importBot(text)` for `.bot.json` files.
   Tooltips: `HELP` table, `tipTokens()` wraps opcodes/registers in the listing, one shared `#tip` element. Register cells are built once (`u.cells`) so hovering works.
   Tournament: `tour` state, `startTour()` builds the job list, `tourChunk()` runs games for 30 ms per frame, `renderTourResults()`.
   Sound: `snd` (AudioContext, master gain → compressor, a 2 s noise buffer, per-bot continuous `loops` for laser hum and flamethrower), `audioInit()` on the first pointer/key event, `sfx.*` one-shot voices built from `voice()`/`osc()`/`noiseThru()`, `onEventSound()` maps sim events to sounds, `updateLoops()` runs each frame, `canPlay(key, gap)` rate-limits. Nothing plays at Max speed or while paused.
   Sudden death drawing: `drawSuddenDeath()` (hazard pattern, closing edge, chevrons, `hudText()` countdown), interpolated with `suddenInset(tick - 2 + alpha)`.
   Rendering and effects: effects use `Math.random` only, never the sim rng. `stepAndObserve()` wraps `step()` and turns events into effects; `guardedStep()` adds the breakpoint check (`ui.bpSkip` lets the paused line run on Run/Step). The render interpolates between ticks. Monitors are rebuilt by `buildMonitor(i)` (listing or editor) and refreshed at 20 Hz by `updateMonitors()`.

## Testing

All test scripts are in [`tests/`](tests/README.md); `sh tests/run-all.sh` runs the headless suites. Expected now: all pass, preset win rates about Tank 64%, Brawler 46%, Sniper 38%, Scout 39%.


`node` can run the sim headless by extracting the code between the SIM markers into `new Function(...)`. Checks used so far: compiler error messages, instruction semantics (arithmetic, `WAIT`/`SCAN` timing, `CALL`/`RET` overflow, `LOOK`, `BRG`, `$BUMP`), determinism (same seed twice = identical result), no NaN, bots never outside the arena, no permanent stuck states, across all maps × presets × seeds × library scripts. Browser checks with Playwright + Chrome: breakpoint stop and step-over, editor errors, Apply, persistence after reload, builder, save/load, tooltips, tournament.

Balancing harness used for v005.0: run the presets with their default scripts over 5 maps × N seeds × both orders, overriding `WSTATS`/`BALANCE` values, and compare win rates (a coordinate-descent search over the main numbers got the Tank from 92% to ~75%; numbers alone could not go further).

## Script balancing (v006.0)

Method: a headless round-robin (5 maps × N seeds × both corners) with candidate scripts swapped in, comparing win rates and the head-to-head table after every change; final check on 30 seeds (1800 games).

What was learned:

- Scripts matter more than numbers: no `WSTATS` value changed, yet the top preset went from 74% to 63%.
- The Scout beats the Brawler only by kiting (backing off while shooting, EMP + sidestep when it gets within 140 u); the sidestep angle is touchy (70° good, 90–100° bad). Rushing (Hunter) beats Tank and Sniper ~80% but loses every game to the Brawler.
- Telling enemies apart inside 40 instructions did not work well: closing speed from `$EDIST` deltas is too noisy with `SCAN` wider than 15° (±width/5 % noise), and once measured it was too late to react. Kept the single Skirmisher behaviour instead.
- Spiralling in (heading = bearing ± 70°) between 300 and 380 u makes the Scout much harder to hit with cannon shells than standing still.
- The Tank's point-blank rocket splash also hurts the Tank, but holding rockets back up close made it much worse (31%): the Tank wins that trade on HP and armour.
- `LOOK` never saw mines before v006.0 (`castRay` without `withMines`); now Hunter's `LOOK 0 / IF $RAY < 80` steers around mines.

## Next

- The Sniper still wins only ~3% against the Tank (Tank 77%, rest draws; cannon and rockets outrange the laser): a number change (laser range, or cannon range 450 → 400) is the obvious lever if that matchup should be closer.
- Sudden death adds only 60 u per side by 120 s and does not change win rates; a faster rate or an earlier start would make it bite.
- More maps (SPEC section 2 mentions a maze).
- Skirmisher also fires its EMP when it bumps an obstacle (bump → `crowd`), wasting a charge; fixing that changes the balance, so re-measure.
