// The opening dancer's own steps, read from the film of the first rehearsal, one frame at a time.
// The film has no sound, so every tap is made again here, on the frame where her foot meets the floor.
import { ctx, wake, tap } from './shoe.js';

// [frame of duo.mp4, foot (0 on the left of the picture, 1 on the right), how hard, heel, where across the picture]
export const STEPS = [[10, 1, .45, 0, .584], [22, 0, .8, 1, .437], [29, 1, .4, 0, .654], [40, 0, 1, 0, .371], [58, 1, .85, 0, .444], [62, 0, .9, 1, .306], [71, 0, .35, 0, .34], [80, 1, 1, 0, .524], [95, 0, .7, 0, .535], [103, 1, 1, 0, .608], [110, 1, .35, 0, .606], [118, 0, .9, 1, .484], [125, 1, .4, 0, .657], [137, 0, 1, 0, .452], [160, 0, 1, 0, .392], [192, 0, .6, 0, .594], [198, 1, 1, 0, .526], [223, 0, .85, 0, .305], [229, 1, .5, 1, .455], [239, 1, .6, 0, .383], [250, 1, 1, 0, .54], [277, 0, .6, 1, .747]];
export const LOOP = 290 / 60;
const FIRST = 10 / 60 - 0.416;                                        // the first letter lands 0.416 seconds after the lights go down: see BEAT in build/opening.py
export const place = t => (((t + FIRST) % LOOP) + LOOP) % LOOP;        // seconds since the opening began, turned into a place in the film

/* ---------- her two shadows on the curtain, orange and purple, white where they meet ---------- */
export async function shadow(el, clock) {
  const line = navigator.connection; if (line?.saveData || /[23]g/.test(line?.effectiveType || '')) return;      // on a slow line the stage itself comes first
  const { w, h, d } = await fetch(new URL('../data/steps.json', import.meta.url), { signal: AbortSignal.timeout?.(2600) }).then(r => r.json()), paths = [];
  const path = i => paths[i] ??= (() => {
    const p = new Path2D(); for (const s of d[i].split(' ')) { if (s.length < 6) continue; const n = k => s.charCodeAt(k), two = k => (n(k) - 35) * 90 + n(k + 1) - 35; let x = two(0), y = two(2); const q = [[x, y]]; for (let k = 4; k < s.length; k += 2) q.push([x += n(k) - 80, y += n(k + 1) - 80]); const m = q.length, mid = i => [(q[i % m][0] + q[(i + 1) % m][0]) / 2, (q[i % m][1] + q[(i + 1) % m][1]) / 2]; p.moveTo(...mid(0)); for (let i = 1; i <= m; i++) p.quadraticCurveTo(...q[i % m], ...mid(i)); p.closePath(); }
    return p;
  })();
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.className = 'shade'; el.prepend(c); el.classList.add('danced');
  const k = Math.min(2, c.clientHeight * Math.min(2, devicePixelRatio) / h) || 1, born = clock(); c.width = w * k; c.height = h * k;
  const draw = () => {
    if (!c.isConnected) return; requestAnimationFrame(draw); const t = clock(), u = place(t), on = Math.min(1, t / 0.5, (t - born) / 0.35);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter'; if (on <= 0) return;
    // light on the floor, under the foot that has just landed
    for (const [f, foot, hard, , x] of STEPS) { const a = (u - f / 60 + LOOP) % LOOP; if (a > 0.55 || a > t) continue; const r = 46 + 60 * hard, q = hard * (1 - a / 0.55) ** 2 * on; g.setTransform(k, 0, 0, k * 0.2, x * w * k, h * 0.957 * k); const s = g.createRadialGradient(0, 0, 0, 0, 0, r); s.addColorStop(0, foot ? `rgba(205,175,220,${q})` : `rgba(255,150,100,${q})`); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(-r, -r, 2 * r, 2 * r); }
    const p = path(Math.floor(u * 60) % d.length), sway = 40 + 14 * Math.sin(t * 1.3);
    [['244,133,86', -sway], ['183,151,198', sway]].forEach(([rgb, x]) => { g.setTransform(k, 0, 0, k, x * k, 0); g.fillStyle = `rgba(${rgb},${(x < 0 ? 0.5 : 0.46) * on})`; g.fill(p, 'evenodd'); });
  };
  draw();
}

/* ---------- her taps ---------- */
// where(): the place in the film now, in seconds, or null when she is not dancing. level(): how loud, 0 to 1.
export function sound(where, level) {
  let on = false, done = -1, id = 0; const AHEAD = 0.14;
  const run = () => {
    if (!on || !ctx || ctx.state !== 'running' || document.hidden) { done = -1; return; }
    const late = Math.min(0.12, ctx.outputLatency || ctx.baseLatency || 0), u = where(); if (u === null) { done = -1; return; }
    const from = u + late, end = from + AHEAD; if (done < 0 || Math.abs(done - from) > 0.4 && Math.abs(Math.abs(done - from) - LOOP) > 0.4) done = from;
    let a = done; if (a > end + 1) a -= LOOP; else if (a < from - 1) a += LOOP; if (a >= end) return; const loud = level();
    for (const [f, foot, hard, heel] of STEPS) for (const at of [f / 60, f / 60 + LOOP]) if (at >= a && at < end && loud > 0.02) tap(ctx.currentTime + Math.max(0, at - from), foot, hard * loud, !!heel);
    done = end % LOOP;
  };
  return { get on() { return on; }, set(v) { on = v; done = -1; if (on) { wake(); clearInterval(id); id = setInterval(run, 30); } else clearInterval(id); }, again() { done = -1; } };
}
