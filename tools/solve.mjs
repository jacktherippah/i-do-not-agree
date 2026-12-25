// Plays every page by brute force and reports the fewest word-thefts that beat it.
// node tools/solve.mjs [page] ; fails if a page is unsolvable or easier than intended.
import { LEVELS } from '../js/levels.js';
import { parseLevel, World } from '../js/engine.js';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from "node:url";
const FR = 7, DT = 1 / 60;
const MOVES = [];
for (const act of [0, 1]) for (const d of [1, -1, 0]) for (const jump of [0, 1]) MOVES.push({ left: d < 0, right: d > 0, jump: !!jump, act: !!act });

export function solve(def, maxActs, cap = 3000000) {
  const L = parseLevel(def), timed = L.lawyers.length || L.def.cookies || def.amendEvery;
  const key = (w, acts) => [w.px / 9 | 0, w.py / 9 | 0, Math.round(w.vy / 170), Math.round(w.vx / 130), +w.grounded, w.words, w.held, acts,
    timed ? [w.lawyers.map(l => l.dead ? 'x' : (l.x / 20 | 0) + '' + l.d + (l.y / 20 | 0)), L.def.cookies ? w.cookieY / 24 | 0 : 0, +w.flip, def.amendEvery ? w.flipT * 5 | 0 : 0] : 0].join();
  let layer = [{ w: new World(L), acts: 0, from: null, mv: null }]; const seen = new Set(); let n = 0;
  while (layer.length && n < cap) {
    const next = [];
    for (const s of layer) for (const mv of MOVES) {
      if (mv.act && (s.acts >= maxActs || s.w.target() === null)) continue;
      if (mv.jump && !s.w.grounded) continue;
      const w = s.w.clone(); n++;
      for (let f = 0; f < FR && !w.dead && !w.won; f++) w.step(DT, { left: mv.left, right: mv.right, jump: mv.jump && !f, act: mv.act && !f });
      if (w.dead) continue;
      const node = { w, acts: s.acts + (mv.act ? 1 : 0), from: s, mv };
      if (w.won) { const path = []; for (let q = node; q.mv; q = q.from) path.unshift(q.mv); return { path, n, t: w.t }; }
      const k = key(w, node.acts); if (seen.has(k)) continue; seen.add(k); next.push(node);
    }
    layer = next;
  }
  return { fail: n >= cap ? 'search cap' : 'exhausted', n };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
function main() {
const only = process.argv[2]; let bad = 0; const paths = {};
LEVELS.forEach((def, i) => {
  if (only && +only !== i + 1) return;
  let out = [];
  for (let a = 0; a <= def.acts + 2; a++) {
    const t0 = Date.now(), r = solve(def, a);
    if (r.path) { const ok = a === def.acts; bad += !ok; paths[i] = r.path;
      console.log(`${ok ? 'ok  ' : 'BAD '} ${i + 1} ${def.title}: ${a} thefts (intended ${def.acts}), ${r.t.toFixed(1)}s of play`, out.join(' ')); return; }
    out.push(`[${a}: ${r.fail} ${r.n} ${((Date.now() - t0) / 1000).toFixed(0)}s]`);
  }
  bad++; console.log(`BAD  ${i + 1} ${def.title}: unsolved`, out.join(' '));
});
if (!only) writeFileSync(new URL('./solutions.json', import.meta.url), JSON.stringify({ frames: FR, paths }));
process.exit(bad ? 1 : 0);
}
