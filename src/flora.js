// Trees, wheat, flowers and birds, built stroke by stroke with colours lifted from the paintings.
import { THREE, U, scene, Cards, Kit, rng, clamp, lerp, height, hex, solidCircle, tex, shore } from './core.js';
import { onTrail } from './sky.js';

let PAL = {};
export async function loadPalettes() { const j = await (await fetch('assets/palettes.json')).json(); for (const k in j) PAL[k] = j[k].map(hex);
  const cap = (a, m) => a.map(c => { const l = Math.max(...c, .001), s = l > m ? m / l : 1; return c.map(v => v * s); }), lift = (a, s, o = .02) => a.map(c => c.map(v => Math.min(1, v * s + o)));
  PAL.starcypress = cap(PAL.starcypress, .1); PAL.cypress = cap(PAL.cypress, .22); PAL.yellowtree = lift(PAL.yellowtree, 1.7, .04); PAL.startree = cap(PAL.startree, .4); PAL.olive = lift(PAL.olive, 1.15); }
const STROKE = [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]];
const r = rng(11), R = (a, b) => a + (b - a) * r(), pick = a => a[r() * a.length | 0];
const n3 = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mul = (v, s) => [v[0] * s, v[1] * s, v[2] * s];
export const DENS = { v: 1 };
let S, K;                                    // current stroke set and kit
export function grove(maxDist, fn) { S = new Cards('stroke', { relief: true, maxDist }); K = new Kit(); fn(); S.build(); K.build(); }
// one stroke lying on a surface with normal n, running along direction d
export function stroke(p, d, n, len, wid, c, sway = 0) { d = n3(d); const w = n3(cross(n, d)); S.add(p, mul(d, len), mul(w, wid), pick(STROKE), c, sway ? -sway : 0); }
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

export function cypress(x, z, H, rad, pal = 'cypress', N = 620) {
  const y = height(x, z) - .2, P = [], seed = r() * 9, bend = t => Math.sin(t * 3 + seed) * rad * .22 * t;
  const Rr = t => rad * Math.pow(t + .015, .32) * Math.pow(1 - t, .75) * 1.45 * (1 + .12 * Math.sin(t * 17 + seed));
  for (let i = 0; i <= 12; i++) { const t = i / 12; P.push([Math.max(.02, Rr(t) * .8), y + t * H]); }
  K.lathe('dark', x, z, P, { n: 8, c: pal === 'cypress' ? [.35, .55, .4] : [.75, .7, .85], s: 3 }); solidCircle(x, z, rad * .75);
  for (let i = 0; i < N * DENS.v; i++) {
    const t = Math.pow(r(), .85) * .97, a = R(0, 6.283), q = Rr(t) * R(.86, 1.14), c = Math.cos(a), s = Math.sin(a), sw = Math.sin(t * 11 + a * 2 + seed) * .55;
    stroke([x + c * q + bend(t), y + t * H, z + s * q], [c * .28 - s * sw, 1.1, s * .28 + c * sw], [c, .15, s], R(.7, 1.3) * H * .1, R(.16, .3) * H * .09, shade(pick(PAL[pal]), R(.75, 1.35) + .25 * Math.max(0, -c * .4 + s * .4)), .5 * t);
  }
}
export function blobTree(x, z, H, rad, pal, { trunk = 'trunk', N = 620, blobs = 7, core = [.2, .36, .26], trunkC, squash = .85, bend = 1, dy = 0 } = {}) {
  const y = height(x, z) - .1 + dy, th = H - rad * .9, seed = R(0, 6.28); solidCircle(x, z, .32);
  const lean = [Math.cos(seed) * .5 * bend, Math.sin(seed) * .5 * bend], top = [x + lean[0], y + th * .75, z + lean[1]];
  K.tube(trunk, [[x, y - .3, z], [x + lean[0] * .1, y + th * .25, z - lean[1] * .5], [x + lean[0] * 1.3, y + th * .5, z + lean[1] * .2], top], [H * .075, H * .052, H * .045, H * .034], { c: trunkC, n: 7, s: 3.4 });
  const B = []; for (let i = 0; i < blobs; i++) { const a = seed + i / blobs * 6.283 * 1.0, q = i ? rad * R(.42, .68) : 0; const b = [x + lean[0] + Math.cos(a) * q, y + th + (i ? R(-.2, .42) : .62) * rad, z + lean[1] + Math.sin(a) * q, rad * R(.45, .62)]; B.push(b);
    if (i) K.tube(trunk, [[top[0], top[1] - .15, top[2]], [lerp(top[0], b[0], .5), lerp(top[1], b[1], .35), lerp(top[2], b[2], .5)], [b[0], b[1], b[2]]], [H * .03, H * .022, H * .012], { c: trunkC, n: 5, s: 2.6 });
    if (core) K.ball('plain', b[0], b[1], b[2], b[3] * .8, { sy: squash, c: core }); }
  for (let i = 0; i < N * DENS.v; i++) { const b = B[i % B.length], a = R(0, 6.283), e = Math.asin(R(-.75, 1)), n = [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)], q = b[3] * R(.84, 1.16);
    const tw = Math.sin(a * 2 + e * 3 + seed); stroke([b[0] + n[0] * q, b[1] + n[1] * q * squash, b[2] + n[2] * q], [-n[2] + tw * .5, .8 * Math.cos(e) * tw, n[0] + tw * .4], n, R(.4, .8) * rad * .46, R(.16, .28) * rad * .36, shade(pick(PAL[pal]), .78 + .42 * clamp(n[1] * .7 + .5)), .4); }
}
export function blossom(x, z, H, pal = 'peach', N = 420) {
  const y = height(x, z) - .1; solidCircle(x, z, .25);
  const tc = [.62, .6, .8], tips = [];
  const limb = (p, d, len, rad, lvl) => { const e = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len], m = [(p[0] + e[0]) / 2 + R(-.12, .12) * len, (p[1] + e[1]) / 2 + R(0, .1) * len, (p[2] + e[2]) / 2 + R(-.12, .12) * len];
    K.tube('trunk', [p, m, e], [rad, rad * .8, rad * .6], { n: 5, c: tc, s: 2.6 }); if (lvl > 0) tips.push([m, e]);
    if (lvl < 3) { const n = lvl ? 3 : 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(-.5, .5), s = lvl ? .75 : .85; limb(e, n3([d[0] * .5 + Math.cos(a) * s, d[1] * .5 + R(.35, .75), d[2] * .5 + Math.sin(a) * s]), len * R(.62, .82), rad * .55, lvl + 1); } } };
  limb([x, y - .2, z], n3([R(-.15, .15), 1, R(-.15, .15)]), H * .28, H * .027, 0);
  const pk = PAL[pal].filter(c => c[0] > .25);
  for (let i = 0; i < N * 1.7 * DENS.v; i++) { const [a, b] = pick(tips), t = r(), s = H * .045, p = [lerp(a[0], b[0], t) + R(-s, s), lerp(a[1], b[1], t) + R(-s, s) + .05, lerp(a[2], b[2], t) + R(-s, s)], c = pick(pk), n = n3([R(-1, 1), R(-.2, 1), R(-1, 1)]);
    stroke(p, [R(-1, 1), R(-.3, 1), R(-1, 1)], n, R(.16, .34) * H * .17, R(.09, .17) * H * .16, [clamp(c[0] * 1.35 + .1), clamp(c[1] * 1.2 + .05), clamp(c[2] * 1.2 + .06)], .5); }
}

