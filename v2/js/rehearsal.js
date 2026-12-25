// The first rehearsal, September 2022, pulled out through time as you scroll.
import { clamp, mix, ease, span } from './light.js';
import { Sculpture } from './sculpture.js';

const at = p => new URL('../' + p, import.meta.url).href;
const HOLD = 7, FOLD = 1.2;

// Where the audience stands, from the first line to the last. [scroll, angle, distance, height, length of time shown, lamp A, lamp B, cone]
const WIDE = [[0, 0, 6.6, 3, 0.04, -55, 55, 13], [0.14, 0, 6.6, 3, 0.04, -55, 55, 13], [0.4, -34, 7.2, 5, 4.2, -100, -20, 13], [0.52, -40, 7.4, 5, 4.2, -104, -24, 13.5], [0.74, -88, 8.2, 4, 4.2, -128, -48, 15], [0.9, -34, 7.1, 5, 4.2, -100, -20, 13], [1, -30, 7, 5, 4.2, -98, -16, 13]];
const TALL = [[0, 0, 8.6, 3, 0.04, -55, 55, 14], [0.14, 0, 8.6, 3, 0.04, -55, 55, 14], [0.4, -24, 9.2, 6, 4.2, -88, 14, 14], [0.52, -30, 9.4, 6, 4.2, -92, 8, 14], [0.74, -78, 12.4, 5, 4.2, -118, -38, 17], [0.9, -28, 9.2, 6, 4.2, -92, 2, 14], [1, -24, 9, 6, 4.2, -90, 6, 14]];
const stand = (K, p) => { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const f = ease(span(p, K[i][0], K[i + 1][0])); return K[i].map((v, n) => mix(v, K[i + 1][n], f)); };

export function rehearsal(show) {
  const s = show.scenes.find(q => q.cue === 'rehearsal'); if (!s) return;
  const lines = [...s.el.querySelectorAll('[data-at]')].map(el => { const [a, b] = el.dataset.at.split(',').map(Number); return { el, a, b }; });
  let S, asked, clock = 0, built = false;
  s.near = () => {
    if (asked) return; asked = true;
    Promise.all([fetch(at('data/rehearsal.json')).then(r => r.json()), fetch(at('data/rehearsal.bin')).then(r => r.arrayBuffer()), show.need('lead')])
      .then(([j, b]) => { S = new Sculpture(show.stage); S.load(j, b); show.dirty = true; }).catch(() => {});
  };
  s.move = p => lines.forEach(l => l.el.classList.toggle('on', p >= l.a && p <= l.b));
  show.extra.rehearsal = (v, up) => {
    const T = v.asp < 0.86, k = stand(T ? TALL : WIDE, v.p), reel = show.films.lead, len = reel?.duration || 6.83;
    if (!S) { const c = { floor: 0.3, lamps: [0, 1].map(() => ({ x: 0, y: 0, z: 1, cx: 0, cy: 0, r: 0, on: 0 })) }; show.stage.draw(c, v.t); show.age = 0; return; }
    let now = 1, from = 0, dip = 1; const pull = ease(span(v.p, 0.13, 0.36));       // how much of the past has been pulled out behind her
    if (!v.still && reel && reel.readyState > 1) {
      const seek = u => { if (!reel.seeking && Math.abs(reel.currentTime - u) > 0.3) reel.currentTime = Math.min(u, len - 0.02); };
      clock += v.dt;
      if (v.p < 0.13) { built = false; if (clock > len) { clock = 0; reel.currentTime = 0; } seek(clock); if (reel.paused) reel.play().catch(() => {}); now = clamp(reel.currentTime / len); dip = span(clock, 0, 0.25) * span(len - clock, 0, 0.18); }
      else {
        if (!built) { clock = Math.max(clock, len * span(v.p, 0.2, 0.45)); if (clock >= len) { clock = len; built = true; } }      // scrolling on finishes the seven seconds
        let u = clock; if (u > len + HOLD + FOLD) u = clock = 0;
        if (u < len) { seek(u); if (reel.paused) reel.play().catch(() => {}); now = clamp(reel.currentTime / len); }
        else { if (!reel.paused) reel.pause(); seek(len); from = u > len + HOLD ? Math.min(0.985, ease((u - len - HOLD) / FOLD)) : 0; }
      }
    }
    from = Math.max(from, now * (1 - pull)); if (pull < 0.001) from = 1;
    const f = now * (S.j.frames - 1), her = S.j.cx[Math.min(S.j.frames - 1, Math.round(f))] * (T ? 0.9 : 0.4);        // keep her in the picture while she is alone
    const sway = Math.sin(v.t * 0.23) * 3 * span(v.p, 0.2, 0.4) * (v.still ? 0 : 1);
    S.draw({ now, from, len: k[4], az: k[1] + sway - v.mx * 9 * span(v.p, 0.2, 0.4) - v.spin, el: k[3] + v.my * 2, dist: k[2], look: [her * (1 - pull), 0.98, 0], fov: T ? 36 : 30, up: Math.min(up.a, up.b) * dip, shiftX: T ? 0 : mix(0, -0.2, pull), shiftY: T ? 0.12 : 0.1,
      lamps: { a: k[5] - v.mx * 8, b: k[6] - v.mx * 8, h: 5, r: 9, cone: k[7] } }, v.t);
  };
}
