import { COLS, ROWS, MEANINGFUL, parseLevel, readClause } from './engine.js';
import { LEVELS } from './levels.js';
import { check, clean, pack, unpack } from './draft-format.js';
const $ = id => document.getElementById(id), ta = $('map'), LINE = COLS + 1;
const PAPER = { white: '#f3f5f4', canary: '#f6e694', pink: '#f4c5cd', goldenrod: '#ecb84d' };
const square = rows => Array.from({ length: ROWS }, (_, r) => (rows[r] || '').slice(0, COLS).padEnd(COLS)).join('\n');
const rows = () => ta.value.split('\n');
const STARTER = { title: 'House Rules', copy: 'white', note: 'By entering this house you accept the stairs.', map: (() => {
  const m = Array(ROWS).fill('');
  m[19] = '   @'; m[20] = '  Guests shall remain downstairs, as is customary.'; m[18] = '  §1 I SHALL [ NOT ] JUMP.'; m[16] = '                              one step'; m[14] = '                                          another step'; m[13] = '                                                 %'; return m;
})() };

/* The page is a fixed grid, so typing overwrites instead of pushing the rest of the row along. */
const undo = [];
function edit(fn) { undo.push([ta.value, ta.selectionStart]); if (undo.length > 300) undo.shift(); fn(); changed(); }
function put(at, s) { ta.value = ta.value.slice(0, at) + s + ta.value.slice(at + s.length); }
const room = at => COLS - at % LINE;
function wipe(a, b) { put(a, ta.value.slice(a, b).replace(/[^\n]/g, ' ')); }
function type(s) {
  edit(() => {
    let a = ta.selectionStart; const b = ta.selectionEnd; if (b > a) wipe(a, b);
    const c = a % LINE; let r = Math.floor(a / LINE), end = a;
    s.replace(/\r/g, '').split('\n').forEach((line, i) => {
      if (r + i >= ROWS) return; const at = (r + i) * LINE + c, t = line.replace(/\t/g, '  ').slice(0, room(at)); put(at, t); end = at + t.length;
    });
    ta.setSelectionRange(end, end);
  });
}
ta.addEventListener('beforeinput', e => {
  const k = e.inputType, a = ta.selectionStart, b = ta.selectionEnd;
  if (k === 'insertText') { e.preventDefault(); type(e.data || ''); }
  else if (k === 'insertFromPaste' || k === 'insertFromDrop') { e.preventDefault(); type(e.dataTransfer?.getData('text/plain') || e.data || ''); }
  else if (k === 'insertLineBreak' || k === 'insertParagraph') { e.preventDefault(); const r = Math.min(ROWS - 1, Math.floor(a / LINE) + 1), first = rows()[r - 1].search(/\S/), at = r * LINE + Math.max(0, first); ta.setSelectionRange(at, at); }
  else if (k.startsWith('delete')) {
    e.preventDefault();
    edit(() => { if (b > a) { wipe(a, b); ta.setSelectionRange(a, a); } else if (k.endsWith('Forward')) wipe(a, a + 1); else if (a % LINE) { wipe(a - 1, a); ta.setSelectionRange(a - 1, a - 1); } });
  } else if (k === 'historyUndo') { e.preventDefault(); back(); }
});
// Phone keyboards compose a word in place. Let them, then put the page back and overtype the finished word.
let ime = null;
ta.addEventListener('compositionstart', () => { ime = [ta.value, ta.selectionStart, ta.selectionEnd]; });
ta.addEventListener('compositionend', e => { if (!ime) return; ta.value = ime[0]; ta.setSelectionRange(ime[1], ime[2]); ime = null; type(e.data || ''); });
ta.addEventListener('input', e => {
  if (e.isComposing || ime) return;
  const at = ta.selectionStart; const v = square(rows()); if (v !== ta.value) { ta.value = v; ta.setSelectionRange(at, at); } changed(); });   // whatever a phone keyboard did, stay a grid
ta.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); back(); } });
function back() { const u = undo.pop(); if (!u) return; if (u[2]) fields(u[2]); ta.value = u[0]; ta.setSelectionRange(u[1], u[1]); changed(); }
$('undo').onclick = () => { back(); ta.focus(); };

for (const [s, name] of [['§', 'clause'], ['…', 'continue clause'], ['[ NOT ]', 'boxed word'], ['[         ]', 'empty box'], ['@', 'start'], ['%', 'exit'], ['<   >', 'signature'], ['$', 'fee'], ['#', 'redaction'], ['&', 'lawyer'], ['¶', 'lawyer stops here']]) {
  const b = document.createElement('button'), k = document.createElement('b'); k.textContent = s.replace(/ +/g, ' '); b.append(k, ' ' + name);
  b.onmousedown = e => e.preventDefault(); b.onclick = () => { type(s); ta.focus(); }; $('stamps').append(b);
}
for (const [n, p] of Object.entries(MEANINGFUL)) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = n; dd.textContent = p.join(', '); $('vocab').append(dt, dd); }

