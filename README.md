# Killer Bots Arena

A top-down 2D arena where two killer bots fight to the death — but nobody steers them.
Each bot runs its own short script in **BotASM**, a tiny assembly-like language, one instruction per step,
and both scripts run live in two monitor panels at the sides of the arena.

Pick stats from a 20-point budget, choose up to 2 weapons, write the script, press Run, and watch.

## How to run

Play online: **https://droogia.github.io/killer-bots-arena/** (always opens the latest version),
or open `killer-bots-arena.html` locally in Chrome, Edge or Firefox. No install, no server.

| Key / control | Action |
| --- | --- |
| Space / Pause | pause or resume |
| S / Step, Step 10 | advance 1 or 10 ticks (30 ticks = 1 s) |
| Speed | ×0.25 … ×4, or Max |
| N / New match | restart with the current map, seed and bots |
| Map, Seed, 🎲 | arena layout and match seed (same seed = same fight) |
| Monitor header | load a preset (stats + weapons) and a library script |
| Build | bot builder: name, stats (20-point budget), 2 weapon slots, turret; Save… / Load… a bot as a `.bot.json` file (script included) |
| Edit / Apply / Cancel | edit the bot's BotASM script; errors are listed live, Apply restarts the match |
| Click a line number | toggle a breakpoint (red); the run pauses before that line, Run or Step continues |

Scripts, presets and the map are remembered in the browser. The BotASM reference is in [SPEC.md](SPEC.md) section 6.

## Status

Milestones 1–5 of 7 done (see [SPEC.md](SPEC.md)):

- Arena 800 × 800 u with 5 maps (Open, Pillars, Crates, Bunkers, seeded Random), mud, oil, destructible crates
- Stat budget and derived values for the 4 presets (Scout, Sniper, Brawler, Tank)
- Momentum physics, collisions, ramming damage, best-of-3 rounds
- **BotASM** compiler and interpreter (SPEC section 6), 40-instruction limit, errors at load time
- Sensors: `SCAN` radar cone, `LOOK` range finder (sees mines within 120 u), `$BUMP`, `$HIT`/`$HITBRG`
- **Weapons**: machine gun, cannon (recoil), laser (heat/overheat), steering rockets (splash), mines, flamethrower (burning), saw, EMP (freezes the enemy's script), shield; ammo, cooldowns, turret aiming
- Monitors: live listing, registers, weapon status, script editor, breakpoints, FROZEN glitch during an EMP
- **Bot builder** with live derived values and hull preview; bots saved/loaded as JSON files (format in SPEC section 8.2)
- Script library: Hunter, Kiter, Sniper, Turret, Idle (each preset loads its own)
- Neon effects: tracers, shells, rocket trails, laser beams, flames, explosions, shield shimmer, EMP crackle, smoke and sparks on damaged bots

Not balanced yet (milestone 6): in a first 600-match test with the library scripts the Tank wins most fights.

## Version history

| Version | Date | Notes |
| --- | --- | --- |
| v004.0 | 2026-12-01 | Milestone 5: bot builder, save/load bots as JSON |
| v003.0 | 2026-12-01 | Milestone 4: weapons, projectiles, EMP, shield, destructible crates; file renamed to `killer-bots-arena.html` |
| v002.0 | 2026-12-01 | Milestones 2–3: BotASM interpreter, sensors, script editor, breakpoints, index.html for Pages |
| v001.0 | 2026-12-01 | Milestone 1: arena, physics, hard-coded bots, rendering |
| v000.1 | 2026-12-01 | Draft specification (SPEC.md) |
