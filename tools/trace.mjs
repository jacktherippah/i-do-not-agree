// node tools/trace.mjs <page> <thefts>: print the solver's route
import { LEVELS } from '../js/levels.js'; import { parseLevel, World, CW, CH } from '../js/engine.js'; import { solve } from './solve.mjs';
const d = LEVELS[process.argv[2] - 1], r = solve(d, +process.argv[3]), w = new World(parseLevel(d));
if (!r.path) { console.log(r); process.exit(); }
for (const m of r.path) { for (let f = 0; f < 7; f++) w.step(1 / 60, { ...m, jump: m.jump && !f, act: m.act && !f });
  console.log(w.t.toFixed(2), 'col', (w.px / CW).toFixed(1), 'row', ((w.py + 18) / CH).toFixed(1), m.left ? 'L' : m.right ? 'R' : '-', m.jump ? 'JUMP' : '', m.act ? 'ACT' : '', w.held, w.words.join('|'), w.lawyers.map(l => (l.x / CW).toFixed(1) + (l.dead ? 'dead' : ''))+''); }
