/* Fourth Dimension Tap Company */
'use strict';
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const EMAIL = 'fourthdimensiontapco@gmail.com';

/* ------------------------------------------------------------------
   FD Contretemps. Each letter stands on its heels (STEP 0) or its toes
   (STEP 1). The class "up" lifts a letter; the stylesheet does the move.
   ------------------------------------------------------------------ */
const pairs = new Map(), ruler = document.createElement('span');
ruler.style.cssText = 'position:absolute;left:0;top:-9999px;white-space:pre;visibility:hidden;font:1000px Contretemps';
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
const fit = t => {
  const W = t.el.clientWidth; if (!W) return;
  const each = t.el.dataset.fit === 'each', rows = $$('.row', t.show); rows.forEach(r => { r.style.fontSize = ''; });
  t.el.style.fontSize = '100px';
  const need = rows.map(r => r.getBoundingClientRect().width / 100), most = Math.max(...need), cap = +((innerWidth <= 860 && t.el.dataset.maxSmall) || t.el.dataset.max || 0) * innerHeight / 100 / .7;
  if (each) { t.el.style.fontSize = '10px'; rows.forEach((r, i) => { let s = W / need[i]; if (cap) s = Math.min(s, cap); r.style.fontSize = s / 10 + 'em'; }); const o = t.el.over_; if (o) { o.style.fontSize = '10px'; $$('.row', o).forEach((r, i) => { r.style.fontSize = rows[i].style.fontSize; }); } }
  else { let s = W / most; if (cap) s = Math.min(s, cap / rows.length); t.el.style.fontSize = s + 'px'; if (t.el.over_) t.el.over_.style.fontSize = s + 'px'; }
};
/* a phrase, not a loop of equal beats: which letters change foot, and how long to wait after */
const PHRASE = [[[0, 7], 260], [[3], 130], [[4], 130], [[9, 1], 420], [[11], 200], [[13, 6], 200], [[2, 10], 520], [[5], 120], [[8], 120], [[12], 120], [[14, 3], 640]];
const dance = ts => {
  if (calm.matches) return;
  const all = ts.flatMap(t => t.letters); let i = 0, on = true;
  new IntersectionObserver(([e]) => { on = e.isIntersecting; }).observe(ts[0].el);
  const go = () => { const [who, wait] = PHRASE[i++ % PHRASE.length]; if (on && !document.hidden) who.forEach(k => all[k]?.classList.toggle('up')); setTimeout(go, wait); };
  setTimeout(go, 1500);
};
/* other titles come down off their toes, one letter after another, when you reach them */
const land = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; land.unobserve(e.target);
  e.target.type_.letters.forEach((l, i) => setTimeout(() => l.classList.remove('up'), 160 + i * 46));
}), { threshold: .35 });
const typeReady = Promise.race([document.fonts.load('100px Contretemps', 'FD'), new Promise(r => setTimeout(r, 3500))]).then(() => {
  document.body.append(ruler);
  $$('.T:not(.copy)').forEach(el => { const t = setType(el); titles.push(t); if (!calm.matches && el.dataset.still === undefined && el.dataset.dance === undefined) { t.letters.forEach(l => l.classList.add('up')); land.observe(el); } });
  document.documentElement.classList.add('ready');
  const open = $('.open'); if (open && !calm.matches) { titles.forEach(t => { if (t.el.closest('.open')) t.letters.forEach(l => { l.style.opacity = 0; }); }); const all = titles.filter(t => t.el.closest('.open')).flatMap(t => t.letters); all.forEach((l, i) => setTimeout(() => { l.style.opacity = ''; l.classList.toggle('up'); setTimeout(() => l.classList.toggle('up'), 210); }, 180 + i * 88 + (i % 3 === 2 ? 70 : 0))); setTimeout(() => open.classList.add('lights'), 420); } else open?.classList.add('lights');
  const d = titles.filter(t => t.el.dataset.dance !== undefined); if (d.length) dance(d);
  let w = innerWidth;
  addEventListener('resize', () => { if (innerWidth === w) return; const cross = (w < 760) !== (innerWidth < 760); w = innerWidth; titles.forEach(t => { if (cross && t.el.dataset.small) { t.el.textContent = t.text; Object.assign(t, setType(t.el)); } else if (t.el.dataset.fit !== undefined) fit(t); }); regather(); drift(); });
});
/* touch a letter and it changes foot */
document.addEventListener('pointerover', e => { const l = e.target.closest?.('.l'); if (l && !calm.matches && e.pointerType !== 'touch') l.classList.toggle('up'); });

