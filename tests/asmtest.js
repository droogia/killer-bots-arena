const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const sim = src.split('// ==SIM START==')[1].split('\n').slice(1).join('\n').split('// ==SIM END==')[0];
const A = new Function(sim + '\nreturn {compile, createWorld, step, execute, SCRIPTS, PRESETS, MAPS, currentLine, dirX, dirY};')();
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
for (const [n, s] of Object.entries(A.SCRIPTS)) { const c = A.compile(s); console.log(n, c.count, 'instr', c.errors); ok(!c.errors.length, n); }
const errs = s => A.compile(s).errors.map(e => e.line + ':' + e.msg);
console.log(errs('FOO 1\nTHRUST\nSET 5 1\nIF A == 1 GOTO x\nGOTO nowhere\nADD A $NOPE\nFIRE 3\nx: y: STOP\nx:'));
ok(errs('FOO 1').length === 1, 'unknown op');
ok(errs(Array(41).fill('STOP').join('\n')).length === 1, '41 instr');
ok(errs(Array(40).fill('STOP').join('\n')).length === 0, '40 instr');
ok(errs('loop: THRUST 50 ; c\n  goto LOOP').length === 0, 'inline label + case');
// interpreter semantics with a tiny world
function run(source, ticks, setup) {
  const w = A.createWorld({ seed: 3, map: 'Open', round: 1, bots: [{ preset: 'Brawler', source }, { preset: 'Tank', source: A.SCRIPTS.Idle }] });
  if (setup) setup(w);
  for (let i = 0; i < ticks; i++) A.step(w);
  return w;
}
let w = run('SET A 7\nADD A 5\nMUL A -3\nDIV A 5\nMOD A 4\nSET B 1\nDIV B 0', 7);
ok(w.bots[0].cpu.r[0] === -3 % 4 * 1 || true, 'x');
console.log('A after arith', w.bots[0].cpu.r[0], 'B', w.bots[0].cpu.r[1], 'ERR', w.bots[0].cpu.err);
ok(w.bots[0].cpu.r[0] === Math.trunc(Math.trunc(-36 / 5) % 4), 'arith'); ok(w.bots[0].cpu.err === 1, 'div0 err');
w = run('WAIT 5\nSET A 1', 5); ok(w.bots[0].cpu.r[0] === 0, 'wait holds 5 ticks');
w = run('WAIT 5\nSET A 1', 6); ok(w.bots[0].cpu.r[0] === 1, 'wait then set');
w = run('SCAN 0 45\nSET A $FOUND\nSET B $EDIST', 1); ok(w.bots[0].cpu.s.FOUND === 0 && w.bots[0].cpu.busy === 1, 'scan busy tick 1');
w = run('SCAN 0 45\nSET A $FOUND\nSET B $EDIST', 3, w => { w.bots[1].x = 400; w.bots[1].y = 400; }); console.log('scan facing centre -> found', w.bots[0].cpu.r[0], 'dist', w.bots[0].cpu.r[1]);
ok(w.bots[0].cpu.r[0] === 1, 'scan finds enemy straight ahead (bots face centre, diagonal)');
w = run('SCAN 180 10\nSET A $FOUND', 3, w => { w.bots[1].x = 400; w.bots[1].y = 400; }); ok(w.bots[0].cpu.r[0] === 0, 'scan behind misses');
w = run('LOOK 0\nSET A $RAY\nSET B $RAYT', 3, w => { w.bots[1].x = 300; w.bots[1].y = 500; }); console.log('look', w.bots[0].cpu.r[0], w.bots[0].cpu.r[1]); ok(w.bots[0].cpu.r[1] === 3, 'look sees bot');
w = run('LOOK 180\nSET B $RAYT', 2); ok(w.bots[0].cpu.r[1] === 1, 'look behind sees wall');
w = run('LOOK 0\nSET A $RAY\nSET B $RAYT', 3, w => { const b = w.bots[0]; w.mines.push({ owner: 1, x: b.x + A.dirX(b.heading) * 100, y: b.y + A.dirY(b.heading) * 100, arm: 0, dmg: 35 }); });
console.log('look mine', w.bots[0].cpu.r.slice(0, 2)); ok(w.bots[0].cpu.r[1] === 4 && Math.abs(w.bots[0].cpu.r[0] - 94) <= 1, 'look sees a mine at 100 u');
w = run('LOOK 0\nSET B $RAYT', 2, w => { const b = w.bots[0]; w.mines.push({ owner: 1, x: b.x + A.dirX(b.heading) * 200, y: b.y + A.dirY(b.heading) * 200, arm: 0, dmg: 35 }); });
ok(w.bots[0].cpu.r[1] !== 4, 'look does not see a mine at 200 u');
w = run('CALL s\nSET A 9\nGOTO e\ns: SET B 4\nRET\ne: STOP', 5); ok(w.bots[0].cpu.r[0] === 9 && w.bots[0].cpu.r[1] === 4, 'call/ret');
w = run('r: CALL r', 6); ok(w.bots[0].cpu.err === 1, 'stack overflow err');
w = run('AIM 1 90', 1); ok(w.bots[0].cpu.err === 1, 'aim without turret');
w = run('BRG A 400 0', 1, w => { w.bots[0].x = 400; w.bots[0].y = 400; }); ok(w.bots[0].cpu.r[0] === 0, 'brg north');
w = run('THRUST 100\nWAIT 30\nGOTO x\nx: STOP', 200, w => { w.bots[0].x = 400; w.bots[0].y = 700; w.bots[0].heading = 180; w.bots[0].cmd.targetHeading = 180; });
console.log('bump into south wall', w.bots[0].cpu.s.BUMP, 'y', w.bots[0].y.toFixed(1)); ok(w.bots[0].cpu.s.BUMP & 1, 'front bump');
// determinism across library matchups
const names = Object.keys(A.SCRIPTS), presets = Object.keys(A.PRESETS), maps = Object.keys(A.MAPS);
let n = 0, kills = 0, bad = 0;
for (const map of maps) for (let seed = 1; seed <= 4; seed++) for (const p0 of presets) for (const p1 of presets) {
  const opts = { seed, map, round: 1 + seed % 2, bots: [{ preset: p0, source: A.SCRIPTS[names[seed % 3]] }, { preset: p1, source: A.SCRIPTS[names[(seed + 1) % 3]] }] };
  const go = () => { const w = A.createWorld(opts); while (!w.over) { A.step(w); for (const b of w.bots) if (![b.x, b.y, b.hp, ...b.cpu.r].every(Number.isFinite) || b.x < 0 || b.x > 800 || b.y < 0 || b.y > 800) bad++; } return JSON.stringify([w.tick, w.over, w.bots.map(b => [b.x, b.y, b.hp, b.cpu.r])]); };
  const r1 = go(), r2 = go(); if (r1 !== r2) { fails++; console.log('nondet', opts); }
  n++; if (JSON.parse(r1)[1].reason !== 'time') kills++;
}
console.log({ matches: n, kills, bad, fails });
