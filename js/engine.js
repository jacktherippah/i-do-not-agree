// The law, as physics. No DOM in here, so tools/solve.mjs can run it headless.
export const CW = 14, CH = 28, COLS = 64, ROWS = 22, W = CW * COLS, H = CH * ROWS;
export const TOP = 6;            // everything sits 6px below its row line
const G = 1500, JUMP = 440, SPEED = 190, PW = 10, PH = 24, LW = 14, LH = 26;
const AMEND_EVERY = 2;

export const NOUNS = ['I', 'FEES', 'LAWYERS', 'REDACTIONS', 'GRAVITY', 'EXIT', 'COOKIES', 'COMPANY'];
export const PROPS = ['JUMP', 'FATAL', 'SOLID', 'REVERSED', 'LOCKED', 'RISE', 'AMEND', 'AGREE'];
const MODALS = ['MAY', 'SHALL'];
export const MEANINGFUL = {
  I: ['JUMP', 'FATAL', 'REVERSED', 'LOCKED', 'AMEND', 'RISE', 'AGREE'],
  FEES: ['FATAL', 'SOLID'],
  LAWYERS: ['FATAL', 'SOLID', 'JUMP', 'REVERSED', 'LOCKED'],
  REDACTIONS: ['FATAL', 'SOLID'],
  GRAVITY: ['REVERSED'],
  EXIT: ['LOCKED', 'FATAL'],
  COOKIES: ['FATAL', 'SOLID', 'RISE'],
  COMPANY: ['AMEND'],
};

// Level text is WYSIWYG: [WORD  ] is a movable word in a blank, <   > is the final blank,
// $ fee, # redaction, & lawyer, @ you, % exit. A line's text after § is a clause.
export function parseLevel(def) {
  const L = { def, chars: [], fees: [], reds: [], lawyers: [], slots: [], clauses: [], self: null, exit: null, start: { c: 2, r: 2 } };
  def.map.forEach((raw, r) => {
    if (raw.length > COLS) throw new Error(`${def.title}: row ${r} is ${raw.length} wide`);
    const line = raw.padEnd(COLS);
    const cells = Array(COLS).fill(' ');
    let tokens = null;
    let word = '';
    const flush = () => { if (word && tokens) tokens.push(word); word = ''; };
    for (let c = 0; c < COLS; c++) {
      const ch = line[c];
      if ((ch === '[' || ch === '<') && line.indexOf(ch === '[' ? ']' : '>', c) > 0) {
        flush();
        const end = line.indexOf(ch === '[' ? ']' : '>', c);
        const slot = { r, c, w: end - c + 1, word: line.slice(c + 1, end).trim(), i: L.slots.length };
        if (ch === '<') L.self = slot;
        else { L.slots.push(slot); if (tokens) tokens.push(slot); }
        c = end; continue;
      }
      if (ch === '$') L.fees.push({ c, r });
      else if (ch === '#') L.reds.push({ c, r });
      else if (ch === '&') L.lawyers.push({ c, r });
      else if (ch === '@') L.start = { c, r };
      else if (ch === '%') L.exit = { c, r };
      else if (ch !== ' ') {
        cells[c] = ch;
        if (ch === '§') { flush(); tokens = []; L.clauses.push({ r, tokens }); }
        else if (ch === '…') { flush(); tokens = L.clauses.at(-1)?.tokens ?? null; }   // clause continues on this line
        else if (/[A-Za-z]/.test(ch)) word += ch; else flush();
        if (ch === '.' && !/[0-9]/.test(line[c - 1])) tokens = null;                     // full stop ends a clause
        continue;
      }
      flush();
    }
    flush();
    L.chars.push(cells);
  });
  while (L.chars.length < ROWS) L.chars.push(Array(COLS).fill(' '));
  return L;
}

