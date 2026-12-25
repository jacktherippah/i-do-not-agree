import { CW, CH, COLS, ROWS, W, H, TOP, parseLevel, World } from './engine.js';
import * as Pages from './levels.js';
import { HINTS } from './hints.js';
import { unpack } from './draft-format.js';
import * as audio from './audio.js';
const { sfx } = audio, { LEVELS, BLANK } = Pages, APPENDIX = Pages.APPENDIX || [];
const END = LEVELS.length, APP = END + 1;       // page order: the agreement, the blank page, the appendix
let custom = null;                              // a page somebody drafted and sent as a link
const defAt = i => custom || (i < END ? LEVELS[i] : i === END ? BLANK : APPENDIX[i - APP]);
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));

const ML = 104, MR = 40, MT = 62, MB = 22, FW = W + ML + MR, FH = H + MT + MB;   // paper margins
const PAPER = { white: '#f3f5f4', canary: '#f6e694', pink: '#f4c5cd', goldenrod: '#ecb84d' };
const INK = '#1c2233', RED = '#c41f1b', BLUE = '#1b45a6', DESK = '#23443b';
const BREACH = {
  fell: 'You left the page. The page is all there is.', fee: 'A fee has been applied.', lawyer: 'You have been served.',
  cookies: 'Your preferences have been saved.', redacted: 'You have been ██████████.', exit: 'The exit was, on reading, fatal.',
};
const SAY = {
  nojump: 'You have no right to jump. Rights not granted are withheld.',
  locked: 'The exit is locked, pursuant to the clause that locks it.',
  forged: 'According to §14.4, I already agrees. One of you is a forgery.',
  kill: 'Counsel has been held harmless, permanently.',
};

let save = { reached: 0, deaths: 0, time: 0, app: 0, advice: 0 };
try { save = { ...save, ...JSON.parse(localStorage.getItem('idna') || '{}') }; } catch {}
for (const k of ['reached', 'deaths', 'time', 'app', 'advice']) if (!Number.isFinite(save[k]) || save[k] < 0) save[k] = 0;
save.reached = Math.min(LEVELS.length, Math.floor(save.reached));
const store = () => { if (custom) return; try { localStorage.setItem('idna', JSON.stringify(save)); } catch {} };

const cv = $('page'), g = cv.getContext('2d');
let n = 0, L, w, state = 'off', stateT = 0, bits = [], shake = 0, stampText = '', walk = 0, scale = 1, dpr = 1, vw = FW, vh = FH, cam = { x: 0, y: 0 }, prev = { x: 0, y: 0 }, touchUI = false;
const keys = { left: false, right: false }; let press = {};

let noteTimer;
function note(t) {
  $('note').textContent = matchMedia('(pointer:coarse)').matches ? t.replace('Arrows walk, Space jumps, E strikes', '◀ ▶ walk, Jump jumps, Word strikes').replace('Press R', 'Tap Restart').replace('Press any key', 'Tap any control') : t;
  $('note').classList.toggle('show', !!t); clearTimeout(noteTimer); noteTimer = setTimeout(() => $('note').classList.remove('show'), 5000);   // only fades on landscape phones
}
function load(i) {
  n = i; const def = defAt(i);
  L = parseLevel(def); w = new World(L); bits = []; state = 'play'; stateT = 0; press = {}; demo = null;
  prev = { x: w.px, y: w.py }; cam.x = cam.y = NaN;
  note(def.note); if (!def.free) audio.playMusic();
  document.title = pageTitle(); idle = 0; labelCounsel();
}
const pageTitle = () => custom ? custom.title : n >= APP ? defAt(n).title : n < END ? `Terms of Service, page ${n + 1} of ${LEVELS.length}` : 'I';
// Standing still is a legal act.
const IDLE = [[18, 'Silence constitutes acceptance.'], [30, 'You have been silent for thirty seconds. That is quite a lot of acceptance.'], [48, 'Take your time. It is ours now.']];
let idle = 0;

