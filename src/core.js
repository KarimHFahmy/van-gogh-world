// Shared foundations: textures, terrain, the geometry kit, painted cards, collisions.
import * as THREE from '../vendor/three.module.min.js';
import INFO from './texinfo.js';
export { THREE };

export const U = { time: { value: 0 }, fogCol: { value: new THREE.Color(0x2b3a78) }, fogNear: { value: 45 }, fogFar: { value: 340 },
  lampP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -99, 0, 0)) }, sunD: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Vector4() }, wet: { value: 1 } };   // the four lamps that matter from here; the sun's bearing, colour and shafts
export const LAMPS = [];                                                               // every lamp in the world
export const lampAt = (x, y, z, s = 1, indoors = false) => LAMPS.push({ x, y, z, s, indoors });
export const scene = new THREE.Scene();

// ---------- textures ----------
// Every texture starts as one pixel of its own average colour; the real one is fetched nearest first. Phones get half-size files
// and let go of what is far away.
export const SMALL = matchMedia('(pointer: coarse)').matches;
const entries = {}, ready = []; let gl, busy = 0, fx = 0, fz = 0, reach = 22;      // reach: at first only what stands round the café
const blank = e => { const t = e.t; t.dispose(); t.source = new THREE.Source(new ImageData(new Uint8ClampedArray(e.info.slice(2)), 1, 1)); t.needsUpdate = true; e.state = 0; };
export function tex(name, { dir = 'tex', data = false, mip = true, near = Infinity } = {}) {
  return (entries[dir + '/' + name] ??= (() => {
    const t = new THREE.Texture(), info = INFO[dir][name], e = { t, info, dir, name, uses: [], near, state: 0, tries: 0 }; if (!info) throw new Error('no texture ' + name);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.e = e;
    if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
    blank(e); return e;
  })()).t;
}
export const useAt = (t, x, z, r) => { t.userData.e?.uses.push([x, z, r]); };          // where in the world it is seen; nowhere in particular = everywhere
const gap = (e, x, z) => { if (!e.uses.length) return 0; let d = Infinity; for (const [a, b, r] of e.uses) d = Math.min(d, Math.hypot(a - x, b - z) - r); return d; };
export const isLoaded = t => t.userData.e.state > 1;                                    // 0 waiting, 1 on its way, 2 here, 3 given up
async function fetchTex(e) {
  e.state = 1; busy++; const im = new Image(); im.src = `assets/${e.dir}/${SMALL ? 'm/' : ''}${e.name}.webp`;
  try { await im.decode(); ready.push([e, im]); } catch { if (++e.tries < 3) setTimeout(() => { e.state = 0; }, 800 * e.tries); else e.state = 3; }
  busy--; pump();
}
function show([e, im]) { const t = e.t; t.dispose(); t.source = new THREE.Source(im); t.needsUpdate = true; gl.initTexture(t); e.on?.(im); e.on = null; t.source.data = null; e.state = 2; }   // on the card now: the decoded copy can go
function pump() {
  const max = SMALL ? 5 : 10; if (busy >= max) return; const q = [];
  for (const k in entries) { const e = entries[k], d = gap(e, fx, fz); if (!e.state && d < Math.min(e.near, reach)) q.push([d, e]); else if (e.state === 2 && d > (e.near < 1e3 ? 90 : SMALL ? 130 : Infinity)) blank(e); }
  q.sort((a, b) => a[0] - b[0]); for (const [, e] of q.slice(0, max - busy)) fetchTex(e);
}
export const spread = () => { reach = SMALL ? 75 : Infinity; };
let last = 0;
export function stream(x, z, all) { fx = x; fz = z; if (ready.length) { do show(ready.shift()); while (all && ready.length); } const n = performance.now(); if (n - last > 250) { last = n; pump(); } }
// how much of what is seen from here has arrived, 0 to 1
export function arrived(x, z, R) { let n = 0, k = 0; for (const i in entries) { const e = entries[i]; if (gap(e, x, z) < Math.min(R, e.near)) { n++; if (e.state > 1) k++; } } return n ? k / n : 1; }
export function textures(renderer) {
  gl = renderer; const s = new THREE.Sphere(); scene.updateMatrixWorld(true);
  scene.traverse(o => { const m = o.material, b = o.geometry?.boundingSphere; if (!m || !b || o.userData.everywhere) return; s.copy(b).applyMatrix4(o.matrixWorld); for (const t of [m.map, m.uniforms?.map?.value]) if (t?.userData?.e) useAt(t, s.center.x, s.center.z, s.radius); });
  gl.domElement.addEventListener('webglcontextrestored', () => { ready.length = 0; for (const k in entries) if (entries[k].state === 2) blank(entries[k]); });
}

