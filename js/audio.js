// Every sound is synthesised: typewriter, bell, rubber stamp, and hold music.
let ac, out, music, timer, muted = false;
export function start() {
  if (ac) { ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination);
  music = ac.createGain(); music.gain.value = .16;
  const phone = ac.createBiquadFilter(); phone.type = 'bandpass'; phone.frequency.value = 1100; phone.Q.value = .5; // down the line
  music.connect(phone).connect(out);
  hold();
}
export function setMuted(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : .5, ac.currentTime, .02); }
export const running = () => ac?.state === 'running';
export const suspend = () => ac?.suspend(), resume = () => ac?.resume();

function noise(dur, freq, vol, type = 'bandpass') {
  if (!ac) return;
  const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * dur | 0, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  n.buffer = b; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = vol; n.connect(f).connect(g).connect(out); n.start();
}
function tone(freq, dur, vol, type = 'sine', to = freq, at = 0, dest = out) {
  if (!ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .02);
}
export const sfx = {
  step: () => noise(.03, 2300 + Math.random() * 900, .3),
  jump: () => { noise(.03, 1800, .4); tone(260, .12, .12, 'triangle', 480); },
  nojump: () => tone(110, .12, .2, 'square', 90),
  land: () => noise(.05, 700, .5),
  take: () => { noise(.16, 3200, .5, 'highpass'); tone(700, .1, .1, 'triangle', 1100); },
  place: () => { noise(.04, 1500, .9); tone(180, .1, .3, 'sine', 90); },
  stamp: () => { noise(.09, 240, 1.6, 'lowpass'); tone(95, .2, .8, 'sine', 40); },
  win: () => { tone(2093, .9, .22); tone(4190, .5, .06); noise(.25, 900, .25); },
  amend: () => { noise(.03, 2600, .35); noise(.05, 1200, .3); },
  locked: () => { tone(200, .08, .2, 'square'); tone(150, .14, .2, 'square', 150, .1); },
  kill: () => tone(880, .5, .2, 'sawtooth', 60),
  collapse: () => { for (let i = 0; i < 26; i++) setTimeout(() => noise(.05, 600 + Math.random() * 2600, .4), 300 + i * 70 + Math.random() * 60); tone(70, 2, .5, 'sine', 28); },
};
sfx.forged = sfx.locked; sfx.die = sfx.stamp;

// Eight bars of something inoffensive.
const hz = m => 440 * 2 ** ((m - 69) / 12);
const CH = [[48, 64, 67, 71], [45, 60, 64, 67], [50, 60, 65, 69], [43, 59, 62, 65], [52, 62, 67, 71], [45, 61, 64, 67], [50, 60, 65, 69], [43, 59, 65, 69]];
const TUNE = [79, 0, 76, 0, 0, 74, 76, 0, 72, 0, 0, 69, 0, 72, 0, 0, 77, 0, 76, 0, 74, 0, 0, 72, 74, 0, 71, 0, 0, 0, 67, 0,
  79, 0, 83, 0, 0, 79, 78, 0, 76, 0, 0, 73, 0, 76, 0, 0, 77, 0, 81, 0, 79, 0, 77, 0, 74, 0, 0, 0, 71, 0, 0, 0];
function hold() {
  let i = 0, next = ac.currentTime + .1; const T = .235;
  clearInterval(timer);
  timer = setInterval(() => {
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) {
      const at = next - ac.currentTime, ch = CH[(i >> 3) % 8], b = i % 8;
      if (b === 0 || b === 5) tone(hz(ch[0]), .4, .8, 'triangle', hz(ch[0]), at, music);
      if (b === 0 || b === 3 || b === 6) for (const n of ch.slice(1)) tone(hz(n), .35, .2, 'sine', hz(n), at, music);
      if (TUNE[i % 64]) tone(hz(TUNE[i % 64]), .5, .3, 'sine', hz(TUNE[i % 64]), at, music);
      i++; next += i % 2 ? T * 1.12 : T * .88;
    }
  }, 80);
}
export function endMusic() { clearInterval(timer); timer = 0; }
export function playMusic() { if (ac && !timer) hold(); }