let overview = false;
function fit() {
  if ($('game').hidden) return;
  const box = $('game').getBoundingClientRect(), css = getComputedStyle($('game'));
  let used = 0;
  for (const id of ['bar', 'touch']) if (getComputedStyle($(id)).display !== 'none' && getComputedStyle($(id)).position !== 'absolute') used += $(id).offsetHeight ? $(id).offsetHeight + 10 : 0;
  const aw = box.width - parseFloat(css.paddingLeft) * 2, ah = box.height - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom) - used;
  scale = Math.min(aw / FW, ah / FH);
  $('b-view').hidden = scale >= .62;
  $('b-view').textContent = overview ? 'Zoom in' : 'Whole page';
  if (scale < .62 && !overview) scale = .72;                      // small screens follow I around instead of shrinking the text
  vw = Math.min(FW, aw / scale); vh = Math.min(FH, ah / scale);
  dpr = Math.min(3, devicePixelRatio || 1);
  cv.width = Math.round(vw * scale * dpr); cv.height = Math.round(vh * scale * dpr);
  cv.style.width = vw * scale + 'px'; cv.style.height = vh * scale + 'px';
  $('fin').style.width = Math.min(480, vw * scale - 24) + 'px'; $('fin').classList.toggle('small', vh * scale < 440 || vw * scale < 330);
  $('fin').style.top = cv.getBoundingClientRect().top + vh * scale * (vh * scale < 440 ? .03 : .1) + 'px';
}
addEventListener('resize', fit);

/* ---------- drawing ---------- */
const font = (px, b = true) => { g.font = `${b ? 700 : 400} ${px}px "Courier Prime","Courier New",monospace`; };
const text = (s, x, y, col, a = 'left') => { g.fillStyle = col; g.textAlign = a; g.fillText(s, x, y); };
function glyphs(s, c, r, col) { g.fillStyle = col; g.textAlign = 'center'; for (let i = 0; i < s.length; i++) if (s[i] !== ' ') g.fillText(s[i], (c + i + .5) * CW, r * CH + 23); }

function drawI(x, y, up, held, fatal) {
  const moving = w.grounded && Math.abs(w.vx) > 20, ph = moving ? Math.sin(walk) : 0, col = fatal ? RED : '#0b0f1c';
  g.save(); g.translate(x + 5, y + 12); if (up) g.scale(1, -1);
  const sq = w.grounded ? 0 : Math.max(-.16, Math.min(.16, Math.abs(w.vy) / 2600));
  g.translate(0, 12); g.scale(1 - sq, 1 + sq); g.rotate(w.vx / 190 * .1); g.translate(0, -12);
  g.fillStyle = col;
  g.fillRect(-7, -12, 14, 5); g.fillRect(-3.5, -12, 7, 20);
  g.fillRect(-7.5, 8 - Math.max(0, ph) * 4, 7.5, 4); g.fillRect(0, 8 - Math.max(0, -ph) * 4, 7.5, 4);
  g.fillStyle = '#fff'; const blink = (w.t % 3.4) < .1;
  g.fillRect(-2.6 + w.face * 1.1, -4, 1.9, blink ? .6 : 3.4); g.fillRect(.8 + w.face * 1.1, -4, 1.9, blink ? .6 : 3.4);
  g.restore();
  if (held) {
    font(23); const ww = held.length * CW + 8, bx = Math.max(-ML + 4, Math.min(W + MR - ww - 4, x + 5 - ww / 2)), by = up ? y + 30 : y - 32 + Math.sin(w.t * 5) * 1.5;
    g.fillStyle = INK; g.fillRect(bx, by, ww, 25); g.textAlign = 'center';
    [...held].forEach((ch, i) => text(ch, bx + 4 + (i + .5) * CW, by + 19, '#fff', 'center'));
  }
}
function drawLawyer(l) {
  if (l.dead) return;
  const up = w.gravityFor('LAWYERS') < 0, solid = w.is('LAWYERS', 'SOLID'), fatal = w.is('LAWYERS', 'FATAL');
  g.save(); g.translate(l.x + 7, l.y + 13); if (up) g.scale(1, -1);
  const s = Math.sin(w.t * 11 + l.x * .02) * 2.5;
  if (solid) { g.fillStyle = INK; g.fillRect(-7, -13, 14, 26); }
  g.strokeStyle = solid ? '#fff' : INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-2, 6); g.lineTo(-2 - s, 13); g.moveTo(2, 6); g.lineTo(2 + s, 13); g.stroke();
  font(25); text('§', 0, 6, solid ? '#fff' : fatal ? RED : INK, 'center');
  g.fillStyle = solid ? '#fff' : INK; g.fillRect(l.d * 7 - 4, 1, 8, 6); g.fillRect(l.d * 7 - 1.5, -1, 3, 2);   // briefcase
  g.restore();
}
function drawCookies() {
  const y = w.cookieY; if (y > H + MB) return;
  const solid = w.is('COOKIES', 'SOLID'), fatal = w.is('COOKIES', 'FATAL');
  g.save(); g.beginPath(); g.rect(-ML, y, FW, FH); g.clip();
  g.globalAlpha = fatal || solid ? .94 : .5; g.fillStyle = '#fff'; g.fillRect(-ML, y, FW, FH); g.globalAlpha = 1;
  g.fillStyle = solid ? '#0d8a55' : fatal ? RED : '#9aa3b5'; g.fillRect(-ML, y, FW, 5);
  g.textAlign = 'left'; g.fillStyle = '#111a2e'; g.font = '700 21px "Helvetica Neue",Arial,sans-serif'; g.fillText('We value your privacy', 8, y + 42);
  g.font = '15px "Helvetica Neue",Arial,sans-serif'; g.fillStyle = '#4a5263';
  g.fillText('We and our 1,482 partners would like to rise slowly past your knees. You can change your mind at any time, in theory.', 8, y + 68);
  [['Accept all', '#1557d6', '#fff'], ['Accept more', '#1557d6', '#fff'], ['Manage 1,482 options', '#e6e9ef', '#7b8394']].reduce((x, [t, bg, fg]) => {
    const bw = g.measureText(t).width + 32; g.fillStyle = bg; g.beginPath(); g.roundRect(x, y + 88, bw, 34, 5); g.fill(); g.fillStyle = fg; g.fillText(t, x + 16, y + 110); return x + bw + 10;
  }, 8);
  g.restore();
}
function stamp(t, x, y, size, col, rot, k = 1) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); font(size); const ww = g.measureText(t).width + size * .7;
  g.globalAlpha *= .88; g.strokeStyle = col; g.lineWidth = size * .09; g.strokeRect(-ww / 2, -size * .68, ww, size * 1.2); text(t, 0, size * .25, col, 'center'); g.restore();
}

