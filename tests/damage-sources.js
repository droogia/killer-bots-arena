const fs = require('fs');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'killer-bots-arena.html'), 'utf8');
const sim = src.split('// ==SIM START==')[1].split('\n').slice(1).join('\n').split('// ==SIM END==')[0];
const A = new Function('MODS', sim + '\nMODS(WSTATS);\nreturn {createWorld, step, SCRIPTS, DEFAULT_SCRIPT, PRESETS};')(eval('(' + (process.argv[4] || '()=>{}') + ')'));
const [pa, pb] = [process.argv[2], process.argv[3]];
const tally = [{}, {}], shots = [{}, {}];
for (const map of ['Open', 'Pillars', 'Crates', 'Bunkers', 'Random']) for (let seed = 1; seed <= 6; seed++) {
  const w = A.createWorld({ seed, map, round: 1 + seed % 2, bots: [{ preset: pa, source: A.SCRIPTS[A.DEFAULT_SCRIPT[pa]] }, { preset: pb, source: A.SCRIPTS[A.DEFAULT_SCRIPT[pb]] }] });
  while (!w.over) { A.step(w); for (const e of w.events) { if (e.t === 'dmg') { const by = 1 - e.bot; tally[by][e.src] = (tally[by][e.src] || 0) + e.amount; } if (e.t === 'shot') shots[e.bot][e.kind] = (shots[e.bot][e.kind] || 0) + 1; } w.events.length = 0; }
}
const r = o => JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v)])));
console.log(pa, 'dealt', r(tally[0]), 'shots', r(shots[0])); console.log(pb, 'dealt', r(tally[1]), 'shots', r(shots[1]));
