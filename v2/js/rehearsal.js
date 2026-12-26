// The first rehearsal, September 2022, pulled out through time as you scroll.
import { clamp, mix, ease, span, settled } from './light.js';
import { Sculpture } from './sculpture.js';

const at = p => new URL('../' + p, import.meta.url).href;
const HOLD = 7, FOLD = 1.2;

// Where the audience stands, from the first line to the last. [scroll, angle, distance, height, length of time shown, lamp A, lamp B, cone]
const WIDE = [[0, 0, 6.2, 3, 0.04, -55, 55, 13], [0.14, 0, 6.2, 3, 0.04, -55, 55, 13], [0.4, -34, 6.6, 4, 4.2, -108, -10, 13], [0.52, -42, 6.7, 4, 4.2, -112, -16, 13.5], [0.74, -88, 7.4, 3, 4.2, -128, -38, 15], [0.9, -36, 6.5, 4, 4.2, -108, -12, 13], [1, -30, 6.3, 4, 4.2, -106, -8, 13]];
const TALL = [[0, 0, 8.2, 3, 0.04, -55, 55, 14], [0.14, 0, 8.2, 3, 0.04, -55, 55, 14], [0.4, -26, 9.3, 5, 4.2, -100, -4, 14], [0.52, -32, 9.5, 5, 4.2, -104, -8, 14], [0.74, -78, 14, 4, 4.2, -122, -32, 17], [0.9, -30, 9.4, 5, 4.2, -102, -6, 14], [1, -26, 9.2, 5, 4.2, -100, -4, 14]];
// One unbroken camera move through all of those places: it slows where the numbers rest and never jerks between them.
const stand = (K, p) => {
  let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
  const h = K[i + 1][0] - K[i][0], u = clamp((p - K[i][0]) / h), slope = (k, n) => (K[k + 1][n] - K[k][n]) / (K[k + 1][0] - K[k][0]);
  const lean = (k, n) => { if (k < 1 || k > K.length - 2) return 0; const a = slope(k - 1, n), b = slope(k, n); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  return K[i].map((v, n) => { const d = K[i + 1][n] - v, a = lean(i, n) * h, b = lean(i + 1, n) * h; return v + u * (a + u * (3 * d - 2 * a - b + u * (a + b - 2 * d))); });
};

export function rehearsal(show) {
  const s = show.scenes.find(q => q.cue === 'rehearsal'); if (!s) return;
  const lines = [...s.el.querySelectorAll('[data-at]')].map(el => { const [a, b] = el.dataset.at.split(',').map(Number); return { el, a, b }; });
  let S, asked, clock = 0, built = false;
  s.near = () => {
    if (asked) return; asked = true;
    const size = matchMedia('(pointer: coarse)').matches ? '-s' : '';
    Promise.all([fetch(at(`data/rehearsal${size}.json`)).then(r => r.json()), fetch(at(`data/rehearsal${size}.bin`)).then(r => r.arrayBuffer()), show.need('lead')])
      .then(async ([j, b]) => { const made = new Sculpture(show.stage); await settled(show.stage.gl); made.load(j, b); S = made; show.dirty = true; }).catch(() => {});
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
    const live = v.still ? 0 : 1; const sway = Math.sin(v.t * 0.23) * 3 * span(v.p, 0.2, 0.4) * (v.still ? 0 : 1);
    S.draw({ now, from, len: k[4], az: k[1] + sway - v.mx * 9 * span(v.p, 0.2, 0.4) - v.spin, el: k[3] + v.my * 2, dist: k[2], look: [her * (1 - pull), 0.98, 0], fov: T ? 36 : 30, up: Math.min(up.a, up.b) * dip, shiftX: mix(0, T ? 0.13 : -0.16, pull), shiftY: T ? 0.12 : 0.1,
      lamps: { a: k[5] - v.mx * 8 + Math.sin(v.t * 0.31) * 5 * pull * live, b: k[6] - v.mx * 8 + Math.sin(v.t * 0.27 + 2) * 5 * pull * live, h: 5, r: 9, cone: k[7] } }, v.t);
  };
}
