const fs = require('fs');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'killer-bots-arena.html'), 'utf8');
const sim = src.split('// ==SIM START==')[1].split('\n').slice(1).join('\n').split('// ==SIM END==')[0];
const P = JSON.parse(process.argv[2]);
const A = new Function('P', sim + `
  WSTATS.CAN.dmg = P.canDmg; WSTATS.CAN.cd = P.canCd; WSTATS.RKT.dmg = P.rktDmg; WSTATS.MG.dmg = P.mgDmg;
  WSTATS.LAS.dps = P.lasDps; WSTATS.LAS.heatUp = P.lasHeat; BALANCE.hpPerArm = P.hpArm; BALANCE.turretRate = P.turret;
  BALANCE.armRedPerArm = P.armRed; if (P.baseHp) BALANCE.baseHp = P.baseHp; WSTATS.FLM.dps = P.flmDps; WSTATS.SAW.dmg = P.sawDmg; if (P.rktSteer) WSTATS.RKT.steer = P.rktSteer; if (P.canSpeed) WSTATS.CAN.speed = P.canSpeed;
  DEFAULT_SCRIPT.Scout = P.scout; if (P.sniper) DEFAULT_SCRIPT.Sniper = P.sniper;
  return {createWorld, step, SCRIPTS, DEFAULT_SCRIPT, PRESETS};`)(P);
const Ps = Object.keys(A.PRESETS), maps = ['Open', 'Pillars', 'Crates', 'Bunkers', 'Random'];
const wins = {}, games = {}, pair = {}; let to = 0, tot = 0;
for (const map of maps) for (let seed = 1; seed <= (+process.argv[3] || 6); seed++) for (const a of Ps) for (const b of Ps) if (a !== b) {
  const w = A.createWorld({ seed, map, round: 1 + seed % 2, bots: [{ preset: a, source: A.SCRIPTS[A.DEFAULT_SCRIPT[a]] }, { preset: b, source: A.SCRIPTS[A.DEFAULT_SCRIPT[b]] }] });
  while (!w.over) A.step(w);
  tot++; if (w.over.reason === 'time') to++;
  games[a] = (games[a] || 0) + 1; games[b] = (games[b] || 0) + 1;
  const k = [a, b].sort().join('-'); pair[k] = pair[k] || {};
  if (w.over.winner >= 0) { const wn = [a, b][w.over.winner]; wins[wn] = (wins[wn] || 0) + 1; pair[k][wn] = (pair[k][wn] || 0) + 1; }
}
console.log('to', Math.round(to / tot * 100) + '%', Ps.map(p => p + ' ' + Math.round((wins[p] || 0) / games[p] * 100) + '%').join(' '), '|', Object.entries(pair).map(([k, v]) => k + JSON.stringify(v)).join(' '));
