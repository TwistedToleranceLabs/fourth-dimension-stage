/* Fourth Dimension Tap Company */
'use strict';
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const EMAIL = 'fourthdimensiontapco@gmail.com';

/* ------------------------------------------------------------------
   FD Fourth, drawn from the company's logo. At STEP 0 a letter is the
   logo's own; -1 drops its weight to the heel, +1 lifts it to the toe.
   WIDE opens it out. BOLD runs from the logo's FOURTH to its DIMENSION.
   The class "up" moves a letter off the logo; the stylesheet does it.
   ------------------------------------------------------------------ */
const pairs = new Map(), ruler = document.createElement('span');
ruler.style.cssText = 'position:absolute;left:0;top:-9999px;white-space:pre;visibility:hidden;font:1000px Fourth;font-variation-settings:"WIDE" .5,"BOLD" 1';
const wide = s => { if (!pairs.has(s)) { ruler.textContent = s; pairs.set(s, ruler.getBoundingClientRect().width); } return pairs.get(s); };
const kern = (a, b) => (wide(a + b) - wide(a) - wide(b)) / 1000;
const titles = [];
const setType = el => {
  const text = el.textContent.trim().replace(/\s+/g, ' ');
  const rows = innerWidth < 760 && el.dataset.small ? el.dataset.small.split('|') : el.dataset.lines ? el.dataset.lines.split('|') : [text];
  const read = document.createElement('span'); read.className = 'vh'; read.textContent = text;
  const show = document.createElement('span'); show.ariaHidden = 'true'; show.className = 'set';
  const letters = [];
  for (const r of rows) {
    const row = document.createElement('span'); row.className = 'row';
    r.split(' ').forEach((word, wi, all) => {
      const w = document.createElement('span'); w.className = 'w'; let last = '';
      for (const c of word) { const l = document.createElement('span'); l.className = 'l'; l.textContent = c; if (last) { const k = kern(last, c); if (Math.abs(k) > .002) l.style.marginLeft = k.toFixed(3) + 'em'; } w.append(l); letters.push(l); last = c; }
      row.append(w); if (wi < all.length - 1) row.append(' ');
    });
    show.append(row);
  }
  el.replaceChildren(read, show);
  if (el.dataset.weave) {            // chosen letters pass in front of the dancer: a second copy, everything else hidden
    const pick = (innerWidth < 760 && el.dataset.weaveSmall || el.dataset.weave).split(',').map(Number);
    el.over_?.remove(); const over = el.cloneNode(true); over.removeAttribute('id'); over.ariaHidden = 'true'; over.classList.add('front', 'copy'); $('.vh', over).remove();
    $$('.l', over).forEach((l, i) => { l.style.visibility = pick.includes(i) ? '' : 'hidden'; }); el.parentElement.append(over); el.over_ = over;
  }
  const t = { el, letters, text, show }; el.type_ = t;
  if (el.dataset.fit !== undefined) fit(t);
  return t;
};
/* A line keeps to the narrower letter while it can. Once it is as tall as it may be, the letters open out to fill the width. */
const fit = t => {
  const NARROW = +t.el.dataset.open || .42;
  const W = t.el.clientWidth; if (!W || t.duet) return;
  const each = t.el.dataset.fit === 'each', rows = $$('.row', t.show), over = t.el.over_ ? $$('.row', t.el.over_) : [];
  rows.forEach(r => { r.style.fontSize = ''; }); t.el.style.fontSize = '100px'; t.letters.forEach(l => { l.style.transition = 'none'; });
  const at = w => { t.el.style.setProperty('--wd', w); return rows.map(r => r.getBoundingClientRect().width / 100); }, lo = at(NARROW), hi = at(1);
  const cap = +((innerWidth <= 860 && t.el.dataset.maxSmall) || t.el.dataset.max || 0) * innerHeight / 100 / .7, tall = cap ? (each ? cap : cap / rows.length) : Infinity;
  const open = (i, s) => clamp(NARROW + (W / s - lo[i]) / (hi[i] - lo[i]) * (1 - NARROW), NARROW, 1);
  t.el.style.removeProperty('--wd');
  if (each) { t.el.style.fontSize = '10px'; if (t.el.over_) t.el.over_.style.fontSize = '10px'; rows.forEach((r, i) => { const s = Math.min(W / lo[i], tall); [r, over[i]].forEach(x => { if (x) { x.style.fontSize = s / 10 + 'em'; x.style.setProperty('--wd', open(i, s).toFixed(3)); } }); }); }
  else { const s = Math.min(W / Math.max(...lo), tall), w = Math.min(...rows.map((_, i) => open(i, s))).toFixed(3); [t.el, t.el.over_].forEach(x => { if (x) { x.style.fontSize = s + 'px'; x.style.setProperty('--wd', w); } }); }
  t.show.offsetWidth; t.letters.forEach(l => { l.style.transition = ''; });
};
/* ------------------------------------------------------------------
   The opening duet. One word comes home to the logo, in the logo's own
   letters and color, and stands tall. The other opens out, turns white
   and dances. Then they trade, on one clock. The height is shared: what
   one gives up, the other takes.
   ------------------------------------------------------------------ */
