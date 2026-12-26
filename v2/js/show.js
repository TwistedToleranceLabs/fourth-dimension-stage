// The stage manager. One canvas stays put behind the page; every section marked
// .scene is a cue. This file watches the scroll, calls the cues, brings the two
// lamps up and down, and lets the reader swing them.
import { Stage, Letters, Word, clamp, mix, ease, span } from './light.js';
import { cues, needs, cast } from './cues.js';

const root = document.documentElement;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const at = p => new URL('../' + p, import.meta.url).href;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const hand = matchMedia('(pointer: coarse)').matches;                 // a phone or a tablet
const small = hand && Math.min(screen.width, screen.height) < 700;
const TEST = /[?&]lamps=on/.test(location.search);                    // for photographing the page on a machine without a graphics card
const REC = 0.45;                                                     // seconds between the two lamps, more or less

// Pictures are unpacked away from the page's own thread. The big ones used to stop everything for a tenth of a second or more.
const element = src => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
export const picture = async src => {
  src = at(src);
  try { const r = await fetch(src); if (r.ok) return await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none' }); } catch {}
  return element(src);
};

const reel = document.createElement('div');                           // films have to be on the page to run on some phones
reel.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;overflow:hidden;opacity:.01;pointer-events:none;z-index:-1';
reel.ariaHidden = 'true';
export const film = (src, loop = true) => {
  const v = document.createElement('video');
  v.muted = v.playsInline = true; v.loop = loop; v.preload = 'auto'; v.tabIndex = -1; v.disablePictureInPicture = true; v.style.cssText = 'position:absolute;inset:0;width:2px;height:2px';   // all in the same spot: Safari stops a film it thinks nobody can see
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); src = v.dataset.src = at(src.replace('.mp4', (small ? '-s' : '') + '.mp4'));
  // The films are short, so each is fetched whole. Any frame is then always at hand, on any host.
  fetch(src).then(r => { if (!r.ok) throw r; return r.blob(); }).then(b => { v.src = URL.createObjectURL(b); }).catch(() => { v.src = src; });
  if (!reel.isConnected) document.body.append(reel);
  reel.append(v); return v;
};

export class Show {
  constructor(canvas, letters) {
    this.canvas = canvas; this.letters = letters; this.stage = new Stage(canvas);
    this.scenes = $$('.scene').map(el => ({ el, cue: el.dataset.cue, top: 0, h: 0, words: {} }));
    this.cur = null; this.age = 0; this.dim = 1; this.leaving = 0; this.t = 0; this.last = 0; this.first = true;
    this.mx = this.my = 0; this.to = { x: 0, y: 0 }; this.held = false;
    this.films = {}; this.reels = {}; this.loading = {}; this.glyphs = []; this.extra = {}; this.play = {
      a: { pose: 0, level: 1, hit: 0, hop: 0, side: 1 }, b: { pose: 0, level: 0.16, hit: 0, hop: 0, side: 1 } };
    this.paused = false; this.scale = 0; this.slow = []; this.wait = 40;
    this.tall = document.createElement('div'); this.tall.style.cssText = 'position:absolute;top:0;width:0;height:100lvh;visibility:hidden'; document.body.append(this.tall);
    this.measure(); this.listen();
  }

  get still() { return calm.matches || this.paused; }

  measure() {
    const w = root.clientWidth, h = Math.max(innerHeight, this.tall.offsetHeight || 0), y = scrollY;
    const most = hand ? 2.6e6 : 8.3e6, dpr = Math.min(devicePixelRatio || 1, 2);
    if (!this.scale || Math.abs(w - this.w) > 40) { this.scale = this.full = Math.min(dpr, Math.sqrt(most / (w * h))); this.again = false; }
    this.w = w; this.lvh = h;
    for (const s of this.scenes) { const r = s.el.getBoundingClientRect(); s.top = r.top + y; s.h = r.height; const cs = getComputedStyle(s.el); s.pit = parseFloat(cs.getPropertyValue('--pit')) || 0; s.bar = (parseFloat(cs.getPropertyValue('--bar')) || 72) * 1.3; }
    this.dirty = true;
  }

