// Wick & Tide — every sound is synthesized with WebAudio: no audio
// files, no network, nothing to load. The sea is filtered noise, the
// lamp is a warm chord, and the cat is a small lie told with a sine wave.

let ctx = null;
let master = null;
let muted = false;
let seaNodes = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}

export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

// The sea, always under everything: brown noise through a slow swell.
export function startSea() {
  if (!ctx || seaNodes) return;
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start();
  lfo.start();
  seaNodes = { src, lfo };
}

export const sfx = {
  click() { tone(660, 0.06, 'triangle', 0.1); },
  step() { noiseBurst(0.05, 0.06, 500); },
  pickup() { tone(520, 0.09, 'triangle', 0.16); tone(780, 0.12, 'triangle', 0.14, null, 0.07); },
  page() { noiseBurst(0.18, 0.1, 2400); },
  meow() { tone(620, 0.28, 'sine', 0.14, 880); tone(880, 0.22, 'sine', 0.1, 520, 0.24); },
  pour() { noiseBurst(0.5, 0.12, 900); tone(180, 0.4, 'sine', 0.05, 120, 0.05); },
  strike() { noiseBurst(0.12, 0.18, 3200); },
  ignite() {
    noiseBurst(0.7, 0.2, 1400);
    tone(196, 1.4, 'triangle', 0.1, 392);
    tone(294, 1.4, 'sine', 0.08, 440, 0.1);
  },
  wipe() { noiseBurst(0.4, 0.12, 1800); noiseBurst(0.3, 0.1, 1800, 0.2); },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.7, 'triangle', 0.14, null, i * 0.14));
    tone(1318, 1.1, 'sine', 0.08, null, 0.6);
  },
  refuse() { tone(220, 0.12, 'square', 0.05); tone(180, 0.16, 'square', 0.05, null, 0.1); },
  stairs() { tone(300, 0.08, 'triangle', 0.08); tone(360, 0.08, 'triangle', 0.08, null, 0.09); },
};
