// Trading. You tap a phrase, you stop, and the company answers it.
import { clamp } from './light.js';

/* ---------- a tap shoe on a wooden floor, made from nothing ---------- */
let ctx, room, hiss;
const wake = () => {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C();
  const n = ctx.sampleRate; hiss = ctx.createBuffer(1, n / 4, n); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const len = n * 0.7, ir = ctx.createBuffer(2, len, n); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < len; i++) q[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 9) * (i < n * 0.004 ? 0 : 1); }
  room = ctx.createConvolver(); room.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.16; room.connect(wet).connect(ctx.destination); return ctx;
};
// two small metal plates: the toe is bright, the heel has the floor in it
export const tap = (when = 0, foot = 0, hard = 1, heel = false) => {
  if (!ctx) return; const t = Math.max(ctx.currentTime, when), out = ctx.createGain(); out.gain.value = 0.55 * hard; const pan = ctx.createStereoPanner?.(); if (pan) { pan.pan.value = foot ? 0.28 : -0.28; out.connect(pan); pan.connect(ctx.destination); pan.connect(room); } else { out.connect(ctx.destination); out.connect(room); }
  const j = () => 1 + (Math.random() - 0.5) * 0.09;
  const knock = (f, q, g, len) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), a = ctx.createGain(); s.buffer = hiss; b.type = 'bandpass'; b.frequency.value = f * j(); b.Q.value = q; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.0006); a.gain.exponentialRampToValueAtTime(0.0004, t + len); s.connect(b).connect(a).connect(out); s.start(t, Math.random() * 0.1); s.stop(t + len + 0.02); };
  knock(heel ? 1150 : foot ? 2500 : 2150, 3.4, heel ? 2.6 : 2.3, 0.045); knock(heel ? 2300 : 5200, 5, heel ? 0.9 : 1.5, 0.022); knock(520, 4, heel ? 2.2 : 0.7, 0.06); knock(8200, 1.2, 0.5, 0.007);
  const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(heel ? 150 : 240, t); o.frequency.exponentialRampToValueAtTime(heel ? 72 : 130, t + 0.05); g.gain.setValueAtTime(heel ? 0.75 : 0.22, t); g.gain.exponentialRampToValueAtTime(0.0005, t + (heel ? 0.11 : 0.05)); o.connect(g).connect(out); o.start(t); o.stop(t + 0.13);
};

const FEET = [[1, 6, 0, 3], [2, 5, 7, 4]];                          // poses with the weight on one foot, then the other
const SPAN = 7;                                                      // the longest phrase, in seconds

export function trade(show) {
  const s = show.scenes.find(q => q.cue === 'taps'); if (!s) return;
  const box = s.el.querySelector('.score'), say = s.el.querySelector('[data-say]'), pads = [...s.el.querySelectorAll('.foot')], P = show.play;
  let you = [], began = 0, quiet = 0, busy = false, plan = [], n = [0, 0], touched = false, on = false;
  const mark = (who, t) => { const i = document.createElement('i'); i.className = who; i.style.left = clamp(t / SPAN * 100, 0, 100) + '%'; box.append(i); };
  const step = (who, foot, heel) => { const q = who === 'you' ? P.a : P.b, L = FEET[foot], k = who === 'you' ? 0 : 1; q.pose = L[n[k]++ % L.length]; q.hit = 1; q.hop = 1; q.side = foot ? 1 : -1; show.dirty = true; };
  const turn = who => { P.wantA = who === 'you' ? 1 : 0.1; P.wantB = who === 'you' ? 0.1 : 1; };
  const clear = () => { box.replaceChildren(); you = []; };
  const hit = foot => {
    if (busy) { plan.forEach(clearTimeout); plan = []; busy = false; clear(); }
    if (!wake()) return; touched = true; const now = performance.now() / 1000;
    if (!you.length) { box.replaceChildren(); began = now; }
    const t = now - began; if (t > SPAN) return;
    you.push([t, foot]); tap(0, foot, 1, you.length % 4 === 0); step('you', foot); mark('you', t); turn('you'); clearTimeout(quiet); quiet = setTimeout(answer, t > SPAN - 0.4 ? 300 : 1050); say.textContent = 'Keep going. When you rest, we’ll answer.';
  };
  // Give the phrase back, open up the long gaps, and finish it.
  const answer = () => {
    const p = you.map(([t, f]) => [t, f]); you = []; if (!p.length) return; const out = [];
    p.forEach(([t, f], i) => { out.push([t, f, false]); const g = p[i + 1] ? p[i + 1][0] - t : 0; if (g > 0.34 && g < 1 && out.length < 40) out.push([t + g / 2, 1 - f, true]); });
    const end = p[p.length - 1][0], beat = p.length > 1 ? clamp((end - p[0][0]) / (p.length - 1), 0.16, 0.42) : 0.3, z = p[p.length - 1][1];
    [[0.5, 1 - z, false], [0.75, z, false], [1, 1 - z, true], [2, z, true]].forEach(([k, f, h]) => out.push([end + beat * k, f, h])); play(out, true);
  };
  const play = (out, loud) => {
    busy = true; turn('us'); say.textContent = 'Our turn.'; const start = loud && ctx ? ctx.currentTime + 0.12 : 0;
    if (loud) out.forEach(([t, f, h]) => tap(start + t, f, 0.95, h)); box.querySelectorAll('.us').forEach(i => i.remove());
    out.forEach(([t, f, h]) => plan.push(setTimeout(() => { step('us', f, h); mark('us', t); }, (t + 0.12) * 1000)));
    plan.push(setTimeout(() => { busy = false; plan = []; turn('you'); say.textContent = touched ? 'Your turn again.' : 'Your turn. Tap out a rhythm, then rest.'; }, (out[out.length - 1][0] + 0.9) * 1000));
  };
  pads.forEach((b, i) => { b.addEventListener('pointerdown', e => { e.preventDefault(); hit(i); b.classList.add('down'); }); b.addEventListener('click', e => { if (e.detail === 0) hit(i); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, () => b.classList.remove('down')); });
  addEventListener('keydown', e => { if (!on || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /^(input|textarea|select)$/i.test(e.target.tagName)) return; const i = { f: 0, d: 0, j: 1, k: 1 }[e.key.toLowerCase()]; if (i === undefined) return; hit(i); pads[i].classList.add('down'); setTimeout(() => pads[i].classList.remove('down'), 90); });
  s.el.addEventListener('cue', () => { on = true; if (!touched && !show.still) { turn('us'); plan.push(setTimeout(() => { if (on && !touched) { clear(); play([[0, 0], [0.3, 1], [0.45, 0], [0.6, 1], [1.2, 0], [1.5, 1], [1.8, 1, true]], false); } }, 900)); } else turn('you'); });
  new MutationObserver(() => { on = s.el.classList.contains('on'); }).observe(s.el, { attributes: true, attributeFilter: ['class'] });
  P.wantA = 1; P.wantB = 0.1; P.b.level = 0.1;
  s.move = (p, v) => { const k = v.still ? 1 : 1 - Math.exp(-v.dt * 9), f = Math.exp(-v.dt * 9), g = Math.exp(-v.dt * 14); P.a.level += (P.wantA - P.a.level) * k; P.b.level += (P.wantB - P.b.level) * k; for (const q of [P.a, P.b]) { q.hit *= f; q.hop *= g; } };
}
