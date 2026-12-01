# Killer Bots Arena — Draft Specifications

Spec version v006.0 · 1 Dec 2026 · draft (game milestones 1–7 done)

## 1. Concept

Two programmable killer bots fight in a top-down 2D arena; the player never steers them, they only write each bot's script and loadout before the match. Each bot runs its own short script one instruction per simulation step, and both scripts scroll live in two monitor panels at the sides of the arena.

Design goals:

a) **Readable** — a script fits on one monitor screen (max 40 lines) and every step is visible as it executes.

b) **No dominant build** — every stat point and every kilo of weapon is paid for in speed, acceleration or turn rate.

c) **Deterministic** — same scripts + same seed = same match, so fights can be replayed and debugged step by step.

d) **Fair** — both bots act in the same tick, on the same sensor snapshot, from mirrored spawn points.

Platform: a single self-contained HTML/JS file with a Canvas renderer.

## 2. Arena

The arena is an 800 × 800 unit (u) square closed by indestructible walls, with obstacles laid out point-symmetrically so neither spawn has an advantage.

**Coordinates and angles**

a) Origin at the top-left corner, x grows right, y grows down.

b) Angles in degrees, compass style: 0 = north (up), 90 = east, clockwise, always normalised to 0–359.

c) Bots spawn in opposite corners, 100 u from both walls, facing the arena centre.

**Obstacles and terrain**

| Element | Shape | Blocks movement | Blocks shots and scans | Notes |
| --- | --- | --- | --- | --- |
| Wall | rectangle | yes | yes | indestructible |
| Pillar | circle, r 20–40 u | yes | yes | indestructible, good cover |
| Crate | square 40 u | yes | yes | 60 HP, destroyed by any damage source |
| Mud | rectangle | no | no | top speed and acceleration × 0.5 |
| Oil slick | circle | no | no | turn rate × 0.3, keeps sliding |

**Maps**

a) 4–6 hand-made presets (open arena, pillars, maze, crates field).

b) A seeded random generator that places half the obstacles and mirrors them through the centre.

**Physics**

a) Bots are circles; radius grows with mass (16 u light → 24 u heavy).

b) Simple momentum model: velocity follows the heading, throttle accelerates up to top speed, friction decelerates when throttle is 0.

c) Bot–wall collision stops the bot and deals 0 damage.

d) Bot–bot collision (ramming) pushes both apart by mass ratio and damages both: damage = 0.05 × relative speed × other bot's mass / 100, the faster bot taking half.

## 3. Bot chassis and stat budget

Every bot spends exactly 20 points on five stats, and its total mass then scales its mobility down: armour and heavy weapons make a bot tougher but slower, slower to accelerate and slower to turn.

**The five stats (1–8 points each, total 20)**

| Stat | Code | What it buys |
| --- | --- | --- |
| Speed | SPD | base top speed |
| Acceleration | ACC | base acceleration and braking |
| Turn | TRN | base turn rate (also aims fixed weapons) |
| Armour | ARM | hit points + flat damage reduction, but adds mass |
| Power | PWR | damage multiplier on every weapon and on ramming, adds a little mass |

**Derived values**

a) Mass (kg) = 100 + 12 × ARM + 5 × PWR + weapon masses + 15 if turret-mounted.

b) Mass factor k = 200 / mass (a 200 kg bot has k = 1).

c) Hit points = 100 + 10 × ARM.

d) Armour reduction = 0.15 × ARM subtracted from every hit (minimum 1 damage per hit), so armour counters rapid low-damage weapons.

e) Damage multiplier = 0.8 + 0.05 × PWR (0.85–1.20).

f) Top speed (u/s) = (40 + 10 × SPD) × √k.

g) Acceleration (u/s²) = (40 + 15 × ACC) × k.

h) Turn rate (°/s) = (60 + 20 × TRN) × √k.

Acceleration falls linearly with mass while speed and turn fall with its square root, so a heavy bot can still cruise but is clumsy to start, stop and dodge.

**Preset bots (worked examples)**