// ---------- deterministic randomness ----------
export function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const sstep = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const lerp = (a, b, t) => a + (b - a) * t;

// ---------- terrain ----------
// x east, z south. Town at the origin, river to the east, sea to the south, hills north and west.
export const WATER_Y = -0.7;
export const shore = (x, z) => Math.min(60 - x + 3 * Math.sin(z * .06), 112 - z + 4 * Math.sin(x * .05));
const bumps = [[0, -76, 15, 6.5], [-45, -112, 26, 6], [50, -105, 20, 5], [-120, 36, 26, 5], [-52, 40, 18, 2.4], [-45, -30, 16, 2], [-40, 98, 18, 2]];
const pads = [[0, -4, 44, 0], [14, -122, 24, .6], [-66, -72, 17, 1.6], [26, 60, 28, .3], [30, 0, 26, 0]];
export function height(x, z) {
  let h = .55 + .5 * Math.sin(x * .061 + 1) * Math.cos(z * .053) + .35 * Math.sin(x * .13 + z * .09);
  for (const [bx, bz, r, a] of bumps) h += a * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / (r * r));
  const ridge = 1 + .35 * Math.sin(x * .045 + 2) * Math.cos(z * .037) + .22 * Math.sin((x - z) * .083);
  h += 34 * ridge * Math.max(sstep(-152, -245, z), sstep(-150, -245, x) * (1 - .93 * (1 - sstep(105, 165, Math.abs(z + 8)))));   // open horizon behind the crows
  for (const [px, pz, r, a] of pads) h = lerp(a, h, sstep(r, r + 14, Math.hypot(x - px, z - pz)));
  const s = shore(x, z);
  return lerp(-3, h * sstep(-2, 26, s), sstep(-12, 6, s));
}
const solids = [];
export const solidBox = (x, z, w, d, ry = 0) => solids.push({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(ry), s: Math.sin(ry), R: Math.hypot(w, d) / 2 });
export const solidCircle = (x, z, r) => solids.push({ x, z, r, R: r });
export function collide(p, rad = .32) {
  for (let k = 0; k < 2; k++) for (const o of solids) {
    const dx = p.x - o.x, dz = p.z - o.z;
    if (Math.abs(dx) > o.R + rad || Math.abs(dz) > o.R + rad) continue;
    if (o.r) { const d = Math.hypot(dx, dz) || 1e-3, m = o.r + rad; if (d < m) { p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; } continue; }
    const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, ex = o.hw + rad, ez = o.hd + rad;
    if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
      const px = ex - Math.abs(lx), pz = ez - Math.abs(lz); let nx = lx, nz = lz;
      if (px < pz) nx = Math.sign(lx || 1) * ex; else nz = Math.sign(lz || 1) * ez;
      p.x = o.x + nx * o.c + nz * o.s; p.z = o.z - nx * o.s + nz * o.c;
    }
  }
}

