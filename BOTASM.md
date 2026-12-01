# BotASM reference manual

Language version: **v006.1** (matches the game version in [README.md](README.md)). This manual describes BotASM exactly as the game runs it; [SPEC.md](SPEC.md) has the design reasons and the weapon and chassis numbers.

Every code block marked `botasm` in this file is compiled by `tests/doctest.js`, so the examples always load without errors.

## Contents

1. [Quick start](#1-quick-start)
2. [How a script runs](#2-how-a-script-runs)
3. [Syntax](#3-syntax)
4. [Coordinates and angles](#4-coordinates-and-angles)
5. [Registers](#5-registers)
6. [Instruction reference](#6-instruction-reference)
7. [Weapons from the script's side](#7-weapons-from-the-scripts-side)
8. [Sensors in depth](#8-sensors-in-depth)
9. [Recipes](#9-recipes)
10. [The script library](#10-the-script-library)
11. [Error messages](#11-error-messages)
12. [Gotchas](#12-gotchas)
13. [Language history](#13-language-history)

## 1. Quick start

a) Click **Edit** above a bot's script, type, click **Apply**. The **Manual** link next to it opens this page. The match restarts with the new script. Errors are listed under the editor with their line numbers as you type; **Apply** refuses a script until they are fixed. **Cancel** keeps the old script.

b) Hover any instruction or register in a monitor to see a short help tooltip.

c) Click a line number to set a breakpoint (red mark): the match pauses just before that line runs. Then use **Step** to advance one tick at a time and watch the registers change.

d) A first script: turn on the spot until the radar sees the enemy, then charge and shoot.

```botasm
; FIRST BOT: find the enemy, charge, shoot
loop:
    SCAN 0 30           ; radar cone straight ahead
    IF $FOUND = 0 GOTO search
    FACE $EBRG          ; turn toward the enemy
    THRUST 100
    FIRE 1
    GOTO loop
search:
    TURN 45             ; look somewhere else
    THRUST 30
```

The last line has no `GOTO`: reaching the end wraps to the first instruction.

## 2. How a script runs

a) **Ticks and steps.** The simulation runs at 30 ticks per second. In each tick each bot's CPU performs one *step*: it runs one instruction, or spends the step on an instruction that takes several (`SCAN` takes 2, `WAIT n` takes n). So `$TIME` (steps since the round started) is also the tick number, and 30 steps = 1 second.

b) **Non-blocking movement.** `THRUST`, `TURN`, `FACE`, `STOP` and `AIM` only set targets. The chassis keeps accelerating and turning toward them at its own rates while the script goes on. Continuous weapons (laser, flamethrower) likewise keep firing until `CEASE`.

c) **Wrap-around.** After the last instruction the program continues at the first one. A script is an endless loop unless it jumps.

d) **Order inside one tick:**
   d.1) both scripts run their step, reading the state at the start of the tick;
   d.2) movement, turning and collisions (this sets `$BUMP`);
   d.3) weapons, projectiles, mines;
   d.4) all damage of the tick is applied at once (this sets `$HIT` and `$HITBRG`); both bots can die in the same tick.
   Because scripts run first, `$BUMP` and `$HIT` always describe the *previous* tick.

e) **EMP freeze.** A bot hit by an EMP skips its next 30 steps (1 s). Its throttle, heading target, turret aim and continuous weapons keep their last state.

f) **A script can't stall the match.** No instruction takes more than its listed steps, and a tight `GOTO` loop still costs one step per tick.

g) **Determinism.** `RND`, gun spread and scan noise come from one generator seeded by the match seed and round, so the same seed always replays the same fight, in every browser.

h) **Broken scripts.** A script with compile errors is never run: the bot sits still. The game doesn't let you apply such a script, but a hand-edited bot file could contain one.

## 3. Syntax

a) One instruction per line. Instructions, registers and label names are case-insensitive (`fire 1`, `Fire 1` and `FIRE 1` are the same).

b) `;` starts a comment that runs to the end of the line.

c) A label is a name followed by a colon: `attack:`. It can sit on its own line or in front of an instruction (`attack: FIRE 1`). Names start with a letter or `_`, then letters, digits or `_`. A label on the last line, after all instructions, points to the first instruction.

