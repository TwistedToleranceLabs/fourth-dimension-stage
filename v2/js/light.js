// Two lamps, one stage.
//
// Fourth is orange, Dimension is purple. Added together as light, the two logo
// colors make white. This file is the stage they shine on: a wall, a floor, and
// whoever is standing in the way. Every person blocks each lamp once, so every
// person throws two shadows, one in each color.
//
// Units: the height of the picture is 1. x is 0 in the middle, y is 0 where the
// wall meets the floor, z comes forward from the wall toward the audience.

export const ORANGE = [244 / 255, 133 / 255, 86 / 255];
export const PURPLE = [183 / 255, 151 / 255, 198 / 255];
export const DARK = [0.071, 0.039, 0.086];

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const span = (x, a, b) => clamp((x - a) / (b - a));

/* ---------- small helpers ---------- */

// Getting a program ready can take seconds on Windows. It is asked for here, and nobody waits for the answer:
// `await settled(gl)` before the first use and the page stays free to scroll. Used sooner, it simply waits.
const waiting = new WeakMap();
export function program(gl, vert, frag) {
  const make = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp int;\n' + src);
    gl.compileShader(s);
    return s;
  };
  const p = gl.createProgram(), both = [make(gl.VERTEX_SHADER, vert), make(gl.FRAGMENT_SHADER, frag)];
  for (const s of both) gl.attachShader(p, s);
  gl.linkProgram(p);
  let u; const me = { p, get u() {
    if (u) return u;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error([...both.map(s => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(p)].filter(Boolean).join('\n'));
    u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const { name } = gl.getActiveUniform(p, i);
      u[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
    }
    return u;
  } };
  if (!waiting.has(gl)) waiting.set(gl, []); waiting.get(gl).push(me);
  return me;
}
export async function settled(gl) {
  const list = waiting.get(gl) || [], ext = gl.getExtension('KHR_parallel_shader_compile');
  for (const q of list.splice(0)) {
    while (ext && !gl.isContextLost() && !gl.getProgramParameter(q.p, ext.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 16));
    q.u;
  }
}

export function texture(gl, w, h, format, filter, levels = 1) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