// ---------- painted surface material ----------
// Thick paint: strokes catch a raking light from the upper left, and bristle marks show up close.
export const RELIEF = `
float lumi(vec3 c){ return sqrt(dot(c,vec3(.3,.55,.15))+.002); }
float ridge(sampler2D t,vec2 uv,float k){ vec2 e=1.6/vec2(textureSize(t,0)); return clamp(1.+k*(lumi(texture2D(t,uv+vec2(e.x,-e.y)).rgb)-lumi(texture2D(t,uv+vec2(-e.x,e.y)).rgb)),.62,1.45); }
float bristle(sampler2D t,vec2 q){ return clamp(.45+.82*texture2D(t,q*.9).r,.7,1.22); }
`;
// Oil paint as a physical surface: the picture is the base colour, the thickness of the strokes gives the normal, and each stuff has its own
// roughness (x) and metal (y). GGX highlights from the lamps and the sun; lamplight also warms what it falls on.
export const OIL = `
uniform vec4 lampP[4],sunC; uniform vec3 sunD; uniform float wet;
vec3 bump(vec3 N,vec3 P,float h,float k){ vec3 sx=dFdx(P),sy=dFdy(P),a=cross(sy,N),b=cross(N,sx); float det=dot(sx,a); return normalize(abs(det)*N-sign(det)*k*(dFdx(h)*a+dFdy(h)*b)+N*1e-9); }
float shine(vec3 N,vec3 V,vec3 L,float r){ vec3 H=normalize(L+V); float a=r*r,a2=a*a,nh=max(dot(N,H),0.),nl=max(dot(N,L),0.),nv=max(dot(N,V),.08),k=(r+1.)*(r+1.)*.125,d=nh*nh*(a2-1.)+1.; return a2/(3.1416*d*d)*nl/(4.*mix(nv,1.,k)*mix(nl,1.,k)); }
float five(float x){ x=clamp(1.-x,0.,1.); float y=x*x; return y*y*x; }
vec3 oil(vec3 c,vec3 N,vec3 P,vec2 m,float near){ if(wet<.5) return c; vec3 V=normalize(cameraPosition-P),d=vec3(0.),s=vec3(0.),f0=mix(vec3(.05),c,m.y); bool lit=near>.02;
  for(int i=0;i<${SMALL ? 2 : 4};i++){ if(lampP[i].w<.01) continue; vec3 l=lampP[i].xyz-P; float q=dot(l,l),w=lampP[i].w/(1.+q*.16); if(w<.012) continue; l*=inversesqrt(q); d+=vec3(1.,.68,.3)*w*(.3+.9*max(dot(N,l),0.)); if(lit) s+=vec3(1.,.74,.4)*w*15.*shine(N,V,l,m.x)*(f0+(1.-f0)*five(dot(V,normalize(l+V)))); }
  if(lit&&sunC.g>.1) s+=sunC.rgb*8.*shine(N,V,sunD,m.x)*(f0+(1.-f0)*five(dot(V,normalize(sunD+V))));
  s*=.35+.65*c/(max(c.r,max(c.g,c.b))+.05); return c*(1.+d*(1.-c))+s/(1.+s*1.6)*near; }
`;
const STUFF = { slate: [.42, 0], water: [.12, 0], floor: [.42, 0], wood: [.45, 0], cafefloor: [.4, 0], felt: [.95, 0], linen: [.95, 0], blanket: [.95, 0], pillow: [.95, 0], rush: [.8, 0], bark: [.85, 0], trunk: [.85, 0], stone: [.6, 0], bottles: [.2, 0], shopwin: [.22, 0], bwin: [.25, 0], mirror: [.16, .6], gold: [.3, 1], clock: [.25, .4], cwin1: [.22, 0], cwin2: [.22, 0], cwin3: [.22, 0], iris: [.6, 0] };
// Unlit like a canvas; only a hint of form shading, taken from the facet facing the viewer.
export function paint(name, { ext = 'jpg', cut = 0, glow = 0, dir } = {}) {
  const m = new THREE.MeshBasicMaterial({ map: tex(name, { ext, dir }), vertexColors: true, side: THREE.DoubleSide, alphaTest: cut });
  m.onBeforeCompile = s => {
    s.uniforms.grain = { value: tex('plain') }; s.uniforms.stuff = { value: new THREE.Vector2(...STUFF[name] ?? [.55, 0]) }; for (const k of ['lampP', 'sunD', 'sunC', 'wet']) s.uniforms[k] = U[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform sampler2D grain; uniform vec2 stuff;' + RELIEF + OIL)
      .replace('#include <opaque_fragment>', `${glow ? '' : `vec3 fn=normalize(cross(dFdx(vWp),dFdy(vWp)));
        outgoingLight*=.84+.2*dot(fn,normalize(vec3(-.45,.8,.5)));
        float far=length(vWp-cameraPosition); if(far<26.){ float nr=1.-smoothstep(9.,26.,far); outgoingLight*=ridge(map,vMapUv,.75*nr)*mix(1.,bristle(grain,abs(fn.y)>.7?vWp.xz:vec2(vWp.x+vWp.z,vWp.y).yx),1.-smoothstep(2.,11.,far)); }
        if(wet>.5){ float shn=1.-smoothstep(8.,${SMALL ? '16.' : '30.'},far),th=.5; vec3 bn=fn; if(shn>0.){ th=lumi(texture2D(map,vMapUv,1.5).rgb); bn=bump(fn,vWp,th,.03*(1.-smoothstep(3.,14.,far))); } outgoingLight=oil(outgoingLight,bn,vWp,vec2(clamp(stuff.x+.12-.2*th+.012*min(far,14.),.14,1.),stuff.y),shn); }`}\n#include <opaque_fragment>${glow ? '\ngl_FragColor.a=1.-.55*smoothstep(.15,.7,max(outgoingLight.r,outgoingLight.g));' : ''}`);
  };
  m.customProgramCacheKey = () => 'paint' + glow;
  return m;
}
const mats = {};
const mat = key => mats[key] ??= paint(key.replace(/[!~]/g, ''), { glow: key.includes('!') ? 1 : 0 });   // "name!" glows, "name~" is too fine to see from afar

// ---------- geometry kit ----------
const col = c => c === undefined ? [1, 1, 1] : Array.isArray(c) ? c : new THREE.Color(c).toArray();
export const INK = 0x141a33;
export class Kit {
  constructor(split) { this.split = split; this.b = {}; this.warp = .13; this.m = new THREE.Matrix4();   // warp: nothing Vincent painted is quite straight
    this.v = new THREE.Vector3(); }
  at(x, y, z, ry, fn) { const o = this.m.clone(); this.m.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); fn(this); this.m.copy(o); return this; }
  solid(x, z, w, d) { const e = this.m.elements, ry = Math.atan2(-e[2], e[0]); this.v.set(x, 0, z).applyMatrix4(this.m); solidBox(this.v.x, this.v.z, w, d, ry); }
  bucket(m) { return this.b[m] ??= { p: [], u: [], c: [], i: [] }; }
  vert(b, p, u, v, c) { this.v.set(p[0], p[1], p[2]).applyMatrix4(this.m); if (this.warp) { const { x, y, z } = this.v, k = this.warp * Math.min(1, Math.max(0, y - 1.6) / 4); this.v.x += k * (Math.sin(y * .62 + z * .33) + .5 * Math.sin(y * 1.3 + x * .4)); this.v.z += k * (Math.sin(y * .55 + x * .37 + 2) + .5 * Math.sin(y * 1.1 + z * .5)); this.v.y += k * .8 * Math.sin(x * .38 + z * .31); } b.p.push(this.v.x, this.v.y, this.v.z); b.u.push(u, v); b.c.push(c[0], c[1], c[2]); return b.p.length / 3 - 1; }
  // corners: bottom-left, bottom-right, top-right, top-left; uv = [u0,v0,u1,v1]
  quad(m, A, B, C, D, uv = [0, 0, 1, 1], c, c2) {
    const b = this.bucket(m), k = col(c), t = c2 === undefined ? k : col(c2), d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), mix = (p, q, w) => p.map((v, i) => lerp(v, q[i], w));
    // split long surfaces so that walls, windows and roofs all bend together
    const high = this.warp && Math.max(A[1], B[1], C[1], D[1]) - Math.min(A[1], B[1], C[1], D[1]) > .5, nu = high ? Math.ceil(d(A, B) / 1.3) : 1, nv = high ? Math.ceil(d(A, D) / 1.3) : 1; let o;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const x = i / nu, y = j / nv, q = this.vert(b, mix(mix(A, B, x), mix(D, C, x), y), lerp(uv[0], uv[2], x), lerp(uv[1], uv[3], y), mix(k, t, y)); if (!i && !j) o = q; }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = o + j * (nu + 1) + i, w = q + nu + 1; b.i.push(q, q + 1, w + 1, q, w + 1, w); } return this;
  }
  tri(m, A, B, C, ua, ub, uc, c) { const b = this.bucket(m), k = col(c), i = this.vert(b, A, ...ua, k); this.vert(b, B, ...ub, k); this.vert(b, C, ...uc, k); b.i.push(i, i + 1, i + 2); return this; }
  // tiled quad: s = metres per texture repeat
  wall(m, A, B, C, D, s = 3, c, c2) { const w = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), h = Math.hypot(D[0] - A[0], D[1] - A[1], D[2] - A[2]), o = (A[0] * .37 + A[2] * .53) % 1; return this.quad(m, A, B, C, D, [o, o, o + w / s, o + h / s], c, c2); }
  box(m, x, y, z, w, h, d, { s = 2, c, ink = 0, top, cTop } = {}) { // x,z centre; y bottom
    const X = x - w / 2, X2 = x + w / 2, Z = z - d / 2, Z2 = z + d / 2, Y = y + h;
    this.wall(m, [X, y, Z2], [X2, y, Z2], [X2, Y, Z2], [X, Y, Z2], s, c).wall(m, [X2, y, Z], [X, y, Z], [X, Y, Z], [X2, Y, Z], s, c)
      .wall(m, [X2, y, Z2], [X2, y, Z], [X2, Y, Z], [X2, Y, Z2], s, c).wall(m, [X, y, Z], [X, y, Z2], [X, Y, Z2], [X, Y, Z], s, c)
      .wall(top ?? m, [X, Y, Z2], [X2, Y, Z2], [X2, Y, Z], [X, Y, Z], s, cTop ?? c);
    if (ink) this.frame([[X, y, Z], [X2, y, Z], [X2, y, Z2], [X, y, Z2]], [[X, Y, Z], [X2, Y, Z], [X2, Y, Z2], [X, Y, Z2]], ink);
    return this;
  }
  frame(a, b, r) { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.line(a[i], b[i], r); this.line(b[i], b[j], r); } }
  line(A, B, r = .04, c = INK, m = 'plain') { const n = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) / 1.5)), P = [], R = []; for (let i = 0; i <= n; i++) { P.push(A.map((v, j) => lerp(v, B[j], i / n))); R.push(r); } return this.tube(m, P, R, { n: 4, c }); }
  loop(P, r, c) { P.forEach((p, i) => this.line(p, P[(i + 1) % P.length], r, c)); return this; }
  tube(m, P, R, { n = 6, c, s = 1.2 } = {}) {
    if (this.split && Math.max(...R) < .032) m += '~'; const b = this.bucket(m), k = col(c), V = P.map(p => new THREE.Vector3(...p)); let base, len = 0, t = new THREE.Vector3(), a = new THREE.Vector3(), e = new THREE.Vector3();
    V.forEach((p, i) => {
      t.copy(V[Math.min(i + 1, V.length - 1)]).sub(V[Math.max(i - 1, 0)]).normalize(); a.set(Math.abs(t.y) > .9 ? 1 : 0, Math.abs(t.y) > .9 ? 0 : 1, 0).cross(t).normalize(); e.crossVectors(t, a);
      if (i) len += p.distanceTo(V[i - 1]);
      for (let j = 0; j <= n; j++) { const w = j / n * Math.PI * 2, C = Math.cos(w) * R[i], S = Math.sin(w) * R[i], q = this.vert(b, [p.x + a.x * C + e.x * S, p.y + a.y * C + e.y * S, p.z + a.z * C + e.z * S], j / n * Math.max(1, Math.round(R[0] * 5 / s)), len / s, k); if (!i && !j) base = q; }
      if (i) for (let j = 0; j < n; j++) { const q = base + (i - 1) * (n + 1) + j; b.i.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); }
    });
    return this;
  }
  lathe(m, x, z, prof, { n = 10, c, s = 1.5, sx = 1, sz = 1 } = {}) { // prof: [[r,y],...]
    const b = this.bucket(m), k = col(c), W = n + 1; let base;
    prof.forEach(([r, y], i) => { for (let j = 0; j <= n; j++) { const w = j / n * Math.PI * 2, q = this.vert(b, [x + Math.cos(w) * r * sx, y, z + Math.sin(w) * r * sz], j / n * Math.max(1, Math.round(4 / s)), y / s + i * .05, k); if (!i && !j) base = q; } if (i) for (let j = 0; j < n; j++) { const q = base + (i - 1) * W + j; b.i.push(q, q + 1, q + W + 1, q, q + W + 1, q + W); } });
    return this;
  }
  ball(m, x, y, z, r, o = {}) { const P = []; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI; P.push([Math.cos(a) * r, y + Math.sin(a) * r * (o.sy ?? 1)]); } return this.lathe(m, x, z, P, { n: 8, ...o }); }
  // the town kit is cut into squares, so that only what you face is drawn
  build(parent = scene) {
    for (const k in this.b) { const b = this.b[k], cells = {};
      for (let i = 0; i < b.i.length; i += 3) { const [q, w, e] = [b.i[i] * 3, b.i[i + 1] * 3, b.i[i + 2] * 3]; (cells[this.split ? Math.floor((b.p[q] + b.p[w] + b.p[e]) / 3 / CELL) + ',' + Math.floor((b.p[q + 2] + b.p[w + 2] + b.p[e + 2]) / 3 / CELL) : 0] ??= []).push(b.i[i], b.i[i + 1], b.i[i + 2]); }
      for (const c in cells) {
        const map = new Map(), P = [], T = [], C = [], I = cells[c].map(v => { let n = map.get(v); if (n === undefined) { map.set(v, n = map.size); P.push(b.p[v * 3], b.p[v * 3 + 1], b.p[v * 3 + 2]); T.push(b.u[v * 2], b.u[v * 2 + 1]); C.push(b.c[v * 3], b.c[v * 3 + 1], b.c[v * 3 + 2]); } return n; });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere();
        const mesh = new THREE.Mesh(g, mat(k)), s = g.boundingSphere; mesh.matrixAutoUpdate = false; parent.add(mesh); if (this.split) cardSets.push({ m: mesh, c: s.center, r: s.radius, d: k.includes('~') ? 55 : 400 });
      } }
    this.b = {};
  }
}
const CELL = 34;