let camT = 0;
function draw(alpha) {
  const now = performance.now(), ease = 1 - Math.exp(-9 * Math.min(.1, (now - camT) / 1000)); camT = now;
  const x = prev.x + (w.px - prev.x) * alpha, y = prev.y + (w.py - prev.y) * alpha;
  const tx = Math.max(-ML, Math.min(W + MR - vw, x - vw / 2)), ty = Math.max(-MT, Math.min(H + MB - vh, y - vh * .55));
  cam.x = isNaN(cam.x) ? tx : cam.x + (tx - cam.x) * ease; cam.y = isNaN(cam.y) ? ty : cam.y + (ty - cam.y) * ease;
  const k = scale * dpr; g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = DESK; g.fillRect(0, 0, vw, vh);
  const jx = shake && !calm ? (Math.random() - .5) * shake : 0, jy = shake && !calm ? (Math.random() - .5) * shake : 0;
  let slide = 0;
  const paper = PAPER[L.def.copy];
  if (state === 'turn') { slide = calm ? 0 : Math.max(0, stateT - .55) ** 2 * -4200; g.fillStyle = PAPER[(custom || n + 1 >= APP + APPENDIX.length ? BLANK : defAt(n + 1)).copy]; g.fillRect(0, 0, vw, vh); }
  g.translate(-cam.x + jx, -cam.y + jy + slide);
  g.fillStyle = paper; g.fillRect(-ML, -MT, FW, FH);
  g.fillStyle = DESK; for (const hy of [.2, .8]) { g.beginPath(); g.arc(-ML + 17, H * hy, 8, 0, 7); g.fill(); }
  if (!L.def.free) {
    font(16); text(`${custom || n >= APP ? '' : n + 1 + '. '}${L.def.title.toUpperCase()}`, 28, -30, INK);
    text(custom ? 'UNOFFICIAL AMENDMENT' : n >= APP ? `APPENDIX PAGE ${n - APP + 1} OF ${APPENDIX.length}` : `PAGE ${n + 1} OF ${END}`, W, -30, INK, 'right');
    g.fillStyle = INK; g.fillRect(28, -20, W - 28, 1.5);
  }
  if (state === 'collapse') { for (const b of bits) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); font(23); text(b.ch, 0, 8, b.col, 'center'); g.restore(); } drawI(x, y, false, '', false); return; }

  // which rows belong to which clause
  L.clauses.forEach((c, i) => { c.q = w.readings[i]; });
  font(23);
  // body text, clause by clause colour
  for (let r = 0; r < ROWS; r++) {
    let q = null;
    const on = L.clauses.filter(c => c.r === r); let k2 = 0;
    for (let c = 0; c < COLS; c++) {
      const ch = L.chars[r][c]; if (ch === ' ') continue;
      if (ch === '§') q = on[k2++]?.q; if (ch === '…') q = L.clauses.filter(z => z.r < r).at(-1)?.q;
      const col = q ? (q.void ? '#6d7078' : BLUE) : INK;
      g.fillStyle = col; g.textAlign = 'center'; g.fillText(ch, (c + .5) * CW, r * CH + 23);
      if (q?.void) g.fillRect(c * CW, r * CH + 16, CW, 1.6);
      if (ch === '.' && !/[0-9]/.test(L.chars[r][c - 1])) q = null;
    }
  }
  const tgt = state === 'play' ? w.target() : null;
  L.slots.forEach((s, i) => {
    const word = w.words[i], bx = s.c * CW + 2, bw = s.w * CW - 4, hot = tgt === i;
    g.lineWidth = hot ? 3 : 1.6; g.strokeStyle = hot ? RED : INK;
    if (word) { g.fillStyle = hot ? '#fff' : '#ffffff80'; g.fillRect(bx, s.r * CH + 3, bw, 25); g.strokeRect(bx, s.r * CH + 3, bw, 25); }
    else { g.setLineDash([4, 5]); g.strokeRect(bx, s.r * CH + 3, bw, 25); g.setLineDash([]); }
    font(23); if (word) glyphs(word, s.c + ((s.w - word.length) >> 1), s.r, INK);
  });
  if (L.self && state !== 'signed') { const s = L.self, p = .5 + .5 * Math.sin(w.t * 4); g.fillStyle = `rgba(196,31,27,${.12 + p * .2})`; g.fillRect(s.c * CW, s.r * CH + 2, s.w * CW, 26); g.fillStyle = RED; g.fillRect(s.c * CW, s.r * CH + 26, s.w * CW, 2.5); }

  const rs = w.is('REDACTIONS', 'SOLID'), rf = w.is('REDACTIONS', 'FATAL');
  for (const c of L.reds) { if (rs || rf) { g.fillStyle = rf ? RED : '#0b0f1c'; g.fillRect(c.c * CW - .3, c.r * CH + TOP - .3, CW + .6, CH + .6); } else { g.fillStyle = '#1c223326'; g.fillRect(c.c * CW + 2, c.r * CH + TOP + 11, CW - 4, 5); } }
  const fs = w.is('FEES', 'SOLID'), ff = w.is('FEES', 'FATAL');
  for (const c of L.fees) {
    const X = c.c * CW, Y = c.r * CH + TOP;
    if (fs) { g.fillStyle = '#0d8a55'; g.fillRect(X, Y, CW + .3, CH); font(17); text('$', X + 7, Y + 20, '#fff', 'center'); }
    else { g.beginPath(); g.moveTo(X + 1, Y + CH); g.lineTo(X + 7, Y + (ff ? 3 : 17)); g.lineTo(X + 13, Y + CH); g.closePath(); if (ff) { g.fillStyle = RED; g.fill(); } else { g.strokeStyle = '#6d7078'; g.lineWidth = 1.3; g.stroke(); } }
  }
  if (L.exit) {
    const X = L.exit.c * CW - 4, Y = L.exit.r * CH + TOP + 3, lock = w.is('EXIT', 'LOCKED');
    g.fillStyle = '#fff'; g.fillRect(X, Y, 22, 22); g.strokeStyle = lock ? RED : INK; g.lineWidth = 3; g.strokeRect(X, Y, 22, 22);
    if (lock) for (let i = 1; i < 4; i++) { g.fillStyle = RED; g.fillRect(X + i * 5.5 - 1, Y, 2.4, 22); }
    if (w.won) { g.beginPath(); g.moveTo(X + 4, Y + 4); g.lineTo(X + 18, Y + 18); g.moveTo(X + 18, Y + 4); g.lineTo(X + 4, Y + 18); g.stroke(); }
    if (!L.chars[L.exit.r - 1]?.slice(L.exit.c - 3, L.exit.c + 5).some(ch => ch !== ' ')) { font(13); text('DECLINE', X + 11, Y - 7, lock ? RED : INK, 'center'); }
  }
  // status of each clause, in the margin
  const seen = {};
  L.clauses.forEach((c, i) => {
    const q = w.readings[i]; const row = seen[c.r] = (seen[c.r] || 0) + 1; if (row > 2) return;
    const [t, col] = q.void ? ['VOID', '#6d7078'] : q.value ? ['IN FORCE', BLUE] : ['DENIED', RED];
    const s = 12; stamp(t, -39, c.r * CH + 15 + (L.clauses.filter(z => z.r === c.r).length > 1 ? row * 14 - 21 : 0), s, col, -.05);
  });
  L.lawyers.length && w.lawyers.forEach(drawLawyer);
  for (const b of bits) { g.save(); g.globalAlpha = Math.max(0, b.life); g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.col; g.fillRect(-2, -2, 4, 4); g.restore(); }
  if (state !== 'dead' || stateT < .05) drawI(x, y, w.gravityFor('I') < 0, w.held, w.is('I', 'FATAL'));
  if (L.def.cookies && state !== 'signed') drawCookies();
  if (tgt !== null && state === 'play') {
    const s = L.slots[tgt], word = w.words[tgt], t = `${touchUI ? 'Word' : 'E'}: ${w.held ? (word ? 'swap for ' + w.held : 'insert ' + w.held) : 'take ' + word}`;
    font(15); const ww = g.measureText(t).width + 12, X = Math.max(0, Math.min(W - ww, (s.c + s.w / 2) * CW - ww / 2)), Y = w.py + 12 > s.r * CH + 15 ? s.r * CH - 20 : (s.r + 1) * CH + 6;   // never on top of I
    g.fillStyle = RED; g.fillRect(X, Y, ww, 20); text(t, X + 6, Y + 15, '#fff');
  }
  const mx = cam.x + vw / 2, my = cam.y + vh / 2, pop = calm ? 1 : 1 + Math.max(0, .16 - stateT) * 6;
  if (state === 'dead') stamp('BREACH', mx, my, Math.min(110, vw / 6), RED, -.14, pop);
  if (state === 'turn') stamp(stampText, mx, my, Math.min(96, vw / 7), BLUE, -.1, pop);
}

