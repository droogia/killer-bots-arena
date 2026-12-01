# Killer Bots Arena

A top-down 2D arena where two killer bots fight to the death — but nobody steers them.
Each bot runs its own short script in **BotASM**, a tiny assembly-like language, one instruction per step,
and both scripts run live in two monitor panels at the sides of the arena.

Pick stats from a 20-point budget, choose up to 2 weapons, write the script, press Run, and watch.

## How to run

Open `killer-bots-arena-v001_0.html` in Chrome, Edge or Firefox. No install, no server.

| Key / control | Action |
| --- | --- |
| Space / Pause | pause or resume |
| S / Step, Step 10 | advance 1 or 10 ticks (30 ticks = 1 s) |
| Speed | ×0.25 … ×4, or Max |
| N / New match | restart with the current map, seed and bots |
| Map, Seed, 🎲 | arena layout and match seed (same seed = same fight) |
| Monitor header | pick each bot's preset and brain |

## Status

Milestone 1 of 7 (see [SPEC.md](SPEC.md)):

- Arena 800 × 800 u with 5 maps (Open, Pillars, Crates, Bunkers, seeded Random), mud and oil
- Stat budget and derived values (mass, HP, speed, acceleration, turn) for the 4 presets
- Momentum physics, wall and obstacle collisions, ramming damage
- Hard-coded brains (Charger, Circler, Idle) shown as pseudo-BotASM in the monitors
- Neon rendering: class hull shapes, nose stripe, exhausts, turret, weapon glyphs, tread marks, sparks, explosions, screen shake, slow motion on the kill
- Best-of-3 rounds with time-out rules

Weapons don't fire yet (milestone 4); for now bots fight by ramming.

## Version history

| Version | Date | Notes |
| --- | --- | --- |
| v001.0 | 2026-12-01 | Milestone 1: arena, physics, hard-coded bots, rendering |
| v000.1 | 2026-12-01 | Draft specification (SPEC.md) |
