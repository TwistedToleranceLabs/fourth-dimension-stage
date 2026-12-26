// The company, in the same two lamps.
//
// Each portrait file holds four gray pictures: the photograph, its outline, and which
// way every point on it faces. With those, a lamp can be moved after the photo was
// taken. One hidden canvas does the lighting and hands each face its picture.
import { program, texture, clamp, mix, ease } from './light.js';

const at = p => new URL('../' + p, import.meta.url).href;
const FULL = `layout(location=0) in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
const PACK = `in vec2 uv; out vec4 o; uniform sampler2D s; float g(vec2 c){ return texture(s,uv*.5+c).r; } void main(){ o = vec4(g(vec2(0)),g(vec2(.5,0)),g(vec2(0,.5)),g(vec2(.5))); }`;
const FACE = `
in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec4 fit, disc, on; uniform vec3 A, B; uniform float grain;
const vec3 O = vec3(244.,133.,86.)/255., P = vec3(183.,151.,198.)/255., D = vec3(.071,.039,.086);
vec3 light(float a, float b){ return clamp(D*(1.-min(a,1.))*(1.-min(b,1.))+O*a+P*b,0.,1.); }
vec4 at(vec2 c, float l){ return textureLod(t,clamp(c,.004,.996),l); }
float spot(vec2 c, float x){ return clamp((disc.y-length(c-vec2(x,.468)))*fit.w+.5,0.,1.); }
float shade(vec2 c, vec3 L){ vec2 q = (c-vec2(-L.x*.125-.03,-.04))/1.06; float a = 0.; for(int i=0;i<4;i++) a += at(q+vec2(float(i&1)-.5,float(i>>1)-.5)*.007,2.9).g; return clamp((a*.25-.5)*3.+.5,0.,1.); }
float lamp(vec3 n, vec2 c, vec3 L){ return max(.13,dot(n,normalize(vec3(L.x-(c.x-.5),L.y-(.405-c.y),L.z)))*.93+.12); }
void main(){
  vec2 c = vec2(uv.x,1.-uv.y)*fit.xy+vec2((1.-fit.x)*.5,fit.z);
  float a = spot(c,.5-disc.x)*on.x*(1.-shade(c,A)), b = spot(c,.5+disc.x)*on.y*(1.-shade(c,B)); vec3 w = light(a,b);
  vec4 f = at(c,0.); vec2 m = f.ba*2.-1.; vec3 n = vec3(m,sqrt(max(.05,1.-dot(m,m))));
  float pool = 1.-smoothstep(0.,1.,(length(vec2((c.x-.5)*.92,c.y-.468))-.27)/.12), k = (f.r*1.25+.03)*pool;
  o = vec4(mix(w,light(lamp(n,c,A)*k*on.x,lamp(n,c,B)*k*on.y),clamp((f.g-.06)/.86,0.,1.)),1.);
}`;
const TOP = 0.09, TALL = 0.755;                                      // the part of the square that shows

export class Faces {
  constructor() {
    this.c = document.createElement('canvas');
    const gl = this.gl = this.c.getContext('webgl2', { alpha: false, antialias: false, depth: false });
    if (!gl) throw new Error('no webgl2');
    this.pack = program(gl, FULL, PACK); this.face = program(gl, FULL, FACE);
    const q = this.quad = gl.createVertexArray(); gl.bindVertexArray(q); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.tex = {};
  }
  load(id) {
    return this.tex[id] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = at(`img/faces/${id}.webp`); }).then(i => {
      const gl = this.gl, n = i.naturalWidth / 2, raw = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, raw); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      const t = texture(gl, n, n, gl.RGBA8, gl.LINEAR, 6), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.viewport(0, 0, n, n); gl.useProgram(this.pack.p); gl.bindTexture(gl.TEXTURE_2D, raw); gl.uniform1i(this.pack.u.s, 0); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(raw); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); return t;
    });
  }
  // v: {d: how far apart the two beams are, r, a, b: brightness of each lamp, x: lamps swung left or right}
  draw(tex, out, v) {
    const gl = this.gl, w = out.width, h = out.height, u = this.face.u;
    if (this.c.width < w || this.c.height < h) { this.c.width = Math.max(w, this.c.width); this.c.height = Math.max(h, this.c.height); }
    gl.viewport(0, this.c.height - h, w, h); gl.useProgram(this.face.p); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.t, 0);
    gl.uniform4f(u.fit, w / h * TALL, TALL, TOP, h / TALL); gl.uniform4f(u.disc, v.d, v.r, 0, 0); gl.uniform4f(u.on, v.a, v.b, 0, 0);
    gl.uniform3f(u.A, -1.1 + v.x * 0.45, 0.2 + v.y * 0.3, 0.7); gl.uniform3f(u.B, 1.1 + v.x * 0.45, 0.2 + v.y * 0.3, 0.7);
    gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    out.getContext('2d', { alpha: false }).drawImage(this.c, 0, 0, w, h, 0, 0, w, h);
  }
}

// A wall of them. The beams slide together on the row you are reading, or on the person you point at.
export function wall(root, still) {
  const F = new Faces(), items = [...root.querySelectorAll('[data-face]')].map(el => ({ el, id: el.dataset.face, box: el.querySelector('.disc'), a: 1, b: 1, s: 0, near: 0, hot: false }));
  let x = 0, y = 0, tx = 0, ty = 0, run = false, last = 0, last2 = 0, moved = true, lamps = [1, 1]; const seen = new Set();
  const hand = matchMedia('(pointer: coarse)').matches;
  const fit = m => { const r = m.box.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d); if (w && (m.c.width !== w || m.c.height !== h)) { m.c.width = w; m.c.height = h; m.fresh = true; } };
  const eye = new IntersectionObserver(es => { for (const e of es) { const m = items.find(q => q.el === e.target); if (e.isIntersecting) { seen.add(m); if (!m.c) { m.c = document.createElement('canvas'); m.c.ariaHidden = 'true'; m.box.append(m.c); fit(m); F.load(m.id).then(t => { m.t = t; m.fresh = true; }).catch(() => {}); } } else seen.delete(m); } go(); }, { rootMargin: '30% 0px' });
  items.forEach(m => { eye.observe(m.el); const hot = v => () => { m.hot = v; }; m.el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') hot(true)(); }); m.el.addEventListener('pointerleave', hot(false)); m.el.addEventListener('focusin', hot(true)); m.el.addEventListener('focusout', hot(false)); });
  addEventListener('resize', () => items.forEach(m => m.c && fit(m)));
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; tx = clamp(e.clientX / innerWidth * 2 - 1, -1, 1); ty = clamp(1 - e.clientY / innerHeight * 2, -1, 1); }, { passive: true });
  const frame = now => {
    if (!seen.size) { run = false; return; } requestAnimationFrame(frame); if (now - last2 < (hand ? 30 : 14)) return; last2 = now;
    const dt = Math.min(0.06, (now - last) / 1000 || 0.016), calm = still(), k = 1 - Math.exp(-dt * 6), H = innerHeight; last = now;
    const idle = calm ? 0 : Math.sin(now / 2900) * 0.35; x += ((calm ? 0 : tx + idle) - x) * k; y += ((calm ? 0 : ty * 0.6) - y) * k;
    const any = items.some(m => m.hot);
    for (const m of seen) {
      if (!m.t) continue; const r = m.box.getBoundingClientRect(), mid = (r.top + r.height / 2) / H; if (r.bottom < 0 || r.top > H) continue;
      m.near = hand && !calm ? 1 - ease(clamp((Math.abs(mid - 0.42) - 0.05) / 0.17)) : 0;
      const s = m.hot ? 1 : any ? 0 : m.near, a = lamps[0] * (any && !m.hot ? 0.72 : 1), b = lamps[1] * (any && !m.hot ? 0.72 : 1), q = calm ? 1 : k * 0.9;
      const was = m.s + m.a * 3 + m.b * 7; m.s += (s - m.s) * q; m.a += (a - m.a) * q; m.b += (b - m.b) * q;
      if (calm && !m.fresh && Math.abs(was - (m.s + m.a * 3 + m.b * 7)) < 1e-3) continue;
      F.draw(m.t, m.c, { d: mix(0.155, 0, m.s), r: mix(0.343, 0.358, m.s), a: m.a, b: m.b, x: x * 0.8, y }); if (m.fresh) { m.fresh = false; m.box.classList.add('lit'); }
    }
  };
  const go = () => { if (!run && seen.size) { run = true; requestAnimationFrame(frame); } };
  return { lamps: (a, b) => { lamps = [a, b]; items.forEach(m => { m.fresh = !!m.c; }); go(); }, faces: F };
}