/* ---------- play ---------- */
function burst(x, y, col, k = 14) { for (let i = 0; i < k; i++) bits.push({ x, y, vx: (Math.random() - .5) * 340, vy: -Math.random() * 300, a: 0, va: Math.random() * 12, life: 1, col }); }
let stepT = 0;
function tick(dt) {
  stateT += dt; shake = Math.max(0, shake - dt * 40);
  for (const b of bits) {
    if (b.wait > 0) { b.wait -= dt; continue; }
    if (b.floor && b.y >= b.floor) { b.y = b.floor; continue; }
    b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.life -= dt * 1.6; }
  if (state !== 'collapse') bits = bits.filter(b => b.life > 0);
  if (state === 'play') {
    prev = { x: w.px, y: w.py }; walk += Math.abs(w.vx) * dt * .11; if (!L.def.free && !custom && !demo && n < END) save.time += dt;
    const was = idle; idle = keys.left || keys.right || press.jump || press.act || L.def.free ? 0 : idle + dt;
    for (const [at, line] of IDLE) if (was < at && idle >= at) note(line);
    if (demo && (keys.left || keys.right || press.jump || press.act)) { load(n); return; }
    if (demo && stateT < .8) return;
    if (demo) idle = 0;
    w.step(dt, demo ? demoInput() : { left: keys.left, right: keys.right, jump: press.jump, act: press.act }); press = {};
    if (w.grounded && Math.abs(w.vx) > 60) { stepT -= dt; if (stepT <= 0) { stepT = .12; sfx.step(); } } else stepT = 0;
    for (const e of w.events.splice(0)) {
      sfx[e]?.();
      if (SAY[e]) note(e === 'nojump' && n === 0 && !custom && w.py > 17 * CH ? 'You have no right to jump, and the word you need is above you. Press R to start the page again.' : SAY[e]);
      if (e === 'take' || e === 'place') burst(w.px + 5, w.py + 22, INK);
      if (e === 'kill') burst(w.px + 5, w.py + 8, RED, 30);
      if (e === 'die') { if (demo) { load(n); return; } if (L.def.free) { load(n); return; } if (!custom && n < END) save.deaths++; store(); state = 'dead'; stateT = 0; shake = 14; burst(w.px + 5, w.py + 10, '#0b0f1c', 24); note(BREACH[w.dead]); }
      if (e === 'win') {
        if (demo) { load(n); note('That is how it is done. It does not count until you do it.'); return; }
        stateT = 0; if (custom) {} else if (n < END) save.reached = Math.max(save.reached, n + 1); else save.app = Math.max(save.app, n - APP + 1);
        store();
        if (!custom && n === END - 1) sign(); else { state = 'turn'; stampText = 'DECLINED'; setTimeout(() => sfx.stamp(), 90); }
      }
    }
  } else {
    prev = { x: w.px, y: w.py }; press = {};
    if (state === 'dead' && stateT > .75) { const keep = $('note').textContent; load(n); note(keep); }
    if (state === 'turn' && stateT > 1.15) {
      if (custom) { state = 'done'; showFin('custom'); }
      else if (n === APP + APPENDIX.length - 1) { load(END); showFin('appendix'); }
      else load(n + 1);
    }
    if (state === 'signed' && stateT > 2) collapse();
  }
}
function sign() {   // I takes its place: "I DO NOT AGREE."
  state = 'signed'; w.held = ''; w.vx = w.vy = 0; w.grounded = true; w.face = 0;
  w.px = (L.self.c + L.self.w - 1.5) * CW - 5; w.py = L.self.r * CH + 3; prev = { x: w.px, y: w.py };
  audio.endMusic(); sfx.stamp(); note('');
}
function collapse() {
  state = 'collapse'; stateT = 0; bits = []; sfx.collapse(); shake = 26;
  const add = (ch, c, r) => ch !== ' ' && bits.push({ ch, x: (c + .5) * CW, y: r * CH + 15, vx: (Math.random() - .5) * 90, vy: -Math.random() * 160, a: 0, va: (Math.random() - .5) * 7, wait: Math.random() ** 1.5 * 2.2, floor: H + MB - 8 - Math.random() * 46, col: INK });
  L.chars.forEach((row, r) => row.forEach((ch, c) => add(ch, c, r)));
  L.slots.forEach((s, i) => [...w.words[i]].forEach((ch, k) => add(ch, s.c + 1 + k, s.r)));
  $('game').classList.add('done');
  setTimeout(() => { load(LEVELS.length); showFin(); }, 4300);
}
function showFin(kind) {
  overview = false;
  const link = $('fin-more');
  $('fin-h').textContent = kind === 'custom' ? 'Declined.' : kind === 'appendix' ? 'Appendix removed.' : 'Agreement void.';
  $('share').hidden = !!kind; $('again').textContent = kind === 'custom' ? 'Decline it again' : 'Read it again';
  $('again').hidden = kind === 'appendix'; $('appendix').hidden = !!kind || !APPENDIX.length;
  link.textContent = kind === 'custom' ? 'Draft your own terms' : 'Draft terms for someone else'; link.hidden = window.parent !== window;
  if (kind) {
    $('fin-p').textContent = kind === 'custom' ? `You have escaped “${custom.title}”. The author has been notified, spiritually.` : 'You have declined the appendix as well. There is nothing left to refuse. Perhaps write something.';
    fit(); $('fin').hidden = false; return;
  }
  const m = Math.floor(save.time / 60), s = Math.floor(save.time % 60);
  $('fin-p').textContent = `You declined all ${LEVELS.length} pages in ${m}:${String(s).padStart(2, '0')}, with ${save.deaths} ${save.deaths === 1 ? 'breach' : 'breaches'} of contract. ${save.advice ? `You owe Counsel for ${save.advice} ${save.advice === 1 ? 'consultation' : 'consultations'}. ` : ''}Nothing further is required of you. You may jump.`;
  fit(); $('fin').hidden = false;
}

