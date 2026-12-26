// A tap shoe on a wooden floor, made from nothing.
export let ctx; let room, hiss;
export const wake = () => {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return ctx; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); furnish(ctx); return ctx;
};
// The room: a studio with a wooden floor and a mirror. It can also be set up for a recording that nobody hears live.
export const furnish = c => {
  ctx = c; const n = ctx.sampleRate; hiss = ctx.createBuffer(1, n / 4, n); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const len = Math.round(n * 0.7), ir = ctx.createBuffer(2, len, n); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < len; i++) q[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 9) * (i < n * 0.004 ? 0 : 1); }
  room = ctx.createConvolver(); room.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.16; room.connect(wet).connect(ctx.destination);
};
// Two small metal plates, each held on by three screws: the toe is bright, the heel has the floor in it.
// A soft step is duller as well as quieter, and a loose plate speaks twice, a few thousandths of a second apart.
export const tap = (when = 0, foot = 0, hard = 1, heel = false) => {
  if (!ctx) return; const t = Math.max(ctx.currentTime, when), out = ctx.createGain(); out.gain.value = 0.55 * hard; const pan = ctx.createStereoPanner?.(); if (pan) { pan.pan.value = foot ? 0.28 : -0.28; out.connect(pan); pan.connect(ctx.destination); pan.connect(room); } else { out.connect(ctx.destination); out.connect(room); }
  const j = () => 1 + (Math.random() - 0.5) * 0.09, edge = 0.35 + 0.65 * Math.min(1, hard);
  const knock = (f, q, g, len, at = t) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), a = ctx.createGain(); s.buffer = hiss; b.type = 'bandpass'; b.frequency.value = f * j(); b.Q.value = q; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g, at + 0.0006); a.gain.exponentialRampToValueAtTime(0.0004, at + len); s.connect(b).connect(a).connect(out); s.start(at, Math.random() * 0.1); s.stop(at + len + 0.02); };
  knock(heel ? 1150 : foot ? 2500 : 2150, 3.4, heel ? 2.6 : 2.3, 0.045); knock(heel ? 2300 : 5200, 5, (heel ? 0.9 : 1.5) * edge, 0.022); knock(520, 4, heel ? 2.2 : 0.7, 0.06); knock(8200, 1.2, 0.5 * edge * edge, 0.007);
  knock(heel ? 1700 : 3400, 6, 0.7 * edge, 0.016, t + 0.0035 + Math.random() * 0.003);
  const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(heel ? 150 : 240, t); o.frequency.exponentialRampToValueAtTime(heel ? 72 : 130, t + 0.05); g.gain.setValueAtTime(heel ? 0.75 : 0.22, t); g.gain.exponentialRampToValueAtTime(0.0005, t + (heel ? 0.11 : 0.05)); o.connect(g).connect(out); o.start(t); o.stop(t + 0.13);
};
