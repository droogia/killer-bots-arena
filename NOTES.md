# Development notes

Handoff notes for whoever continues the work. The design source of truth is [SPEC.md](SPEC.md).

## Conventions

- Work only on `main`, no branches.
- One self-contained HTML file named `killer-bots-arena-vNNN_N.html`. On a version bump, `git mv` the file to the new name, so only one version exists in the tree, and update the title, the `<small>` version in the control bar and the README version table.
- Readability matters: the owner uses 4K monitors at 150 % scaling. Keep code/register text ≥ 16 px, other text ≥ 14 px (`--fs`, `--fs-code` CSS variables).
- During development, no backward compatibility is needed for saved files or JSON formats.

## Code structure (single file)

1. **Simulation core**, between `// ==SIM START==` and `// ==SIM END==`. Deterministic: no DOM, no `Math.random`, fixed `DT = 1/30`. All randomness comes from `w.rng` (mulberry32, seeded per match and round). The sim emits `w.events` (`scrape`, `ram`, `dmg`, `death`) for the renderer.
   - `derive(spec)`: SPEC section 3 formulas.
   - `MAPS`: point-symmetric layouts; `Random` uses its own rng from the seed.
   - `castRay()`: ready for `LOOK`/`SCAN` (returns `{dist, type}` with SPEC section 5 type codes).
   - `BRAINS`: hard-coded milestone 1 brains. Each has `lines` (shown in the monitor) and `think()` returning the current line index. Milestone 2 replaces these with the BotASM interpreter writing the same `b.cmd` fields (`throttle`, `targetHeading`, `aim`).
   - `step(w)`: tick order from SPEC section 7 (snapshot → script → commands/physics → projectiles (todo) → damage/deaths).
2. **UI and rendering**: effects use `Math.random` only, never the sim rng. `stepAndObserve()` wraps `step()` and turns events into effects. The render interpolates between ticks.

## Testing

`node` can run the sim headless by extracting the code between the SIM markers into `new Function(...)`. Checks used so far: determinism (same seed twice = identical result), no NaN, bots never outside the arena, no permanent stuck states, across all maps × presets × seeds.

## Next: milestone 2

BotASM parser + interpreter (SPEC section 6), real line numbers and highlighting in the monitors, registers A–H, breakpoints in the gutter, a script editor (textarea per monitor is enough for now).