let last = 0, acc = 0; const DT = 1 / 60;
function frame(t) {
  requestAnimationFrame(frame);
  const paused = $('contents').open; const d = Math.min(.1, (t - last) / 1000); last = t; if (state === 'off') return;
  if (!paused) { acc += d; while (acc >= DT) { tick(DT); acc -= DT; } }
  if (state !== 'done') draw(paused ? 1 : acc / DT);
  else { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAPER.white; g.fillRect(0, 0, cv.width, cv.height); }
}
requestAnimationFrame(frame);

/* ---------- counsel ---------- */
let fetching = false, asked = 0, askedOn = -1, demo = null, routes;
async function askCounsel() {
  if (state !== 'play' || demo || fetching) return;
  const h = HINTS[L.def.title]; if (custom || !h) return;
  if (askedOn !== n) { asked = 0; askedOn = n; }
  if (n < END) { save.advice++; store(); }
  if (asked < 2) { note(h[asked++]); idle = 0; labelCounsel(); return; }
  const at = n; fetching = true;
  try { routes ??= await (await fetch(new URL('./routes.json', import.meta.url))).json(); } catch { note('Counsel is in a meeting. Please try again.'); return; } finally { fetching = false; }
  if (n !== at) return;
  const path = routes.paths[L.def.title]; if (!path || state !== 'play') return;
  load(n); demo = { path, i: 0, f: 0 }; note('A demonstration, not legal advice. Press any key to take over from the start.'); labelCounsel();
}
function labelCounsel() {
  const b = $('b-counsel'); b.hidden = !!custom || !HINTS[L.def.title];
  b.textContent = demo ? 'Demonstrating' : askedOn === n && asked >= 2 ? 'Show me' : askedOn === n && asked ? 'Another hint' : 'Ask Counsel';
}
function demoInput() {
  const m = demo.path[demo.i]; if (m === undefined) return {};
  const first = demo.f === 0; if (++demo.f >= routes.frames) { demo.f = 0; demo.i++; }
  return { left: m.includes('L'), right: m.includes('R'), jump: first && m.includes('J'), act: first && m.includes('E') };
}
$('b-counsel').onclick = () => { askCounsel(); cv.focus(); };

