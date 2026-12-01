// BOTASM.md must match the game: run with  node tests/doctest.js killer-bots-arena.html BOTASM.md
// Checks that every example compiles, and that every instruction, read-only register, library script,
// compiler error message, weapon cooldown, limit and the version are documented.
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');
const man = fs.readFileSync(process.argv[3], 'utf8');
const sim = src.split('// ==SIM START==')[1].split('\n').slice(1).join('\n').split('// ==SIM END==')[0];
const A = new Function(sim + '\nreturn {compile, OPS, READONLY, SCRIPTS, DEFAULT_SCRIPT, WEAPONS, WSTATS, MAX_INSTR, STACK_DEPTH, SCAN_RANGE, LOOK_RANGE};')();
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };

// a) every botasm example compiles and fits the limit
const blocks = [...man.matchAll(/```botasm\n([\s\S]*?)```/g)].map(m => m[1]);
blocks.forEach((b, i) => {
  const c = A.compile(b);
  ok(!c.errors.length, `example ${i + 1} does not compile: ${c.errors.map(e => 'line ' + e.line + ': ' + e.msg).join('; ')}\n${b}`);
  ok(c.count <= A.MAX_INSTR, `example ${i + 1} has ${c.count} instructions`);
});
console.log(`examples: ${blocks.length} compiled`);

// b) every instruction has a reference heading, every read-only register a table row
const heads = man.split('\n').filter(l => l.startsWith('#### '));
for (const op of [...Object.keys(A.OPS), 'IF'])
  ok(heads.some(h => new RegExp('\\b' + op + '\\b').test(h)), `instruction ${op} has no "#### ${op} ..." heading`);
for (const r of A.READONLY) ok(new RegExp('^\\|[^\\n]*`\\$' + r + '`', 'm').test(man), `register $${r} is not in a register table`);
// and nothing documented that does not exist
for (const h of heads) for (const w of (h.match(/\b[A-Z]{2,}\b/g) || []))
  ok(A.OPS[w] !== undefined || w === 'IF' || w === 'GOTO', `heading "${h}" names unknown instruction ${w}`);
for (const m of man.matchAll(/`\$([A-Z0-9]+)`/g)) ok(A.READONLY.includes(m[1]), `$${m[1]} is documented but does not exist`);

// c) the library table lists every script with the right "default for"
const lib = man.split('## 10. The script library')[1].split('\n## ')[0];
for (const name of Object.keys(A.SCRIPTS)) {
  const row = lib.split('\n').find(l => l.startsWith('| ' + name + ' |'));
  ok(row, `library script ${name} missing from section 10`);
  if (!row) continue;
  const def = Object.keys(A.DEFAULT_SCRIPT).filter(p => A.DEFAULT_SCRIPT[p] === name).join(', ') || '—';
  ok(row.split('|')[2].trim() === def, `section 10: ${name} should say default for "${def}", says "${row.split('|')[2].trim()}"`);
}
for (const l of lib.split('\n')) { const m = l.match(/^\| (\w+) \|/); if (m && m[1] !== 'Script') ok(A.SCRIPTS[m[1]] !== undefined, `section 10 lists ${m[1]}, which is not in the library`); }

// d) every compiler error message is in section 11 (longest literal part of each message template)
const compSrc = sim.slice(sim.indexOf('function parseOperand'), sim.indexOf('// ---------- BotASM: interpreter'));
const msgs = [...compSrc.matchAll(/(?:msg|err): (`[^`]*`|"[^"]*")/g)].map(m => m[1].slice(1, -1));
for (const t of msgs) {
  const lit = t.split(/\$\{[^}]*\}/).map(x => x.replace(/^"|"$/g, '').trim()).sort((a, b) => b.length - a.length)[0];
  ok(lit.length >= 4 && man.includes(lit), `compiler message "${t}" is not in section 11 (looked for "${lit}")`);
}
console.log(`compiler messages: ${msgs.length} checked`);

// e) weapon table cooldowns match WSTATS
const wt = man.split("## 7. Weapons from the script's side")[1].split('\n## ')[0];
for (const [id, W] of Object.entries(A.WEAPONS)) {
  const row = wt.split('\n').find(l => l.startsWith('| ' + W.name + ' |'));
  ok(row, `weapon ${W.name} missing from section 7`);
  if (!row) continue;
  const cd = A.WSTATS[id] && A.WSTATS[id].cd, cell = row.split('|')[3].trim();
  if (id === 'SAW') continue;   // the saw's cooldown is between contacts, not FIRE
  ok(cd ? cell === String(cd) : cell === '—', `section 7: ${W.name} cooldown should be ${cd || '—'}, says ${cell}`);
}

// f) limits and version
ok(man.includes(`Limit: ${A.MAX_INSTR} instructions`), `limit ${A.MAX_INSTR} instructions not stated`);
ok(man.includes(`nest ${A.STACK_DEPTH} deep`), `stack depth ${A.STACK_DEPTH} not stated`);
ok(man.includes(`range ${A.SCAN_RANGE} u`), `SCAN range ${A.SCAN_RANGE} not stated`);
ok(man.includes(`up to ${A.LOOK_RANGE} u`), `LOOK range ${A.LOOK_RANGE} not stated`);
const ver = (src.match(/<title>Killer Bots Arena (v\d{3}\.\d)<\/title>/) || [])[1];
ok(man.includes(`Language version: **${ver}**`), `manual version is not ${ver}`);
console.log(fails ? `${fails} FAILED` : 'all passed');
