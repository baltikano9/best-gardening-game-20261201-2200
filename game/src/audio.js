// audio.js - tiny WebAudio bleeps. No audio files, no network: every sound is an oscillator.
let ctx = null;
let master = null;
let muted = false;
let lastWater = 0;

function ensure() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.28;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlock() {
  ensure();
}

export function setMuted(m) {
  muted = !!m;
}

function tone(freq, dur, o = {}) {
  if (muted) return;
  const c = ensure();
  if (!c) return;
  const type = o.type || 'sine';
  const vol = o.vol === undefined ? 0.3 : o.vol;
  const t = c.currentTime + (o.delay || 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + o.slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}

export const sfx = {
  plant() {
    tone(240, 0.13, { type: 'triangle', slide: 380, vol: 0.38 });
    tone(620, 0.08, { delay: 0.08, vol: 0.18 });
  },
  water() {
    const now = performance.now();
    if (now - lastWater < 90) return;
    lastWater = now;
    for (let i = 0; i < 3; i++) tone(900 + Math.random() * 800, 0.05, { vol: 0.1, delay: i * 0.035 });
  },
  harvest() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', delay: i * 0.07, vol: 0.3 }));
  },
  coin() {
    tone(1320, 0.08, { type: 'square', vol: 0.1, delay: 0.12 });
    tone(1760, 0.18, { type: 'square', vol: 0.1, delay: 0.18 });
  },
  well() {
    for (let i = 0; i < 5; i++) tone(300 + i * 70, 0.1, { type: 'sine', vol: 0.18, delay: i * 0.05, slide: 120 });
  },
  nope() {
    tone(190, 0.16, { type: 'sawtooth', vol: 0.12, slide: -70 });
  },
  golden() {
    [1568, 1976, 2349, 2637, 3136].forEach((f, i) => tone(f, 0.25, { type: 'sine', vol: 0.16, delay: i * 0.06 }));
  },
  dayEnd() {
    // a short lullaby phrase: C E G E | D C
    const notes = [523, 659, 784, 659, 587, 523];
    const len = [0.28, 0.28, 0.4, 0.28, 0.28, 0.6];
    let at = 0;
    notes.forEach((f, i) => {
      tone(f, len[i] + 0.2, { type: 'sine', vol: 0.22, delay: at });
      at += len[i];
    });
  },
  win() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.3, delay: i * 0.13 }));
  },
  lose() {
    [392, 330, 262].forEach((f, i) => tone(f, 0.4, { type: 'sine', vol: 0.22, delay: i * 0.25 }));
  },
};