/* ---------- controls ---------- */
const KEY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyE: 'act', KeyX: 'act', Enter: 'act' };
addEventListener('keydown', e => {
  if (state === 'off' || $('contents').open || e.ctrlKey || e.metaKey || e.altKey) return;
  if ((e.code === 'Enter' || e.code === 'Space') && e.target.closest?.('button,a')) return;
  const k = KEY[e.code];
  if (k && demo) { e.preventDefault(); load(n); return; }
  if (k) { e.preventDefault(); touchUI = false; if (k === 'left' || k === 'right') keys[k] = true; else if (!e.repeat) press[k] = true; }
  else if (e.code === 'KeyR' && state === 'play') load(n);
  else if (e.code === 'KeyM') toggleSound();
  else if (e.code === 'KeyH') askCounsel();
  else if (e.code === 'Escape') { e.preventDefault(); openContents(); }
});
addEventListener('keyup', e => { const k = KEY[e.code]; if (k in keys) keys[k] = false; });
const letGo = () => { keys.left = keys.right = false; };
addEventListener('blur', letGo);
addEventListener('pagehide', () => { if (state !== 'off') store(); });
document.addEventListener('visibilitychange', () => { letGo(); document.hidden ? audio.suspend() : audio.resume();
  if (state === 'off') return;
  if (document.hidden) store();
  document.title = document.hidden ? 'You are still bound' : pageTitle(); });