const FULL = `layout(location=0) in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;

/* ---------- the company's letters, drawn by the graphics card ---------- */

export class Letters {
  // type.json holds twelve drawings of every letter: weight to the heel, even or to
  // the toe; narrow or wide; thin or heavy. Any mood in between is a blend of them.
  constructor(json) {
    const raw = atob(json.d), n = raw.length / 2, v = new Int16Array(n);
    for (let i = 0; i < n; i++) v[i] = (raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8)) << 16 >> 16;
    this.kern = json.k; this.g = {};
    for (const [ch, g] of Object.entries(json.g)) {
      const masters = [];
      let ends;
      for (let m = 0; m < 12; m++) {
        const pts = [], out = [], e = [];
        for (let i = 0; i < g.n; i++) pts.push([v[g.o + (m * g.n + i) * 2], v[g.o + (m * g.n + i) * 2 + 1], g.f[i] === '1']);
        let a = 0;
        for (const b of g.e) { flatten(pts.slice(a, b + 1), out); e.push(out.length / 2); a = b + 1; }
        masters.push(new Float32Array(out)); ends = e;
      }
      const idx = [];
      let a = 0;
      for (const b of ends) { for (let i = a + 1; i < b - 1; i++) idx.push(a, i, i + 1); a = b; }
      this.g[ch] = { m: masters, n: masters[0].length / 2, idx, ends, a: g.a };
    }
  }
  weights(step, wide, bold) {
    const lo = step < 0 ? 0 : 1, f = step < 0 ? step + 1 : step, w = [];
    for (let s = 0; s < 3; s++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++)
      w.push((s === lo ? 1 - f : s === lo + 1 ? f : 0) * (i ? wide : 1 - wide) * (j ? bold : 1 - bold));
    return w;
  }
  advance(ch, w) { const a = this.g[ch].a; let s = 0; for (let i = 0; i < 12; i++) s += a[i] * w[i]; return s; }
}

function flatten(pts, out) {
  const n = pts.length, q = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    q.push(a);
    if (!a[2] && !b[2]) q.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true]);
  }
  while (!q[0][2]) q.push(q.shift());
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length];
    if (!a[2]) continue;
    out.push(a[0], a[1]);
    if (!b[2]) {
      const c = q[(i + 2) % q.length];
      for (let k = 1; k < 7; k++) { const t = k / 7, u = 1 - t; out.push(u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]); }
    }
  }
}

/* ---------- the stage ---------- */

const LIGHT = `
const vec3 ORANGE = vec3(244.,133.,86.)/255., PURPLE = vec3(183.,151.,198.)/255., DARK = vec3(.071,.039,.086);
vec3 light(float a, float b){ return clamp(DARK*(1.-min(a,1.))*(1.-min(b,1.)) + ORANGE*a + PURPLE*b, 0., 1.); }`;

const STAGE = `
in vec2 uv; out vec4 o;
uniform vec2 px; uniform float asp, ff, pit, C, H, time, shine, film, hazeK, spill;
uniform vec4 L[2];      // lamp: x y z, brightness
uniform vec4 G[2];      // beam: center x y, size x y
uniform vec4 K[2];      // beam: shape, turn, softness, extra
uniform vec4 M[2];      // letters in the beam: 0 none 1 blocked 2 let through, shift x y, focus
uniform vec4 A[3];      // person: x, z, height, present
uniform vec4 B[3];      // person: cell, cells, cell width over height, feet above the cell's bottom
uniform vec4 E[3];      // person: standing height in the cell, shown, casts a shadow, flip
uniform vec3 up;        // how far off the floor each one is
uniform vec2 R[3];      // person: which row of the sheet, how many rows
uniform vec4 ghost;     // bulb: x, height, z, brightness
uniform vec4 fr;        // where the film hangs: center x y, half size
uniform sampler2D mask, t0, t1, t2, tf;
${LIGHT}
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 grab(int i, vec2 c, float lod){ return i==0 ? textureLod(t0,c,lod).rg : i==1 ? textureLod(t1,c,lod).rg : textureLod(t2,c,lod).rg; }
float tall(int i){ return float(i==0 ? textureSize(t0,0).y : i==1 ? textureSize(t1,0).y : textureSize(t2,0).y)/R[i].y; }   // pixels from top to bottom of this person's picture
vec2 body(int i, vec2 p, float lod){            // light and shape of person i at p, measured from the floor
  float h = A[i].z/E[i].x, w = h*B[i].z;
  vec2 c = vec2((p.x-A[i].x)*(E[i].w>.5?-1.:1.)/w+.5, (p.y-up[i]+B[i].w*h)/h);
  if(c.x<0.||c.x>1.||c.y<0.||c.y>1.) return vec2(0);
  float e = .5*exp2(lod)/tall(i)*1.4; c.x = clamp(c.x, e, 1.-e); if(R[i].y>1.5) c.y = clamp(c.y, e, 1.-e);
  return grab(i, vec2((c.x+B[i].x)/B[i].y, (c.y+R[i].y-1.-R[i].x)/R[i].y), lod);
}
float shadow(int i, vec3 l, vec3 W, float blur){ // how much of person i stands between this lamp and W
  if(A[i].w<.01||E[i].z<.01) return 0.;
  float d = A[i].y; if(W.z>=d||l.z<=d) return 0.;
  float s = (l.z-d)/(l.z-W.z); vec3 q = l+(W-l)*s;
  float soft = (.012*(1.-s)/s + blur)*s, h = A[i].z/E[i].x, y = q.y-up[i];
  if(abs(q.x-A[i].x)>h*B[i].z*.5+soft||y>h+soft||y<-B[i].w*h-soft) return 0.;      // nowhere near them: nothing to look up
  float texel = soft*700.*E[i].x/A[i].z;
  float lod = clamp(log2(max(1.,texel*tall(i)*.00114)),0.,7.); vec2 e = vec2(soft*.42,0.);
  float a = body(i,q.xy,lod).y*2. + body(i,q.xy+e,lod).y + body(i,q.xy-e,lod).y + body(i,q.xy+e.yx,lod).y + body(i,q.xy-e.yx,lod).y;
  a /= 6.; float w = clamp(texel*.022,.05,.42);
  return smoothstep(.5-w,.5+w,a)*A[i].w*E[i].z;
}
float beam(int i, vec2 w, float blur){           // the shape of the beam where it lands
  vec2 c = G[i].xy, r = G[i].zw, p = w-c; if(max(r.x,r.y)<.001) return 0.; float s = K[i].z+blur, k = K[i].x, d;
  float ca = cos(K[i].y), sa = sin(K[i].y); p = mat2(ca,-sa,sa,ca)*p;
  if(k<.5){ d = (length(p/r)-1.)*min(r.x,r.y); return 1.-smoothstep(-s,s,d); }
  if(k<1.5){ vec2 q = abs(p)-r; d = length(max(q,0.))+min(max(q.x,q.y),0.); return 1.-smoothstep(-s,s,d); }
  if(k<2.5){                                     // the grooves of a record
    float R = length(p)/r.x, n = K[i].w, g = R*n; float aa = fwidth(length(w))/r.x*n*1.2+blur*n;
    float line = smoothstep(.5-aa,.5+aa,abs(fract(g)-.5)*2.);
    float lab = 1.-smoothstep(.30,.304+blur,R), hole = smoothstep(.022,.026,R);
    float gap = smoothstep(.36,.364,R)*(1.-smoothstep(.985,1.,R)); float rest = step(.012,abs(R-.62))*step(.012,abs(R-.8));
    return max(lab*hole, line*gap*rest);
  }
  if(k<3.5){                                     // half an hourglass
    float t = -p.y/r.y; float hw = r.x*t; d = max(abs(p.x)-hw, max(-t,t-1.)*abs(r.y)); return 1.-smoothstep(-s,s,d);
  }
  { float n = K[i].w, x = (p.x/r.x*.5+.5)*n, id = floor(x), f = fract(x); // newspaper columns
    if(x<0.||x>=n) return 0.; float top = r.y*(.45+.55*hash(vec2(id*7.3+1.7,3.1+float(i)*2.)));
    float aa = s*n/r.x*.5+.012; float col = smoothstep(.1-aa,.1+aa,f)*(1.-smoothstep(.9-aa,.9+aa,f));
    return col*(1.-smoothstep(top-s,top+s,p.y))*step(-r.y,p.y); }
}
vec2 land(vec3 l, vec3 W){ return (l+(W-l)*l.z/(l.z-W.z)).xy; }
vec2 lamps(vec3 W, float blur, bool people){
  vec2 a = vec2(0.), k = vec2(0.);                // light that arrives, and how much of a letter is standing here
  for(int i=0;i<2;i++){
    if(L[i].w<.002) continue;
    vec3 l = L[i].xyz; vec2 w = land(l,W); float v = beam(i,w,blur), m = 0.;
    if(M[i].x>.5){
      vec2 c = vec2((w.x-M[i].y)/asp+.5, w.y-M[i].z+ff);
      if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.){ float q = M[i].w+blur*60.; vec4 t = textureLod(mask,c,q);
        if(q>1.5){ vec2 e = vec2(exp2(q)*.55)*px; t = (t+textureLod(mask,c+e,q)+textureLod(mask,c-e,q)+textureLod(mask,c+vec2(e.x,-e.y),q)+textureLod(mask,c+vec2(-e.x,e.y),q))/5.; }
        m = i==0 ? t.r : t.g; }
      if(M[i].x>1.5) v = max(v,m); else k[i] = m*min(1.,L[i].w*3.);
    }
    if(people&&v>.002){ v *= 1.-shadow(0,l,W,blur); v *= 1.-shadow(1,l,W,blur); v *= 1.-shadow(2,l,W,blur); }
    a[i] = v;
  }
  // A letter has to stay readable. Where its own lamp does not reach, or a dancer is
  // already in the way, it blocks the other lamp instead.
  vec2 r = a*(1.-k); r.x *= 1.-k.y*(1.-a.y); r.y *= 1.-k.x*(1.-a.x);
  return r*vec2(L[0].w,L[1].w);
}
vec3 bulb(vec3 W, vec3 n){ vec3 v = vec3(ghost.x,ghost.y,ghost.z)-W; float d = dot(v,v); return vec3(1.,.93,.88)*ghost.w*max(0.,dot(n,normalize(v)))*.018/(d+.012); }
vec3 wall(vec2 s, vec2 l, float blur){            // l: what the lamps bring here
  vec3 W = vec3(s,0.), c = light(l.x,l.y);
  if(film>.001){ vec2 q = (s-fr.xy)/fr.zw*.5+.5; vec3 f = DARK; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) f = textureLod(tf,vec2(q.x,1.-q.y),blur*30.).rgb; c = min(vec3(1.), mix(DARK,f,film)+ORANGE*l.x+PURPLE*l.y); }
  return c+bulb(W,vec3(0,0,1));
}
vec4 person(int i, vec3 cam, vec2 s, bool mirror){
  if(A[i].w<.01||E[i].y<.01) return vec4(0);
  vec3 p = mix(cam,vec3(s,0.),(C-A[i].y)/C); if(mirror) p.y = -p.y; if(p.y<-.03) return vec4(0);
  vec2 a = body(i,p.xy,mirror?max(0.,log2(tall(i)/232.)):0.); if(a.y<.02) return vec4(0);
  float e = A[i].z*.014, k = 3.4+log2(tall(i)*E[i].x/540.);
  vec2 g = vec2(body(i,p.xy-vec2(e,0),k).y-body(i,p.xy+vec2(e,0),k).y, body(i,p.xy-vec2(0,e),k).y-body(i,p.xy+vec2(0,e),k).y);
  vec3 n = normalize(vec3(g.x*2.1,g.y*1.2,.62)), wp = vec3(p.xy,A[i].y); float lum = pow(a.x,1.22)*1.62+.055+.2*smoothstep(.12,.62,1.-n.z);      // dark clothes still catch the lamps along their edges
  vec2 q;
  for(int j=0;j<2;j++){ vec3 l = L[j].xyz; vec3 v = normalize(vec3(l.x*2.6-wp.x,l.y+.35-wp.y*.4,l.z-wp.z+.25)); q[j] = pow(max(0.,dot(n,v)),1.25)*L[j].w*mix(spill,1.,beam(j,land(l,vec3(wp.xy,wp.z-.001)),.03)); }
  q = 1.03*(1.-exp(-q*lum*1.3)); vec3 c = light(q.x,q.y);
  vec3 bv = ghost.xyz-wp; c += vec3(1.,.93,.88)*ghost.w*lum*.02/(dot(bv,bv)+.02);
  return vec4(c, smoothstep(.12,.86,a.y)*A[i].w*E[i].y);
}
void main(){
  vec2 s = vec2((uv.x-.5)*asp, uv.y-ff); vec3 cam = vec3(0.,H,C), c; float edge = pit-ff;
  // The lamps are worked out in one place for wall and floor, and once more for the reflection: written out
  // for each case, this took Windows computers twice as long to get ready.
  float y = max(s.y,edge), t = H/(H-min(y,0.)); vec3 W = s.y>=0. ? vec3(s,0.) : vec3(s.x*t,0.,C*(1.-t)); vec2 l = s.y>=edge-.014 ? lamps(W,0.,true) : vec2(0.);
  if(s.y>=0.) c = wall(s,l,0.);
  else if(s.y>=edge-.014){
    c = light(l.x,l.y)*mix(vec3(1.),vec3(.9,.88,.92),.8); vec2 r = vec2(s.x,-y);
    float f = shine*(.55+.45*smoothstep(-.02,edge,y)); float rb = film>.001?.02:.05; vec3 rw = wall(r,lamps(vec3(r,0.),rb,false),rb); c = mix(mix(c,rw,f*.55), rw*.55, film);
    for(int i=2;i>=0;i--){ vec4 q = person(i,cam,vec2(s.x,y),true); c = mix(c,q.rgb,q.a*f*.75); }
    c += bulb(W,vec3(0,1,0));
    if(s.y<edge) c = c*.42;                       // the lip of the stage
  } else { c = DARK*(1.-.5*smoothstep(edge-.014,-ff,s.y)); }
  if(ghost.w>.001){                               // one bulb on a stand
    float t = (C-ghost.z)/C; vec3 p = mix(cam,vec3(s,0.),t); vec2 d = p.xy-ghost.xy;
    float pole = (1.-smoothstep(.0014,.0026,abs(d.x)))*step(p.y,ghost.y-.012)*step(0.,p.y); float base = (1.-smoothstep(.026,.028,abs(d.x)))*step(abs(p.y-.002),.003);
    if(s.y>edge) c = mix(c, vec3(.02,.01,.03)+vec3(.35,.3,.3)*ghost.w*smoothstep(-.2,0.,d.y), max(pole,base));
    float R = length(d); c += vec3(1.,.95,.9)*ghost.w*(smoothstep(.0125,.0095,R)+.34*exp(-R*26.)+.07*exp(-R*6.));
  }
  if(s.y>=edge) for(int i=2;i>=0;i--){ vec4 q = person(i,cam,s,false); c = mix(c,q.rgb,q.a); }
  if(hazeK>.001){                                 // the beams, faint in the air
    for(int i=0;i<2;i++){ vec2 a = vec2(L[i].x*2.4,-ff-.1), b = G[i].xy, ab = b-a; float t = clamp(dot(s-a,ab)/dot(ab,ab),0.,1.); float w = mix(.02,max(G[i].z,G[i].w)*.98,t); float d = length(s-a-ab*t)/w;
      float n = .75+.25*sin(s.x*9.+time*.3+float(i)*2.)*sin(s.y*7.-time*.23); c += (i==0?ORANGE:PURPLE)*L[i].w*hazeK*n*exp(-d*d*2.2)*(1.-t*.55)*step(edge,s.y)*(1.-dot(c,vec3(.33))); } }
  c += (hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.012;
  o = vec4(c,1.);
}`;

const PACK = `in vec2 uv; out vec4 o; uniform sampler2D s; uniform float stacked;
void main(){ vec2 c = vec2(uv.x,1.-uv.y); if(stacked>.5) o = vec4(texture(s,vec2(c.x,c.y*.5)).r, texture(s,vec2(c.x,.5+c.y*.5)).r,0.,1.); else { vec4 t = texture(s,c); o = vec4(dot(t.rgb,vec3(.299,.587,.114)),t.a,0.,1.); } }`;

const levels = (w, h) => 1 + Math.floor(Math.log2(Math.max(w, h)));

export class Stage {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: true, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !/[?&]lamps=on/.test(location.search) });
    if (!gl) throw new Error('no webgl2');
    this.canvas = canvas; this.scale = 1; this.cast = {}; this.dead = false;
    this.stage = program(gl, FULL, STAGE); this.pack = program(gl, FULL, PACK);
    this.ink = program(gl, `layout(location=0) in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`, `out vec4 o; void main(){ o = vec4(1.); }`);
    this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.inkA = gl.createVertexArray(); gl.bindVertexArray(this.inkA);
    this.inkV = gl.createBuffer(); this.inkI = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inkV); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.inkI);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.blank = texture(gl, 1, 1, gl.RG8, gl.NEAREST);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.dead = true; });
  }

  size(w, h, scale, seen = h) {
    this.part = Math.min(1, seen / h); this.asp = w / seen;
    const gl = this.gl, W = Math.max(2, Math.round(w * scale)), Hh = Math.max(2, Math.round(h * scale));
    if (this.W === W && this.H === Hh) return;
    this.W = this.canvas.width = W; this.H = this.canvas.height = Hh;
    if (this.mask) { gl.deleteTexture(this.mask); gl.deleteFramebuffer(this.maskF); gl.deleteFramebuffer(this.msF); gl.deleteRenderbuffer(this.msC); gl.deleteRenderbuffer(this.msS); }
    this.mask = texture(gl, W, Hh, gl.RG8, gl.LINEAR, levels(W, Hh));
    this.maskF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.maskF);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.mask, 0);
    const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    this.msF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.msF);
    this.msC = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.msC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RG8, W, Hh);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.msC);
    this.msS = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.msS); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH24_STENCIL8, W, Hh);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, this.msS);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // Point the graphics card at the part of the canvas the reader can see.
  aim() {
    const gl = this.gl, h = Math.round(this.H * this.part), y = this.H - h;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (y) { gl.viewport(0, 0, this.W, this.H); gl.clearColor(...DARK, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.viewport(0, y, this.W, h);
  }

  // Someone, or something, that can stand in the light.
  person(name, source, { cells = 1, rows = 1, stacked = false, feet = 0.045, tall = 0.9 } = {}) {
    const gl = this.gl, video = source instanceof HTMLVideoElement;
    const w = source.videoWidth || source.naturalWidth || source.width, h = (source.videoHeight || source.naturalHeight || source.height) / (stacked ? 2 : 1);
    if (this.cast[name]) this.free(this.cast[name]);
    const c = this.cast[name] = { source, video, stacked, cells, rows, feet, tall, w, h, ratio: w / cells / (h / rows), fresh: true, last: -1 };
    c.tex = texture(gl, w, h, gl.RG8, gl.LINEAR, levels(w, h)); c.raw = gl.createTexture();
    c.f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, c.f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c.tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return c;
  }

  free(c) { const gl = this.gl; gl.deleteTexture(c.tex); if (c.raw) gl.deleteTexture(c.raw); if (c.col) gl.deleteTexture(c.col); gl.deleteFramebuffer(c.f); }

  refresh(c) {
    const gl = this.gl, v = c.source;
    if (c.video) { if (v.readyState < 2 || (v.currentTime === c.last && !c.fresh)) return; c.last = v.currentTime; } else if (!c.fresh) return;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.raw);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); } catch { return; }
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.viewport(0, 0, c.w, c.h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(this.pack.p); gl.uniform1i(this.pack.u.s, 0); gl.uniform1f(this.pack.u.stacked, c.stacked ? 1 : 0);
    gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.generateMipmap(gl.TEXTURE_2D);
    if (!c.video) { gl.deleteTexture(c.raw); c.raw = null; }
    c.fresh = false;
  }

  // Cut the words into the two beams. Each glyph: {ch, x, y, k (size), step, wide, bold, lamp, skew}
  cut(letters, glyphs, ff) {
    const gl = this.gl, V = [[], []], I = [[], []], sx = 2 / this.asp;
    for (const q of glyphs) {
      const g = letters.g[q.ch]; if (!g) continue;
      const w = letters.weights(clamp(q.step, -1, 1), clamp(q.wide), clamp(q.bold)), v = V[q.lamp], base = v.length / 2, use = [];
      let adv = 0;
      for (let m = 0; m < 12; m++) if (w[m] > 1e-4) { use.push([w[m], g.m[m]]); adv += w[m] * g.a[m]; }
      const cs = Math.cos(q.turn || 0), sn = Math.sin(q.turn || 0), kx = q.k * (q.squash || 1);
      for (let i = 0; i < g.n; i++) {
        let x = 0, y = 0;
        for (const [k, m] of use) { x += k * m[i * 2]; y += k * m[i * 2 + 1]; }
        x = (x - adv / 2) * kx; y *= q.k;
        v.push((q.x + x * cs - y * sn) * sx, (q.y + x * sn + y * cs + ff) * 2 - 1);
      }
      for (const i of g.idx) I[q.lamp].push(base + i);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.msF); gl.viewport(0, 0, this.W, this.H);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.colorMask(true, true, true, true); gl.stencilMask(255); gl.clearColor(0, 0, 0, 0); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.useProgram(this.ink.p); gl.enable(gl.STENCIL_TEST);
    for (let l = 0; l < 2; l++) {
      if (!I[l].length) continue;
      gl.bindVertexArray(this.inkA); gl.bindBuffer(gl.ARRAY_BUFFER, this.inkV); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V[l]), gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.inkI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I[l]), gl.DYNAMIC_DRAW);
      gl.colorMask(false, false, false, false); gl.stencilFunc(gl.ALWAYS, 0, 255);
      gl.stencilOpSeparate(gl.FRONT, gl.KEEP, gl.KEEP, gl.INCR_WRAP); gl.stencilOpSeparate(gl.BACK, gl.KEEP, gl.KEEP, gl.DECR_WRAP);
      gl.drawElements(gl.TRIANGLES, I[l].length, gl.UNSIGNED_SHORT, 0);
      gl.colorMask(l === 0, l === 1, false, false); gl.stencilFunc(gl.NOTEQUAL, 0, 255); gl.stencilOp(gl.ZERO, gl.ZERO, gl.ZERO);
      gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.STENCIL_TEST); gl.colorMask(true, true, true, true);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.msF); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.maskF);
    gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.mask); gl.generateMipmap(gl.TEXTURE_2D);
  }

  draw(c, t) {
    const gl = this.gl, u = this.stage.u, who = (c.people || []).slice(0, 3);
    for (const p of who) if (this.cast[p.who]) this.refresh(this.cast[p.who]);
    if (c.film && this.cast[c.film.who]) this.colour(this.cast[c.film.who]);
    this.aim(); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.useProgram(this.stage.p);
    gl.uniform2f(u.px, 1 / this.W, 1 / this.H); gl.uniform1f(u.asp, this.asp); gl.uniform1f(u.ff, c.floor); gl.uniform1f(u.pit, c.pit || 0);
    gl.uniform1f(u.C, c.eye || 1.7); gl.uniform1f(u.H, c.rise || 0.3); gl.uniform1f(u.time, t % 1000); gl.uniform1f(u.shine, c.shine ?? 0.3); gl.uniform1f(u.hazeK, c.haze || 0); gl.uniform1f(u.spill, c.spill ?? 0.16);
    const four = f => new Float32Array(c.lamps.flatMap(f));
    gl.uniform4fv(u.L, four(l => [l.x, l.y, l.z, l.on ?? 1]));
    gl.uniform4fv(u.G, four(l => [l.cx, l.cy, l.r ?? l.w, l.r ?? l.h]));
    gl.uniform4fv(u.K, four(l => [l.shape || 0, l.turn || 0, l.soft ?? 0.004, l.n || 0]));
    gl.uniform4fv(u.M, four(l => [l.words || 0, l.sx || 0, l.sy || 0, l.focus || 0]));
    const A = [], B = [], E = [], R = [];
    for (let i = 0; i < 3; i++) {
      const p = who[i], s = p && this.cast[p.who];
      if (!s || s.fresh) { A.push(0, 0, 1, 0); B.push(0, 1, 1, 0); E.push(1, 0, 0, 0); R.push(0, 1); continue; }
      A.push(p.x, p.z, p.size, p.on ?? 1); B.push(p.cell || 0, s.cells, s.ratio, s.feet); E.push(s.tall, p.show ?? 1, p.cast ?? 1, p.flip ? 1 : 0); R.push(p.row || 0, s.rows);
    }
    gl.uniform4fv(u.A, A); gl.uniform4fv(u.B, B); gl.uniform4fv(u.E, E); gl.uniform2fv(u.R, R);
    gl.uniform3f(u.up, who[0]?.lift || 0, who[1]?.lift || 0, who[2]?.lift || 0); gl.uniform4fv(u.ghost, c.ghost || [0, 0.3, 0.4, 0]);
    const f = c.film && this.cast[c.film.who]; gl.uniform1f(u.film, f && f.col && !f.freshCol ? c.film.on ?? 1 : 0); gl.uniform4fv(u.fr, f ? [c.film.x, c.film.y, c.film.w, c.film.h] : [0, 0, 1, 1]);
    const bind = (n, tex, name) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u[name], n); };
    bind(0, this.mask, 'mask');
    for (let i = 0; i < 3; i++) { const s = who[i] && this.cast[who[i].who]; bind(i + 1, s ? s.tex : this.blank, 't' + i); }
    bind(4, f && f.col ? f.col : this.blank, 'tf');
    gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0);
  }

  // The one piece of full-color film: it is already orange and purple.
  colour(c) {
    const gl = this.gl, v = c.source;
    if (c.video && (v.readyState < 2 || (v.currentTime === c.lastCol && c.col))) return;
    if (!c.video && c.col) return;
    gl.activeTexture(gl.TEXTURE0);
    if (!c.col) { c.col = gl.createTexture(); c.freshCol = true; }
    gl.bindTexture(gl.TEXTURE_2D, c.col); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); } catch { return; }
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    c.lastCol = v.currentTime; c.freshCol = false;
  }
}

/* ---------- words that dance ---------- */

// A line of letters held in a fixed width. A swell runs through it: as it passes,
// each letter opens and its neighbors make room, and on the beat one letter taps.
export class Word {
  constructor(letters, name, { lamp = 0, bold = 0, seed = 0, lively = 1, text = name } = {}) {
    this.L = letters; this.lamp = lamp; this.bold = bold; this.seed = seed; this.lively = lively;
    this.ch = [...text.toUpperCase()].map(c => c === "'" ? '’' : c);
    this.s = this.ch.map(() => ({ step: 0, v: 0, y: 0, vy: 0, kick: 0 }));
  }
  tap(i, dir = 1, hard = 1) { const s = this.s[i]; if (s) { s.vy += 0.9 * hard; s.v += 9 * dir * hard; } }
  // box: left, right, baseline, cap height. gap: [which letter, how much extra room it gets] (someone is standing there)
  fit([l, r, , h], bold, side = 0, gap) {
    const k = h / 700, w0 = this.L.weights(0, 0, bold), w1 = this.L.weights(0, 1, bold), extra = gap ? gap[1] / k : 0;
    const a0 = this.ch.map(c => c === ' ' ? 190 : this.L.advance(c, w0)), a1 = this.ch.map(c => c === ' ' ? 300 : this.L.advance(c, w1));         // each letter at its narrowest and its widest
    const kern = this.ch.map((c, i) => i && c !== ' ' && this.ch[i - 1] !== ' ' ? this.L.kern[this.ch[i - 1] + c] || 0 : 0), add = a => a.reduce((q, v) => q + v, 0);
    // a box wider than the widest letters is closed up, so the word never falls apart (side: -1 keeps left, 1 keeps right)
    let W = (r - l) / k; const most = add(a1) + add(kern) + extra; if (W > most) { l += (W - most) * k * (side + 1) / 2; W = most; }
    return { l, k, a0, a1, kern, extra, f: (W - add(kern) - extra) / add(a0) };
  }
  // the middle of the letter that was given extra room
  slot(box, gap, side) {
    const { l, k, a0, kern, extra, f } = this.fit(box, this.bold, side, gap); let x = kern[gap[0]] + (a0[gap[0]] * f + extra) / 2;
    for (let i = 0; i < gap[0]; i++) x += a0[i] * f + kern[i];
    return l + x * k;
  }
  set(box, t, dt, out, { bold = this.bold, still = false, open = 0, side = 0, gap } = {}) {
    const base = box[2], n = this.ch.length, { l, k, a0, a1, kern, extra, f } = this.fit(box, bold, side, gap);
    const pos = still ? -9 : ((t * 0.55 + this.seed) % (n + 7)) - 3.5, part = i => gap ? Math.sign(i - gap[0]) + 1 : 0, plain = [0, 0, 0], full = [0, 0, 0], over = [0, 0, 0], left = [0, 0, 0];
    // a swell runs through the word: letters open as it passes and the others make room, on their own side of a gap
    const swell = this.ch.map((c, i) => { const s = c === ' ' ? 1 : 1 + 0.75 * this.lively * Math.exp(-((i - pos) ** 2) / 2.4); plain[part(i)] += a0[i]; full[part(i)] += a0[i] * s; return s; });
    // a letter that is already as wide as it goes hands the rest to the others, so the spaces between letters stay even
    const room = a0.map((a, i) => { const q = part(i), w = a * swell[i] * f * plain[q] / full[q], d = w - a1[i] * 1.03; if (d > 0) over[q] += d; else left[q] -= d; return w; });
    let x = l;
    for (let i = 0; i < n; i++) {
      const c = this.ch[i], q = part(i), lim = a1[i] * 1.03, s = this.s[i], more = gap && q === 1 ? extra : 0;
      if (over[q] > 0) room[i] = Math.min(room[i], lim) + (room[i] < lim ? (lim - room[i]) * Math.min(1, over[q] / left[q]) : 0) + Math.max(0, over[q] - left[q]) * a0[i] / plain[q];
      x += kern[i] * k;
      if (dt) { s.v += (-s.step * 160 - s.v * 9) * dt; s.step += s.v * dt; s.vy += (-s.y * 420 - s.vy * 13) * dt; s.y += s.vy * dt; }
      if (c !== ' ') {
        const wide = clamp((room[i] - a0[i]) / Math.max(1, a1[i] - a0[i]) + open), own = mix(a0[i], a1[i], wide), sq = room[i] < own ? room[i] / own : 1;
        const lean = still ? 0 : clamp((i - pos) * 0.5, -1, 1) * Math.exp(-((i - pos) ** 2) / 5) * 0.8 * this.lively;
        out.push({ ch: c, x: x + (room[i] + more) * k / 2, y: base + Math.max(-0.004, s.y * 0.05), k, step: clamp(s.step + lean, -1, 1), wide, bold, lamp: this.lamp, squash: sq });
      }
      x += (room[i] + more) * k;
    }
  }
}
