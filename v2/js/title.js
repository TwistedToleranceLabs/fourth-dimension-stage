// Headings, drawn with the same letters as the stage.
//
// On a dark ground a heading is two beams of light, one orange and one purple, that
// come together into white as it reaches you. On a white ground it is two shadows.
import { Word, clamp, mix } from './light.js';

const O = '#f48556', P = '#b797c6', D = '#120a16';
let spare;

export class Title {
  constructor(letters, el) {
    this.L = letters; this.el = el; this.ink = el.dataset.ink || (el.closest('.white') ? 'shadow' : 'light'); this.p = 0; this.t = Math.random() * 9;
    const text = el.textContent.trim().replace(/\s+/g, ' '), read = document.createElement('span'); read.className = 'vh'; read.textContent = text;
    this.wideText = (el.dataset.lines || text).split('|'); this.smallText = (el.dataset.small || el.dataset.lines || text).split('|');
    this.c = document.createElement('canvas'); this.c.ariaHidden = 'true'; el.replaceChildren(read, this.c); el.classList.add('drawn'); this.x = this.c.getContext('2d');
    this.bold = +(el.dataset.bold ?? 1); this.words = {}; this.size();
    el.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = this.c.getBoundingClientRect(), g = this.find(e.clientX - r.left - this.pad, e.clientY - r.top); if (g && g !== this.over && !this.still) g.word.tap(g.i, g.i % 2 ? 1 : -1, 0.7); this.over = g; }, { passive: true });
  }
  units(text, wide) { const w = this.L.weights(0, wide, this.bold); let n = 0, last = ''; for (const c of text.toUpperCase().replace(/'/g, '’')) { if (c === ' ') { n += 190; last = ''; continue; } n += this.L.advance(c, w) + (last ? this.L.kern[last + c] || 0 : 0); last = c; } return n; }
  size() {
    const W = this.el.clientWidth; if (!W) return; const cs = getComputedStyle(this.el), cap = parseFloat(cs.getPropertyValue('--cap')) || 80, open = +(this.el.dataset.open ?? 0.34), fill = 'fill' in this.el.dataset;
    const lines = innerWidth < 760 ? this.smallText : this.wideText, room = W;
    let h = cap; for (const l of lines) h = Math.min(h, room * 700 / this.units(l, 0.16));
    this.h = h; this.gap = h * 0.2; this.pad = Math.ceil(h * 0.14); this.head = Math.ceil(h * 0.16);
    this.rows = lines.map((l, i) => ({ w: this.words[l] ??= new Word(this.L, l, { bold: this.bold, seed: i * 4 + this.t }), W: fill ? room : Math.min(room, this.units(l, open) * h / 700), y: this.head + h + i * (h + this.gap) }));
    const H = this.head + lines.length * h + (lines.length - 1) * this.gap + Math.ceil(h * 0.08), d = Math.min(devicePixelRatio || 1, 2); this.H = H; this.W = W + this.pad * 2;
    this.c.width = Math.round(this.W * d); this.c.height = Math.round(H * d); this.c.style.cssText = `width:${this.W}px;height:${H}px;margin-left:${-this.pad}px;margin-top:${-this.head}px;margin-bottom:${-Math.ceil(h * 0.08)}px`; this.d = d;
    this.align = cs.textAlign; this.fresh = true;
  }
  find(x, y) { return this.g?.find(g => Math.abs(x - g.x) < g.k * 260 && y < this.H - g.y + 4 && y > this.H - g.y - g.k * 720); }
  path(x, list) {
    x.beginPath();
    for (const q of list) {
      const g = this.L.g[q.ch]; if (!g) continue; const w = this.L.weights(clamp(q.step, -1, 1), clamp(q.wide), clamp(q.bold)), use = []; let adv = 0;
      for (let m = 0; m < 12; m++) if (w[m] > 1e-4) { use.push([w[m], g.m[m]]); adv += w[m] * g.a[m]; }
      const kx = q.k * (q.squash || 1); let a = 0;
      for (const b of g.ends) { for (let i = a; i < b; i++) { let px = 0, py = 0; for (const [k, m] of use) { px += k * m[i * 2]; py += k * m[i * 2 + 1]; } px = q.x + this.pad + (px - adv / 2) * kx; py = this.H - (q.y + py * q.k); i === a ? x.moveTo(px, py) : x.lineTo(px, py); } x.closePath(); a = b; }
    }
  }
  // near: 0 when the heading is just arriving, 1 when it is where you read
  draw(dt, near, still) {
    if (!this.rows) this.size(); if (!this.rows) return; this.still = still; this.t += dt; const g = [];
    for (const r of this.rows) { const l = this.align === 'center' ? (this.W - 2 * this.pad - r.W) / 2 : 0, n = g.length; r.w.set([l, l + r.W, this.H - r.y, this.h], this.t, still ? 0 : dt, g, { still, bold: this.bold }); for (let i = n, j = 0; i < g.length; i++) { while (r.w.ch[j] === ' ') j++; g[i].word = r.w; g[i].i = j++; } }
    this.g = g; const k = 1 - Math.exp(-dt * 5); this.p += (near - this.p) * (still ? 1 : k); const off = mix(this.h * 0.13, Math.max(1, this.h * 0.012), 1 - (1 - this.p) ** 2), x = this.x;
    x.setTransform(this.d, 0, 0, this.d, 0, 0); x.clearRect(0, 0, this.W, this.H);
    if (this.ink === 'plain') this.fill(x, g, 0, D); else if (this.ink === 'light') { x.globalCompositeOperation = 'source-over'; this.fill(x, g, -off, O); x.globalCompositeOperation = 'lighter'; this.fill(x, g, off, P); x.globalCompositeOperation = 'source-over'; }
    else {
      spare ??= document.createElement('canvas'); const s = spare.getContext('2d'); if (spare.width < this.c.width) spare.width = this.c.width; if (spare.height < this.c.height) spare.height = this.c.height;
      s.setTransform(this.d, 0, 0, this.d, 0, 0); s.globalCompositeOperation = 'copy'; this.fill(s, g, -off, D); s.globalCompositeOperation = 'source-in'; this.fill(s, g, off, D); s.globalCompositeOperation = 'source-over';
      this.fill(x, g, -off, P); this.fill(x, g, off, O); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(spare, 0, 0, this.c.width, this.c.height, 0, 0, this.c.width, this.c.height);
    }
  }
  fill(c, g, s, col) { for (const q of g) q.x += s; this.path(c, g); c.fillStyle = col; c.fill('nonzero'); for (const q of g) q.x -= s; }
}

export function titles(letters, still) {
  const all = [...document.querySelectorAll('.T')].map(el => new Title(letters, el)), seen = new Set(); let run = false, last = 0;
  const eye = new IntersectionObserver(es => { for (const e of es) { const t = all.find(q => q.el === e.target); if (e.isIntersecting) { seen.add(t); t.fresh = true; } else seen.delete(t); } if (!run && seen.size) { run = true; requestAnimationFrame(frame); } }, { rootMargin: '10% 0px' });
  const frame = now => {
    if (!seen.size) { run = false; return; } requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0.016), calm = still(); last = now;
    for (const t of seen) { if (calm && !t.fresh) continue; const r = t.el.getBoundingClientRect(), y = (r.top + r.height / 2) / innerHeight; t.draw(dt, calm ? 1 : clamp((1.02 - y) / 0.34), calm); t.fresh = false; }
  };
  // fit again whenever the room changes, which includes a biography being opened
  const room = new ResizeObserver(es => es.forEach(({ target, contentRect: r }) => { const t = all.find(q => q.el === target); if (r.width && Math.abs(r.width - (t.was || 0)) > 1) { t.was = r.width; requestAnimationFrame(() => t.size()); } }));
  all.forEach(t => { eye.observe(t.el); room.observe(t.el); }); addEventListener('resize', () => all.forEach(t => { t.was = 0; })); document.fonts?.ready.then(() => all.forEach(t => t.size()));
  return all;
}