document.querySelectorAll('#touch button').forEach(b => {
  const k = b.dataset.k;
  b.addEventListener('pointerenter', e => { if (k in keys && e.buttons) { keys[k] = true; b.classList.add('on'); } });   // thumbs slide
  b.addEventListener('pointerdown', e => { e.preventDefault(); if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); touchUI = true; b.classList.add('on'); if (k in keys) keys[k] = true; else press[k] = true; });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { b.classList.remove('on'); if (k in keys) keys[k] = false; });
  b.addEventListener('contextmenu', e => e.preventDefault());
});
let sound = true;
function toggleSound() { sound = !sound; audio.setMuted(!sound); $('b-sound').textContent = sound ? 'Sound on' : 'Sound off'; $('b-sound').setAttribute('aria-pressed', sound); }
$('b-sound').onclick = () => { toggleSound(); cv.focus(); };
$('b-restart').onclick = () => { if (state === 'play') load(n); cv.focus(); };
$('b-contents').onclick = openContents;
$('appendix').onclick = () => { $('fin').hidden = true; load(APP); cv.focus(); };
$('b-view').onclick = () => { overview = !overview; fit(); cam.x = cam.y = NaN; cv.focus(); };
function openContents() {
  if (state !== 'play' || custom) return; letGo();
  const all = LEVELS.map((l, i) => [l, i, i <= save.reached, i + 1]);
  if (save.reached >= END) APPENDIX.forEach((l, i) => all.push([l, APP + i, i <= save.app, 'App.']));
  $('toc').replaceChildren(...all.map(([l, i, open, num]) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.append(`${i < END ? num + '. ' : ''}${open ? l.title : '█'.repeat(Math.min(22, l.title.length))}`, document.createElement('i'), String(num)); b.disabled = !open;
    if (!open) b.setAttribute('aria-label', `Page ${i + 1}, not yet reached`);
    b.onclick = () => { $('contents').close(); $('fin').hidden = true; load(i); }; li.append(b); return li;
  }));
  $('contents').showModal();
}
$('contents').addEventListener('close', () => cv.focus());

/* ---------- the website ---------- */
$('gate-n').textContent = LEVELS.length;
const opened = performance.now(); let leaving = false;
$('agree').onclick = () => {
  if (leaving) return;
  $('gate').hidden = true; $('agreed').hidden = false;
  $('agreed-p').textContent = `You accepted ${LEVELS.length} pages in ${((performance.now() - opened) / 1000).toFixed(1)} seconds without reading them. We have already begun.`;
  $('withdraw').focus();
};
const HOLD = [[0, 'Your withdrawal is important to us. You are number 4,812 in the queue.'], [3.5, 'Thank you for holding. You are now number 4,813.'],
  [7, 'Did you know that most withdrawals can be avoided by not wanting to?'], [10.5, 'You are number 1 in the queue. We have closed the queue.'], [14, 'All our letters are busy. You may use one of your own.']];
