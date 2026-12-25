// Plays a page by brute force. maxActs is how many times it may press E.
import { parseLevel, World } from './engine.js';
export const FR = 7, DT = 1 / 60;
const MOVES = [];
for (const act of [0, 1]) for (const d of [1, -1, 0]) for (const jump of [0, 1]) MOVES.push({ left: d < 0, right: d > 0, jump: !!jump, act: !!act });

export function solve(def, maxActs, cap = 3000000, fine = false) {   // fine: tell waiting apart from going nowhere, at several times the cost
  const L = parseLevel(def), amends = def.map.join('').includes('AMEND'), timed = L.lawyers.length || L.def.cookies || amends;
  const key = (w, acts) => [w.px / 9 | 0, w.py / 9 | 0, Math.round(w.vy / 170), Math.round(w.vx / 130), +w.grounded, w.words, w.held, acts,
    timed ? [w.lawyers.map(l => l.dead ? 'x' : (l.x / (fine ? 5 : 20) | 0) + '' + l.d + (l.y / 20 | 0)), L.def.cookies ? w.cookieY / (fine ? 2 : 24) | 0 : 0, +w.flip, amends ? w.flipT * 9 | 0 : 0] : 0].join();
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