// ---------- instanced painted cards: single brushstrokes, wheat, flowers ----------
const cardMats = {};
function cardMat(name, relief) {
  return cardMats[name] ??= new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { map: { value: tex(name, { ext: 'webp', data: relief }) }, ...U },
    vertexShader: `attribute vec3 iPos,iX,iY,iCol; attribute vec4 iUV; attribute float iSway; uniform float time; varying vec2 vUv; varying vec3 vC; varying float vF;
      void main(){ vUv=iUV.xy+uv*iUV.zw; vC=iCol; vec3 p=iPos+iX*position.x+iY*position.y;
        if(iSway<-5.) p=iPos+(vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*position.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*position.y)*length(iY);   // glows face the viewer
        float up=iSway<0.?1.:uv.y; float a=iSway<-5.?0.:abs(iSway); float w=sin(time*1.3+iPos.x*.35+iPos.z*.22)+.5*sin(time*2.7+iPos.x*.9-iPos.z*.6);
        p.x+=w*a*up*.16; p.z+=w*a*up*.09; vec4 mv=viewMatrix*vec4(p,1.); vF=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 fogCol; uniform float fogNear,fogFar; varying vec2 vUv; varying vec3 vC; varying float vF;
      void main(){ vec4 t=texture2D(map,vUv); if(t.a<.45) discard; vec3 c=${relief ? 'vC*pow(t.r*1.25,1.6)' : 't.rgb*vC'};
        gl_FragColor=vec4(mix(c,fogCol,smoothstep(fogNear,fogFar,vF)*.92),${/lamp|starlight/.test(name) ? '1.-.85*smoothstep(.12,.75,min(c.r,c.g))' : '1.'});
        #include <colorspace_fragment>
      }` });
}
export const cardSets = [];
export class Cards {
  constructor(name, { relief = false, maxDist = 200 } = {}) { this.name = name; this.relief = relief; this.maxDist = maxDist; this.a = { iPos: [], iX: [], iY: [], iUV: [], iCol: [], iSway: [] }; }
  add(p, x, y, uv, c, sway = 0) { const a = this.a; a.iPos.push(...p); a.iX.push(...x); a.iY.push(...y); a.iUV.push(...uv); a.iCol.push(...c); a.iSway.push(sway); }
  get n() { return this.a.iSway.length; }
  build() {
    const n = this.n; if (!n) return;
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
    for (const [k, s] of [['iPos', 3], ['iX', 3], ['iY', 3], ['iUV', 4], ['iCol', 3], ['iSway', 1]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(this.a[k]), s));
    g.instanceCount = n; const bb = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < n; i++) bb.expandByPoint(v.fromArray(this.a.iPos, i * 3));
    g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 2;
    const m = new THREE.Mesh(g, cardMat(this.name, this.relief)); m.matrixAutoUpdate = false; scene.add(m); cardSets.push({ m, c: g.boundingSphere.center, r: g.boundingSphere.radius, d: this.maxDist }); this.a = null;
  }
}
export const hex = h => new THREE.Color(h).toArray();