| Preset | SPD / ACC / TRN / ARM / PWR | Weapons | Mass (kg) | HP | Top speed (u/s) | Accel (u/s²) | Turn (°/s) | Dmg × |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Scout | 7 / 6 / 5 / 1 / 1 | Machine gun + EMP | 152 | 110 | 126 | 171 | 184 | 0.85 |
| Sniper | 3 / 3 / 6 / 3 / 5 | Laser + Mines | 206 | 130 | 69 | 83 | 177 | 1.05 |
| Brawler | 4 / 4 / 4 / 4 / 4 | Saw + Flamethrower | 213 | 140 | 78 | 94 | 136 | 1.00 |
| Tank | 2 / 2 / 3 / 8 / 5 | Cannon + Rockets, turret | 311 | 180 | 48 | 45 | 96 | 1.05 |

The Scout crosses the arena in about 6 s, the Tank in about 16 s. A Scout machine-gun hit does 3.05 damage to the Tank (about 60 hits to kill it), while one Tank cannon shell takes 19 of the Scout's 110 HP: the Scout must win by dodging, flanking and EMP, not by trading hits.

These constants (and the weapon numbers in section 4) were changed in the v005.0 balancing pass; the original draft had HP = 60 + 15 × ARM and armour 0.2 × ARM.

## 4. Weapons

Each bot carries at most 2 weapons, in slots 1 and 2. The same weapon may fill both slots (mass and ammo count twice, cooldowns run separately), except the EMP, limited to one per bot. An empty slot is allowed and saves mass. Damage values below are base values, before the shooter's damage multiplier and the target's armour reduction.

| Weapon | Mass (kg) | Damage | Rate / cooldown | Range (u) | Ammo | Special |
| --- | --- | --- | --- | --- | --- | --- |
| Machine gun | 15 | 5 per bullet | 7.5 shots/s | 300 | 200 | ±4° random spread, bullet 600 u/s |
| Cannon | 40 | 18 | 2 s | 450 | 20 | shell 400 u/s, recoil pushes the shooter back 10 u |
| Laser | 25 | 24 per second | continuous, overheats after 1.5 s, cools in 2 s | 350 | unlimited | instant hit (hitscan), ignores half of armour |
| Rockets | 35 | 15, splash 40 u radius | 2 s | 500 | 8 | 250 u/s, steers up to 60°/s toward an enemy inside a 30° cone |
| Mines | 20 | 35 | 1 s between drops | dropped behind | 6 | arm after 1 s, max 4 on the field, hurt their owner too |
| Flamethrower | 20 | 15 per second + burning 3/s for 2 s | continuous | 90, 30° cone | 10 s of fuel | passes over mines, cannot cross walls |
| Saw | 25 | 20 per contact | 0.5 s | contact, front 90° | unlimited | ramming damage × 1.5 while equipped |
| EMP | 20 | 0 | 10 s | 150, 360° | 2 per round | enemy CPU frozen 30 steps (1 s), throttle and turn keep their last value; max one EMP per bot |
| Shield (utility) | 30 | — | absorbs 40 damage, regenerates 5/s after 3 s without hits | front 120° | — | takes a weapon slot |

**Firing rules** (as implemented in v003.0)

a) `FIRE` on a shooting weapon (machine gun, cannon, rockets) fires one shot if the cooldown is over; otherwise `$ERR` = 1. The machine gun's cooldown is 4 ticks (7.5 shots/s), so a fast burst is `FIRE 1`, `WAIT 3`, `FIRE 1`…

b) Laser and flamethrower are continuous: `FIRE` switches them on, `CEASE` (or overheating / empty fuel) switches them off. Their damage lands in pulses every 0.2 s (laser 4.8, flame 3 per pulse, before multiplier and armour).

c) Burning deals 0.6 per pulse for 2 s and ignores armour and the 1-damage minimum.

d) Mines trigger when any bot's edge comes within 10 u of an armed mine (their owner too); the blast radius is 30 u.

e) The shield absorbs hits whose source lies within 60° of the hull's heading, before armour; it regenerates after 3 s without hits.

f) `$ERR` read by an instruction reports the result of the previous instruction, so `FIRE 1` followed by `IF $ERR = 1 GOTO reload` works.

g) The script's `$AMMO` for the flamethrower is the fuel left in whole seconds.

**Mounting**

a) **Fixed** (default): weapons fire along the bot's heading, so aiming means turning the whole chassis and TRN matters.

b) **Turret** (+15 kg for the whole bot): guns, cannon, laser, rockets and flamethrower aim independently at 180°/s; saw, mines and EMP are never turreted.

**Weapon state readable by the script**: ammo left, cooldown remaining, laser heat, mines on field (see section 6).

## 5. Sensors

A bot never knows where the enemy is unless its script looks for it: there is no global map, only four sensors that write their results into read-only registers.

