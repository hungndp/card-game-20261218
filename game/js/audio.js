// audio.js — every sound is synthesized with WebAudio: card slides,
// snaps, hits, heals, resonance chimes and a slow title-screen drone.
// No audio files, no network. Created lazily on first user gesture.

let ctx = null;
let master = null;
let enabled = true;
let droneNodes = null;

export function setSoundEnabled(on) {
  enabled = on;
  if (!on) stopDrone();
}

export function soundEnabled() {
  return enabled;
}

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.18, slideTo = null, delay = 0 } = {}) {
  if (!enabled || !ensureContext()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.12, lowpass = 1200, delay = 0 } = {}) {
  if (!enabled || !ensureContext()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// The named sound palette the rest of the game speaks in.
export const sfx = {
  deal() { noiseBurst(0.09, { gain: 0.05, lowpass: 2600 }); },
  hover() { tone(880, 0.05, { type: 'triangle', gain: 0.03 }); },
  play() { noiseBurst(0.12, { gain: 0.1, lowpass: 1800 }); tone(340, 0.1, { type: 'triangle', gain: 0.08, slideTo: 520 }); },
  snap() { noiseBurst(0.05, { gain: 0.16, lowpass: 4000 }); },
  hit(big = false) {
    noiseBurst(big ? 0.3 : 0.16, { gain: big ? 0.28 : 0.18, lowpass: big ? 700 : 1100 });
    tone(big ? 90 : 130, big ? 0.35 : 0.2, { type: 'sine', gain: 0.25, slideTo: 45 });
  },
  pierce() { tone(1400, 0.18, { type: 'sawtooth', gain: 0.06, slideTo: 300 }); noiseBurst(0.1, { gain: 0.1, lowpass: 5000 }); },
  guard() { tone(220, 0.16, { type: 'triangle', gain: 0.14 }); tone(330, 0.2, { type: 'triangle', gain: 0.1, delay: 0.04 }); },
  blocked() { tone(180, 0.1, { type: 'square', gain: 0.05 }); noiseBurst(0.06, { gain: 0.08, lowpass: 900 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.28, { type: 'sine', gain: 0.1, delay: i * 0.07 })); },
  burn() { noiseBurst(0.35, { gain: 0.1, lowpass: 600 }); tone(160, 0.3, { type: 'sawtooth', gain: 0.04, slideTo: 320 }); },
  chill() { tone(1560, 0.3, { type: 'sine', gain: 0.08, slideTo: 2100 }); tone(2093, 0.22, { delay: 0.06, gain: 0.05 }); },
  venom() { tone(392, 0.25, { type: 'triangle', gain: 0.09, slideTo: 233 }); },
  hex() { tone(311, 0.3, { type: 'sawtooth', gain: 0.05, slideTo: 196 }); tone(466, 0.3, { type: 'sawtooth', gain: 0.04, slideTo: 294, delay: 0.05 }); },
  energy() { tone(1046, 0.14, { type: 'triangle', gain: 0.09 }); tone(1568, 0.18, { type: 'triangle', gain: 0.07, delay: 0.05 }); },
  draw() { noiseBurst(0.07, { gain: 0.06, lowpass: 3200 }); },
  resonance() {
    [440, 554, 659, 880].forEach((f, i) => tone(f, 0.45, { type: 'triangle', gain: 0.12, delay: i * 0.06 }));
    noiseBurst(0.4, { gain: 0.05, lowpass: 6000, delay: 0.1 });
  },
  coin() { tone(1975, 0.12, { type: 'square', gain: 0.04 }); tone(2637, 0.22, { type: 'square', gain: 0.04, delay: 0.06 }); },
  win() {
    [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, { type: 'triangle', gain: 0.14, delay: i * 0.11 }));
    noiseBurst(0.7, { gain: 0.06, lowpass: 7000, delay: 0.3 });
  },
  loss() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, { type: 'triangle', gain: 0.13, delay: i * 0.16 }));
  },
  click() { tone(660, 0.06, { type: 'triangle', gain: 0.06 }); },
  denied() { tone(160, 0.16, { type: 'square', gain: 0.06, slideTo: 110 }); },
};

// A quiet two-oscillator drone under the title screen; stops in duels.
export function startDrone() {
  if (!enabled || droneNodes || !ensureContext()) return;
  const g = ctx.createGain();
  g.gain.value = 0.0;
  g.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 2);
  const o1 = ctx.createOscillator();
  const o2 = ctx.createOscillator();
  o1.type = 'sine'; o1.frequency.value = 110;
  o2.type = 'sine'; o2.frequency.value = 164.8;
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 0.012;
  lfo.connect(lfoGain).connect(g.gain);
  o1.connect(g); o2.connect(g); g.connect(master);
  o1.start(); o2.start(); lfo.start();
  droneNodes = { g, o1, o2, lfo };
}

export function stopDrone() {
  if (!droneNodes || !ctx) return;
  const { g, o1, o2, lfo } = droneNodes;
  g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
  setTimeout(() => { try { o1.stop(); o2.stop(); lfo.stop(); } catch { /* already stopped */ } }, 700);
  droneNodes = null;
}