  listen() {
    let id = 0; const again = () => { cancelAnimationFrame(id); id = requestAnimationFrame(() => this.measure()); };
    addEventListener('resize', again); new ResizeObserver(again).observe(document.body);
    const spot = e => { this.to.x = clamp(e.clientX / this.w * 2 - 1, -1, 1); this.to.y = clamp(1 - e.clientY / innerHeight * 2, -1, 1); };
    const free = e => e.target.closest?.('.scene') && !e.target.closest('a,button,input,select,textarea,label');
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' && !this.held) return;
      if (this.drag) { this.drag.now = e.clientX; this.turn(e.clientX - this.drag.was); this.drag.was = e.clientX; }
      spot(e); if (e.pointerType !== 'touch') this.brush(e);
    }, { passive: true });
    addEventListener('pointerdown', e => { if (!free(e)) return; this.held = true; this.drag = { was: e.clientX }; spot(e); this.press(e); }, { passive: true });
    const up = () => { this.held = false; this.drag = null; if (hand) this.to = { x: 0, y: 0 }; };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    document.addEventListener('pointerleave', () => { this.to = { x: 0, y: 0 }; });
    // tabbing to a link in a scene that is not lit yet brings that scene up
    addEventListener('focusin', e => { const s = this.scenes.find(q => q.el.contains(e.target)); if (s && s !== this.cur) scrollTo({ top: s.top + 2, behavior: 'instant' }); });
    calm.addEventListener('change', () => { this.dirty = true; });
    this.canvas.addEventListener('webglcontextlost', () => this.photographs());
  }

  turn(px) { this.spin = clamp((this.spin || 0) + px * 0.25, -80, 80); }

  // which letter is under the pointer
  find(e) {
    const y = 1 - e.clientY / innerHeight - (this.floor || 0), x = (e.clientX / this.w - 0.5) * this.w / innerHeight;
    let best = null, d = 1;
    for (const g of this.glyphs) { const h = g.k * 700, dx = Math.abs(x - g.x) / (h * 0.42), dy = Math.abs(y - g.y - h / 2) / (h * 0.62), q = Math.max(dx, dy); if (q < d) { d = q; best = g; } }
    return best;
  }
  brush(e) { const g = this.cur && !this.still && this.find(e); if (g && g !== this.under && g.word) { if (!this.under || this.under.i !== g.i || this.under.word !== g.word) g.word.tap(g.i, e.movementX < 0 ? -1 : 1, 0.55); } this.under = g; }
  press(e) { const g = this.cur && !this.still && this.find(e); if (g && g.word) g.word.tap(g.i, g.i % 2 ? 1 : -1, 1.25); }

  // Bring someone, or something, in from the wings.
  need(name) {
    return this.loading[name] ??= (async () => {
      const [feet, tall] = cast[name] || [0, 1], o = { feet, tall }, s = this.stage;
      if (name === 'poses') { o.cells = 4; o.rows = 4; } if (name === 'duo') o.cells = 2;
      const pic = await picture('img/' + (name === 'film' ? 'film-still' : name) + '.webp'); const c = s.person(name, pic, o); s.refresh(c); if (name !== 'film' && !c.fresh) pic.close?.(); this.dirty = true;      // onto the graphics card now, before its scene begins
      const reel = { duo: 'duo', film: 'chronicle', lead: 'lead' }[name];
      if (reel) { this.reels[name] = () => { delete this.reels[name]; this.roll(name, film(`film/${reel}.mp4`, name !== 'lead'), { ...o, stacked: name !== 'film' }); }; this.movies(); }
    })().catch(() => {});
  }
  movies() { if (!this.still && !navigator.connection?.saveData) Object.values(this.reels).forEach(go => go()); }
  // Swap the photograph for the film, but only once a frame of it is safely on the graphics card.
  roll(name, v, o) {
    const S = this.stage; this.films[name] = v; let photo = null;
    const next = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(go) : setTimeout(go, 60);
    const go = () => {
      if (v.used || !v.videoWidth) return; const keep = S.cast[name]; delete S.cast[name]; const c = S.person(name, v, o); S.refresh(c);
      if (c.fresh) { S.free(c); S.cast[name] = keep; next(); return; }
      v.used = true; photo = keep; this.dirty = true;
    };
    next(); v.addEventListener('seeked', go);
    v.addEventListener('loadeddata', () => { go(); if (name !== 'lead' && !this.still && (needs[this.cur?.cue] || []).includes(name)) v.play().catch(() => {}); });
    v.addEventListener('error', () => { if (v.src.startsWith('blob:')) { v.src = v.dataset.src; return; } if (photo) { S.free(S.cast[name]); S.cast[name] = photo; photo = null; } delete this.films[name]; });
  }
  // Everyone in this scene has arrived, and whoever should be moving is moving.
  cast() { return (needs[this.cur.cue] || []).every(n => this.stage.cast[n] && (this.still || !{ duo: 1, film: 1 }[n] || navigator.connection?.saveData || this.films[n]?.used)); }
  ready(s) { return (needs[s.cue] || []).every(n => this.stage.cast[n]); }

  go(s) {
    this.cur?.el.classList.remove('on'); this.cur = s; this.age = this.first || this.still ? 9 : 0; this.first = false; this.dim = 1; this.dirty = true;
    s.el.classList.add('on'); s.el.dispatchEvent(new CustomEvent('cue'));
    for (const [n, v] of Object.entries(this.films)) { if (n === 'lead') continue; (needs[s.cue] || []).includes(n) && !this.still ? v.play().catch(() => {}) : v.pause(); }
  }

  start() { const f = now => { if (this.dead) return; requestAnimationFrame(f); this.frame(now); }; requestAnimationFrame(f); }

  frame(now) {
    if (this.shut && root.classList.contains('lit') && this.cast()) return;      // set and waiting behind the curtain: leave the machine to the opening
    const raw = (now - this.last) / 1000 || 0.016, dt = Math.min(0.05, raw), H = innerHeight, y = scrollY; this.last = now;
    let best = null, most = 1;
    for (const s of this.scenes) {
      const a = s.top - y, b = a + s.h, seen = Math.min(H, b) - Math.max(0, a);
      if (seen > most + 0.5) { most = seen; best = s; }
      if (a < H * 2.6 && b > -H * 1.2) { for (const n of needs[s.cue] || []) this.need(n); s.near?.(); }
    }
    if (!best) { if (!this.away) { this.away = true; this.canvas.style.visibility = 'hidden'; for (const v of Object.values(this.films)) v.pause(); } return; }
    if (this.away) { this.away = false; this.canvas.style.visibility = ''; this.leaving = 0; this.go(best); }
    if (best !== this.cur) {
      if (!this.cur || this.still) this.go(best);
      else { if (!this.leaving) this.leaving = 0.16; this.leaving -= dt; this.dim = clamp(this.leaving / 0.16); this.cur.el.classList.remove('on'); if (this.leaving <= 0) { this.leaving = 0; this.go(best); } }
    } else if (this.leaving) { this.leaving = 0; this.dim = 1; this.cur.el.classList.add('on'); }
    const s = this.cur, still = this.still, p = s.h > H * 1.3 && !s.el.classList.contains('flow') ? clamp((y - s.top) / (s.h - H)) : 0, through = clamp((y + H / 2 - s.top) / s.h);
    if (!this.ready(s) && !this.extra[s.cue]) { if (!root.classList.contains('lit')) return; this.age = Math.min(this.age, 0); } else this.age += dt;       // until the first picture is ready, its photograph stands in
    if (!still) this.t += dt;
    const move = s.el.classList.contains('flow') ? y : p; if (still && !this.dirty && move === this.lastP && this.lastS === s) return;
    this.dirty = false; this.lastP = move; this.lastS = s;
    const k = 1 - Math.exp(-dt * 5.5); this.mx += (this.to.x - this.mx) * k; this.my += (this.to.y - this.my) * k;
    this.pace(raw);
    this.stage.size(this.w, this.lvh, this.scale, H);
    const v = { asp: this.w / H, h: H, pit: s.pit, bar: s.bar, t: still ? 4 : this.t, dt, p, through, mx: still ? 0 : this.mx + (through - 0.5) * (s.h > H * 1.3 ? 0 : 0.9), my: still ? 0 : this.my, play: this.play, still, spin: this.spin || 0, away: s.el.classList.contains('flow') ? (s.top - y) / H : 0,
      word: (text, o) => s.words[text] ??= new Word(this.letters, text, o) };
    s.el.style.setProperty('--p', p.toFixed(4)); s.move?.(p, v);
    const up = { a: ease(span(this.age, 0, 0.26)) * this.dim, b: ease(span(this.age, REC * 0.45, REC * 0.45 + 0.26)) * this.dim, focus: 4.6 * (1 - span(this.age, 0.05, 0.95)) ** 3 };
    if (still) { up.a = up.b = 1; up.focus = 0; }
    if (this.extra[s.cue]) { this.glyphs = []; this.extra[s.cue](v, up); if (!root.classList.contains('lit')) this.lit(); return; }
    const c = cues[s.cue](v), g = [];
    for (const [w, box, o] of c.words || []) { const n = g.length; w.set(box, v.t, still ? 0 : dt, g, { still, ...o }); for (let i = n, j = 0; i < g.length; i++) { while (w.ch[j] === ' ') j++; g[i].word = w; g[i].i = j++; } }
    c.lamps.forEach((l, i) => { const e = i ? up.b : up.a; l.on = (l.on ?? 1) * e; l.focus = (l.focus || 0) + up.focus; l.soft = (l.soft ?? 0.004) + up.focus * 0.004; });
    if (c.ghost) c.ghost[3] *= up.a; if (c.film) c.film.on = up.a;
    this.glyphs = g; this.floor = c.floor; this.stage.cut(this.letters, g, c.floor); this.stage.draw(c, v.t);
    if (!root.classList.contains('lit')) this.lit();
  }
  lit() { root.classList.add('lit'); if (!this.still) this.mx = 1.5; }                 // the picture comes alive: both lamps swing in

  // If a frame takes too long, draw fewer pixels. The words stay sharp; the light is soft anyway.
  // If fewer pixels make no difference, the screen itself is slow (a phone saving its battery), so put them back.
  pace(dt) {
    if (this.still || document.hidden || !document.hasFocus() || TEST || this.settled) return;      // a window nobody is using is slowed down by the browser, which says nothing about this computer
    this.gaps = dt > 0.6 ? (this.gaps || 0) + 1 : 0; if (this.gaps && this.gaps < 3) return;               // one long gap is only someone looking at another tab
    if (this.wait-- > 0 && dt < 0.1) return;
    this.slow.push(dt); this.spent = (this.spent || 0) + dt; if (this.slow.length < 24 && (this.spent < 1.5 || this.slow.length < 5)) return;
    const mid = this.slow.sort((a, b) => a - b)[this.slow.length >> 1], was = this.was; this.slow = []; this.spent = 0;
    if (mid < 0.0215) { this.was = null; this.good = (this.good || 0) + 1; if (this.good < 9) return;
      // Running well at last. If a busy start cost it some sharpness, give full sharpness one more try.
      if (this.scale < this.full && !this.again) { this.again = true; this.good = 0; this.scale = this.full; this.wait = 10; } else this.settled = true;
      return; }
    if (was && mid > was.mid * 0.88) { if (mid < 0.045) { this.scale = was.scale; this.settled = true; return; } this.stuck = (this.stuck || 0) + 1; }
    if (this.scale > 0.5) { this.was = { mid, scale: this.scale }; this.scale = mid > 0.12 ? 0.5 : Math.max(0.5, this.scale * (mid > 0.034 ? 0.62 : 0.8)); this.wait = 10; }
    else if (mid > 0.2) this.photographs();
    else if (mid > 0.07 || this.stuck > 2) { this.settled = true; this.dirty = true; this.tired?.(); }      // too slow to dance: stand still
  }
  // No use here even as a still: put up the photographs of the stage, at the same place on the page.
  photographs() {
    const el = this.cur?.el, down = scrollY > 40; this.dead = true; root.classList.remove('live', 'lit'); this.canvas.remove(); for (const v of Object.values(this.films)) v.pause();
    if (el && down) scrollTo({ top: el.getBoundingClientRect().top + scrollY, behavior: 'instant' });
  }
}