const BL = [[0, 0, .25, 1], [.25, 0, .25, 1], [.5, 0, .25, 1], [.75, 0, .25, 1]];
const flat = (yaw, w) => [Math.cos(yaw) * w, 0, Math.sin(yaw) * w];
// scatter clumps over a region; inside(x,z) decides the shape
export function field(kind, x, z, rx, rz, n, h, { maxDist = 75, tint = [1, 1, 1], pad = .5, inside, sway = 1 } = {}) {
  const cell = 26, sets = {};
  for (let i = 0; i < n * DENS.v; i++) { const a = R(0, 6.283), q = Math.sqrt(r()), px = x + Math.cos(a) * q * rx, pz = z + Math.sin(a) * q * rz; if (onTrail(px, pz, pad) || shore(px, pz) < 6 || inside && !inside(px, pz)) continue;
    const s = sets[(px / cell | 0) + '_' + (pz / cell | 0)] ??= new Cards('blades', { maxDist }), H = h * R(.7, 1.2), k = R(.82, 1.12), y = height(px, pz); s.add([px, y + H * .47, pz], flat(R(0, 3.14), H * R(1, 1.35)), [R(-.12, .12), H, R(-.12, .12)], BL[kind], [tint[0] * k, tint[1] * k, tint[2] * k], sway); }
  for (const k in sets) sets[k].build();
}
export function irises(x, z, rx, rz, n) {
  const L = new Cards('blades', { maxDist: 80 }), F = new Cards('iris', { maxDist: 90 });
  for (let i = 0; i < n * DENS.v; i++) { const a = R(0, 6.283), q = Math.sqrt(r()), px = x + Math.cos(a) * q * rx, pz = z + Math.sin(a) * q * rz; if (onTrail(px, pz, .3)) continue; const y = height(px, pz), H = R(.75, 1.15), w = R(0, 3.14);
    L.add([px, y + H * .45, pz], flat(w, H * 1.15), [0, H, 0], BL[2], [1, 1, 1], .5);
    if (r() < .62) { const s = R(.3, .42), v = r() < .03 ? 3 : r() * 3 | 0, ox = R(-.2, .2), oz = R(-.2, .2); for (const d of [0, 1.57]) F.add([px + ox, y + H * R(.92, 1.05), pz + oz], flat(w + d, s), [0, s, 0], [v * .25, 0, .25, 1], [1.1, 1.08, 1.12], -.5); } }
  L.build(); F.build();
}
export function sunflowerField(x, z, rx, rz, n, face) {
  const L = new Cards('blades', { maxDist: 90 }), F = new Cards('heads', { maxDist: 130 }), k = new Kit();
  for (let i = 0; i < n * DENS.v; i++) { const a = R(0, 6.283), q = Math.sqrt(r()), px = x + Math.cos(a) * q * rx, pz = z + Math.sin(a) * q * rz; if (onTrail(px, pz, .4) || px < 33.2) continue; const y = height(px, pz), H = R(1.3, 2.2), w = face + R(-.5, .5), c = Math.cos(w), s = Math.sin(w), S = R(.55, .85), b = R(-.1, .1);
    k.tube('irisleaf', [[px, y - .1, pz], [px + b, y + H * .6, pz + b], [px + s * .12, y + H, pz - c * .12]], [.035, .03, .025], { n: 4 });
    for (let j = 0; j < 3; j++) L.add([px, y + H * (.22 + j * .2), pz], flat(R(0, 3), .8), [0, .62, 0], BL[2], [.8, 1.05, .7], .4);
    F.add([px + s * .16, y + H, pz - c * .16], [c * S, 0, s * S], [s * -.25 * S, .97 * S, c * .25 * S], [r() < .5 ? 0 : .5, 0, .5, 1], [1.1, 1.08, 1], -.5); }
  L.build(); F.build(); k.build();
}
export function bush(x, z, rad, pal = 'bush', N = 160, core = [.16, .28, .16]) {
  const y = height(x, z); K.ball('plain', x, y + rad * .3, z, rad * .88, { sy: .8, c: core }); solidCircle(x, z, rad * .8);
  for (let i = 0; i < N * DENS.v; i++) { const a = R(0, 6.283), e = R(0, 1.5), n = [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)], q = rad * R(.9, 1.1), w = Math.sin(a * 3 + e * 4);
    stroke([x + n[0] * q, y + rad * .3 + n[1] * q * .8, z + n[2] * q], [-n[2] + n[0] * w, 1.1, n[0] + n[2] * w], n, R(.4, .7) * rad * .6, R(.15, .25) * rad * .45, shade(pick(PAL[pal]), .8 + .4 * n[1]), .5); }
}
// golden reflections on the Rhone: ribbons of strokes running from each far lamp towards the quay
export function reflections(lights, eye) {
  const C = new Cards('stroke', { relief: true, maxDist: 400 });
  for (const [lx, lz] of lights) for (let i = 0; i < 80; i++) { const t = Math.pow(i / 80, 1.3) * .9 + .02, x = lerp(lx, eye[0], t), z = lerp(lz, eye[1], t) + R(-.35, .35) * (1.2 - t), d = 1 - t; if (shore(x, z) > -3) continue;
    const c = pick(PAL.reflect); C.add([x, -.62, z], [0, 0, R(1.8, 3.6) * (.3 + d * 1.1)], [R(1.2, 2.4) * (.3 + d * 1.6), 0, 0], pick(STROKE), [c[0] * 1.6, c[1] * 1.5, c[2] * 1.1], -.9); }
  C.build();
}
// Crows with a body, fanned tail and fingered wings that beat, fold and glide; they bank as they turn. One draw call.
export function crows(x, z, n) {
  const P = [], S = [], I = [], add = (p, s = 0) => { P.push(...p); S.push(s); return S.length - 1; }, tri = (...t) => I.push(...t);
  const B = [[.47, 0, .004], [.38, .012, .02], [.33, .03, .045], [.26, .034, .052], [.18, .012, .062], [.04, 0, .088], [-.12, 0, .072], [-.26, .006, .034]], K = 7;          // beak to rump: z, height, radius
  B.forEach(([q, y, w], j) => { for (let i = 0; i < K; i++) { const a = i / K * 6.2832; add([Math.sin(a) * w, y + Math.cos(a) * w * .85, q]); if (j) { const o = (j - 1) * K, e = (i + 1) % K; tri(o + i, o + e, o + K + e, o + i, o + K + e, o + K + i); } } });
  for (let i = 0; i < 5; i++) { const a = (i - 2) * .17, o = add([Math.sin(a) * .02, .01, -.2]); add([Math.sin(a - .085) * .3, 0, -.2 - Math.cos(a) * .29]); add([Math.sin(a) * .33, .004, -.2 - Math.cos(a) * .33]); add([Math.sin(a + .085) * .3, 0, -.2 - Math.cos(a) * .29]); tri(o, o + 1, o + 2, o, o + 2, o + 3); }
  for (const s of [-1, 1]) { const o = S.length, N = 7, lead = t => .15 + .1 * Math.sin(Math.min(1, t * 2) * 1.57) - .26 * Math.max(0, t - .45), rear = t => -.13 - .05 * Math.sin(t * 9) - .02 * t;
    for (let i = 0; i <= N; i++) { const t = i / N * .68, l = lead(t), e = rear(t) - (i % 2 ? .025 : 0); add([t, .018 * (1 - t), l], s * (t + .001)); add([t, .03 * (1 - t), (l + e) / 2], s * (t + .001)); add([t, 0, e], s * (t + .001)); if (i) for (const c of [0, 1]) { const a = o + (i - 1) * 3 + c; tri(a, a + 1, a + 4, a, a + 4, a + 3); } }
    for (let i = 0; i < 6; i++) { const u = i / 5, z0 = lerp(lead(.68), rear(.68), u), a = lerp(.12, 1.2, u), L = lerp(.36, .24, u), x1 = .66 + Math.cos(a) * L, z1 = z0 - Math.sin(a) * L, q = add([.64, 0, z0 + .03], s * .64); add([.64, 0, z0 - .045], s * .64); add([x1, 0, z1 - .012], s * x1); add([lerp(.66, x1, .6), 0, lerp(z0, z1, .6) + .028], s * lerp(.66, x1, .6)); tri(q, q + 1, q + 2, q, q + 2, q + 3); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('wing', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I);
  const a = [], b = []; for (let i = 0; i < n; i++) { a.push(x + R(-24, 14), 3.4 + 9 * r() ** 1.6, z + R(-20, 20)); b.push(R(5, 16), R(0, 6.28), R(1.7, 2.9) * (r() < .5 ? -1 : 1), R(.72, 1.02)); }
  g.setAttribute('c', new THREE.InstancedBufferAttribute(new Float32Array(a), 3)); g.setAttribute('q', new THREE.InstancedBufferAttribute(new Float32Array(b), 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute float wing; attribute vec3 c; attribute vec4 q; uniform float time; varying vec3 vP; varying vec2 vL; varying float vF;
    vec3 at(float a){ return c+vec3(cos(a)*q.x,sin(a*2.+q.y)*.9+.5*sin(a*3.+q.x),sin(a)*q.x*(.62+.2*sin(q.y*3.))); }
    void main(){ float a=q.y+time*q.z/q.x, e=.04*sign(q.z); vec3 o=at(a), d=at(a+e)-o; float glide=smoothstep(.1,.6,sin(time*.55+q.y*7.)), T=time*(11.+3.*fract(q.y*3.7))+q.y*20., amp=mix(.72,.07,glide), t=abs(wing);
      vec3 p=position; vec2 bias=vec2(mix(.1,.22,glide),mix(-.05,.06,glide));
      if(t>0.){ float in1=bias.x+amp*sin(T), in2=bias.y+amp*1.25*sin(T-1.05), i=min(t,.38), u=max(t-.38,0.), fold=1.-.28*max(0.,cos(T))*(1.-glide); p.x=sign(wing)*(.04+cos(in1)*i+cos(in2)*u*fold); p.y+=.03+sin(in1)*i+sin(in2)*u; p.z-=u*(1.-fold)*.8; }
      p.y-=.05*amp*sin(T); vL=vec2(t,position.z); p*=q.w*1.12;
      vec3 f=normalize(d), s=normalize(cross(vec3(0.,1.,0.),f)), n=cross(f,s); float k=.42*sign(q.z)*(1.+.4*sin(time*.7+q.y*5.)); vec3 s2=s*cos(k)-n*sin(k), n2=n*cos(k)+s*sin(k);
      vec4 w=vec4(o+s2*p.x+n2*p.y+f*p.z,1.); vP=w.xyz; vec4 mv=viewMatrix*w; vF=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vP; varying vec2 vL; varying float vF; uniform vec3 fogCol; void main(){ vec3 n=normalize(cross(dFdx(vP),dFdy(vP))), v=normalize(cameraPosition-vP); if(dot(n,v)<0.) n=-n; float l=.5+.5*n.y, s=.5+.5*sin(vL.x*46.+vL.y*24.), near=1.-smoothstep(8.,30.,vF);
      vec3 c=mix(vec3(.010,.011,.022),vec3(.05,.075,.17),l*(.35+.65*s*near)); gl_FragColor=vec4(mix(c,fogCol,smoothstep(40.,190.,vF)*.45),1.);
      #include <colorspace_fragment>
    }` }));
  m.frustumCulled = false; scene.add(m); return m;
}
