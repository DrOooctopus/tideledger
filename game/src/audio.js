// Tideledger sound: every effect is synthesised with WebAudio, so
// the game ships no audio files and plays offline.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo, delay) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain || 0.12, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain, lowpass, delay) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const frames = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass || 900;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain || 0.15, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noiseBurst(0.28, 0.08, 2400); tone(520, 0.22, 'sine', 0.04, 180); },
  splash() { noiseBurst(0.32, 0.18, 1100); tone(240, 0.18, 'sine', 0.05, 90); },
  nibble() { tone(880, 0.07, 'triangle', 0.07); },
  bite() { tone(1180, 0.1, 'square', 0.06); tone(1560, 0.14, 'square', 0.06, null, 0.08); noiseBurst(0.2, 0.14, 1400); },
  hook() { tone(660, 0.12, 'triangle', 0.1, 990); },
  reelTick() { tone(1900, 0.03, 'square', 0.025); },
  strain() { tone(140, 0.16, 'sawtooth', 0.05, 110); },
  snap() { noiseBurst(0.12, 0.22, 3600); tone(900, 0.2, 'sawtooth', 0.07, 160); },
  escape() { tone(520, 0.3, 'sine', 0.08, 210); noiseBurst(0.25, 0.1, 900, 0.05); },
  catchFanfare(rarity) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f, 0.32, 'triangle', 0.11, null, i * 0.09));
    if (rarity >= 4) [1319, 1568].forEach((f, i) => tone(f, 0.45, 'triangle', 0.11, null, 0.38 + i * 0.11));
    noiseBurst(0.4, 0.1, 1200, 0.05);
  },
  coin() { tone(1568, 0.09, 'square', 0.05); tone(2093, 0.16, 'square', 0.05, null, 0.07); },
  buy() { tone(784, 0.1, 'triangle', 0.1); tone(1175, 0.18, 'triangle', 0.1, null, 0.08); },
  levelUp() { [440, 554, 659, 880].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.1)); },
  ui() { tone(740, 0.05, 'triangle', 0.05); },
};