const current = () => clean({ title: $('title').value, copy: $('copy').value, note: $('note').value, cookies: $('cookies').checked, map: rows() });
function fields(d) { $('title').value = d.title; $('copy').value = d.copy; $('note').value = d.note || ''; $('cookies').checked = !!d.cookies; }
function show(d) { fields(d); ta.value = square(d.map); undo.length = 0; changed(); }
const say = t => { $('say').textContent = t; };

let worker;
function changed() {
  worker?.terminate(); worker = null; $('legal').textContent = 'Have Legal check it'; say('');
  ta.style.backgroundColor = PAPER[$('copy').value];
  try { localStorage.setItem('idna-draft', JSON.stringify(current())); } catch {}
  const L = parseLevel({ title: '', map: rows() }), words = L.slots.map(s => s.word);
  $('readings').replaceChildren(...L.clauses.map(c => {
    const q = readClause(c, words), li = document.createElement('li'), a = document.createElement('div'), b = document.createElement('span');
    a.textContent = c.tokens.map(t => typeof t === 'string' ? t : words[t.i] || '____').filter(t => t === t.toUpperCase()).join(' ') || '(nothing yet)';
    b.textContent = q.void ? 'Void' : q.value ? 'In force' : 'Denied'; b.className = q.void ? 'void' : q.value ? 'on' : 'off'; li.append(a, b); return li;
  }));
  if (!L.clauses.length) { const li = document.createElement('li'); li.textContent = 'No clauses yet. Without one, I cannot even jump.'; $('readings').append(li); }
}
for (const id of ['title', 'note', 'copy', 'cookies']) $(id).addEventListener('input', changed);
const valid = () => { const bad = check(rows()); if (bad.length) say(bad.join(' ')); return !bad.length; };
const url = async () => new URL('./#c=' + await pack(current()), location.href).href;

$('try').onclick = async () => { if (!valid()) return; const u = new URL(await url()); u.searchParams.set('try', Date.now()); $('play').showModal(); $('frame').onload = () => $('frame').contentWindow?.focus(); $('frame').contentWindow.location.replace(u.href); };
$('shut').onclick = () => $('play').close();
$('play').addEventListener('close', () => { $('frame').contentWindow.location.replace('about:blank'); ta.focus(); });
$('link').onclick = async () => { if (!valid()) return; const u = await url(); try { await navigator.clipboard.writeText(u); say('Link copied. The whole page is inside it, so nothing is stored anywhere.'); } catch { prompt('Copy this link:', u); } };
$('legal').onclick = () => {
  if (worker) { changed(); return; } if (!valid()) return;
  worker = new Worker(new URL('./legal-worker.js', import.meta.url), { type: 'module' }); $('legal').textContent = 'Dismiss Legal';
  const stop = () => { worker?.terminate(); worker = null; $('legal').textContent = 'Have Legal check it'; };
  worker.onerror = () => { stop(); say('Legal has walked out. Something on this page could not be read.'); };
  worker.onmessage = ({ data: m }) => {
    if (!m.done) { say(m.trying ? `Legal is trying to escape with ${m.trying} ${m.trying === 1 ? 'theft' : 'thefts'}…` : 'Legal is trying to escape without stealing anything…'); return; }
    stop(); const looked = m.looked.toLocaleString();
    if (m.acts === null) say(`Legal found no way out using up to 6 thefts, after ${looked} attempts.${m.capped ? ' They ran out of billable hours, so there may still be one.' : ' It may be airtight. That is not a compliment.'}`);
    else say(`${m.acts ? `It can be escaped with ${m.acts} ${m.acts === 1 ? 'theft' : 'thefts'}` : 'It can be escaped without stealing anything'}, in about ${Math.ceil(m.seconds)} seconds of play. Legal made ${looked} attempts.${m.capped ? ' There may be a way with fewer.' : ''}`);
  };
  worker.postMessage(current());
};

let reached = 0; try { reached = Number(JSON.parse(localStorage.getItem('idna') || '{}').reached) || 0; } catch {}
const add = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; $('from').append(o); };
add('', 'choose a page'); add('starter', 'House Rules'); add('blank', 'Blank page'); LEVELS.slice(0, reached).forEach((l, i) => add(i, l.title));
$('from').onchange = () => {
  const v = $('from').value; if (!v) return; $('from').value = ''; const before = [ta.value, 0, current()];
  show(v === 'starter' ? STARTER : v === 'blank' ? { title: '', copy: 'white', map: [] } : LEVELS[v]); undo.push(before); say('Replaced the page. Undo brings the old text back.');
};
let first = STARTER; try { const d = JSON.parse(localStorage.getItem('idna-draft')); if (d) first = clean(d); } catch {}
if (location.hash.startsWith('#c=')) try { first = await unpack(location.hash.slice(3)); } catch {}
show(first);
