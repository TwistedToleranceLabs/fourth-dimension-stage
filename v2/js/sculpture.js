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
const inverse = m => { const a = [...m], o = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; for (let c = 0; c < 4; c++) { let p = c; for (let r = c; r < 4; r++) if (Math.abs(a[c * 4 + r]) > Math.abs(a[c * 4 + p])) p = r; for (const M of [a, o]) for (let k = 0; k < 4; k++) [M[k * 4 + c], M[k * 4 + p]] = [M[k * 4 + p], M[k * 4 + c]]; const d = a[c * 4 + c]; for (const M of [a, o]) for (let k = 0; k < 4; k++) M[k * 4 + c] /= d; for (let r = 0; r < 4; r++) if (r !== c) { const f = a[c * 4 + r]; for (const M of [a, o]) for (let k = 0; k < 4; k++) M[k * 4 + r] -= f * M[k * 4 + c]; } } return new Float32Array(o); };
const lens = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
const look = (e, t) => { const z = unit(sub(e, t)), x = unit(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; };

const LIT = `
precision highp sampler2DShadow;
uniform vec3 LA, LB, aim, cam; uniform mat4 MA, MB; uniform sampler2DShadow SA, SB; uniform float cone, amp;
const vec3 O = vec3(244.,133.,86.)/255., P = vec3(183.,151.,198.)/255., D = vec3(.071,.039,.086);
vec3 light(float a, float b){ vec3 c = D*(1.-min(a,1.))*(1.-min(b,1.)) + O*a + P*b; c += vec3(.18,-.28,-.07)*a*max(0.,1.-a)*(1.-min(b,1.)); return clamp(c,0.,1.); }
float seen(sampler2DShadow s, mat4 M, vec3 W, float w, float r0){
  vec4 h = M*vec4(W,1.); vec3 q = h.xyz/h.w*.5+.5; if(h.w<=0.||q.z>1.) return 1.; q.z -= .0009; float r = 0.;
  for(int i=0;i<18;i++){ float a = float(i)*2.399963+r0*6.283, k = (float(i)+.5)/18.*w; r += texture(s, vec3(q.xy+vec2(cos(a),sin(a))*k, q.z)); }
  return r/18.; }
float spot(vec3 l, vec3 W){ float c = dot(normalize(W-l), normalize(aim-l)); return smoothstep(cone, cone+.010, c); }
float rnd(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }`;

export class Sculpture {
  constructor(stage) {
    const gl = this.gl = stage.gl; this.stage = stage;
    const vs = `layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float ao; uniform mat4 V; uniform vec3 lo, hi, S, Of, NS; out vec3 W, N; out float A, T;
      void main(){ vec3 q = mix(lo,hi,p); T = q.z; W = q*S+Of; N = n*NS; A = ao; gl_Position = V*vec4(W,1.); }`;
    this.depth = program(gl, vs, `in float T; uniform float now, from; out vec4 o; void main(){ if(T>now||T<from) discard; o = vec4(1.); }`);
    // Polished stone. The light wraps a little and sinks in, so the folds stay soft, and a satin
    // finish catches both lamps. A fine line is engraved for every second that went by.
    this.solid = program(gl, vs.replace('gl_Position = V*vec4(W,1.);', 'gl_Position = V*vec4(W.x,W.y*flip,W.z,1.);').replace('uniform mat4 V;', 'uniform mat4 V; uniform float flip;'), `in vec3 W, N; in float A, T; uniform float now, from, flip, secs, body, gleam; out vec4 o; ${LIT}
      float sheen(vec3 n, vec3 h, float nl, float nv, float r){ float a = r*r, nh = max(0.,dot(n,h)), d = nh*nh*(a*a-1.)+1.; return a*a/(3.1416*d*d)*nl/(4.*max(.12,nl*nv+.1)); }
      void main(){
        if(T>now||T<from) discard;
        vec3 n = normalize(N), v = normalize(cam-W);
        if(gl_FrontFacing==(flip<0.)&&now<.998){ o = vec4(1.); return; }  // the cut itself: right now
        float r0 = rnd(gl_FragCoord.xy), nv = clamp(dot(n,v),0.,1.); vec2 q; vec3 at = W+n*.024;
        float open = smoothstep(.02,.9,A), sec = T*secs, f = abs(fract(sec+.5)-.5), w = max(fwidth(sec),1e-4), line = (1.-smoothstep(.0035+w*.2,.0035+w*1.3,f))*clamp(.02/w,0.,1.);
        for(int i=0;i<2;i++){ vec3 L = i==0?LA:LB, l = normalize(L-W); float d = dot(n,l), c = spot(L,W);
          float s = i==0?seen(SA,MA,at,.0062,r0):seen(SB,MB,at,.0062,r0), wrap = max(0.,(d+.25)/1.25);
          vec3 r = reflect(-v,n); float e = max(0.,dot(r,normalize(l+vec3(0.,-.35,0.)))), F = .05+.95*pow(1.-nv,5.);
          float box = pow(e,5.)*.30 + smoothstep(.86,.97,e)*.55, k = wrap*wrap*mix(.12,1.,s)*body;            // a broad soft lamp, mirrored in a dark polished surface
          q[i] = (k*amp + (box*(.42+F*1.6) + sheen(n,normalize(l+v),max(d,0.),nv,.16)*.10)*mix(.25,1.,s)*gleam + F*max(0.,dot(-v,l)*.5+.6)*.55*open)*c; }
        q *= mix(.20,1.,open)*(1.+1.1*line); q = 1.-exp(-q*1.45);
        vec3 c = light(q.x,q.y); c += vec3(.5,.42,.40)*line*min(1.,q.x+q.y+.12); float edge = max(0.,min(now,1.)-T)*secs; c = mix(c, vec3(1.,.985,.97), exp(-edge*11.));
        if(flip<0.) c = mix(D, c, exp(-W.y*1.15));
        o = vec4(min(c,vec3(1.)),1.); }`);
    // The floor is lacquered: what stands on it shows in it.
    this.floor = program(gl, `layout(location=0) in vec2 p; uniform mat4 V; uniform vec3 at; out vec3 W; void main(){ W = vec3(p.x*160.+at.x-80., 0., p.y*160.+at.z-80.); gl_Position = V*vec4(W,1.); }`,
      `in vec3 W; out vec4 o; uniform float dim, gloss; ${LIT}
      void main(){ float r0 = rnd(gl_FragCoord.xy); vec3 at = W+vec3(0.,.012,0.); float a = seen(SA,MA,at,.0075,r0)*spot(LA,W), b = seen(SB,MB,at,.0075,r0)*spot(LB,W);
        float r = gloss*mix(.16,.62,pow(1.-clamp(normalize(cam-W).y,0.,1.),4.)); o = vec4(mix(D,light(min(a*.94,1.),min(b*.94,1.))*vec3(1.04,.80,.86),dim), 1.-r); }`);
    // Light hanging in the air, with the shadow of the dance cut through it.
    this.air = program(gl, `layout(location=0) in vec2 p; out vec2 uv; void main(){ uv = p; gl_Position = vec4(p,0.,1.); }`, `in vec2 uv; out vec4 o; uniform mat4 I; ${LIT}
      float one(sampler2DShadow s, mat4 M, vec3 W){ vec4 h = M*vec4(W,1.); vec3 q = h.xyz/h.w*.5+.5; if(h.w<=0.||q.z>1.) return 1.; return texture(s,vec3(q.xy,q.z-.001)); }
      void main(){ vec4 a = I*vec4(uv,.9,1.); vec3 d = normalize(a.xyz/a.w-cam); float far = d.y<-1e-3 ? min(17.,-cam.y/d.y) : 17., near = 2.5, st = (far-near)/22.; vec2 g = vec2(0.); float r0 = rnd(gl_FragCoord.xy);
        if(far>near) for(int i=0;i<22;i++){ vec3 W = cam+d*(near+(float(i)+r0)*st); float fa = 1./(1.+.03*dot(W-LA,W-LA)), fb = 1./(1.+.03*dot(W-LB,W-LB)); float ca = spot(LA,W), cb = spot(LB,W); if(ca>0.) g.x += ca*fa*one(SA,MA,W); if(cb>0.) g.y += cb*fb*one(SB,MB,W); }
        o = vec4(g*st*.42,0.,1.); }`);
    this.her = program(gl, `layout(location=0) in vec2 p; uniform mat4 V; uniform vec4 box; uniform float z; out vec2 c; void main(){ c = p*.5+.5; vec3 W = vec3(mix(box.x,box.y,c.x), mix(box.z,box.w,c.y), z); gl_Position = V*vec4(W,1.); }`,
      `in vec2 c; out vec4 o; uniform sampler2D t; uniform float glow; uniform vec2 side; const vec3 O = vec3(244.,133.,86.)/255., P = vec3(183.,151.,198.)/255., D = vec3(.071,.039,.086);
      void main(){ if(c.x>1.||c.y>1.) discard; vec2 a = texture(t,c).rg; if(a.y<.02) discard; float e = .02, lv = 3.4+log2(float(textureSize(t,0).x)/640.); vec2 g = vec2(0.);
        for(int k=0;k<8;k++){ float w = float(k)*.7854+.3; vec2 u = vec2(cos(w),sin(w)); g -= u*(textureLod(t,c+u*e,lv).g+textureLod(t,c+u*e*2.2,lv+1.).g*.8); } g *= .28;      // which way each part of her faces, from her outline
        vec3 n = normalize(vec3(g.x*2.3,g.y*1.2,.6)); float l = pow(a.x,1.15)*1.75+.03; float qa = .22+pow(max(0.,dot(n,normalize(vec3(-side.x,.4,.7)))),1.2)*.9, qb = .22+pow(max(0.,dot(n,normalize(vec3(side.y,.4,.7)))),1.2)*.9;
        vec2 q = 1.-exp(-vec2(qa,qb)*l*1.25);
        o = vec4(clamp(D*(1.-q.x)*(1.-q.y)+O*q.x+P*q.y,0.,1.)*glow, smoothstep(.04,.92,a.y)); }`);
    this.show = program(gl, `layout(location=0) in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`,
      `in vec2 uv; out vec4 o; uniform sampler2D t, h; uniform vec2 hp; uniform float up, time, haze; float r(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec3 c = texture(t,uv).rgb; if(haze>0.){ vec2 g = vec2(0.); float k = 0.; for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++){ float w = exp(-float(i*i+j*j)*.28); g += w*texture(h,uv+vec2(i,j)*hp).rg; k += w; }
        g *= haze/k; c = 1.-(1.-c)*(1.-(vec3(244.,133.,86.)*g.x+vec3(183.,151.,198.)*g.y)/255.); } c = mix(vec3(.071,.039,.086), c, up); c += (r(gl_FragCoord.xy+fract(time)*61.)-.5)*.012; o = vec4(c,1.); }`);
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
    this.fine = !matchMedia('(pointer: coarse)').matches; this.kind = j.wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    this.maps = [0, 1].map(() => {
      const n = this.fine ? 2048 : 1536, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      return { t, f, n };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.ready = true;
  }

  size() {
    const gl = this.gl, W = this.stage.W, H = this.stage.H; if (this.W === W && this.H === H) return;
    if (this.ms) { gl.deleteFramebuffer(this.ms); gl.deleteFramebuffer(this.rs); gl.deleteRenderbuffer(this.mc); gl.deleteRenderbuffer(this.md); gl.deleteTexture(this.rt); gl.deleteTexture(this.at); gl.deleteFramebuffer(this.af); }
    this.W = W; this.H = H; const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    this.ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms);
    this.mc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.mc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.mc);
    this.md = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.md); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.md);
    this.aw = Math.ceil(W / 4); this.ah = Math.ceil(H / 4); this.at = texture(gl, this.aw, this.ah, gl.RG8, gl.LINEAR); this.af = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.af); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.at, 0);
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
    const now = v.now > 0.998 ? 1.002 : v.now, from = v.from || 0;
    const shape = u => { gl.uniform3fv(u.lo, j.lo); gl.uniform3fv(u.hi, j.hi); gl.uniform3fv(u.S, S); gl.uniform3fv(u.Of, Of); if (u.NS) gl.uniform3fv(u.NS, NS); gl.uniform1f(u.now, now); gl.uniform1f(u.from, from); };
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(this.depth.p); shape(this.depth.u); gl.bindVertexArray(this.vao);
    [[this.maps[0], MA], [this.maps[1], MB]].forEach(([m, M]) => { gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0, 0, m.n, m.n); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(this.depth.u.V, false, M); gl.drawElements(gl.TRIANGLES, j.nf * 3, this.kind, 0); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms); gl.viewport(0, 0, this.W, this.H); gl.clearColor(0.071, 0.039, 0.086, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const lit = u => { gl.uniformMatrix4fv(u.V, false, V); gl.uniform3fv(u.LA, A); gl.uniform3fv(u.LB, B); gl.uniform3fv(u.aim, aim); gl.uniformMatrix4fv(u.MA, false, MA); gl.uniformMatrix4fv(u.MB, false, MB); gl.uniform1f(u.cone, Math.cos(L.cone * rad)); if (u.cam) gl.uniform3fv(u.cam, eye); if (u.amp) gl.uniform1f(u.amp, v.amp || 1.5);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.maps[0].t); gl.uniform1i(u.SA, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.maps[1].t); gl.uniform1i(u.SB, 2); gl.activeTexture(gl.TEXTURE0); };
    const stone = flip => { if (now <= from || from >= 0.9999) return; const u = this.solid.u; gl.useProgram(this.solid.p); shape(u); lit(u); gl.uniform1f(u.flip, flip); gl.uniform1f(u.body, v.body ?? 0.21); gl.uniform1f(u.gleam, v.gleam ?? 1.5); gl.uniform1f(u.secs, j.secs || 6.83); gl.bindVertexArray(this.vao); gl.drawElements(gl.TRIANGLES, j.nf * 3, this.kind, 0); };
    const dancer = flip => {
      if (!who || who.fresh || v.her === 0) return;
      const i = clamp(now, 0, 1) * (j.frames - 1), k = Math.min(j.frames - 2, Math.floor(i)), cx = mix(j.cx[k], j.cx[k + 1], i - k) + Of[0], u = this.her.u;
      gl.useProgram(this.her.p); gl.uniformMatrix4fv(u.V, false, V); gl.uniform4f(u.box, cx - 1, cx + 1, -0.1 * flip, 2.1 * flip); gl.uniform1f(u.z, now * len + Of[2] + 0.012); gl.uniform1f(u.glow, 1); gl.uniform2f(u.side, 1, 1); gl.bindTexture(gl.TEXTURE_2D, who.tex); gl.uniform1i(u.t, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.disable(gl.BLEND);
    };
    if (this.fine) { stone(-1); dancer(-1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
    gl.useProgram(this.floor.p); lit(this.floor.u); gl.uniform3f(this.floor.u.at, 0, 0, 0); gl.uniform1f(this.floor.u.dim, v.dim ?? 0.46); gl.uniform1f(this.floor.u.gloss, this.fine ? 1 : 0); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    stone(1);
    dancer(1);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.rs); gl.blitFramebuffer(0, 0, this.W, this.H, 0, 0, this.W, this.H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);
    const haze = this.fine ? v.haze ?? 0.17 : 0;
    if (haze) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.af); gl.viewport(0, 0, this.aw, this.ah); gl.useProgram(this.air.p); lit(this.air.u); gl.uniformMatrix4fv(this.air.u.I, false, inverse(V)); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    this.stage.aim(); gl.useProgram(this.show.p); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.at); gl.uniform1i(this.show.u.h, 3); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(this.show.u.haze, haze); gl.uniform2f(this.show.u.hp, 1 / this.aw, 1 / this.ah); gl.bindTexture(gl.TEXTURE_2D, this.rt); gl.uniform1i(this.show.u.t, 0); gl.uniform1f(this.show.u.up, v.up ?? 1); gl.uniform1f(this.show.u.time, t % 1000);
    gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  }
}