const CYCLE = 15, GAP = .042;
/* a phrase, not a loop of equal beats: which letters change foot, and how long to wait after */
const PHRASE = [[[0, 7], 260], [[3], 130], [[4], 130], [[9, 1], 420], [[11], 200], [[13, 6], 200], [[2, 10], 520], [[5], 120], [[8], 120], [[12], 120], [[14, 3], 640]];
const duet = ([a, b]) => {
  const ease = x => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
  const gauge = (ch, w, k) => { ruler.style.fontVariationSettings = `"WIDE" ${w},"BOLD" ${k}`; ruler.textContent = ch; return ruler.getBoundingClientRect().width / 1000; };
  const seen = {}, size = ch => seen[ch] ??= [[gauge(ch, 0, 0), gauge(ch, 1, 0)], [gauge(ch, 0, 1), gauge(ch, 1, 1)]];      // [bold][wide], in em
  const keep = ruler.style.fontVariationSettings;
  const word = (t, home, away) => ({ t, home, away, els: t.letters.map((el, i) => ({ el, em: size(el.textContent), foot: i % 2 ? -1 : 1, s: 0, v: 0, kick: 0, was: '' })) });
  const A = word(a, 0, .86), B = word(b, 1, 1); ruler.style.fontVariationSettings = keep;
  [a, b].forEach(t => { t.duet = true; t.el.classList.add('duet'); });
  const adv = (l, w, k) => { const n = l.em[0][0] + (l.em[1][0] - l.em[0][0]) * k, m = l.em[0][1] + (l.em[1][1] - l.em[0][1]) * k; return n + (m - n) * w; };
  const sum = (x, w, k) => x.els.reduce((n, l) => n + adv(l, w, k), 0);
  let W, room;
  const plan = () => {
    const hero = a.el.closest('.scene'); W = a.el.clientWidth;
    [a, b].forEach(t => { t.el.style.translate = ''; });
    const top = parseFloat(getComputedStyle(a.el).top), foot = parseFloat(getComputedStyle(b.el).bottom); room = hero.clientHeight - top - foot - hero.clientHeight * GAP;
    const least = x => .7 * W / sum(x, 1, x.away), both = least(A) + least(B); if (both > room * .9) W *= room * .9 / both;
    let fill = 0; do { for (const x of [A, B]) { x.full = .7 * W / sum(x, 0, x.home); x.min = .7 * W / sum(x, 1, x.away); x.max = .7 * W / sum(x, .62, x.away); }   // on very wide windows the line stops short rather than thin out
      fill = (room - B.min) / A.full; if (fill < .76) W *= .97; } while (fill < .76);
    A.hi = Math.min(A.full, room - B.min); B.hi = Math.min(B.full, room - A.min);
    A.lo = clamp(room - B.hi, A.min, A.max); B.lo = clamp(room - A.hi, B.min, B.max);
  };
  const set = (x, q) => {                                       // q: 1 is the logo, 0 is fully away from it
    const h = x.lo + (x.hi - x.lo) * q, size = h / .7, k = x.away + (x.home - x.away) * q, loose = 1 - q, els = x.els, need = W / size;
    const lean = els.map(l => clamp(l.s, -1, 1) * l.foot * .16 * loose);          // a stamping letter takes room from its neighbors
    const n0 = sum(x, 0, k), n1 = sum(x, 1, k), swing = els.reduce((n, l, i) => n + (adv(l, 1, k) - adv(l, 0, k)) * lean[i], 0);
    const w = clamp((need - n0 - swing) / (n1 - n0), 0, 1) * Math.min(1, loose * 1.6), own = els.map((l, i) => clamp(w + lean[i], 0, 1));
    const wide = els.map((l, i) => adv(l, own[i], k)), air = (need - wide.reduce((n, v) => n + v, 0)) / (els.length - 1);
    const fs = size.toFixed(1) + 'px'; if (x.fs !== fs) x.t.el.style.fontSize = x.fs = fs;
    let at = 0;
    els.forEach((l, i) => {
      const step = clamp(l.s * loose + l.kick, -1, 1), v = `"STEP" ${step.toFixed(3)},"WIDE" ${own[i].toFixed(3)},"BOLD" ${k.toFixed(3)}`, p = `translateX(${(at * size).toFixed(1)}px)`, both = v + p;
      if (l.was !== both) { l.was = both; l.el.style.fontVariationSettings = v; l.el.style.transform = p; } at += wide[i] + air;
    });
    const hue = (q * 100).toFixed(1) + '%'; if (x.hue !== hue) x.t.el.style.setProperty('--home', x.hue = hue);
  };
  const home = t => { const u = ((t / CYCLE) % 1 + 1) % 1; return u < .27 ? 1 : u < .5 ? 1 - ease((u - .27) / .23) : u < .77 ? 0 : ease((u - .77) / .23); };
  plan();
  const still = () => { set(A, 1); set(B, 0); };
  const all = [...A.els, ...B.els]; all.forEach((l, i) => { l.to = [1, -1][i % 2]; l.s = l.to; });
  addEventListener('resize', () => { plan(); if (calm.matches) still(); });
  if (calm.matches) { all.forEach(l => { l.s = 0; }); still(); return; }
  let on = true, clock = 0, last = 0, beat = 0, next = 1.2;
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) { last = 0; requestAnimationFrame(frame); } }).observe(a.el.closest('.scene'));
  a.el.closest('.scene').addEventListener('pointerover', e => { const l = all.find(x => x.el === e.target); if (l && e.pointerType !== 'touch') { l.kick = l.s > 0 ? -1 : 1; l.held = .35; } });
  const frame = now => {
    if (!on) return; const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; clock += dt;
    while (clock > next) { const [who, wait] = PHRASE[beat++ % PHRASE.length]; who.forEach(k => { if (all[k]) all[k].to *= -1; }); next += wait / 1000; }
    for (const l of all) {                                      // each letter lands on its foot with a small bounce
      l.v += ((l.to - l.s) * 190 - l.v * 17) * dt; l.s += l.v * dt;
      if (l.kick) { if ((l.held -= dt) < 0) l.kick *= Math.exp(-dt * 7); if (Math.abs(l.kick) < .01) l.kick = 0; }
    }
    set(A, home(clock)); set(B, home(clock + CYCLE / 2)); requestAnimationFrame(frame);
  };
  set(A, 1); set(B, 0); requestAnimationFrame(frame);
};
/* the footer's name keeps a lighter time: one letter up and down at a time, and nothing runs while it is off screen */
const SOFT = [0, 8, 3, 11, 5, 13, 2, 9, 6, 14, 4, 10, 1, 12, 7];
const tread = t => {
  if (calm.matches) return;
  let i = 0, timer = 0;
  const go = () => { const l = t.letters[SOFT[i++ % SOFT.length]]; if (l && !document.hidden) { l.classList.add('up'); setTimeout(() => l.classList.remove('up'), 560); } timer = setTimeout(go, i % 4 ? 480 : 1100); };
  new IntersectionObserver(es => { clearTimeout(timer); if (es.at(-1).isIntersecting) timer = setTimeout(go, 1800); }, { threshold: .35 }).observe(t.el);     // waits for the landing to finish
};
/* other titles come down off their toes, one letter after another, when you reach them */
const land = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; land.unobserve(e.target);
  e.target.type_.letters.forEach((l, i) => setTimeout(() => l.classList.remove('up'), 160 + i * 46));
}), { threshold: .35 });
const typeReady = Promise.race([document.fonts.load('100px Fourth', 'FD'), new Promise(r => setTimeout(r, 3500))]).then(() => {
  document.body.append(ruler);
  $$('.T:not(.copy)').forEach(el => { const t = setType(el); titles.push(t); if (!calm.matches && el.dataset.still === undefined && el.dataset.dance === undefined) { t.letters.forEach(l => l.classList.add('up')); land.observe(el); } });
  document.documentElement.classList.add('ready');
  const open = $('.open'); if (open && !calm.matches) { titles.forEach(t => { if (t.el.closest('.open')) t.letters.forEach(l => { l.style.opacity = 0; }); }); const all = titles.filter(t => t.el.closest('.open')).flatMap(t => t.letters); all.forEach((l, i) => setTimeout(() => { l.style.opacity = ''; }, 180 + i * 88 + (i % 3 === 2 ? 70 : 0))); setTimeout(() => open.classList.add('lights'), 420); } else open?.classList.add('lights');
  const d = titles.filter(t => t.el.dataset.dance !== undefined); if (d.length === 2) duet(d);
  const sign = titles.find(t => t.el.closest('.end')); if (sign) tread(sign);
  let w = innerWidth;
  addEventListener('resize', () => { if (innerWidth === w) return; const cross = (w < 760) !== (innerWidth < 760); w = innerWidth; titles.forEach(t => { if (cross && t.el.dataset.small) { t.el.textContent = t.text; Object.assign(t, setType(t.el)); } else if (t.el.dataset.fit !== undefined) fit(t); }); regather(); drift(); });
});
/* touch a letter and it changes foot */
document.addEventListener('pointerover', e => { const l = e.target.closest?.('.l'); if (l && !calm.matches && e.pointerType !== 'touch' && !l.closest('.duet')) l.classList.toggle('up'); });

