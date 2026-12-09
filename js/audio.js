// Efeitos sonoros sintetizados com Web Audio API, sem arquivos externos.

let context = null;
let enabled = true;
let lastTick = 0;

function engine() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!context) context = new AudioCtx();
  if (context.state === 'suspended') context.resume().catch(() => {});
  return context;
}

export function setEnabled(value) {
  enabled = Boolean(value);
}

export function isEnabled() {
  return enabled;
}

export function unlock() {
  if (enabled) engine();
}

function tone({ freq = 440, type = 'sine', duration = 0.12, volume = 0.06, slide = 1, delay = 0 }) {
  if (!enabled) return;
  const ctx = engine();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * slide, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  } catch {
    // Áudio bloqueado pelo navegador: segue em silêncio.
  }
}

function noise({ duration = 0.5, volume = 0.05, from = 420, to = 2600 }) {
  if (!enabled) return;
  const ctx = engine();
  if (!ctx) return;
  try {
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(rate * duration), rate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / data.length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(from, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  } catch {
    // Silêncio.
  }
}

export function tick() {
  const now = performance.now();
  if (now - lastTick < 42) return;
  lastTick = now;
  tone({ freq: 860 + Math.random() * 180, type: 'square', duration: 0.03, volume: 0.018, slide: 0.82 });
}

export function whoosh() {
  noise({ duration: 0.65, volume: 0.035 });
}

export function click() {
  tone({ freq: 330, type: 'triangle', duration: 0.05, volume: 0.035, slide: 0.8 });
}

export function buzz() {
  tone({ freq: 150, type: 'sawtooth', duration: 0.22, volume: 0.045, slide: 0.7 });
}

export function fanfare(level = 0) {
  const notes = level >= 2 ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, index) => {
    tone({
      freq,
      type: index === notes.length - 1 ? 'triangle' : 'sine',
      duration: index === notes.length - 1 ? 0.5 : 0.22,
      volume: 0.055,
      delay: index * 0.085,
    });
  });
  if (level >= 1) tone({ freq: 130.81, type: 'triangle', duration: 0.55, volume: 0.04 });
}

export function stage() {
  tone({ freq: 440, type: 'triangle', duration: 0.18, volume: 0.05 });
  tone({ freq: 660, type: 'triangle', duration: 0.22, volume: 0.045, delay: 0.14 });
}
