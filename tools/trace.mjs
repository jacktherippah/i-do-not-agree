// node tools/trace.mjs <page, 1..14 or A1..> <thefts>: print the solver's route
import { LEVELS, APPENDIX } from '../js/levels.js'; import { parseLevel, World, CW, CH } from '../js/engine.js'; import { solve } from './solve.mjs';
const id = process.argv[2], d = /^a/i.test(id) ? APPENDIX[id.slice(1) - 1] : LEVELS[id - 1], r = solve(d, +process.argv[3]), w = new World(parseLevel(d));
if (!r.path) { console.log(r); process.exit(); }
for (const m of r.path) { for (let f = 0; f < 7; f++) w.step(1 / 60, { ...m, jump: m.jump && !f, act: m.act && !f });
  console.log(w.t.toFixed(2), 'col', (w.px / CW).toFixed(1), 'row', ((w.py + 18) / CH).toFixed(1), m.left ? 'L' : m.right ? 'R' : '-', m.jump ? 'JUMP' : '', m.act ? 'ACT' : '', w.held, w.words.join('|'), w.lawyers.map(l => (l.x / CW).toFixed(1) + (l.dead ? 'dead' : ''))+''); }