d) Operands are separated by spaces or tabs. An operand is:
   d.1) a whole number, optionally negative: `100`, `-45` (no decimals, no `+` sign);
   d.2) a general register `A`–`H`;
   d.3) a read-only register with a `$`: `$EBRG`, `$HP`.

e) **Limit: 40 instructions.** Blank lines, comments and labels are free. The monitor header shows the count, e.g. `Hunter · 37/40`.

f) Everything is checked when the script is loaded: unknown instructions, wrong operand counts, bad registers, undefined or duplicate labels. Nothing can go wrong at run time except the soft failures reported in `$ERR`.

## 4. Coordinates and angles

a) The arena is 800 × 800 units (u). `$X` grows to the right (east), `$Y` grows **downward** (south). The centre is `400 400`.

b) Angles are in whole degrees, clockwise from north: 0 north (up), 90 east, 180 south, 270 west.

c) **Absolute** angles: `FACE`, `AIM`, `$HEAD`, `$EBRG`, `$EHEAD`, `$HITBRG`, and the result of `BRG`.

d) **Relative** angles (to the bot's current heading, positive = to the right): `TURN`, and the `dir` operand of `SCAN` and `LOOK`.

e) Any whole number is accepted as an angle: `FACE -90` is the same as `FACE 270`. Arithmetic on angles can leave the 0–359 range, so use `MOD r 360` when you compare them (see [12 b](#12-gotchas) for negative values).

f) To turn a relative angle into an absolute bearing: `SET A $HEAD`, `ADD A rel`. To aim the radar at an absolute bearing B: `SET C B`, `SUB C $HEAD`, `SCAN C width`.

g) At the start of a round each bot spawns in a corner, 100 u from both walls, facing the centre: one at (100, 700) facing 45, the other at (700, 100) facing 225. The corners swap every round.

## 5. Registers

### 5.1 General registers

`A`, `B`, `C`, `D`, `E`, `F`, `G`, `H`: eight whole-number registers, 0 at the start of every round. Values are 32-bit integers: results are rounded toward zero, and overflow wraps around past ±2 147 483 647.

### 5.2 Read-only registers

Read-only registers start with `$` and can be used wherever a value is expected. They can't be written.

**Own state** (read fresh by each instruction)

| Register | Meaning |
| --- | --- |
| `$X`, `$Y` | own position in u, rounded toward zero |
| `$HEAD` | own heading, 0–359 |
| `$SPEED` | own speed in u/s, always ≥ 0 (also when reversing) |
| `$HP` | hit points left, rounded up (a bot with 0.4 HP reads 1) |
| `$HPMAX` | maximum hit points |
| `$TIME` | steps since the round started (30 per second; the round ends at 3600) |

**Weapons** (read fresh by each instruction; slot 1 / slot 2)