export function readClause(clause, words) {
  let subject = null, modal = false, not = false, prop = null;
  for (const t of clause.tokens) {
    const w = typeof t === 'string' ? t : words[t.i];
    if (!w) continue;
    if (!modal) {
      if (MODALS.includes(w)) modal = true;
      else if (NOUNS.includes(w) && !subject) subject = w;
    } else if (w === 'NOT') not = !not;
    else if (PROPS.includes(w) && !prop) prop = w;
  }
  if (!subject && !(clause.tokens.includes('AGREE'))) return { void: true };
  if (!modal && clause.tokens.includes('AGREE')) { modal = true; prop = 'AGREE'; }
  if (!subject || !modal || !prop || !MEANINGFUL[subject].includes(prop)) return { void: true };
  return { subject, prop, value: !not };
}

export class World {
  constructor(level) {
    this.L = level;
    this.words = level.slots.map(s => s.word);
    this.held = '';
    this.px = level.start.c * CW + 2; this.py = (level.start.r + 1) * CH + TOP - PH;
    this.vx = 0; this.vy = 0; this.face = 1; this.grounded = true; this.coyote = 0; this.buffer = 0;
    this.lawyers = level.lawyers.map(l => ({ x: l.c * CW, y: (l.r + 1) * CH + TOP - LH, vy: 0, d: 1, on: false, t: 1, dead: false }));
    this.cookieY = H + (level.def.cookieDelay ?? 60);
    this.every = level.def.amendEvery ?? AMEND_EVERY; this.flip = false; this.flipT = this.every;
    this.t = 0; this.dead = null; this.won = false; this.events = [];
    this.legislate();
  }
  clone() {
    const w = Object.create(World.prototype);
    Object.assign(w, this);
    w.words = this.words.slice(); w.lawyers = this.lawyers.map(l => ({ ...l })); w.events = [];
    if (this.rider) w.rider = w.lawyers[this.lawyers.indexOf(this.rider)];   // else a clone rides the original's ghost
    return w;
  }
  is(n, p) { return this.law[n + p] === true; }
  legislate() {
    this.law = this.L.def.free ? { IJUMP: true } : {};
    this.readings = this.L.clauses.map(c => {
      const x = readClause(c, this.words);
      if (x.void) return x;
      if (this.flip && x.prop !== 'AMEND') x.value = !x.value;
      const k = x.subject + x.prop;
      this.law[k] = this.law[k] === false ? false : x.value;
      return x;
    });
    this.grid = this.L.chars.map(row => row.map(ch => ch !== ' '));
    // a single space between words is close enough to stand on
    this.grid.forEach((row, r) => { for (let c = 1; c < COLS - 1; c++) if (!row[c] && row[c - 1] && this.L.chars[r][c + 1] !== ' ') row[c] = true; });
    this.L.slots.forEach((s, i) => {
      const w = this.words[i]; if (!w) return;
      const c0 = s.c + ((s.w - w.length) >> 1);
      for (let k = 0; k < w.length; k++) this.grid[s.r][c0 + k] = true;
    });
    this.blocks = [];
    if (this.is('REDACTIONS', 'SOLID')) this.blocks.push(...this.L.reds);
    if (this.is('FEES', 'SOLID')) this.blocks.push(...this.L.fees);
  }
  emit(e) { this.events.push(e); }
  die(why) { if (!this.dead && !this.won) { this.dead = why; this.emit('die'); } }

