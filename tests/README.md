# Tests

Headless tests load only the simulation core of `killer-bots-arena.html` (the code between `// ==SIM START==` and `// ==SIM END==`) into Node.

| File | What it checks |
| --- | --- |
| `run-all.sh` | runs the three suites below |
| `asmtest.js` | BotASM compiler errors, instruction semantics, sensors, determinism over 320 matches |
| `wtest.js` | every weapon (damage, range, cooldown, heat, steering, mines, EMP, shield, turret, crates) + a 600-game preset tournament with win rates |
| `btest.js` | bot spec validation (budget, ranges, EMP limit, names) and custom bots in a world |
| `balance.js` | win rates with overridden balance numbers, e.g. `node balance.js '{"canDmg":18,"canCd":60,"rktDmg":15,"mgDmg":5,"lasDps":24,"lasHeat":45,"hpArm":10,"baseHp":100,"turret":180,"armRed":0.15,"flmDps":15,"sawDmg":20,"scout":"Kiter"}' 6` |
| `damage-sources.js` | damage dealt per weapon in one matchup: `node damage-sources.js Scout Tank` |
| `browser-check.py` | Playwright + Chrome: tooltip hover and a full tournament, saves two screenshots (`pip install playwright`; pass the Chrome path as argument if not `/usr/bin/google-chrome`) |
