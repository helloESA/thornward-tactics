// Procedural WebAudio: soft plucked-string ambient loop and tactile battle SFX.
// No audio files; everything is synthesised so the game stays offline and small.
let ctx = null, master = null, muted = false, musicTimer = null;

export function initAudio(startMuted) {
  muted = !!startMuted;
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbient();
  } catch (e) { /* audio is garnish, never a gate */ }
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; }
export const isMuted = () => muted;

function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + (delay || 0);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol || 0.15, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, filterFreq, delay) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + (delay || 0);
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 1200;
  const g = ctx.createGain(); g.gain.value = vol || 0.12;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}

// A slow D-dorian pluck pattern over a warm pad — dusk in the hedgewood.
const SCALE = [293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33];
let step = 0;
function startAmbient() {
  const playStep = () => {
    if (ctx && !muted) {
      const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 4, 7, 5, 4, 3, 2];
      tone(SCALE[pattern[step % pattern.length]], 1.6, 'triangle', 0.055);
      if (step % 8 === 0) tone(146.83, 4.5, 'sine', 0.05);
      if (step % 16 === 8) tone(220.0, 4.5, 'sine', 0.04);
      step++;
    }
    musicTimer = setTimeout(playStep, 640);
  };
  playStep();
}

export const sfx = {
  click: () => tone(660, 0.08, 'triangle', 0.08),
  select: () => { tone(520, 0.1, 'triangle', 0.09); tone(780, 0.12, 'triangle', 0.07, null, 0.05); },
  move: () => noise(0.12, 0.05, 700),
  step: () => noise(0.05, 0.035, 500),
  swing: () => noise(0.16, 0.1, 2400),
  hit: () => { noise(0.14, 0.16, 900); tone(140, 0.18, 'square', 0.06, 70); },
  crit: () => { noise(0.2, 0.2, 1600); tone(880, 0.25, 'sawtooth', 0.07, 220); },
  miss: () => noise(0.18, 0.06, 3000),
  heal: () => { tone(523, 0.3, 'sine', 0.09); tone(659, 0.35, 'sine', 0.09, null, 0.1);
    tone(784, 0.45, 'sine', 0.08, null, 0.2); },
  plant: () => { tone(196, 0.25, 'triangle', 0.1, 392); noise(0.15, 0.05, 600, 0.05); },
  grow: () => tone(392, 0.4, 'triangle', 0.06, 587),
  chop: () => { noise(0.1, 0.18, 700); tone(90, 0.15, 'square', 0.08, 55); },
  death: () => tone(330, 0.6, 'sawtooth', 0.06, 82),
  skill: () => { tone(440, 0.3, 'triangle', 0.1, 880); noise(0.25, 0.06, 2000, 0.05); },
  coin: () => { tone(988, 0.1, 'square', 0.05); tone(1319, 0.22, 'square', 0.05, null, 0.07); },
  victory: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.11, null, i * 0.14)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 'triangle', 0.1, null, i * 0.17)),
  levelup: () => [659, 784, 988].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, null, i * 0.1)),
};