| Sensor | Instruction | Cost (steps) | Range | Returns |
| --- | --- | --- | --- | --- |
| Radar cone | `SCAN dir width` | 2 | 600 u | `$FOUND` 0/1, `$EDIST` distance, `$EBRG` absolute bearing, `$EHEAD` enemy heading, `$EAGE` steps since last contact |
| Range finder | `LOOK dir` | 1 | 400 u | `$RAY` distance to the first thing hit, `$RAYT` its type: 0 nothing, 1 wall/pillar, 2 crate, 3 bot, 4 mine |
| Bumpers | always on | 0 | contact | `$BUMP` bitmask: 1 front, 2 right, 4 back, 8 left |
| Damage sense | always on | 0 | — | `$HIT` damage taken last step, `$HITBRG` bearing the last hit came from |

**Rules**

a) `dir` is relative to the bot's heading (0 = straight ahead, 90 = right); results are absolute bearings so they can feed `FACE` directly.

b) `SCAN` width is the half-angle of the cone, 1–45°; a cone wider than 15° adds ±(width / 5)% noise to `$EDIST`, so narrow scans are precise and wide scans are for searching.

c) Walls, pillars and crates block both `SCAN` and `LOOK`; mud and oil do not.

d) Mines (the enemy's and your own) are seen only by `LOOK`, within 120 u (v006.0 fix: before, `LOOK` never reported them).

e) `$EBRG`, `$EDIST` and `$EHEAD` keep their last values after contact is lost; `$EAGE` grows every step, so scripts can decide when the information is too old.

## 6. Script language (BotASM)

Scripts are written in a tiny assembly-like language, one instruction per line, so the monitor can highlight exactly which line ran in each step. This section is the design; the full user reference with exact behaviour, recipes and error messages is [BOTASM.md](BOTASM.md).

**Syntax**

a) Max 40 instruction lines per script; blank lines, comments (`;` to end of line) and labels (`name:`) are free.

b) Values are integers (results rounded toward zero); an operand is a number, a register `A`–`H`, or a read-only `$` register.

c) Case-insensitive; one instruction per line; unknown instructions are rejected when the script is loaded, never at run time.

**Instructions**

| Group | Instruction | Effect | Steps |
| --- | --- | --- | --- |
| Movement | `THRUST v` | set throttle, −100 (full reverse, max 50% speed) to 100 | 1 |
| Movement | `TURN deg` | set target heading = current heading + deg | 1 |
| Movement | `FACE deg` | set target heading to an absolute bearing | 1 |
| Movement | `STOP` | throttle 0 and brake | 1 |
| Sensors | `SCAN dir width`, `LOOK dir` | see section 5 | 2 / 1 |
| Weapons | `FIRE s` | fire slot 1 or 2; continuous weapons keep firing until `CEASE s` | 1 |
| Weapons | `CEASE s` | stop a continuous weapon | 1 |
| Weapons | `AIM s deg` | turret target bearing (absolute), turret bots only | 1 |
| Data | `SET r v`, `ADD r v`, `SUB r v`, `MUL r v`, `DIV r v`, `MOD r v` | r = r op v (DIV/MOD by 0 gives 0 and sets `$ERR`) | 1 |
| Data | `RND r max` | r = random 0…max−1 from the match seed | 1 |
| Data | `BRG r x y` | r = absolute bearing from the bot to point (x, y) | 1 |
| Flow | `GOTO label` | jump | 1 |
| Flow | `IF a op b GOTO label` | op is `=`, `<>`, `<`, `>`, `<=`, `>=` | 1 |
| Flow | `CALL label`, `RET` | subroutine, stack depth 4 | 1 |
| Flow | `WAIT n` | do nothing for n steps (1–30) | n |

**Read-only registers** (besides the sensor ones in section 5)

| Register | Meaning |
| --- | --- |
| `$X`, `$Y` | own position (u) |
| `$HEAD`, `$SPEED` | own heading (°) and current speed (u/s) |
| `$HP`, `$HPMAX` | own hit points |
| `$AMMO1`, `$AMMO2` | ammo left per slot (−1 = unlimited) |
| `$CD1`, `$CD2` | steps until the slot can fire again |
| `$HEAT` | laser heat, 0–100 |
| `$TIME` | steps since the round started |
| `$ERR` | 1 if the last instruction failed (empty slot, no turret, no ammo, div by 0) |

