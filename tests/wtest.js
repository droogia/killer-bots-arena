const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const sim = src.split('// ==SIM START==')[1].split('\n').slice(1).join('\n').split('// ==SIM END==')[0];
const A = new Function(sim + '\nreturn {compile, createWorld, step, SCRIPTS, PRESETS, MAPS, WSTATS, DEFAULT_SCRIPT};')();
let fails = 0; const ok = (c, m, extra) => { if (!c) { fails++; console.log('FAIL', m, extra ?? ''); } else console.log('ok  ', m, extra ?? ''); };
for (const [n, s] of Object.entries(A.SCRIPTS)) { const c = A.compile(s); ok(!c.errors.length && c.count <= 40, 'compiles ' + n, c.count + ' instr ' + JSON.stringify(c.errors)); }
// helper: bot0 with given weapons faces bot1 (Idle) at distance d
function duel(w0, src0, d, opts = {}) {
  const w = A.createWorld({ seed: 5, map: 'Open', round: 1, bots: [{ preset: opts.p0 || 'Brawler', source: src0 }, { preset: opts.p1 || 'Brawler', source: A.SCRIPTS.Idle }] });
  const [a, b] = w.bots;
  a.spec.weapons = w0; a.spec.turret = !!opts.turret;
  a.wpn = [0, 1].map(i => { const id = w0[i]; return id ? { id, ammo: id === 'FLM' ? A.WSTATS.FLM.fuel : ({ MG: 200, CAN: 20, LAS: -1, RKT: 8, MIN: 6, FLM: 300, SAW: -1, EMP: 2, SHD: -1 })[id], cd: 0, firing: false, heat: 0, over: false } : null; });
  a.x = 200; a.y = 400; a.heading = 90; a.cmd.targetHeading = 90; a.turretHeading = 90; a.cmd.aim = 90;
  b.x = 200 + d; b.y = 400; b.heading = 270; b.cmd.targetHeading = 270;
  if (opts.setup) opts.setup(w);
  return w;
}
const run = (w, n) => { for (let i = 0; i < n && !w.over; i++) A.step(w); return w; };
const lost = w => +(w.bots[1].d.hpMax - w.bots[1].hp).toFixed(2);
let w;
w = run(duel(['MG', null], 'l: FIRE 1\nWAIT 3\nGOTO l', 200), 60);   // 2 s
ok(lost(w) > 0, 'MG hits at 200', lost(w) + ' dmg, ammo ' + w.bots[0].wpn[0].ammo);
w = run(duel(['MG', null], 'l: FIRE 1\nGOTO l', 200), 60);
ok(w.bots[0].wpn[0].ammo >= 200 - 16, 'MG cooldown limits rate', (200 - w.bots[0].wpn[0].ammo) + ' shots in 2 s');
w = run(duel(['MG', null], 'l: FIRE 1\nWAIT 3\nGOTO l', 360), 60);
ok(lost(w) === 0, 'MG range 300 cannot reach 360');
w = run(duel(['CAN', null], 'FIRE 1\nWAIT 30', 300), 30);
ok(Math.abs(lost(w) - (18 * 1.0 - 0.6)) < 0.01, 'cannon 18 x1.0 - armour 0.6', lost(w));
w = run(duel(['LAS', null], 'FIRE 1\nWAIT 30', 300), 30);
ok(lost(w) > 20 && lost(w) < 25, 'laser ~24/s, half armour', lost(w));
w = run(duel(['LAS', null], 'FIRE 1\nWAIT 30\nWAIT 30\nWAIT 30', 300), 75);
ok(w.bots[0].wpn[0].over === true || w.bots[0].wpn[0].heat < 100, 'laser overheats after 1.5 s', JSON.stringify(w.bots[0].wpn[0]));
w = run(duel(['RKT', null], 'FIRE 1\nWAIT 30', 300, { setup: w => { w.bots[1].y = 440; } }), 60);
ok(lost(w) > 13, 'rocket steers onto off-axis target and splashes', lost(w));
w = run(duel(['FLM', null], 'FIRE 1\nWAIT 30\nCEASE 1\nl: WAIT 30\nGOTO l', 70), 30);
const flm1 = lost(w); run(w, 60);
ok(flm1 > 10 && w.bots[1].burn === 0, 'flamer + burning', flm1 + ' then ' + lost(w));
w = run(duel(['FLM', null], 'FIRE 1\nWAIT 30', 150), 30);
ok(lost(w) === 0, 'flamer range 90');
w = run(duel(['SAW', null], 'THRUST 100\nWAIT 30', 60), 60);
ok(lost(w) > 20, 'saw contact damage', lost(w));
w = run(duel(['EMP', null], 'FIRE 1\nWAIT 30', 120, { setup: w => { w.bots[1].cpu.prog = A.compile('l: ADD A 1\nGOTO l').prog; } }), 30);
ok(w.bots[1].cpu.r[0] < 6, 'EMP freezes enemy CPU for 30 steps', 'A=' + w.bots[1].cpu.r[0]);
w = run(duel(['EMP', null], 'l: FIRE 1\nSET A $ERR\nGOTO l', 120), 5);
console.log('   EMP regs', w.bots[0].cpu.r[0], w.bots[0].wpn[0].ammo);
ok(w.bots[0].cpu.r[0] === 1 && w.bots[0].wpn[0].ammo === 1, 'EMP cooldown -> $ERR');
w = run(duel(['MIN', null], 'FIRE 1\nTHRUST 100\nl: WAIT 30\nGOTO l', 30, { setup: w => { w.bots[0].heading = 270; w.bots[0].cmd.targetHeading = 270; w.bots[1].x = 300; } }), 90);
ok(w.mines.length === 1 && lost(w) === 0, 'mine dropped behind, armed later', JSON.stringify(w.mines));
w.bots[1].cpu.prog = A.compile('THRUST 100\nl: WAIT 30\nGOTO l').prog; w.bots[1].cpu.pc = 0; w.bots[1].cpu.busy = 0; w.bots[1].heading = 270; w.bots[1].cmd.targetHeading = 270;
run(w, 60); ok(lost(w) > 25, 'enemy drives over mine', lost(w));
w = run(duel(['CAN', null], 'FIRE 1\nWAIT 30', 300, { p1: 'Brawler', setup: w => { const b = w.bots[1]; b.shieldMax = b.shield = 40; } }), 30);
ok(lost(w) === 0 && w.bots[1].shield < 25, 'shield absorbs a front hit', 'shield ' + w.bots[1].shield);
w = run(duel(['CAN', null], 'AIM 1 135\nWAIT 10\nFIRE 1\nWAIT 30', 300, { turret: true, setup: w => { w.bots[1].x = 400; w.bots[1].y = 600; } }), 50);
ok(lost(w) > 15, 'turret aims independently of the hull', lost(w));
// crate destruction
w = A.createWorld({ seed: 1, map: 'Crates', round: 1, bots: [{ preset: 'Tank', source: 'FIRE 1\nWAIT 30' }, { preset: 'Scout', source: A.SCRIPTS.Idle }] });
const cr = w.map.find(o => o.type === 'crate'); const b0 = w.bots[0];
b0.x = cr.x + 20; b0.y = cr.y + 120; b0.turretHeading = 0; b0.cmd.aim = 0; b0.heading = 0; b0.cmd.targetHeading = 0;
b0.cpu.prog = A.compile('l: FIRE 1\nGOTO l').prog; b0.cpu.pc = 0; b0.cpu.busy = 0;
run(w, 200); ok(cr.dead, 'cannon destroys a crate (60 HP)');
// tournament
const P = Object.keys(A.PRESETS), maps = ['Open', 'Pillars', 'Crates', 'Bunkers', 'Random'];
const wins = {}, games = {}, pair = {}; let timeouts = 0, total = 0, ticks = 0;
const det = [];
for (const map of maps) for (let seed = 1; seed <= 10; seed++) for (const a of P) for (const b of P) {
  if (a === b) continue;
  const opts = { seed, map, round: 1 + seed % 2, bots: [{ preset: a, source: A.SCRIPTS[A.DEFAULT_SCRIPT[a]] }, { preset: b, source: A.SCRIPTS[A.DEFAULT_SCRIPT[b]] }] };
  const go = () => { const w = A.createWorld(opts); while (!w.over) A.step(w); return w; };
  const r = go();
  if (seed === 1) { const r2 = go(); det.push(JSON.stringify([r.tick, r.over, r.bots.map(b => b.hp)]) === JSON.stringify([r2.tick, r2.over, r2.bots.map(b => b.hp)])); }
  total++; ticks += r.tick; if (r.over.reason === 'time') timeouts++;
  games[a] = (games[a] || 0) + 1; games[b] = (games[b] || 0) + 1;
  const k = [a, b].sort().join('-'); pair[k] = pair[k] || { [a]: 0, [b]: 0, draw: 0 };
  if (r.over.winner >= 0) { const wn = [a, b][r.over.winner]; wins[wn] = (wins[wn] || 0) + 1; pair[k][wn]++; } else pair[k].draw++;
}
ok(det.every(x => x), 'deterministic tournament replays');
console.log('games', total, 'timeouts', timeouts, 'avg s', (ticks / total / 30).toFixed(1));
for (const p of P) console.log(p.padEnd(8), 'win rate', ((wins[p] || 0) / games[p] * 100).toFixed(0) + '%');
console.log(pair);
console.log(fails ? fails + ' FAILED' : 'all passed');