| Register | Meaning |
| --- | --- |
| `$AMMO1`, `$AMMO2` | ammo left; −1 = unlimited (laser, saw, shield); flamethrower: whole seconds of fuel left; empty slot: 0 |
| `$CD1`, `$CD2` | steps until the slot can fire again; 0 = ready |
| `$HEAT` | laser heat 0–100 (the first laser if there are two; 0 without a laser) |
| `$ERR` | 1 if the **previous** instruction failed, else 0 (see [12 a](#12-gotchas)) |

**Radar** (set by `SCAN`, see [8.1](#81-scan))

| Register | Meaning |
| --- | --- |
| `$FOUND` | 1 if the last `SCAN` saw the enemy, else 0 |
| `$EDIST` | distance to the enemy's centre at the last successful `SCAN` |
| `$EBRG` | absolute bearing to the enemy at the last successful `SCAN` |
| `$EHEAD` | the enemy's heading at the last successful `SCAN` |
| `$EAGE` | steps since the enemy was last seen; 9999 = never (also the maximum) |

`$EDIST`, `$EBRG` and `$EHEAD` keep their values when a later `SCAN` misses; only `$FOUND` goes back to 0. `$EAGE` grows by one every step, so it tells how stale they are.

**Range finder** (set by `LOOK`, see [8.2](#82-look))

| Register | Meaning |
| --- | --- |
| `$RAY` | distance to the first thing on the line, up to 400 |
| `$RAYT` | what it is: 0 nothing (`$RAY` = 400), 1 wall or pillar, 2 crate, 3 bot, 4 mine |

**Always-on sensors** (describe the previous tick, see [2 d](#2-how-a-script-runs))

| Register | Meaning |
| --- | --- |
| `$BUMP` | contact during the last tick, as bits: 1 front, 2 right, 4 back, 8 left (5 = front and back) |
| `$HIT` | damage taken during the last tick, after shield and armour, rounded up; 0 if none |
| `$HITBRG` | absolute bearing from the bot to where the last hit came from; kept until the next hit |

## 6. Instruction reference

Notation: `v` any value (number or register), `r` a general register `A`–`H`, `s` slot `1` or `2` (a literal number, not a register), `label` a label name. "Steps" is how many ticks the instruction takes.

### Movement

#### THRUST v

Steps: 1. Sets the throttle to v, clamped to −100…100. 100 = full speed forward, negative values drive in reverse at up to 50 % of top speed, 0 lets the bot slow down. The throttle stays until changed.

#### TURN v

Steps: 1. Sets the target heading to the **current** heading + v (positive = right). The chassis turns toward it at its turn rate. `TURN 90` twice in a row (one step apart) turns only a little more than 90°, because the second one starts from where the bot is then, not from the first target.

#### FACE v

Steps: 1. Sets the target heading to the absolute bearing v. The chassis takes the shorter way round. Typical: `FACE $EBRG`.

#### STOP

Steps: 1. Same as `THRUST 0`: the bot brakes to a halt (at its acceleration rate) and keeps its heading target.

#### Surfaces

Movement depends on what the bot stands on: **mud** halves top speed and acceleration; **oil** cuts the turn rate to 30 % and grip to 15 %, so the bot slides. Neither is visible to `SCAN` or `LOOK`.

### Sensors

#### SCAN dir width

Steps: **2**. Radar cone centred on heading + dir, half-angle width (clamped to 1–45), range 600 u. Sets `$FOUND`, and when the enemy is found `$EDIST`, `$EBRG`, `$EHEAD` and `$EAGE`. The results are there for the next instruction. Details in [8.1](#81-scan).

#### LOOK dir

Steps: 1. Range finder along heading + dir, up to 400 u. Sets `$RAY` and `$RAYT`. Details in [8.2](#82-look).

### Weapons

#### FIRE s

Steps: 1. Uses the weapon in slot s. What that means depends on the weapon (table in [7](#7-weapons-from-the-scripts-side)): one shot, switching a continuous weapon on, dropping a mine, or an EMP pulse. If it can't (empty slot, not reloaded, out of ammo, overheated, mine limit), nothing happens and `$ERR` reads 1 at the next instruction.

#### CEASE s

Steps: 1. Switches off a continuous weapon (laser, flamethrower). On other weapons it does nothing. `$ERR` = 1 only if the slot is empty.

#### AIM s v

Steps: 1. Turret bots only: sets the turret's target bearing to the absolute bearing v; the turret turns at 180°/s, independently of the chassis. Guns, cannon, laser, rockets and the flamethrower fire along the turret. Saw, mines and EMP are never turreted. `$ERR` = 1 if the bot has no turret or slot s is empty. Both slots share the one turret.

### Data

#### SET r v

Steps: 1. r = v.

#### ADD r v, SUB r v, MUL r v

Steps: 1. r = r + v, r − v, r × v.

#### DIV r v

Steps: 1. r = r ÷ v, rounded toward zero (`7 ÷ −2` = −3). Division by 0 sets r to 0 and `$ERR` to 1.

#### MOD r v

Steps: 1. r = remainder of r ÷ v. The result has the sign of r: `−7 MOD 360` is −7 (see [12 b](#12-gotchas)). By 0: r = 0 and `$ERR` = 1.

#### RND r v

Steps: 1. r = a random whole number from 0 to v − 1, from the match's seeded generator. v ≤ 0 sets r to 0 and `$ERR` to 1.

#### BRG r x y

Steps: 1. r = absolute bearing from the bot to the point (x, y), 0–359. `BRG A 400 400` gives the direction of the arena centre.

### Flow

#### GOTO label

Steps: 1. Continues at label.

#### IF a op b GOTO label

Steps: 1. Jumps to label if the comparison is true, otherwise continues with the next line. a and b are any values; op is one of `=`, `<>` (not equal), `<`, `>`, `<=`, `>=`. Separate all six parts with spaces: `IF $EDIST < 120 GOTO close`.

#### CALL label, RET

Steps: 1 each. `CALL` jumps to label and remembers the line after it; `RET` goes back there. Calls can nest 4 deep. A fifth nested `CALL` is skipped (the script continues with the next line) and sets `$ERR`; a `RET` with nothing to return to is skipped and sets `$ERR`.

#### WAIT v

Steps: v, clamped to 1–30. Does nothing while movement, turning and continuous weapons go on. `$TIME`, `$EAGE`, `$BUMP` and `$HIT` keep updating, but the script doesn't look at them until the wait is over.

## 7. Weapons from the script's side

Each bot has two slots. The same weapon may fill both (each slot has its own ammo and cooldown), except the EMP. Cooldowns in steps (30 = 1 s); damage and ranges are in [SPEC section 4](SPEC.md#4-weapons).

| Weapon | `FIRE s` does | Cooldown | `$AMMO1/2` | `FIRE` fails (`$ERR` = 1) when |
| --- | --- | --- | --- | --- |
| Machine gun | one bullet (±4° spread) | 4 | bullets, 200 | `$CD1/2` > 0 or no ammo |
| Cannon | one shell; recoil pushes the bot back | 60 | shells, 20 | `$CD1/2` > 0 or no ammo |
| Rockets | one homing rocket | 60 | rockets, 8 | `$CD1/2` > 0 or no ammo |
| Laser | beam on until `CEASE`; heats while on | — | −1 | overheated (heat reached 100 and is cooling back to 0) |
| Flamethrower | flame on until `CEASE` or out of fuel | — | seconds of fuel, 10 | no fuel left |
| Mines | drops a mine behind the bot | 30 | mines, 6 | `$CD1/2` > 0, no mines, or 4 of yours already on the field |
| EMP | pulse, 150 u all round | 300 | charges, 2 | `$CD1/2` > 0 or no charges |
| Saw | nothing: always active at the front | — | −1 | never |
| Shield | nothing: always active at the front | — | −1 | never |

Notes:

a) Fast machine-gun burst: `FIRE 1`, `WAIT 3`, `FIRE 1`… (one shot every 4 steps, the cooldown).

b) Laser heat: 1.5 s of beam (45 steps) heats it from 0 to 100; it then switches off and must cool all the way to 0 (2 s) before it fires again. Keep it below 100 with `IF $HEAT > 85 GOTO cool` … `CEASE 1`, or fire until `$ERR` says it overheated and use the 2 s for something else.

c) Continuous weapons don't stop by themselves when the enemy is lost: `CEASE` them, or the laser overheats and the flamethrower burns its fuel.

d) Mines arm after 1 s and hurt their owner too. A mine drops 10 u behind the bot's rear edge, so don't reverse over it.

e) The EMP pulse also counts as fired when nobody is within 150 u: a wasted charge.

## 8. Sensors in depth

### 8.1 SCAN

a) The cone is centred on heading + dir, with half-angle width: `SCAN 0 30` covers 30° to each side of the nose.

b) The enemy counts as inside if any part of its hull is: the cone is widened by the enemy's angular size, so a bot right next to you is found even at the cone's edge.

c) Range 600 u to the enemy's nearest edge. Walls, pillars and crates block the radar; mud, oil and mines don't.

d) Cones wider than 15° add noise to `$EDIST`: up to ±(width / 5) % (±9 % at width 45). `$EBRG` and `$EHEAD` are always exact. Use a narrow cone when the distance matters.

e) `SCAN` takes 2 steps: it starts in the first, and the results appear at the end of the second, ready for the next instruction.

f) A good habit: scan where the enemy was last seen, not straight ahead (recipe [9.1](#91-track-the-enemy)).

### 8.2 LOOK

a) A single ray along heading + dir, up to 400 u. `$RAY` is the distance to the first thing it touches, `$RAYT` its type.

b) Walls (also the closing walls of sudden death), pillars, crates and the enemy bot stop it. Mines are seen only within 120 u (`$RAYT` = 4), yours and the enemy's.

c) Mud and oil are invisible to both sensors.

### 8.3 $BUMP, $HIT, $HITBRG

a) `$BUMP` bits come from the direction of the contact relative to the heading: front is ±45° around the nose, back ±45° around the tail, right and left the sides in between. Walls, obstacles and the other bot all count.

b) `$HIT` is the total damage of the last tick; continuous damage lands in pulses every 6 steps (0.2 s), so `$HIT` from a laser or flame is 0 most ticks. Burning (0.6 per pulse) shows as 1. To notice any damage, compare `$HP` with a value you saved earlier (recipe [9.8](#98-notice-damage-since-the-last-look)).

## 9. Recipes

Short building blocks. Each compiles on its own; combine and trim them to fit 40 instructions.

### 9.1 Track the enemy

Point the radar at the last known bearing, so a moving enemy stays in the cone:

```botasm
loop:
    SET C $EBRG         ; last bearing, made relative
    SUB C $HEAD
    SCAN C 20
    IF $FOUND = 0 GOTO lost
    FACE $EBRG
    GOTO loop
lost:
    TURN 60
```

### 9.2 Search sweep

Turn the radar round in 90° steps while driving toward the centre:

```botasm
sweep:
    ADD D 90            ; next quarter
    SCAN D 45           ; widest cone
    IF $FOUND = 1 GOTO found
    BRG A 400 400       ; meanwhile head for the centre
    FACE A
    THRUST 60
    GOTO sweep
found:
    FACE $EBRG
```

`D` grows without limit here, which is fine: `SCAN` accepts any angle.

### 9.3 Keep a distance band

Throttle by distance: close in when far, stand in range, back off when too close:

```botasm
loop:
    SCAN 0 15
    FACE $EBRG
    SET A 100           ; far: full ahead
    IF $EDIST > 300 GOTO go
    SET A 0             ; in range: stand
    IF $EDIST > 200 GOTO go
    SET A -100          ; too close: back off
go:
    THRUST A
```

### 9.4 Laser without overheating

```botasm
loop:
    SCAN 0 15
    FACE $EBRG
    IF $EDIST > 350 GOTO off
    IF $HEAT > 85 GOTO off
    FIRE 1
    GOTO loop
off:
    CEASE 1
```

### 9.5 Turret: drive one way, shoot another

```botasm
loop:
    SET C $EBRG
    SUB C $HEAD
    SCAN C 20
    IF $FOUND = 0 GOTO loop
    AIM 1 $EBRG         ; turret follows the enemy
    FIRE 1
    BRG A 400 400       ; chassis heads for the centre
    FACE A
    THRUST 50
```

### 9.6 Avoid obstacles

```botasm
loop:
    LOOK 0
    IF $RAYT = 3 GOTO ahead     ; the enemy: no need to dodge
    IF $RAY < 80 GOTO dodge
ahead:
    THRUST 100
    GOTO loop
dodge:
    TURN 90
    WAIT 6
```

### 9.7 Get unstuck

```botasm
loop:
    IF $BUMP = 0 GOTO free
    THRUST -100         ; back off a little,
    WAIT 10
    TURN 120            ; then go elsewhere
free:
    THRUST 80
```

### 9.8 Notice damage since the last look

`$HIT` only covers one tick; saving `$HP` catches everything:

```botasm
loop:
    SET A H             ; HP at the last check
    SUB A $HP           ; A = damage taken since
    SET H $HP
    IF A > 10 GOTO evade
    GOTO loop
evade:
    SET B $HITBRG       ; turn 90 away from the shooter
    ADD B 90
    FACE B
    THRUST 100
    WAIT 15
```

`H` is 0 on the first pass, so A is negative there: harmless.

### 9.9 Alternate sides

`MUL B -1` flips a sign, handy for zigzags and sidesteps that alternate left and right:

```botasm
    SET B 30            ; runs once (see below)
loop:
    MUL B -1
    SET A $EBRG
    ADD A B
    FACE A
    THRUST 100
    WAIT 10
    GOTO loop
```

The `GOTO loop` matters: without it the program would wrap to the first line and reset B every time.

### 9.10 Timers

Do something at most once a second with `$TIME`:

```botasm
loop:
    SET A $TIME
    SUB A F             ; steps since the last time
    IF A < 30 GOTO loop
    SET F $TIME
    FIRE 2              ; once a second at most
```

### 9.11 Subroutine

```botasm
loop:
    CALL aim
    FIRE 1
    GOTO loop
aim:
    SCAN 0 15
    FACE $EBRG
    RET
```

## 10. The script library

Each preset loads one of these by default; any bot can load any of them from the script menu, and they are good starting points to copy.

| Script | Default for | Idea |
| --- | --- | --- |
| Hunter | Brawler | dodge obstacles with `LOOK`, track the enemy, charge and fire everything within 120 u |
| Kiter | — | shoot from 160–280 u; fire the EMP and run when the enemy gets closer |
| Skirmisher | Scout | shoot from 140–300 u while backing off, spiral in from afar so shells miss, EMP and sidestep when crowded |
| Dancer | — | burst-fire while closing in, jink sideways, EMP up close |
| Sniper | Sniper | laser from 180–340 u with heat control, zigzag in, run and drop mines when chased |
| Turret | Tank | hold the centre while the turret aims cannon and rockets; back off when the enemy is within 160 u |
| Idle | — | does nothing (a target for testing) |

## 11. Error messages

Shown under the editor, with the line number. The script can't be applied until they are fixed.

| Message | Cause |
| --- | --- |
| `unknown instruction "X"` | X is not one of the instructions in section 6 (check the spelling) |
| `OP takes N operands` | wrong number of operands for OP |
| `use: IF a op b GOTO label` | `IF` line not in exactly that shape (6 parts separated by spaces) |
| `unknown comparison "op" (use = <> < > <= >=)` | op is not `=`, `<>`, `<`, `>`, `<=`, `>=` (`==` and `!=` don't exist) |
| `"x" is not a number or register` | decimals, typos, a label used as a value |
| `"x" is not a writable register (A-H)` | the first operand of `SET`, `ADD`, …, `BRG` must be `A`–`H` |
| `unknown register $X` | no such `$` register (section 5.2) |
| `slot must be 1 or 2, not "x"` | `FIRE`, `CEASE`, `AIM` take a literal 1 or 2, not a register |
| `"x" is not a valid label name` | label names start with a letter or `_` |
| `label "x" is not defined` | a jump to a label that doesn't exist |
| `label "x" defined twice` | two labels with the same name (case doesn't count) |
| `too many instructions: N (max 40)` | trim to 40; comments, blank lines and labels are free |

## 12. Gotchas

a) **`$ERR` reports the previous instruction.** Read it right after the instruction you want to check: `FIRE 1` then `IF $ERR = 1 GOTO reload`. Any instruction in between replaces it.

b) **`MOD` keeps the sign.** `SET A -30`, `MOD A 360` gives −30, not 330. To normalise an angle to 0–359 use `ADD A 360` then `MOD A 360` (fine for values down to −360).

c) **Everything is a whole number.** `DIV` rounds toward zero, `$X`, `$HEAD`, `$EDIST` and friends are truncated, `$HP` is rounded up.

d) **`SCAN` noise.** A cone wider than 15° makes `$EDIST` jitter by several %, which matters if you compare two distances to measure speed.

e) **Stale radar.** After the enemy is lost, `$EBRG` and `$EDIST` still hold the old values: check `$FOUND` or `$EAGE` before trusting them.