**Movement is non-blocking**: `THRUST`, `TURN` and `FACE` only set targets; the chassis keeps moving and turning toward them at its own rates while the script carries on.

**Example: "Hunter" (15 instructions)**

```
; HUNTER - wander until the enemy is seen, then charge and shoot
search:
    LOOK 0                  ; anything right in front?
    IF $RAY < 80 GOTO dodge
    SCAN 0 30               ; wide search cone ahead
    IF $FOUND = 1 GOTO attack
    TURN 20
    THRUST 60
    GOTO search
dodge:
    TURN 90
    WAIT 6
    GOTO search
attack:
    FACE $EBRG
    THRUST 100
    IF $EDIST > 300 GOTO search
    FIRE 1
    GOTO search
```

## 7. Execution model

The simulation runs at 30 ticks per second, and in every tick each bot's CPU executes exactly one step of its script; both bots read the same sensor snapshot and their actions resolve together.

**Order inside one tick**

1. Snapshot: sensor registers of both bots are frozen from the state at the start of the tick.
2. Script step: each bot executes one step (a 2-step instruction such as `SCAN` occupies this tick and the next, its results appear at the end of the second).
3. Commands: new throttle, target heading, aim and fire orders are applied.
4. Physics: movement, turning, collisions, ramming damage.
5. Projectiles: move, hit, splash, mines and burning.
6. Damage and deaths: all damage of the tick is applied at once, so both bots can die in the same tick (a draw for that round).

**Rules**

a) Reaching the last line without a jump wraps to line 1 (implicit loop).

b) No instruction can take more than its listed steps, so a script can never stall the match; a `WAIT` loop is still one step per tick.

c) An EMP freeze skips the frozen bot's script steps; its chassis keeps the last throttle and heading target.

d) Randomness (`RND`, gun spread, scan noise, map generator) comes from one seeded generator per match, so a replay is exact.

e) The same holds across browsers (since v006.0): the simulation computes sine, arctangent and distances with its own functions built only from + − × ÷ and square root, which IEEE 754 makes bit-identical in every JavaScript engine (the built-in `Math.sin`, `Math.atan2` and `Math.hypot` may differ in the last bit between browsers, and one bit was enough to change a winner).

**Sudden death** (optional, on by default, see section 9 d)

a) From 90 s (tick 2700) all four arena edges move inward by 2 u/s, so by the 120 s time-out the arena is 680 × 680 u (60 u lost on every side).

b) The moving edges are ordinary arena edges: they push bots inward (they win over obstacles, a bot can be squeezed against a pillar), they stop `LOOK`, `SCAN` and shots, and they count as type 1 (wall) for `$RAYT`.

c) Shots and mines left outside the closing walls are removed; a mine dropped near a wall is placed inside them.

d) The renderer shows a blinking dashed line where the walls will stop and a countdown from 80 s, then the closing walls as a glowing red edge with chevrons over a striped hazard zone.

**Playback controls**

a) Speed: ×0.25, ×0.5, ×1, ×2, ×4, and Max (no rendering, for quick tests).

b) Pause, Step (advance exactly 1 tick), Step 10.

c) Breakpoints: click a line number in either monitor; the match pauses before that line runs.

## 8. Screen layout

The screen has three columns, script monitor · arena · script monitor, plus a control bar underneath; each monitor's colour matches its bot in the arena.

```
+----------------------+  +--------------------------------+  +----------------------+
| Bot 1 · Hunter       |  | Arena 800 x 800 u              |  | Bot 2 · Tank         |
| [######----] HP/ammo |  |                          (B2)  |  | [########--] HP/ammo |
|----------------------|  |      []              o         |  |----------------------|
|  search:             |  |               ( )              |  |  loop:               |
|    LOOK 0            |  |         o     scan cone        |  |    SCAN 0 10         |
| >  SCAN 0 30         |  |       /                 []     |  | >  AIM 1 $EBRG       |
|    IF $FOUND = 1 ... |  |   (B1)                         |  |    FIRE 1            |
|    TURN 20           |  |                                |  |    THRUST 30         |
|----------------------|  |                                |  |    GOTO loop         |
| A=0 B=12 C=0 D=0     |  |                                |  |----------------------|
| $EDIST=214 $EBRG=43  |  |                                |  | A=3 B=0 C=0 D=0      |
+----------------------+  +--------------------------------+  +----------------------+
+------------------------------------------------------------------------------------+
| Edit bots · Pause · Step · Step 10 · Speed x0.25-x4 · Max · Seed · Round 1/3 · 0:42 |
+------------------------------------------------------------------------------------+
```

