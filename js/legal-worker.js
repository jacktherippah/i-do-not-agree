// "Have Legal check it": runs the page solver off the main thread.
import { solve } from './solver.js';
onmessage = ({ data: def }) => {
  let looked = 0, capped = false;
  for (let acts = 0; acts <= 6; acts++) {
    postMessage({ trying: acts });
    const r = solve(def, acts, 500000); looked += r.n;
    if (r.path) return postMessage({ done: true, acts, seconds: r.t, looked, capped });
    capped ||= r.fail === 'search cap';
  }
  postMessage({ done: true, acts: null, looked, capped });
};