/* ---------- depth: letters drift inside the photograph as you scroll ---------- */
const scenes = $$('.scene').map(el => ({ el, parts: $$('[data-depth]', el) }));
const regather = () => scenes.forEach(s => { s.parts = $$('[data-depth]', s.el); });
const drift = () => {
  if (calm.matches) return;
  for (const s of scenes) { const r = s.el.getBoundingClientRect(); if (r.bottom < -100 || r.top > innerHeight + 100) continue; const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; for (const x of s.parts) x.style.translate = `0 ${(p * +x.dataset.depth).toFixed(1)}px`; }
};
/* ---------- the welcome: purple runs through the sentence at reading pace, orange follows as it leaves the top, and both run back ---------- */
const hello = $('.hello h2'), meet = $('.hello .go');
const words = hello ? hello.textContent.trim().split(/\s+/).map(w => { const s = document.createElement('span'); s.textContent = w; return s; }) : [];
if (hello) hello.replaceChildren(...words.flatMap((s, i) => i ? [' ', s] : [s]));
const read = () => {
  if (!hello) return;
  const r = hello.getBoundingClientRect(), soft = 7;     // how many words the color is spread across at once
  const gone = (innerHeight * .8 - r.top) / (innerHeight * .4 + r.height / 2), p = clamp(gone, 0, 1) * (words.length + soft);
  meet?.style.setProperty('--lit', (clamp((gone - .9) / .35, 0, 1) * 100).toFixed(1) + '%');     // the link picks up in orange as the purple finishes
  const start = Math.min(innerHeight * .17, innerHeight * .4 - r.height / 2), o = clamp((start - r.top) / (start + r.height * .6), 0, 1) * (words.length + soft);     // orange waits for the purple to finish, and reaches each line before it leaves the screen
  words.forEach((s, i) => { s.style.setProperty('--lit', (clamp((p - i) / soft, 0, 1) * 100).toFixed(1) + '%'); s.style.setProperty('--warm', (clamp((o - i) / soft, 0, 1) * 100).toFixed(1) + '%'); });
};
read(); addEventListener('resize', read);
let due = false;
addEventListener('scroll', () => { if (!due) { due = true; requestAnimationFrame(() => { due = false; drift(); turn(); read(); }); } }, { passive: true });

