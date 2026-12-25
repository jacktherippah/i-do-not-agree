// A drafted page travels inside its link. Links come from strangers, so nothing here is trusted.
import { COLS, ROWS } from './engine.js';
export const PAPERS = ['white', 'canary', 'pink', 'goldenrod'];
const MAX_LINK = 6000, MAX_JSON = 20000;

export function check(map) {
  const bad = [], all = map.join('');
  if (map.length > ROWS || map.some(r => r.length > COLS)) bad.push(`A page is ${COLS} columns by ${ROWS} rows.`);
  map.forEach((row, r) => {
    const rest = row.replace(/\[[ A-Z]{3,}\]|<[ ]{2,}>/g, '');
    if (/[[\]<>]/.test(rest)) bad.push(`Row ${r + 1}: a box needs both brackets, capital letters only, and room for a word, like [ NOT ].`);
  });
  const count = ch => all.split(ch).length - 1;
  if (count('@') !== 1) bad.push('Place exactly one @. That is where I starts.');
  if (count('%') + count('<') !== 1) bad.push('Place exactly one way out: a % checkbox or a <   > signature blank.');
  if (count('&') > 12) bad.push('Twelve lawyers is the limit.');
  return bad;
}

export function clean(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.map) || d.map.length > ROWS || !d.map.every(r => typeof r === 'string' && r.length <= COLS)) throw new Error('not a page');
  const def = { title: String(d.title ?? '').replace(/\s+/g, ' ').trim().slice(0, 34) || 'Untitled terms', copy: PAPERS.includes(d.copy) ? d.copy : 'white',
    note: String(d.note ?? '').slice(0, 140), map: d.map.map(r => r.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')) };
  if (d.cookies) { def.cookies = true; def.cookieDelay = 90; }
  return def;
}

const pump = async (bytes, stream, limit) => {
  const w = stream.writable.getWriter(); w.write(bytes).catch(() => {}); w.close().catch(() => {});
  const rd = stream.readable.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > limit) { rd.cancel(); throw new Error('too long'); } parts.push(value); }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
};
export async function pack(def) {
  const { title, copy, note, cookies, map } = def;
  const b = await pump(new TextEncoder().encode(JSON.stringify({ title, copy, note, cookies: cookies ? 1 : 0, map: map.map(r => r.trimEnd()) })), new CompressionStream('deflate-raw'), MAX_JSON);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function unpack(s) {
  if (s.length > MAX_LINK || !/^[\w-]+$/.test(s)) throw new Error('bad link');
  const b = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const def = clean(JSON.parse(new TextDecoder().decode(await pump(b, new DecompressionStream('deflate-raw'), MAX_JSON))));
  if (check(def.map).length) throw new Error('invalid page');
  return def;
}