// ---------- a painted figure, inflated into a solid ----------
export function inflate(name, H, depth, place) {
  const t = tex(name, { ext: 'webp' }), mesh = new THREE.Mesh(new THREE.BufferGeometry(), paint(name, { ext: 'webp', cut: .5 }));
  place(mesh); scene.add(mesh);
  const make = im => {
    const GH = 72, GW = Math.max(8, Math.round(GH * im.width / im.height)), W = H * im.width / im.height, cv = document.createElement('canvas'); cv.width = GW + 1; cv.height = GH + 1;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, GW + 1, GH + 1); const d = cx.getImageData(0, 0, GW + 1, GH + 1).data, w = GW + 1, N = w * (GH + 1);
    const a = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = d[i * 4 + 3] > 120 ? 1 : 0;
    let u = new Float32Array(N); for (let k = 0; k < 160; k++) for (let y = 1; y < GH; y++) for (let x = 1; x < GW; x++) { const i = y * w + x; if (a[i]) u[i] = (u[i - 1] + u[i + 1] + u[i - w] + u[i + w]) / 4 + .012; }
    let mx = 0; for (const v of u) mx = Math.max(mx, v);
    const P = [], UV = [], C = [], I = [];
    for (const s of [1, -1]) { const o = P.length / 3; for (let y = 0; y <= GH; y++) for (let x = 0; x <= GW; x++) { P.push((x / GW - .5) * W, (1 - y / GH) * H, s * Math.sqrt(u[y * w + x] / mx) * depth); UV.push(x / GW, 1 - y / GH); const k = s > 0 ? 1 : .8; C.push(k, k, k); }
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * w + x; if (a[i] || a[i + 1] || a[i + w] || a[i + w + 1]) I.push(o + i, o + i + w, o + i + 1, o + i + 1, o + i + w, o + i + w + 1); } }
    const g = mesh.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere();
  };
  const e = t.userData.e; e.on = im => make(im); mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H / 2, 0), H); return mesh;
}