/* ---------- depth: letters drift inside the photograph as you scroll ---------- */
const scenes = $$('.scene').map(el => ({ el, parts: $$('[data-depth]', el) }));
const regather = () => scenes.forEach(s => { s.parts = $$('[data-depth]', s.el); });
const drift = () => {
  if (calm.matches) return;
  for (const s of scenes) { const r = s.el.getBoundingClientRect(); if (r.bottom < -100 || r.top > innerHeight + 100) continue; const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; for (const x of s.parts) x.style.translate = `0 ${(p * +x.dataset.depth).toFixed(1)}px`; }
};
let due = false;
addEventListener('scroll', () => { if (!due) { due = true; requestAnimationFrame(() => { due = false; drift(); turn(); }); } }, { passive: true });

/* ---------- the wheel: time turns, the hand stands still ---------- */
const wheel = $('.wheel'); let turn = () => {}, at = -1;
if (wheel) {
  const shows = $$('article', wheel), faces = $$('.face > .art', wheel), disc = $('.disc', wheel), marks = $$('.disc .show', wheel), steps = $$('.steps button', wheel);
  const angle = shows.map(a => +a.dataset.angle); let now = null, goal = 0, raf = 0;
  const put = i => {
    if (i === at) return; at = i;
    [shows, faces, marks, steps].forEach(set => set.forEach((x, k) => x.classList.toggle('on', k === i)));
    shows.forEach((x, k) => { x.inert = k !== i; }); steps.forEach((m, k) => m.setAttribute('aria-current', k === i));
    const t = $('.T', shows[i])?.type_; if (t && !calm.matches) { t.letters.forEach(l => l.classList.add('up')); requestAnimationFrame(() => t.letters.forEach((l, k) => setTimeout(() => l.classList.remove('up'), 90 + k * 42))); }
  };
  wheel.classList.add('live');
  const swing = () => { raf = 0; now += (goal - now) * (calm.matches ? 1 : .13); if (Math.abs(goal - now) < .03) now = goal; disc.style.rotate = now.toFixed(2) + 'deg'; if (now !== goal) raf = requestAnimationFrame(swing); };
  turn = () => {
    const r = wheel.getBoundingClientRect(), n = shows.length, u = clamp(-r.top / (r.height - innerHeight), 0, .9999) * n, i = Math.floor(u), f = u - i, base = innerWidth > 860 ? 90 : 180;
    put(i); const e = f < .62 || i === n - 1 ? 0 : (f - .62) / .38, k = e * e * (3 - 2 * e) * .5;     // rests on a show, then starts to pull away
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
  const step = i => { names.forEach((n, k) => n.classList.toggle('on', k === i)); shots.forEach((n, k) => n.classList.toggle('on', k === i)); line.textContent = names[i].dataset.line; };
  names.forEach((n, i) => { n.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') step(i); }); n.addEventListener('focus', () => step(i)); });
}

/* ---------- classes ---------- */
const data = $('#classes');
if (data && $('#today')) {
  const all = JSON.parse(data.textContent), order = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  let i = new Date().getDay(); while (!all.some(c => c.day === order[i])) i = (i + 1) % 7;
  $('#today-h').textContent = `${order[i]} classes`;
  $('#today').replaceChildren(...all.filter(c => c.day === order[i]).map(c => { const li = document.createElement('li'); for (const [t, k] of [['span', 't'], ['b', 'b'], ['span', 'w']]) { const n = document.createElement(t); n.textContent = c[k]; li.append(n); } return li; }));
}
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
  try { const s = JSON.parse(sessionStorage.getItem(key) || '{}'); fields.forEach(i => { if (s[i.name]) i.value = s[i.name]; }); } catch {}
  f.addEventListener('input', () => { try { sessionStorage.setItem(key, JSON.stringify(Object.fromEntries(new FormData(f)))); } catch {} });
  f.addEventListener('submit', e => {
    e.preventDefault(); let bad;
    fields.forEach(i => { const no = !i.checkValidity(); i.setAttribute('aria-invalid', no); if (no) bad ??= i; });
    if (bad) { note.textContent = bad.type === 'email' ? 'Please enter a complete email address.' : 'Please enter your name.'; bad.focus(); return; }
    const d = Object.fromEntries(new FormData(f)), list = f.dataset.kind === 'list';
    const subject = list ? 'Please add me to your list' : `Booking inquiry: ${d.type}`;
    const body = list ? `Please email me at ${d.email} when the next show is announced.` : [`Name: ${d.name}`, `Email: ${d.email}`, `Event: ${d.type}`, `Date: ${d.date || 'open'}`, `Place: ${d.place || 'open'}`, '', d.more].join('\n');
    note.textContent = `Your email app should open with the message written, ready for you to send. If it doesn’t, write to ${EMAIL}.`;
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
});
}