let holding = 0;
function hangUp() {
  clearInterval(holding); holding = 0; $('agreed').hidden = true; $('gate').hidden = false;
  $('agree').disabled = true; $('agree').textContent = 'You already agreed'; $('agree').style.opacity = .5; $('decline').focus();
}
$('withdraw').onclick = () => {
  if (holding) return hangUp();
  audio.start(); const t0 = performance.now(); let i = 0;
  $('agreed-h').textContent = 'Please hold'; $('withdraw').textContent = 'Hang up';
  const say = () => { const t = (performance.now() - t0) / 1000; if (i < HOLD.length && t >= HOLD[i][0]) $('agreed-p').textContent = HOLD[i++][1]; if (t > 18) hangUp(); };
  holding = setInterval(say, 200); say();
};
$('decline').onclick = async () => {
  if (leaving) return; leaving = true; audio.start(); await document.fonts.load('700 20px "Courier Prime"').catch(() => {});
  const i = $('the-i');
  if (!calm) {
    i.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(16deg)' }, { transform: 'rotate(-20deg)' }], { duration: 650, fill: 'forwards' }); await wait(650);
    sfx.nojump(); const drop = innerHeight - i.getBoundingClientRect().bottom - 6;
    i.style.color = '#111a2e'; $('gate').style.overflow = 'visible';
    i.animate([{ transform: 'rotate(-20deg)', easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: `translate(-26px,${drop}px) rotate(-190deg) scale(1.8)`, offset: .5, easing: 'ease-out' }, { transform: `translate(-44px,${drop - 70}px) rotate(-300deg) scale(1.8)`, offset: .73, easing: 'ease-in' }, { transform: `translate(-58px,${drop}px) rotate(-360deg) scale(1.8)` }], { duration: 1000, fill: 'forwards' });
    setTimeout(() => sfx.land(), 500); await wait(1080); sfx.land();
    $('gate').classList.add('shook'); $('gate-h').textContent = 'Come back here'; await wait(900);
    $('gate').classList.add('gone'); await wait(550);
  }
  $('gate').hidden = true; $('site').hidden = true; $('game').hidden = false;
  fit(); load(save.reached >= LEVELS.length ? 0 : save.reached); fit(); cv.focus();
};
$('share').onclick = async () => {
  cv.focus();
  const m = Math.floor(save.time / 60), s = String(Math.floor(save.time % 60)).padStart(2, '0');
  const t = `I DO NOT AGREE\nDeclined ${LEVELS.length} pages of terms in ${m}:${s} with ${save.deaths} ${save.deaths === 1 ? 'breach' : 'breaches'} of contract.\n${location.href.split(/[?#]/)[0]}`;
  try { await navigator.clipboard.writeText(t); $('share').textContent = 'Copied'; } catch { prompt('Copy this:', t); }
};
$('again').onclick = () => {
  if (custom) { $('fin').hidden = true; load(0); cv.focus(); return; }
  save = { ...save, reached: 0, deaths: 0, time: 0, advice: 0 }; store(); location.reload();
};

// Somebody sent you their own terms.
async function openDraft() {
  if (!location.hash.startsWith('#c=')) return;
  leaving = true; $('gate').hidden = true; $('site').hidden = true;
  try { custom = await unpack(location.hash.slice(3)); }
  catch (e) { leaving = false; custom = null; $('gate').hidden = false; $('site').hidden = false; $('gate-p').textContent = 'The terms you were sent could not be read, which is traditional. You may use ours instead.'; return; }
  await document.fonts.load('700 20px "Courier Prime"').catch(() => {});
  $('game').hidden = false; $('b-contents').hidden = true; fit(); load(0); fit(); cv.focus();
  const evs = ['keydown', 'pointerup', 'click'];   // iPhones only allow sound from the end of a tap
  const wake = () => { audio.start(); if (audio.running()) evs.forEach(ev => removeEventListener(ev, wake)); };
  evs.forEach(ev => addEventListener(ev, wake));
}
addEventListener('hashchange', () => location.reload());
openDraft();

console.log('%cBy opening this console you accept the Developer Addendum.', 'font:16px monospace');
if (location.hash === '#test') window.__t = { get w() { return w; }, get state() { return state; }, get n() { return n; }, load, keys, set press(v) { press = v; }, tick, draw, get save() { return save; } };