**Each monitor shows**

a) Header in the bot's colour: name, preset, HP bar, ammo per slot, cooldowns, and a FROZEN badge during an EMP.

b) Script listing with line numbers; the line about to run is highlighted, a 2-step instruction stays highlighted for both ticks, and the listing scrolls to keep it in view.

c) Registers A–H and the sensor registers, with values that changed in the last step flashed for one step.

d) Breakpoint dots clickable in the line-number gutter.

**Look and readability**

a) Green or amber phosphor style on a dark background, with a subtle scanline effect that can be turned off.

b) Minimum font size 16 px for code and registers, 14 px for anything else, and the whole layout scales with the window so text stays readable on large 4K monitors.

### 8.1 Bot graphics and effects

The graphics look simple and the effects look fancy: every bot is a flat geometric hull you can read at a glance, and the spectacle comes from glow, particles and light, which never touch the simulation.

**Hull shapes by mass class**

| Class | Mass (kg) | Hull | Radius (u) | Presets |
| --- | --- | --- | --- | --- |
| Light | under 180 | slim arrowhead (dart) | 16 | Scout |
| Medium | 180–250 | pentagon with a pointed nose | 20 | Sniper, Brawler |
| Heavy | over 250 | wide hexagon with a blunt wedge nose | 24 | Tank |

**Reading direction at a glance**

a) Nose: a bright stripe in the bot's colour along the front edge, plus a faint headlight cone ahead of it.

b) Rear: two exhaust glows whose length follows the throttle; in reverse they glow at the nose instead.

c) Turret: a darker circle in the hull centre with one barrel line, rotating on its own; the barrel always shows where the bot aims, independent of the hull.

d) Fixed weapons: barrels drawn on the hull nose, so a fixed bot's aim is its nose.

e) Weapon glyphs: machine gun = two thin barrels; cannon = one thick short barrel; laser = long thin barrel with a tip that glows brighter with heat; rockets = square pod with four dots; flamethrower = flared nozzle; saw = spinning toothed disc on the nose; mines = hatch at the rear; EMP = small dish on top; shield = front arc, visible as a shimmer only when hit.

f) Damage states: sparks below 50% HP, a smoke trail below 25%.

**Effects**

a) Neon look: dark floor with a faint grid, every shape drawn with additive blending and a soft glow.

b) Motion: short afterimage trails; tread marks on the floor fading over 5 s.

c) Weapons: muzzle flashes and tracers, cannon smoke puff and recoil kick, flickering laser beam with a glowing impact point, rocket exhaust trails, flame particles, saw sparks.

d) Hits: 2-frame white flash of the hull, spark burst from the impact side, floating damage number.

e) Explosions: flash, expanding shockwave ring, debris made of pieces of the hull outline, scorch mark that stays for the round.

f) EMP: expanding blue ring; the frozen bot crackles with static and its monitor glitches (jittering scanlines, FROZEN overlay) for the whole freeze.

g) Camera: light screen shake on cannon hits and explosions; 0.5 s slow motion on the killing blow.

h) Armed mines blink a dim light (the viewer always sees them; enemy scripts see them only through `LOOK`).

**Rules**

a) Cosmetic only: effects use their own random generator, never the match seed, so replays stay identical.

b) Rendering runs at display refresh (60 fps or more), interpolating between the 30 Hz simulation ticks.

c) Effects quality Off / Low / High with a 1500-particle cap; screen shake and scanlines can be turned off separately.

d) Damage numbers that land within about 0.3 s on the same bot are added into one number (continuous weapons would otherwise stack unreadable numbers); bigger totals are drawn larger.

### 8.3 Sound

All sound effects are synthesised with the Web Audio API (oscillators and filtered noise, no audio files), driven by the same simulation events as the visual effects, so they never affect the match.

| Event | Sound |
| --- | --- |
| Machine gun | short filtered noise crack with a low click |
| Cannon | deep falling boom plus a sharp crack |
| Rockets | rising whoosh |
| Laser | continuous buzzing hum while the beam is on, pitch rising with heat |
| Flamethrower | continuous roar while it fires |
| Explosions (rockets, mines, destroyed bot) | noise burst with a sub-bass thump, bigger for a destroyed bot |
| EMP | descending warbling zap |
| Hits | metallic tick, louder for bigger hits |
| Saw, shield, ramming, scraping, mine drop, crate destroyed | grind, shimmer, thud, scrape, double click, crunch |
| Round start / round end / match end | rising arpeggio / falling chime / short fanfare |
| Sudden death | 5 countdown beeps from 85 s, then a siren at 90 s |

