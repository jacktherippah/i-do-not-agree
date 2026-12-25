// Plays every page by brute force and reports the fewest word-thefts that beat it.
// node tools/solve.mjs [page] (1..14, or A1.. for the appendix) ; fails if a page is unsolvable or easier than intended.
import { LEVELS, APPENDIX } from '../js/levels.js';
import { solve, FR } from '../js/solver.js';
import { parseLevel, World } from '../js/engine.js';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from "node:url";
export { solve };
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
function main() {
const only = process.argv[2]; let bad = 0; const paths = {};
[...LEVELS, ...APPENDIX].forEach((def, i) => {
  const id = i < LEVELS.length ? `${i + 1}` : `A${i - LEVELS.length + 1}`;
  if (only && only.toUpperCase() !== id) return;
  const still = new World(parseLevel(def)); for (let f = 0; f < 300; f++) still.step(1 / 60, {});
  if (!def.cookies && (still.dead || still.py > (still.L.start.r + 1) * 28)) { bad++; console.log(`BAD  ${id} ${def.title}: standing still at the start is not safe`); }
  let out = [];
  for (let a = 0; a <= def.acts + 2; a++) {
    const t0 = Date.now(), r = solve(def, a, 9000000, a < def.acts);   // proofs of 'impossible' use the fine search
    if (r.path) { const ok = a === def.acts; bad += !ok; paths[i] = r.path;
      console.log(`${ok ? 'ok  ' : 'BAD '} ${id} ${def.title}: ${a} thefts (intended ${def.acts}), ${r.t.toFixed(1)}s of play`, out.join(' ')); return; }
    out.push(`[${a}: ${r.fail} ${r.n} ${((Date.now() - t0) / 1000).toFixed(0)}s]`);
  }
  bad++; console.log(`BAD  ${id} ${def.title}: unsolved`, out.join(' '));
});
if (!only) writeFileSync(new URL('./solutions.json', import.meta.url), JSON.stringify({ frames: FR, paths }));
process.exit(bad ? 1 : 0);
}