/* ---------- the wheel: time turns, the hand stands still ---------- */
const wheel = $('.wheel'); let turn = () => {}, at = -1;
if (wheel) {
  const shows = $$('article', wheel), faces = $$('.face > .art', wheel), disc = $('.disc', wheel), marks = $$('.disc .show', wheel), steps = $$('.steps button', wheel);
  const angle = shows.map(a => +a.dataset.angle); let now = null, goal = 0, raf = 0, beat = [0, 0];
  /* the years fill digit by digit as they come round to the hand, in whichever logo color the title isn't using, and drain to white once past it */
  const years = $$('.disc text', wheel).map(t => {
    const digits = [...t.textContent.trim()].map(c => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); s.textContent = c; return s; });
    t.replaceChildren(...digits); return { digits, angle: +t.parentNode.getAttribute('transform').match(/rotate\(([-\d.]+)/)[1] };
  });
  const date = () => {
    const [i, f] = beat, base = innerWidth > 860 ? 90 : 180, soft = 2;
    for (const y of years) {
      const rel = (y.angle + now - base + 900) % 360 - 180, n = y.digits.length + soft, come = clamp((rel + 79) / 14, 0, 1) * n, go = clamp((rel - 12) / 28, 0, 1) * n;     // degrees from the hand: minus is still on its way
      y.digits.forEach((d, k) => {
        const show = i && f < .03 + k * .05 ? i - 1 : i;     // the color changes hands one digit at a time, along with the title
        d.style.setProperty('--hue', show % 2 ? 'var(--orange)' : 'var(--purple)');
        d.style.setProperty('--lit', ((clamp((come - k) / soft, 0, 1) - clamp((go - k) / soft, 0, 1)) * 100).toFixed(1) + '%');
      });
    }
  };
  const put = i => {
    if (i === at) return; at = i;
    [shows, faces, marks, steps].forEach(set => set.forEach((x, k) => x.classList.toggle('on', k === i)));
    shows.forEach((x, k) => { x.inert = k !== i; }); steps.forEach((m, k) => m.setAttribute('aria-current', k === i));
    const t = $('.T', shows[i])?.type_; if (t && !calm.matches) { t.letters.forEach(l => l.classList.add('up')); requestAnimationFrame(() => t.letters.forEach((l, k) => setTimeout(() => l.classList.remove('up'), 90 + k * 42))); }
  };
  wheel.classList.add('live');
  const swing = () => { raf = 0; now += (goal - now) * (calm.matches ? 1 : .13); if (Math.abs(goal - now) < .03) now = goal; disc.style.rotate = now.toFixed(2) + 'deg'; date(); if (now !== goal) raf = requestAnimationFrame(swing); };
  turn = () => {
    const r = wheel.getBoundingClientRect(), n = shows.length, u = clamp(-r.top / (r.height - innerHeight), 0, .9999) * n, i = Math.floor(u), f = u - i, base = innerWidth > 860 ? 90 : 180;
    beat = [i, f]; put(i); const ls = $('.T', shows[i])?.type_?.letters ?? [], soft = 4, ink = clamp(f / .28, 0, 1) * (ls.length + soft);
    ls.forEach((l, k) => l.style.setProperty('--lit', (clamp((ink - k) / soft, 0, 1) * 100).toFixed(1) + '%'));     // color runs through the title as its show settles
    const e = f < .62 || i === n - 1 ? 0 : (f - .62) / .38, k = e * e * (3 - 2 * e) * .5;     // rests on a show, then starts to pull away
    const from = base - angle[i], to = i < n - 1 ? base - angle[i + 1] : from; goal = from + (to - from) * k; now ??= goal; if (!raf) raf = requestAnimationFrame(swing);
  };
  steps.forEach((m, i) => m.addEventListener('click', () => { const top = wheel.getBoundingClientRect().top + scrollY, run = wheel.offsetHeight - innerHeight; scrollTo({ top: top + run * (i + .3) / shows.length, behavior: calm.matches ? 'auto' : 'smooth' }); }));
  addEventListener('resize', () => turn()); typeReady.then(() => { at = -1; turn(); });
}
typeReady.then(() => { regather(); drift(); });

