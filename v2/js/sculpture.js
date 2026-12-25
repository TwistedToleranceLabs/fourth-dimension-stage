// Seven seconds of the company's first rehearsal, all at once.
//
// Every frame of one dancer's outline was stacked behind the last, so the length
// of this object is time. She is the film, at the front; everything behind her is
// where she has just been. The same two lamps light it.
import { program, texture, clamp, mix } from './light.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
const lens = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
const look = (e, t) => { const z = unit(sub(e, t)), x = unit(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; };

const LIT = `
precision highp sampler2DShadow;
uniform vec3 LA, LB, aim, cam; uniform mat4 MA, MB; uniform sampler2DShadow SA, SB; uniform float cone, amp;
const vec3 O = vec3(244.,133.,86.)/255., P = vec3(183.,151.,198.)/255., D = vec3(.071,.039,.086);
vec3 light(float a, float b){ vec3 c = D*(1.-min(a,1.))*(1.-min(b,1.)) + O*a + P*b; c += vec3(.18,-.28,-.07)*a*max(0.,1.-a)*(1.-min(b,1.)); return clamp(c,0.,1.); }
float seen(sampler2DShadow s, mat4 M, vec3 W, float w, float r0){
  vec4 h = M*vec4(W,1.); vec3 q = h.xyz/h.w*.5+.5; if(h.w<=0.||q.z>1.) return 1.; q.z -= .0009; float r = 0.;
  for(int i=0;i<12;i++){ float a = float(i)*2.399963+r0*6.283, k = sqrt((float(i)+.5)/12.)*w; r += texture(s, vec3(q.xy+vec2(cos(a),sin(a))*k, q.z)); }
  return r/12.; }
float spot(vec3 l, vec3 W){ float c = dot(normalize(W-l), normalize(aim-l)); return smoothstep(cone, cone+.010, c); }
float rnd(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }`;

export class Sculpture {
  constructor(stage) {
    const gl = this.gl = stage.gl; this.stage = stage;
    const vs = `layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float ao; uniform mat4 V; uniform vec3 lo, hi, S, Of, NS; out vec3 W, N; out float A, T;
      void main(){ vec3 q = mix(lo,hi,p); T = q.z; W = q*S+Of; N = n*NS; A = ao; gl_Position = V*vec4(W,1.); }`;
    this.depth = program(gl, vs, `in float T; uniform float now, from; out vec4 o; void main(){ if(T>now||T<from) discard; o = vec4(1.); }`);
    this.solid = program(gl, vs, `in vec3 W, N; in float A, T; uniform float now, from; out vec4 o; ${LIT}
      void main(){
        if(T>now||T<from) discard;
        if(!gl_FrontFacing){ o = vec4(vec3(1.),1.); return; }                 // the cut itself: right now
        vec3 n = normalize(N), v = normalize(cam-W); float r0 = rnd(gl_FragCoord.xy); vec2 q; vec3 at = W+n*.022;
        for(int i=0;i<2;i++){ vec3 L = i==0?LA:LB, l = normalize(L-W); float d = dot(n,l); float s = i==0?seen(SA,MA,at,.0042,r0):seen(SB,MB,at,.0042,r0);
          float k = max(0.,d*.8+.2)*mix(.13,1.,s)*spot(L,W); k += pow(max(0.,dot(n,normalize(l+v))),36.)*.16*step(0.,d)*s; q[i] = k; }
        float k = mix(.17,1.,smoothstep(.04,.85,A))*amp; q *= k; q = q/(1.+.17*q);
        vec3 c = light(q.x,q.y); c += (1.-smoothstep(0.,.02,now-T))*vec3(.5); o = vec4(min(c,vec3(1.)),1.); }`);
    this.floor = program(gl, `layout(location=0) in vec2 p; uniform mat4 V; uniform vec3 at; out vec3 W; void main(){ W = vec3(p.x*160.+at.x-80., 0., p.y*160.+at.z-80.); gl_Position = V*vec4(W,1.); }`,
      `in vec3 W; out vec4 o; uniform float dim; ${LIT}
      void main(){ float r0 = rnd(gl_FragCoord.xy); vec3 at = W+vec3(0.,.012,0.); float a = seen(SA,MA,at,.005,r0)*spot(LA,W), b = seen(SB,MB,at,.005,r0)*spot(LB,W); o = vec4(mix(D,light(a*dim,b*dim),1.),1.); }`);
    this.her = program(gl, `layout(location=0) in vec2 p; uniform mat4 V; uniform vec4 box; uniform float z; out vec2 c; void main(){ c = p*.5+.5; vec3 W = vec3(mix(box.x,box.y,c.x), mix(box.z,box.w,c.y), z); gl_Position = V*vec4(W,1.); }`,
      `in vec2 c; out vec4 o; uniform sampler2D t; uniform float glow; uniform vec2 side; const vec3 O = vec3(244.,133.,86.)/255., P = vec3(183.,151.,198.)/255., D = vec3(.071,.039,.086);
      void main(){ if(c.x>1.||c.y>1.) discard; vec2 a = texture(t,c).rg; if(a.y<.12) discard; float e = .02; vec2 g = vec2(textureLod(t,c-vec2(e,0),3.4).g-textureLod(t,c+vec2(e,0),3.4).g, textureLod(t,c-vec2(0,e),3.4).g-textureLod(t,c+vec2(0,e),3.4).g);
        vec3 n = normalize(vec3(g.x*2.3,g.y*1.2,.6)); float l = pow(a.x,1.55)*2.45+.045; float qa = pow(max(0.,dot(n,normalize(vec3(-side.x,.4,.7)))),1.2)*1.25, qb = pow(max(0.,dot(n,normalize(vec3(side.y,.4,.7)))),1.2)*1.25;
        o = vec4(clamp(D*(1.-min(qa*l,1.))*(1.-min(qb*l,1.))+O*qa*l+P*qb*l,0.,1.)*glow, smoothstep(.2,.75,a.y)); }`);
    this.show = program(gl, `layout(location=0) in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`,
      `in vec2 uv; out vec4 o; uniform sampler2D t; uniform float up, time; float r(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec3 c = mix(vec3(.071,.039,.086), texture(t,uv).rgb, up); c += (r(gl_FragCoord.xy+fract(time)*61.)-.5)*.012; o = vec4(c,1.); }`);
    this.quad = stage.quad;
  }

  load(json, bin) {
    const gl = this.gl, j = this.j = json, nv = j.nv, off = nv * 10 + (4 - (nv * 10) % 4) % 4;
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, 0, nv * 10), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 6, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 3, nv * 6);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.UNSIGNED_BYTE, true, 1, nv * 9);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(bin, off), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.maps = [0, 1].map(() => {
      const n = 1536, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      return { t, f, n };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.ready = true;
  }

  size() {
    const gl = this.gl, W = this.stage.W, H = this.stage.H; if (this.W === W && this.H === H) return;
    if (this.ms) { gl.deleteFramebuffer(this.ms); gl.deleteFramebuffer(this.rs); gl.deleteRenderbuffer(this.mc); gl.deleteRenderbuffer(this.md); gl.deleteTexture(this.rt); }
    this.W = W; this.H = H; const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    this.ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms);
    this.mc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.mc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.mc);
    this.md = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.md); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.md);
    this.rt = texture(gl, W, H, gl.RGBA8, gl.LINEAR); this.rs = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.rs); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.rt, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // v: {now, from (0..1 along time), len (meters), az, el, dist, look [x,y,z], fov, up (brightness), lamps {a,b (degrees), h, r, cone}, shiftY}
  draw(v, t) {
    if (!this.ready) return;
    const gl = this.gl, j = this.j, who = this.stage.cast.lead; this.size(); if (who) this.stage.refresh(who);
    const len = Math.max(0.02, v.len), S = [1, 1, len], Of = [v.x || 0, 0, -len * (v.pin ?? 0.5)], NS = [1 / j.vox[0], 1 / j.vox[1], 1 / (j.vox[2] * len)].map(x => x / 300), asp = this.stage.asp, rad = Math.PI / 180;
    const eye = [v.look[0] + v.dist * Math.sin(v.az * rad) * Math.cos(v.el * rad), v.look[1] + v.dist * Math.sin(v.el * rad), v.look[2] + v.dist * Math.cos(v.az * rad) * Math.cos(v.el * rad)];
    const P = lens(v.fov * rad, asp, 0.2, 90); P[9] = v.shiftY || 0; P[8] = v.shiftX || 0; const V = mul(P, look(eye, v.look));
    const L = v.lamps, aim = L.aim || [0, 0.4, 0], place = a => [aim[0] + L.r * Math.sin(a * rad), L.h, aim[2] + L.r * Math.cos(a * rad)], A = place(L.a), B = place(L.b), lp = lens(2 * (L.cone + 1.5) * rad, 1, 2, L.r * 2.2), MA = mul(lp, look(A, aim)), MB = mul(lp, look(B, aim));
    const now = v.now, from = v.from || 0;
    const shape = u => { gl.uniform3fv(u.lo, j.lo); gl.uniform3fv(u.hi, j.hi); gl.uniform3fv(u.S, S); gl.uniform3fv(u.Of, Of); if (u.NS) gl.uniform3fv(u.NS, NS); gl.uniform1f(u.now, now); gl.uniform1f(u.from, from); };
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(this.depth.p); shape(this.depth.u); gl.bindVertexArray(this.vao);
    [[this.maps[0], MA], [this.maps[1], MB]].forEach(([m, M]) => { gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0, 0, m.n, m.n); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(this.depth.u.V, false, M); gl.drawElements(gl.TRIANGLES, j.nf * 3, gl.UNSIGNED_SHORT, 0); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms); gl.viewport(0, 0, this.W, this.H); gl.clearColor(0.071, 0.039, 0.086, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const lit = u => { gl.uniformMatrix4fv(u.V, false, V); gl.uniform3fv(u.LA, A); gl.uniform3fv(u.LB, B); gl.uniform3fv(u.aim, aim); gl.uniformMatrix4fv(u.MA, false, MA); gl.uniformMatrix4fv(u.MB, false, MB); gl.uniform1f(u.cone, Math.cos(L.cone * rad)); if (u.cam) gl.uniform3fv(u.cam, eye); if (u.amp) gl.uniform1f(u.amp, v.amp || 1.75);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.maps[0].t); gl.uniform1i(u.SA, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.maps[1].t); gl.uniform1i(u.SB, 2); gl.activeTexture(gl.TEXTURE0); };
    gl.useProgram(this.floor.p); lit(this.floor.u); gl.uniform3f(this.floor.u.at, 0, 0, 0); gl.uniform1f(this.floor.u.dim, v.dim ?? 1); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (now > from) { gl.useProgram(this.solid.p); shape(this.solid.u); lit(this.solid.u); gl.bindVertexArray(this.vao); gl.drawElements(gl.TRIANGLES, j.nf * 3, gl.UNSIGNED_SHORT, 0); }
    if (who && !who.fresh && v.her !== 0) {
      const i = clamp(now, 0, 1) * (j.frames - 1), k = Math.min(j.frames - 2, Math.floor(i)), cx = mix(j.cx[k], j.cx[k + 1], i - k) + Of[0], u = this.her.u;
      gl.useProgram(this.her.p); gl.uniformMatrix4fv(u.V, false, V); gl.uniform4f(u.box, cx - 1, cx + 1, -0.1, 2.1); gl.uniform1f(u.z, now * len + Of[2] + 0.012); gl.uniform1f(u.glow, 1); gl.uniform2f(u.side, 1, 1); gl.bindTexture(gl.TEXTURE_2D, who.tex); gl.uniform1i(u.t, 0); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.rs); gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    this.stage.aim(); gl.disable(gl.DEPTH_TEST); gl.useProgram(this.show.p); gl.bindTexture(gl.TEXTURE_2D, this.rt); gl.uniform1i(this.show.u.t, 0); gl.uniform1f(this.show.u.up, v.up ?? 1); gl.uniform1f(this.show.u.time, t % 1000);
    gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  }
}
