// Writes js/routes.json, the solver's shortest route through each page, for "Show me".
import * as P from '../js/levels.js';
import { solve, FR } from '../js/solver.js';
import { writeFileSync } from 'node:fs';
const paths = {};
for (const d of [...P.LEVELS, ...(P.APPENDIX || [])]) {
  const r = solve(d, d.acts); if (!r.path) { console.error('no route:', d.title); process.exitCode = 1; continue; }
  paths[d.title] = r.path.map(m => (m.left ? 'L' : m.right ? 'R' : '') + (m.jump ? 'J' : '') + (m.act ? 'E' : ''));
}
writeFileSync(new URL('../js/routes.json', import.meta.url), JSON.stringify({ frames: FR, paths }));
console.log(Object.keys(paths).length, 'routes');