/* ------------------------------------------------------------------
   Canon. One phrase of stage film, entering again and again, each time
   a beat behind the last. Every column is the same shot, only later.
   ------------------------------------------------------------------ */
const canon = $('.canon');
if (canon) {
  const video = $('video', canon), canvas = $('canvas', canon), button = $('.pause', canon), N = 52, FW = 360, FH = 1080, LAG = 12;
  let playing = !calm.matches, gl;
  const say = () => { button.textContent = playing ? 'Pause film' : 'Play film'; }; button.hidden = false; say();
  const VS = `#version 300 es
  in vec2 p; out vec2 q; void main(){ q = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
  const COPY = `#version 300 es
  precision mediump float; in vec2 q; out vec4 o; uniform sampler2D now; void main(){ o = vec4(texture(now,q).r); }`;
  const SHOW = `#version 300 es
  precision highp float; precision highp sampler2DArray; in vec2 q; out vec4 o; uniform sampler2DArray past; uniform float head, have, cols, ratio, time, line;
  float hash(vec2 v){ return fract(sin(dot(v, vec2(12.9898,78.233)))*43758.5453); }
  void main(){
    float x = q.x*cols, i = floor(x), f = x - i; vec2 v = vec2(f, 1.-q.y);
    float r = ratio / (${FW}./${FH}.);                                   // column shape against film shape
    if (r < 1.) v.x = .5 + (v.x-.5)*r + (1.-r)*.06; else v.y = v.y/r + (1.-1./r)*.12;
    float d = min(i*${LAG}., max(have-1., 0.));
    float c = texture(past, vec3(v, mod(head - d + ${N}.*2., ${N}.))).r;
    c += (hash(q*911. + fract(time)*61.) - .5) * .05;
    if (i > 0. && f < line) c = 0.;
    o = vec4(vec3(c), 1.);
  }`;
  const boot = () => {
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false }); if (!gl) return;
    const prog = fs => { const p = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(k); gl.shaderSource(h, t); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return p; };
    const copy = prog(COPY), show = prog(SHOW), u = Object.fromEntries(['past', 'head', 'have', 'cols', 'ratio', 'time', 'line'].map(n => [n, gl.getUniformLocation(show, n)]));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const soft = k => { for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(k, a, b); };
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); soft(gl.TEXTURE_2D);
    const past = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, past); soft(gl.TEXTURE_2D_ARRAY); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.R8, FW, FH, N);
    const fb = gl.createFramebuffer(); let head = 0, have = 0, seen = -1, on = false, first = true;
    new IntersectionObserver(([e]) => { on = e.isIntersecting; on && playing ? video.play().catch(() => {}) : video.pause(); }, { rootMargin: '20% 0px' }).observe(canon);
    const frame = () => {
      requestAnimationFrame(frame); if (!on || video.readyState < 2) return;
      let fresh = false;
      if (video.currentTime !== seen) {
        const gone = first ? 1 : clamp(Math.round((video.currentTime - seen) * 30), 1, 6); seen = video.currentTime; fresh = true; first = false;
        gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, FW, FH); gl.useProgram(copy); gl.uniform1i(gl.getUniformLocation(copy, 'now'), 0);
        for (let k = 0; k < gone; k++) { head = (head + 1) % N; have = Math.min(have + 1, N); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, past, 0, head); gl.drawArrays(gl.TRIANGLES, 0, 3); }   // slow devices keep the same lag
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      const dpr = Math.min(devicePixelRatio || 1, 1.5), W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; fresh = true; } if (!fresh) return;
      const cols = clamp(Math.round(W / H * 3.1), 3, 5); gl.viewport(0, 0, W, H); gl.useProgram(show); gl.uniform1i(u.past, 1); gl.uniform1f(u.head, head); gl.uniform1f(u.have, have); gl.uniform1f(u.cols, cols); gl.uniform1f(u.ratio, W / cols / H); gl.uniform1f(u.time, seen); gl.uniform1f(u.line, 3 * dpr * cols / W);
      gl.drawArrays(gl.TRIANGLES, 0, 3); if (have > LAG * (cols - 1)) canon.classList.add('live');
    };
    canvas.addEventListener('webglcontextlost', () => canon.classList.remove('live')); requestAnimationFrame(frame);
  };
  button.addEventListener('click', () => { playing = !playing; playing ? video.play().catch(() => {}) : video.pause(); say(); });
  try { boot(); } catch (e) { console.warn('The still image stands in for the film.', e); }
}

/* other clips play only while they are on screen */
const clipSeen = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => { if (v.dataset.off) return; on && !calm.matches ? v.play().catch(() => {}) : v.pause(); }), { threshold: .2 });
$$('.clip').forEach(c => {
  const v = $('video', c), b = $('button', c); clipSeen.observe(v); b.hidden = false;
  const say = () => { b.textContent = v.paused ? 'Play film' : 'Pause film'; }; v.addEventListener('play', say); v.addEventListener('pause', say); say();
  b.addEventListener('click', () => { if (v.paused) { delete v.dataset.off; v.play().catch(() => {}); } else { v.dataset.off = 1; v.pause(); } });
});

/* ---------- header ---------- */
const bar = $('.bar'), menu = $('.menu'), sheet = $('#menu'); let lastY = scrollY;
addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - lastY) < 6) return; bar.classList.toggle('away', y > lastY && y > 240); bar.classList.toggle('solid', y > 80); lastY = y; }, { passive: true });
menu.addEventListener('click', () => { sheet.showModal(); document.documentElement.classList.add('held'); $$('.T', sheet).forEach(el => { const t = el.type_; if (!t) return; fit(t); if (!calm.matches) { t.letters.forEach(l => l.classList.add('up')); t.letters.forEach((l, i) => setTimeout(() => l.classList.remove('up'), 80 + i * 55)); } }); });
sheet.addEventListener('close', () => document.documentElement.classList.remove('held'));
$('.shut', sheet).addEventListener('click', () => sheet.close());

/* ---------- the company: a name, and the person ---------- */
const cast = $('.names');
if (cast) {
  const names = $$('a', cast), shots = $$('.portrait img'), line = $('.portrait p');
  let cur = 0;
  const step = i => {
    if (i === cur) return; const left = names[cur]; cur = i;
    if (!calm.matches) { left.classList.add('was'); setTimeout(() => left.classList.remove('was'), 320); }     // the name you leave turns purple before it settles
    names.forEach((n, k) => n.classList.toggle('on', k === i)); shots.forEach((n, k) => n.classList.toggle('on', k === i)); line.textContent = names[i].dataset.line; };
  names.forEach((n, i) => { n.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') step(i); }); n.addEventListener('focus', () => step(i)); });
  /* a purple wave crosses the names as they pass the middle of the screen, lifting letters onto their toes */
  let wave = [];
  const plot = () => { const r = cast.getBoundingClientRect(); if (r.width) wave.forEach(w => { const b = w.el.getBoundingClientRect(); w.s = .3 * (b.left - r.left) / r.width + .7 * (b.top - r.top) / r.height; }); };
  const roll = $('.roll'), cards = $$('a', roll);
  const sway = () => {
    const r = cast.getBoundingClientRect();
    if (r.width && r.bottom > -100 && r.top < innerHeight + 100) {
      const crest = clamp((innerHeight - r.top) / (innerHeight * .85 + r.height), 0, 1) * 1.4 - .2;
      for (const w of wave) { const lit = clamp((.2 - Math.abs(w.s - crest)) / .1, 0, 1); w.el.style.setProperty('--lit', (lit * 100).toFixed(1) + '%'); w.el.classList.toggle('up', lit > .5 && !calm.matches); }
    }
    if (roll.offsetWidth) cards.forEach(a => { const b = a.getBoundingClientRect(), seen = (Math.min(b.right, innerWidth) - Math.max(b.left, 0)) / b.width; a.style.setProperty('--lit', (clamp((seen - .3) / .7, 0, 1) * 100).toFixed(1) + '%'); });     // on phones, each name fills as its card comes in
  };
  let swaying = false; const ask = () => { if (!swaying) { swaying = true; requestAnimationFrame(() => { swaying = false; sway(); }); } };
  typeReady.then(() => {
    names.forEach(n => {
      const text = n.textContent.trim(); let last = '', i = 0; n.ariaLabel = text;
      n.replaceChildren(...[...text].map(ch => {
        if (ch === ' ') { last = ''; return ' '; }
        const el = document.createElement('span'); el.className = 'c'; el.textContent = ch; el.style.setProperty('--i', i++);
        if (last) { const k = kern(last, ch); if (Math.abs(k) > .002) el.style.marginLeft = k.toFixed(3) + 'em'; }
        last = ch; wave.push({ el, s: 0 }); return el;
      }));
    });
    plot(); sway(); addEventListener('scroll', ask, { passive: true }); roll.addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { plot(); ask(); });
  });
}

/* ---------- classes ---------- */
const data = $('#classes');
if (data && $('#today')) {
  const all = JSON.parse(data.textContent), order = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  let i = new Date().getDay(); while (!all.some(c => c.day === order[i])) i = (i + 1) % 7;
  const tier = b => /beginner/i.test(b) && !/intermediate/i.test(b) ? 'new' : /advanced/i.test(b) ? 'pro' : 'mid';     // same levels as the class list
  $('#today-h').textContent = `${order[i]} classes`;
  $('#today').replaceChildren(...all.filter(c => c.day === order[i]).map(c => { const li = document.createElement('li'); for (const [t, k] of [['span', 't'], ['b', 'b'], ['span', 'w']]) { const n = document.createElement(t); n.textContent = c[k]; li.append(n); } li.dataset.tint = tier(c.b); return li; }));
}
const tint = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', e.isIntersecting || e.boundingClientRect.top < innerHeight / 2)), { rootMargin: '0px 0px -18% 0px' });
$$('[data-tint]').forEach(x => tint.observe(x));
const picks = $$('.pick input');
const sift = () => {
  const lv = $('[name=level]:checked').value, dy = $('[name=day]:checked').value; let n = 0;
  $$('.week section').forEach(s => { let any = false; $$('li', s).forEach(li => { const ok = (lv === 'All' || li.dataset.level === lv) && (dy === 'All' || s.dataset.day === dy); li.hidden = !ok; if (ok) { any = true; n++; } }); s.hidden = !any; });
  $('#count').textContent = n ? `${n} ${n === 1 ? 'class' : 'classes'}` : 'No classes match. Try another day or level.';
};
picks.forEach(p => p.addEventListener('change', sift));

/* ---------- biographies ---------- */
const openBio = id => { const d = id && document.getElementById('bio-' + id); if (d && !d.open) d.showModal(); };
$$('[data-bio]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); openBio(b.dataset.bio); }));
if ($('[data-bio]')) { const go = () => openBio(location.hash.slice(1).replace(/[^a-z]/g, '')); go(); addEventListener('hashchange', go); }
document.addEventListener('click', e => { if (e.target.nodeName === 'DIALOG' && e.target !== sheet) e.target.close(); });

/* ---------- forms write the email; the visitor sends it ---------- */
$$('form[data-kind]').forEach(f => {
  const key = 'fd-' + f.dataset.kind, note = $('.note', f), fields = $$('input,textarea,select', f);
  try { const s = JSON.parse(sessionStorage.getItem(key) || '{}'); fields.forEach(i => { if (s[i.name]) /radio|checkbox/.test(i.type) ? i.checked = i.value === s[i.name] : i.value = s[i.name]; }); } catch {}
  const parts = $$('[data-for]', f), pick = () => parts.forEach(p => { p.hidden = p.disabled = p.dataset.for !== f.elements.kind.value; });
  if (parts.length) {
    const go = () => { const r = $$('[name=kind]', f).find(r => '#' + r.value === location.hash); if (r) { r.checked = true; requestAnimationFrame(() => f.scrollIntoView({ block: 'start' })); } pick(); }; go(); addEventListener('hashchange', go);
    f.addEventListener('change', e => { if (e.target.name === 'kind') { pick(); fields.forEach(i => i.removeAttribute('aria-invalid')); note.textContent = ''; } });
  }
  f.addEventListener('input', () => { try { sessionStorage.setItem(key, JSON.stringify(Object.fromEntries(new FormData(f)))); } catch {} });
  f.addEventListener('submit', e => {
    e.preventDefault(); let bad;
    fields.forEach(i => { if (i.type === 'radio') return; const no = !i.checkValidity(); i.setAttribute('aria-invalid', no); if (no) bad ??= i; });
    if (bad) { note.textContent = bad.type === 'email' ? 'Please enter a complete email address.' : bad.name === 'name' ? 'Please enter your name.' : bad.type === 'checkbox' ? 'Please confirm that you’re 18 or older.' : `Please fill in “${bad.labels[0].textContent}”.`; bad.focus(); return; }
    const d = Object.fromEntries(new FormData(f)), list = f.dataset.kind === 'list', join = f.dataset.kind === 'join';
    const subject = join ? { audition: `Audition inquiry: ${d.name}`, idea: `An idea from ${d.name}`, stage: `A stage for Fourth Dimension: ${d.venue}` }[d.kind] : list ? 'Please add me to your list' : `Booking inquiry: ${d.type}`;
    const body = join ? fields.filter(i => i.type !== 'radio' && !i.matches(':disabled') && (i.type !== 'checkbox' || i.checked) && i.value.trim()).map(i => `${i.labels[0].textContent}: ${i.value.trim()}`).join('\n\n') : list ? `Please email me at ${d.email} when the next show is announced.` : [`Name: ${d.name}`, `Email: ${d.email}`, `Event: ${d.type}`, `Date: ${d.date || 'open'}`, `Place: ${d.place || 'open'}`, '', d.more].join('\n');
    note.textContent = `Your email app should open with the message written, ready for you to send. If it doesn’t, write to ${EMAIL}.`;
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
});
}