f) **The script never waits for the chassis.** `FACE $EBRG` followed at once by `FIRE 1` fires along the *current* heading, before the turn is done. For fixed weapons, wait a few steps or check `$HEAD` against `$EBRG` first.

g) **Wrap-around runs your setup lines again.** Lines before your main label run again every time the program wraps; end the loop with an explicit `GOTO` if they must run only once (recipe 9.9).

h) **`WAIT` makes the bot deaf.** During `WAIT 30` the script doesn't react to anything for a whole second.

i) **Sudden death** (option, from 90 s): the walls move in by 2 u/s on every side. `LOOK` and `SCAN` see them like any wall, and `$BUMP` reports being pushed. Scripts that go to fixed positions near the edges should check `$TIME`.

## 13. Language history

| Version | Change |
| --- | --- |
| v006.1 | no language change; this manual, linked from the **Manual** link above each script |
| v006.0 | `LOOK` reports mines within 120 u as `$RAYT` = 4, as specified (before, it never did); sudden-death walls count as walls for `LOOK`, `SCAN` and `$BUMP`; library: Skirmisher added, Sniper rewritten |
| v005.0 | help tooltips on instructions and registers in the monitors |
| v003.0 | weapons behind `FIRE`, `CEASE`, `AIM`; `$AMMO1/2`, `$CD1/2`, `$HEAT` became live |
| v002.0 | BotASM compiler and interpreter, sensors (`SCAN`, `LOOK`, `$BUMP`, `$HIT`), editor and breakpoints |
