# Killer Bots Arena

A top-down 2D arena where two killer bots fight to the death — but nobody steers them.
Each bot runs its own short script in **BotASM**, a tiny assembly-like language, one instruction per step,
and both scripts run live in two monitor panels at the sides of the arena.

Pick stats from a 20-point budget, choose up to 2 weapons, write the script, press Run, and watch.

## Status

**Design stage — no code yet.** The full draft specification is in [SPEC.md](SPEC.md).

## Planned features

- Single self-contained HTML/JS file, no install
- 5 balanced stats (speed, acceleration, turn, armour, power): heavier bots are tougher but slower
- 9 weapons/utilities: machine gun, cannon, laser, rockets, mines, flamethrower, saw, EMP, shield
- Radar scan, range finder, bumpers and damage sense
- Step-by-step execution with breakpoints and a deterministic, replayable match seed
- Simple vector bots with neon glow, particles and explosions

## Version history

| Version | Date | Notes |
| --- | --- | --- |
| v000.1 | 2026-12-01 | Draft specification (SPEC.md) |