  target() {
    const cx = this.px + PW / 2, cy = this.py + PH / 2;
    let best = null, bd = 1e9;
    this.L.slots.forEach((s, i) => {
      if (!this.words[i] && !this.held) return;
      const x0 = s.c * CW, x1 = (s.c + s.w) * CW;
      const dx = Math.max(x0 - cx, 0, cx - x1), dy = Math.abs(cy - (s.r * CH + 15));
      if (dx > 20 || dy > 40) return;
      const d = dx + dy; if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  interact() {
    const i = this.target(); if (i === null) return;
    const had = this.held;
    this.held = this.words[i]; this.words[i] = had;
    this.emit(had ? 'place' : 'take');
    this.legislate();
  }

  // Moves a box one step. Text is one-way; redactions/fees/lawyers are solid only if the law says so.
  move(b, w, h, dx, dy, g, extra) {
    const hit = (x, y, s) => x < s.x + s.w && x + w > s.x && y < s.y + s.h && y + h > s.y;
    const solids = this.blocks.map(c => ({ x: c.c * CW, y: c.r * CH + TOP, w: CW, h: CH })).concat(extra)
      .filter(s => !hit(b.x, b.y, s));
    let wall = false, land = false, bonk = false, on = null;
    b.x += dx;
    for (const s of solids) if (hit(b.x, b.y, s)) { b.x = dx > 0 ? s.x - w : s.x + s.w; wall = true; }
    if (b.x < 0) { b.x = 0; wall = true; } if (b.x > W - w) { b.x = W - w; wall = true; }
    const y0 = b.y; b.y += dy;
    for (const s of solids) if (hit(b.x, b.y, s)) {
      b.y = dy > 0 ? s.y - h : s.y + s.h;
      if (Math.sign(dy) === g) { land = true; on = s; } else bonk = true;
    }
    if (Math.sign(dy) === g) {
      const c0 = Math.floor(b.x / CW), c1 = Math.floor((b.x + w - .01) / CW);
      for (let r = 0; r < ROWS; r++) {
        const line = g > 0 ? r * CH + TOP : r * CH + 24;
        const a = g > 0 ? y0 + h : y0, z = g > 0 ? b.y + h : b.y;
        if (g > 0 ? !(a <= line + 3 && z >= line) : !(a >= line - 3 && z <= line)) continue;
        for (let c = c0; c <= c1; c++) if (this.grid[r][c]) { b.y = g > 0 ? line - h : line; land = true; on = null; break; }
        if (land && !on) break;
      }
    }
    return { wall, land, bonk, on };
  }
  gravityFor(who) { return (this.is('GRAVITY', 'REVERSED') !== this.is(who, 'REVERSED')) ? -1 : 1; }

  step(dt, inp) {
    if (this.dead || this.won) return;
    this.t += dt;
    if (this.is('COMPANY', 'AMEND')) {
      this.flipT -= dt;
      if (this.flipT <= 0) { this.flipT = this.every; this.flip = !this.flip; this.legislate(); this.emit('amend'); }
    }
    if (inp.act) this.interact();

    // Counsel
    for (const l of this.lawyers) {
      if (l.dead) continue;
      const g = this.gravityFor('LAWYERS'), x0 = l.x, yy = l.y;
      l.vy = Math.max(-600, Math.min(600, l.vy + G * g * dt));
      if (l.on && this.is('LAWYERS', 'JUMP')) { l.t -= dt; if (l.t <= 0) { l.vy = -400 * g; l.t = .5; l.on = false; } }
      let dx = this.is('LAWYERS', 'LOCKED') ? 0 : 48 * l.d * dt;
      if (l.on) {
        const ax = l.d > 0 ? l.x + LW + dx : l.x + dx, c = Math.floor(ax / CW);
        const r = g > 0 ? Math.round((l.y + LH - TOP) / CH) : Math.round((l.y - 24) / CH);
        const solid = this.grid[r]?.[c] || this.blocks.some(b => b.c === c && b.r === r);
        if (!solid || this.L.chars[r]?.[c] === '¶') { l.d *= -1; dx = 0; }
      }
      const m = this.move(l, LW, LH, dx, l.vy * dt, g,
        this.is('LAWYERS', 'SOLID') && this.rider !== l ? [{ x: this.px, y: this.py, w: PW, h: PH }] : []);
      if (m.wall) l.d *= -1;
      if (m.land || m.bonk) l.vy = 0;
      l.on = m.land; l.dx = l.x - x0; l.dy = l.y - yy;
      if (l.y > H + 40 || l.y < -60) l.dead = true;
    }

    // Cookies
    if (this.L.def.cookies && this.is('COOKIES', 'RISE') && this.cookieY > CH * 2.5)
      this.cookieY -= (this.is('COOKIES', 'SOLID') ? 62 : 20) * dt;

    // I
    const g = this.gravityFor('I');
    if (this.rider && !this.rider.dead && this.is('LAWYERS', 'SOLID')) { this.px += this.rider.dx; this.py += this.rider.dy; }
    this.rider = null;
    const dir = this.is('I', 'LOCKED') ? 0 : (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (dir) this.face = dir;
    this.vx += (dir * SPEED - this.vx) * Math.min(1, dt * 18);
    if (Math.abs(this.vx) < 2) this.vx = 0;
    this.coyote = this.grounded ? .08 : this.coyote - dt;
    this.buffer = inp.jump ? .1 : this.buffer - dt;
    if (this.buffer > 0 && this.coyote > 0) {
      if (this.is('I', 'JUMP')) {
        this.vy = -JUMP * g; this.coyote = 0; this.buffer = 0; this.grounded = false; this.emit('jump');
        if (this.is('I', 'AMEND')) { this.flip = !this.flip; this.legislate(); this.emit('amend'); }
      } else { this.buffer = 0; this.emit('nojump'); }
    }
    if (this.is('I', 'RISE')) this.vy = -110;
    else this.vy = Math.max(-620, Math.min(620, this.vy + G * g * dt));
    const men = this.is('LAWYERS', 'SOLID')
      ? this.lawyers.filter(l => !l.dead).map(l => ({ x: l.x, y: l.y, w: LW, h: LH, l })) : [];
    const b = { x: this.px, y: this.py };
    const m = this.move(b, PW, PH, this.vx * dt, this.vy * dt, g, men);
    this.px = b.x; this.py = b.y;
    if (m.wall) this.vx = 0;
    if (m.land && !this.grounded && Math.abs(this.vy) > 200) this.emit('land');
    if (m.land || m.bonk) this.vy = 0;
    if (m.on?.l) this.rider = m.on.l;
    this.grounded = m.land;

    if (this.L.def.cookies) {
      const sunk = this.py + PH - this.cookieY;
      if (sunk > 0 && this.is('COOKIES', 'SOLID')) {
        this.py = this.cookieY - PH; if (this.vy > 0) this.vy = 0; if (g > 0) this.grounded = true;
      } else if (sunk > 8 && this.is('COOKIES', 'FATAL')) this.die('cookies');
    }

    const touch = (x, y, w, h) => this.px < x + w && this.px + PW > x && this.py < y + h && this.py + PH > y;
    for (const l of this.lawyers) {
      if (l.dead || !touch(l.x - 1, l.y - 1, LW + 2, LH + 2)) continue;
      if (this.is('I', 'FATAL')) { l.dead = true; this.emit('kill'); }
      else if (this.is('LAWYERS', 'FATAL')) this.die('lawyer');
    }
    if (this.is('FEES', 'FATAL') && this.L.fees.some(f => touch(f.c * CW + 3, f.r * CH + TOP + 7, CW - 6, CH - 8))) this.die('fee');
    if (this.is('REDACTIONS', 'FATAL') && this.L.reds.some(f => touch(f.c * CW + 1, f.r * CH + TOP + 1, CW - 2, CH - 2))) this.die('redacted');
    if (this.py > H + 10 || this.py < -PH - 10) this.die('fell');
    const e = this.L.exit;
    if (e && !this.dead && touch(e.c * CW - 4, e.r * CH + TOP + 2, CW + 8, CH - 2)) {
      if (this.is('EXIT', 'FATAL')) this.die('exit');
      else if (this.is('EXIT', 'LOCKED')) { if (!this.lockedMsg) this.emit('locked'); this.lockedMsg = true; }
      else { this.won = true; this.emit('win'); }
    } else this.lockedMsg = false;
    const s = this.L.self;
    if (s && !this.dead && touch(s.c * CW + 8, s.r * CH + TOP, s.w * CW - 16, 18)) {
      if (this.is('I', 'AGREE')) { if (!this.forgedMsg) this.emit('forged'); this.forgedMsg = true; }
      else { this.won = true; this.emit('win'); }
    } else this.forgedMsg = false;
  }
}
