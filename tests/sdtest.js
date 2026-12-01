// Sudden death (SPEC section 9 d): from 90 s the walls close in by 2 u/s on every side.
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const sim = src.split('// ==SIM START==')[1].split('\n').slice(1).join('\n').split('// ==SIM END==')[0];
const A = new Function(sim + '\nreturn {createWorld, step, castRay, runGame, SCRIPTS, PRESETS, MAPS, DEFAULT_SCRIPT, ARENA, TICK_HZ, ROUND_TICKS, SD_START};')();
let fails = 0; const ok = (c, m, extra) => { if (!c) { fails++; console.log('FAIL', m, extra ?? ''); } else console.log('ok  ', m, extra ?? ''); };
const idle = p => ({ preset: p, source: A.SCRIPTS.Idle });
const run = (w, n) => { const ev = []; for (let i = 0; i < n && !w.over; i++) { A.step(w); ev.push(...w.events); w.events.length = 0; } return ev; };

// inset grows only with the option on
let w = A.createWorld({ seed: 3, map: 'Open', round: 1, suddenDeath: true, bots: [idle('Scout'), idle('Tank')] });
let ev = run(w, A.SD_START);
ok(w.inset === 0 && !ev.some(e => e.t === 'sudden'), 'no inset before 90 s', w.inset);
ev = run(w, 1 + 15 * A.TICK_HZ);
ok(ev.filter(e => e.t === 'sudden').length === 1, 'one "sudden" event at 90 s');
ok(Math.abs(w.inset - 30) < 0.2, 'inset 30 u after 15 s', w.inset.toFixed(2));
const r = A.castRay(w, 400, 400, 90, 1000, null);
ok(Math.abs(r.dist - (400 - w.inset)) < 0.5 && r.type === 1, 'LOOK/ray stops at the closing wall', r.dist.toFixed(1));
let w2 = A.createWorld({ seed: 3, map: 'Open', round: 1, bots: [idle('Scout'), idle('Tank')] });
run(w2, A.SD_START + 450);
ok(w2.inset === 0, 'option off: walls stay put');

// a bot parked in a corner gets pushed along by the wall
w = A.createWorld({ seed: 3, map: 'Open', round: 1, suddenDeath: true, bots: [idle('Scout'), idle('Tank')] });
w.bots[0].x = w.bots[0].y = 20; w.bots[1].x = w.bots[1].y = 780 - 4;
run(w, A.ROUND_TICKS - 1);
const lo = w.inset, hi = A.ARENA - w.inset;
ok(w.bots.every(b => b.x - b.d.radius >= lo - 0.01 && b.x + b.d.radius <= hi + 0.01 && b.y - b.d.radius >= lo - 0.01 && b.y + b.d.radius <= hi + 0.01),
   'idle bots in the corners get pushed in by the walls', w.bots.map(b => b.x.toFixed(1) + ',' + b.y.toFixed(1)).join(' '));

// all presets x maps x seeds: inside the walls every tick, no NaN, deterministic
const P = Object.keys(A.PRESETS), maps = Object.keys(A.MAPS);
let bad = 0, games = 0, to = [0, 0];
for (const map of maps) for (let seed = 1; seed <= 3; seed++) for (const a of P) for (const b of P) if (a !== b) {
  const cfg = p => ({ preset: p, source: A.SCRIPTS[A.DEFAULT_SCRIPT[p]] });
  const w = A.createWorld({ seed, map, round: 1, suddenDeath: true, bots: [cfg(a), cfg(b)] });
  while (!w.over) {
    A.step(w); w.events.length = 0;
    for (const bt of w.bots) if (bt.alive) {
      const R = bt.d.radius - 0.01;
      if (!(Number.isFinite(bt.x) && Number.isFinite(bt.y) && bt.x - R >= w.inset && bt.x + R <= A.ARENA - w.inset && bt.y - R >= w.inset && bt.y + R <= A.ARENA - w.inset)) bad++;
    }
  }
  const g1 = A.runGame(cfg(a), cfg(b), seed, map, 1, true), g0 = A.runGame(cfg(a), cfg(b), seed, map, 1, false);
  if (g1.winner !== w.over.winner || g1.ticks !== w.tick) bad++;
  games++; if (g1.reason === 'time') to[1]++; if (g0.reason === 'time') to[0]++;
}
ok(bad === 0, `${games} sudden-death games: bots inside the walls, deterministic`, bad + ' bad');
console.log(`time-outs without / with sudden death: ${to[0]} / ${to[1]} of ${games}`);
console.log(fails ? `${fails} FAILED` : 'all passed');