Rules: sounds are panned left/right by the bot's x position; each sound type is rate-limited so ×2 and ×4 playback stay listenable; nothing plays at Max speed; a volume slider and a mute toggle (key M) sit in the control bar and are remembered. Browsers only start audio after the first click or key press.

### 8.2 Bot builder and bot files

The **Build** button in a monitor opens the builder: name (max 16 characters), the five stats as sliders that cannot exceed the 20-point budget, two weapon slots (empty allowed, duplicates allowed, max one EMP), turret on/off, live derived values and a hull preview. **Apply** restarts the match; presets are just starting points.

Bots are saved and loaded as `.bot.json` files that include the script:

```json
{
  "format": "killer-bots-arena/bot",
  "version": 1,
  "name": "Laser Lizard",
  "stats": { "SPD": 4, "ACC": 6, "TRN": 5, "ARM": 4, "PWR": 1 },
  "weapons": ["LAS", "EMP"],
  "turret": true,
  "scriptName": "Kiter",
  "script": "; BotASM source ..."
}
```

Weapon codes: `MG`, `CAN`, `LAS`, `RKT`, `MIN`, `FLM`, `SAW`, `EMP`, `SHD`, or `null` for an empty slot. A file is rejected (with the reasons shown) if the stats break the budget, a weapon is unknown, there are two EMPs, or the script does not compile.

## 9. Match rules, balancing and next steps

**Match rules**

a) A match is best of 3 rounds; each round lasts at most 120 s (3600 ticks).

b) A round is won by destroying the enemy; a double kill in the same tick is a drawn round.

c) At time-out the winner is the bot with the higher HP percentage; if equal, the one that dealt more damage; if still equal, a draw.

d) Optional sudden death: from 90 s the walls close in by 2 u/s on every side (details in section 7). On by default; the **Sudden death** checkbox in the control bar (restarts the match) and in the tournament settings switches it.

e) Bots swap spawn corners between rounds; scripts and loadouts cannot change during a match.

**Balancing levers** (the numbers to tune first)

a) Mass formula weights: 12 kg per ARM and the weapon masses decide how much toughness costs in mobility.

b) Armour reduction 0.15 × ARM: the main counter to the machine gun and flamethrower.

c) Fixed vs turret: a turret frees aiming from TRN but costs 15 kg.

d) Ammo caps and cooldowns: stop one-weapon spam and reward a second weapon.

e) SCAN cost (2 steps) and noise: how expensive information is.

f) Tournament tool (done in v005.0, **Tournament** button): plays every chosen entrant against every other on the chosen maps and seeds, from both corners, and shows win %, W/L/D, average damage and a head-to-head table; target: no preset above 65% overall.

g) v006.0 reached the target with better library scripts only (no number changed): the Scout's default is now **Skirmisher** (shoots from 140–300 u while backing off, spirals in from afar so shells miss, EMP and sidestep when crowded) and **Sniper** zigzags in instead of crawling under fire. Over 1800 games (5 maps × 30 seeds, both corners): Scout 40%, Sniper 36%, Brawler 47%, Tank 63% (v005.0: 14 / 20 / 72 / 74%). The Sniper still almost never beats the Tank (about 3%, the Tank wins 77%, the rest are draws): cannon and rockets outrange the laser.

**Decisions taken** (1 Dec 2026)

a) Script language: assembly-style BotASM, as in section 6.

b) Two copies of the same weapon: allowed (section 4).

c) EMP: kept, but limited: 2 charges per round, 10 s cooldown, one per bot.

d) Platform: single HTML/JS file.

e) CPU-speed stat: not for now; every bot runs one step per tick.

**Milestones**

1. Arena, physics and two bots driven by hard-coded logic.
2. BotASM parser and interpreter, the two monitors, Step / Pause / breakpoints.
3. Sensors and the stat budget with derived values.
4. Weapons, projectiles, damage, match rules.
5. Bot editor (stats, loadout, script) with the 4 presets and save/load to JSON.
6. Tournament mode and the first balancing pass.
7. Maps, sudden death, sound and visual polish (done in v006.0).
