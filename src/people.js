// People: bodies sculpted in rings, faces unwrapped from his own portraits (tools/build_faces.py), and a little life.
import { THREE, U, scene, tex, height, solidCircle, clamp, sstep, lerp, collide, RELIEF, OIL, Kit } from './core.js';
const PI = Math.PI, FC = 6, FR = 4;                                  // columns and rows of assets/tex/faces.jpg
// hair colour, beard (how far it stands off the chin) and how each sitter wore it
const FACE = [
  { hair: 'b9ad98', beard: .012 }, { hair: '15161f' }, { hair: '6a3f1c', beard: .014 }, { hair: '12151f' }, { hair: '14131a', beard: .01 }, { hair: '1e1a22' }, { hair: '231d20', beard: .006 }, { hair: '1c1a1c', beard: .008 }, { hair: '9a5a28', beard: .013 },
  { hair: '10141c', bun: 1 }, { hair: 'a8a59c', bun: 1 }, { hair: '3a332e', bun: 1 }, { hair: '241a1c', bun: 1 }, { hair: '3c2019', bun: 1 }, { hair: '6b4420', bun: 1 }, { hair: 'a85f22', bun: 1 }, { hair: '2c1c22', bun: 1 }, { hair: '16131a', bun: 1 },
  { hair: '4a3522' }, { hair: '9c4f1c', beard: .013 }, { hair: '1d1512' }, { hair: 'a8561c', beard: .014 }, { hair: '1c1311' }];      // Roulin, Vincent, three peasants
const lin = h => new THREE.Color('#' + h).toArray(), mul = (c, k) => c.map(v => v * k);

// ---------- mesh made of rings ----------
class Body {
  constructor(q) { this.q = q; this.p = []; this.n = []; this.u = []; this.c = []; this.b = []; this.i = []; }     // b = bone, face?
  // rows of points; closed round each row
  skin(rows, { c, bone = 0, uv, face = 0, us = 1, vs = 1, hole, closed = true }) {
    const W = rows[0].length, H = rows.length, o = this.p.length / 3, at = (j, i) => rows[clamp(j, 0, H - 1)][closed ? (i + W - 1) % (W - 1) : clamp(i, 0, W - 1)]; let len = 0;
    for (let j = 0; j < H; j++) { if (j) { const a = rows[j][0], b = rows[j - 1][0]; len += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || .01; }
      for (let i = 0; i < W; i++) { const P = rows[j][i], a = at(j, i - 1), b = at(j, i + 1), d = at(j - 1, i), e = at(j + 1, i), x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [e[0] - d[0], e[1] - d[1], e[2] - d[2]];
        let n = [y[1] * x[2] - y[2] * x[1], y[2] * x[0] - y[0] * x[2], y[0] * x[1] - y[1] * x[0]]; const l = Math.hypot(...n) || 1; this.n.push(n[0] / l, n[1] / l, n[2] / l);
        this.p.push(...P); if (uv) this.u.push(...uv(j, i)); else this.u.push(i / (W - 1) * us, len / vs); this.c.push(...(typeof c === 'function' ? c(j / (H - 1), i / (W - 1), P) : c)); this.b.push(bone, face); } }
    for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { if (hole?.(j, i)) continue; const a = o + j * W + i, b = a + W; this.i.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  // rings [y, rx, rz, cz] standing up
  tower(R, o) { const N = Math.max(8, Math.round((o.n ?? 20) * this.q)), rows = R.map(([y, rx, rz, cz = 0, cx = 0], j) => { const r = []; for (let i = 0; i <= N; i++) { const a = i / N * 2 * PI, f = o.fold ? 1 + o.fold(a, y) : 1; r.push([cx + Math.sin(a) * rx * f, y, cz + Math.cos(a) * rz * f]); } return r; }); this.skin(rows, { us: o.us ?? 2, vs: .45, ...o }); }
  // a limb along points with radii
  limb(P, R, o) { const N = Math.max(5, Math.round((o.n ?? 10) * this.q)), t = new THREE.Vector3(), a = new THREE.Vector3(), e = new THREE.Vector3(), V = P.map(p => new THREE.Vector3(...p)); a.set(1, 0, 0);
    const rows = V.map((p, j) => { t.copy(V[Math.min(j + 1, V.length - 1)]).sub(V[Math.max(j - 1, 0)]).normalize(); a.addScaledVector(t, -a.dot(t)).normalize(); e.crossVectors(a, t); const r = []; for (let i = 0; i <= N; i++) { const w = i / N * 2 * PI, k = R[j] * (o.fold ? 1 + o.fold(w, j) : 1), C = Math.sin(w) * k, S = Math.cos(w) * k * (o.flat ?? 1); r.push([p.x + a.x * C + e.x * S, p.y + a.y * C + e.y * S, p.z + a.z * C + e.z * S]); } return r; }); this.skin(rows, { us: 1, vs: .4, ...o }); }
  blob(x, y, z, rx, ry, rz, o) { const R = []; for (let i = 0; i <= 7; i++) { const a = -PI / 2 + i / 7 * PI; R.push([y + Math.sin(a) * ry, Math.max(.0005, Math.cos(a) * rx), Math.max(.0005, Math.cos(a) * rz), z, x]); } this.tower(R, { n: 11, us: 1, ...o }); }
  box(x, y, z, w, h, d, o) { const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2], f = (a, b, c, e) => this.skin([[a, b], [e, c]], { us: 1.4, closed: false, ...o });
    for (const v of Z) f([X[0], Y[0], v], [X[1], Y[0], v], [X[1], Y[1], v], [X[0], Y[1], v]); for (const v of X) f([v, Y[0], Z[0]], [v, Y[0], Z[1]], [v, Y[1], Z[1]], [v, Y[1], Z[0]]); for (const v of Y) f([X[0], v, Z[0]], [X[1], v, Z[0]], [X[1], v, Z[1]], [X[0], v, Z[1]]); }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3], ['aB', this.b, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .95, 0), 1.5); return g; }
}

// the head: keep in step with head() in tools/build_faces.py
function skull(th, y, { off = 0, beard = 0 } = {}) {
  const t = clamp((y - 1.635) / .125, -1, 1), p = Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.4)), w = p * (t < 0 ? 1 - .16 * t * t : 1), S = Math.sin(th), C = Math.cos(th); let x = .076 * w * S, z = .012 + .092 * p * C;
  if (C < 0) z = .012 + .1 * p * C; const g = (v, m, s) => Math.exp(-(((v - m) / s) ** 2));
  if (C > 0) { z += .022 * g(x, 0, .012) * (y > 1.607 ? g(y, 1.607, .03) : g(y, 1.607, .009)) - .007 * g(Math.abs(x), .031, .013) * g(y, 1.645, .01) + .004 * g(y, 1.667, .009) * g(x, 0, .045) + .005 * g(y, 1.572, .008) * g(x, 0, .022) + .006 * g(y, 1.527, .014) * g(x, 0, .025); if (beard) { const k = beard * sstep(1.585, 1.55, y) * sstep(.1, .5, C); z += k * 1.3; x += S * k * .6; } }
  return [x + S * off, y + off * t * .8, z + C * off];
}
function head(m, F, id, hat, skin) {
  if (hat === 'postes') greatBeard(m);
  const { hair, beard, bun } = F, hc = lin(hair), nu = Math.round(34 * m.q) + 1, nv = Math.round(30 * m.q), T = i => { const s = i / (nu - 1) * 2 - 1; return PI * Math.sign(s) * Math.abs(s) ** 1.35; }, Y = j => 1.635 - .1249 * Math.cos(j / nv * PI) * (1 - .06 * Math.sin(j / nv * PI) ** 2);
  const grid = (o, y = Y, n = nv) => { const R = []; for (let j = 0; j <= n; j++) { const r = []; for (let i = 0; i < nu; i++) r.push(skull(T(i), y(j), o)); R.push(r); } return R; };
  const fx = id % FC, fy = id / FC | 0;
  m.skin(grid({ beard }), { c: [1, 1, 1], bone: 5, face: 1, uv: (j, i) => [(fx + clamp(.5 + T(i) / 2.7, .012, .988)) / FC, 1 - (fy + 1 - clamp((Y(j) - 1.5) / .26, .012, .988)) / FR] });
  for (const s of [-1, 1]) m.blob(s * .078, 1.633, .004, .011, .03, .019, { c: skin, bone: 5 });
  // hair: a second skin with the face left open
  const line = th => { const a = Math.abs(th), jag = .004 * Math.sin(th * 21 + id) + .003 * Math.sin(th * 37); return jag + (a < 1.08 ? 1.714 - .012 * a : a < 1.4 ? lerp(1.7, 1.63, (a - 1.08) / .32) : lerp(1.61, bun ? 1.545 : 1.56, sstep(1.4, 2, a))); };
  const R = [], n = Math.round(16 * m.q); for (let j = 0; j <= n; j++) { const r = []; for (let i = 0; i < nu; i++) { const th = T(i), y = lerp(line(th), 1.7598, Math.sin(j / n * PI / 2)); r.push(skull(th, y, { off: j ? .011 + .004 * Math.sin(th * 13 + y * 60) : .001 })); } R.push(r); }
  m.skin(R, { c: (v, u) => mul(hc, .7 + .9 * Math.abs(Math.sin(u * 47 + v * 5 + 2 * Math.sin(u * 19))) ** 3), bone: 5, us: 5, vs: .3 });
  if (bun) { if (hat !== 'bonnet' && hat !== 'scarf') m.blob(0, 1.69, -.118, .046, .042, .036, { c: hc, bone: 5, us: 3 }); }
  if (hat === 'postes') postes(m); else if (hat === 'sunhat') brim(m, [.93, .7, .24], .205, 0, .07);
  if (Array.isArray(hat) && !bun || hat === 'kepi') {
    if (hat === 'kepi') { const c = [.72, .1, .06], k = [.07, .07, .11]; m.tower([[1.7, .09, .112, .004], [1.728, .09, .112, .004]], { c: k, bone: 5 }); m.tower([[1.728, .089, .111, .004], [1.79, .083, .1, -.002], [1.805, .078, .094, -.004], [1.8, .001, .001, -.004]], { c, bone: 5 }); visor(m, k); }
    else if (hat[0] < .3 && Math.abs(hat[0] * 97 + id) % 2 < 1) { m.tower([[1.695, .09, .112, .004], [1.726, .092, .114, .004], [1.765, .104, .124, -.004], [1.785, .09, .108, -.008], [1.79, .001, .001, -.01]], { c: hat, bone: 5 }); visor(m, mul(hat, .6)); }          // a workman's cap
    else brim(m, hat, .185);
  } else if (Array.isArray(hat)) brim(m, hat, .215, 1);
  if (hat === 'bonnet' || hat === 'scarf') { const c = hat === 'bonnet' ? [.95, .92, .82] : [.12, .15, .26], L = th => { const a = Math.abs(th); return a < 1 ? 1.722 : lerp(1.715, 1.53, sstep(1, 1.75, a)); }, Q = [], h = Math.round(12 * m.q);
    for (let j = 0; j <= h; j++) { const r = []; for (let i = 0; i < nu; i++) { const th = T(i), y = lerp(L(th), 1.7598, Math.sin(j / h * PI / 2)); r.push(skull(th, y, { off: .021 + .005 * Math.sin(th * 15) * (1 - j / h) + (Math.cos(th) < 0 ? .016 * Math.sin(j / h * PI) : 0) })); } Q.push(r); } m.skin(Q, { c: (v, u) => mul(c, .84 + .2 * Math.sin(u * 50) ** 2), bone: 5, us: 3 });
    if (hat === 'bonnet') for (const s of [-1, 1]) m.limb([[s * .088, 1.63, -.01], [s * .098, 1.56, -.012], [s * .09, 1.48, .0]], [.02, .03, .036], { c, bone: 5, flat: .35, n: 8 }); else m.limb([[-.05, 1.53, .06], [0, 1.505, .085], [.05, 1.53, .06]], [.014, .02, .014], { c, bone: 5, n: 7 }); }
}
function visor(m, c) { const R = []; for (let j = 0; j < 3; j++) { const r = []; for (let i = 0; i <= 8; i++) { const a = (i / 8 - .5) * 2.1, k = j / 2 * .062 * Math.cos(a * .85); r.push([Math.sin(a) * (.091 + k * .4), 1.706 - k * .35, .004 + Math.cos(a) * .113 + k]); } R.push(r); } m.skin(R, { c, bone: 5, closed: false }); }
function brim(m, c, w, lady, flop = .025) { const g = (a, y) => flop * Math.sin(a * 2 + 1), T = 1.7, d = (r, y) => [T + y, r, r * 1.12, .002]; m.tower([d(.088, -.001), d(w, lady ? -.018 : .008), d(w, lady ? -.012 : .014), d(.09, .012)], { c, bone: 5, us: 5, fold: g }); m.tower([[T + .008, .0905, .112, .002], [T + .036, .0895, .11, .002]], { c: mul(c, .32), bone: 5 }); m.tower([[T + .036, .089, .11, .002], [T + .075, .083, .102], [T + .092, .07, .088], [T + .088, .001, .001]], { c, bone: 5, us: 3 }); }

// Roulin's cap, with its braid and its lettering
const GOLD = [.95, .62, .1], GLYPH = { P: [[0, 0, 0, 1, 1, 1, 1, .5, 0, .5]], O: [[0, 0, 0, 1, 1, 1, 1, 0, 0, 0]], S: [[0, 0, 1, 0, 1, .5, 0, .5, 0, 1, 1, 1]], T: [[.5, 0, .5, 1], [0, 1, 1, 1]], E: [[1, 0, 0, 0, 0, 1, 1, 1], [0, .5, .8, .5]] };
function postes(m) {
  const N = [.045, .06, .15], at = (a, y, o = 0) => { const t = clamp((y - 1.7) / .055), r = lerp(.091, .1, t) + o; return [Math.sin(a) * r, y, .004 + Math.cos(a) * r * 1.235]; };
  m.tower([[1.694, .091, .1125, .004], [1.755, .1, .1235, .004], [1.772, .108, .131, .004], [1.788, .1, .121, .002], [1.796, .06, .07, 0], [1.797, .001, .001]], { c: N, bone: 5 }); visor(m, [.02, .022, .04]);
  for (const y of [1.704, 1.752]) m.limb(Array.from({ length: 25 }, (_, i) => at(i / 24 * 2 * PI, y, .001)), Array(25).fill(.0024), { c: GOLD, bone: 5, n: 5 });
  if (m.q > .7) 'POSTES'.split('').forEach((l, i) => { for (const g of GLYPH[l]) { const P = []; for (let j = 0; j < g.length; j += 2) P.push(at((i - 2.5) * .165 + (g[j] - .5) * .105, 1.7155 + g[j + 1] * .025, .0015)); m.limb(P, P.map(() => .0021), { c: GOLD, bone: 5, n: 5 }); } });
  for (const s of [-1, 1]) m.blob(...at(s * 1.25, 1.708, .003), .007, .007, .005, { c: GOLD, bone: 5, n: 7 });
}
// and his beard, forked like Socrates', as Vincent liked to say; it is hung from the head, so it turns with him
function greatBeard(m) {
  const n = Math.round(30 * m.q), h = Math.round(16 * m.q), R = []; const TONE = ['5a3d1c', '8a6428', 'b8924a', '4a3a22', '7d7048', '3a2a18'].map(lin);
  for (let j = 0; j <= h; j++) { const r = [], v = j / h; for (let i = 0; i <= n; i++) { const th = (i / n - .5) * 2.7, a = Math.abs(th), S = Math.sin(th), C = Math.cos(th), y0 = 1.556 + .058 * sstep(.25, 1.1, a), A = skull(th, y0, { off: .002 }), y1 = 1.405 - .06 * Math.exp(-(((a - .42) / .24) ** 2)) + .07 * sstep(.8, 1.35, a) + .012 * Math.sin(th * 17);
      const f = Math.sin(Math.min(1, v * 1.25) * PI / 2), t = 1 + .055 * Math.sin(th * 24 + v * 7) + .04 * Math.sin(th * 41 - v * 9), e = v > .99 ? .75 : 1, x = lerp(A[0], S * .122 * (1 - .3 * v) + Math.sign(th) * .018 * v * sstep(.1, .4, a), f) * t * e, z = lerp(A[2], .035 + C * .125 * (1 - .12 * v), f) * t * e; r.push([x, lerp(y0, y1, v), z]); } R.push(r); }
  m.skin(R, { closed: false, bone: 5.4, us: 3, vs: .25, c: (v, u) => mul(TONE[(Math.abs(Math.sin(u * 91 + Math.sin(v * 5) * 1.2)) * 5.99) | 0], .75 + .5 * Math.abs(Math.sin(u * 63))) });
  for (const s of [-1, 1]) m.limb([[s * .003, 1.59, .121], [s * .026, 1.585, .118], [s * .05, 1.566, .1], [s * .062, 1.54, .088]], [.007, .011, .01, .003], { c: lin('9a7433'), bone: 5.4, n: 7, fold: (w, j) => .1 * Math.sin(w * 5 + j) });
}

// ---------- one person ----------
const LEAN = .4, FINGERS = [[-.026, .066], [-.009, .075], [.009, .072], [.025, .06]];
function build(q, o) {
  const m = new Body(q), { coat = [.16, .2, .4], legs = [.12, .13, .25], skirt, hat, sit, slump = 0, face, seed, apron, fichu, basket } = o, F = FACE[face], fem = !!skirt, skin = o.skin, dy = sit ? -.36 : 0, W = [.94, .92, .84], pose = o.pose ?? (slump ? 'table' : sit ? 'lap' : 'down');
  const bend = p => { let [x, y, z] = p; if (slump && y > .92) { const a = LEAN * slump * sstep(.9, 1.4, y), c = Math.cos(a), s = Math.sin(a), h = y - .92; y = .92 + h * c - z * s; z = z * c + h * s; if (p[1] > 1.46) { const b = .26, k = Math.cos(b), S = Math.sin(b), Y = y - o.neck[1] , Z = z - o.neck[2]; y = o.neck[1] + Y * k - Z * S; z = o.neck[2] + Y * S + Z * k; } } return [x, y + dy, z]; };
  if (!o.neck) { const a = LEAN * slump, h = .56; o.neck = [0, .92 + h * Math.cos(a), h * Math.sin(a)]; }
  const start = () => m.p.length, warp = s => { for (let i = s; i < m.p.length; i += 3) { const P = bend([m.p[i], m.p[i + 1], m.p[i + 2]]); m.p[i] = P[0]; m.p[i + 1] = P[1]; m.p[i + 2] = P[2]; if (slump && m.p[i + 1] - dy > .95) { const a = LEAN, y = m.n[i + 1], z = m.n[i + 2]; m.n[i + 1] = y * Math.cos(a) - z * Math.sin(a); m.n[i + 2] = z * Math.cos(a) + y * Math.sin(a); } } };
  const s0 = start(), wr = (a, y) => .022 * Math.sin(a * 3 + y * 34 + seed) * Math.sin(y * 21 + a * 2) + .012 * Math.sin(a * 7 + y * 16);     // creases
  const T = fem ? [[.99, .142, .112, 0], [1.03, .128, .1, 0], [1.1, .134, .106, .004], [1.19, .152, .124, .012], [1.27, .163, .134, .016], [1.34, .166, .118, .006], [1.4, .158, .096, -.004], [1.44, .115, .076, -.008], [1.468, .062, .06, -.006]]
    : [[.77, .216, .172, .006], [.83, .207, .16, .006], [.89, .192, .143, .004], [.96, .172, .124, .002], [1.05, .163, .116, .006], [1.15, .172, .122, .012], [1.25, .188, .128, .012], [1.33, .192, .122, .004], [1.385, .178, .104, -.002], [1.425, .138, .084, -.008], [1.45, .098, .072, -.008], [1.47, .072, .066, -.006]];
  if (o.stout) for (const t of T) { t[1] *= 1.05; t[2] *= o.stout; t[3] += .012; }
  m.tower(T, { c: coat, n: 26, fold: wr });
  const surf = (x, y, off) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < y) i++; const a = T[i], b = T[i + 1], k = clamp((y - a[0]) / (b[0] - a[0])), g = j => lerp(a[j], b[j], k), rx = g(1), an = Math.asin(clamp(x / rx, -1, 1)), f = 1 + wr(an, y); return [x, y, g(3) + Math.cos(an) * g(2) * f + off]; };
  const patch = (y0, y1, L, R, off, c) => { const rows = []; for (let j = 0; j <= 6; j++) { const y = lerp(y0, y1, j / 6), r = [], a = L(j / 6), b = R(j / 6); for (let i = 0; i <= 5; i++) r.push(surf(lerp(a, b, i / 5), y, off)); rows.push(r); } m.skin(rows, { c, closed: false }); };
  m.limb([[0, 1.44, -.008], [0, 1.49, -.002], [0, 1.56, .006]], [.057, .05, .052], { c: skin, n: 14 });                   // neck
  if (!fem) {
    const kind = o.dress ?? [0, 1, 2, 2, 1][seed * 7 % 5 | 0], tie = o.tie ?? [[.5, .1, .08], [.12, .2, .45], [.75, .55, .16], [.25, .4, .25]][seed * 11 & 3], lap = (y0, w, b = .003) => { for (const s of [-1, 1]) patch(y0, 1.452, t => s * (b + (w + .011 - b) * t), t => s * (b + .023 + (w + .025 - b) * Math.sin(t * PI * .62)), .011, mul(coat, .74)); }, but = (ys, x, off) => { for (const y of ys) { const P = surf(x, y, off); m.blob(...P, .008, .008, .005, { c: mul(coat, .35), n: 7 }); } };
    if (kind === 'postman') { lap(1.22, .05, .012); patch(.8, 1.24, t => .062, t => .07, .006, mul(coat, .35)); for (const y of [.86, .97, 1.08, 1.19]) for (const s of [-1, 1]) { const P = surf(s * (.052 + (y - .86) * .06), y, .006); m.blob(...P, .0125, .0125, .008, { c: GOLD, n: 9 }); } }
    else if (kind === 0) { patch(1.27, 1.462, t => -.036 * t, t => .036 * t, .005, W); lap(1.25, .03); patch(.8, 1.27, () => 0, () => .008, .006, mul(coat, .4)); but([.92, 1.02, 1.12, 1.22], .026, .004); m.limb([[0, 1.45, .066], [0, 1.4, .098], [0, 1.31, .13]], [.012, .016, .02], { c: tie, flat: .4, n: 7 }); }
    else if (kind === 1) { const vest = [[.42, .3, .16], [.2, .22, .2], [.5, .46, .36]][seed * 3 % 3 | 0]; patch(.82, 1.3, t => -.075 + .02 * t, t => .075 - .02 * t, .006, vest); patch(1.27, 1.462, t => -.045 * (.3 + .7 * t), t => .045 * (.3 + .7 * t), .0075, W); lap(1.0, .042, .042); for (const s of [-1, 1]) patch(.8, 1.02, t => s * (.066 - .024 * t), t => s * (.08 - .016 * t), .011, mul(coat, .8)); but([.9, .98, 1.06, 1.14, 1.22], .0, .008); }
    else { patch(1.2, 1.455, () => -.004, () => .006, .006, mul(coat, .4)); but([1.24, 1.32, 1.4], .016, .004); patch(1.14, 1.24, () => -.13, () => -.055, .006, mul(coat, .82)); if (o.gear !== 'painter') m.tower([[.985, .176, .127, .003], [1.02, .172, .124, .004]], { c: [.2, .12, .08] }); }
    if (kind === 2) { m.tower([[1.44, .085, .083, .004], [1.462, .084, .086, .006], [1.485, .066, .07, .002]], { c: tie, fold: a => .06 * Math.sin(a * 5) }); m.blob(.01, 1.448, .088, .02, .016, .013, { c: tie }); for (const s of [-1, 1]) m.limb([[.01, 1.445, .092], [.01 + s * .022, 1.405, .108], [.01 + s * .03, 1.36, .118]], [.01, .017, .007], { c: tie, flat: .45, n: 7 }); }
    else m.tower([[1.448, .069, .069, -.004], [1.492, .06, .062, .002]], { c: W });
  } else { patch(1.02, 1.44, () => -.002, () => .002, .006, mul(coat, .45)); m.tower([[1.445, .068, .068, -.006], [1.482, .057, .06, 0]], { c: W }); m.tower([[.985, .146, .116, 0], [1.022, .134, .106, 0]], { c: mul(skirt, .5) });
    if (fichu) { for (const s of [-1, 1]) patch(1.12, 1.45, t => s * .004, t => s * (.03 + .075 * Math.sin(t * PI * .7)), .012, [.9, .96, .9]); } else if (seed % 1 > .45) { const c = mul(skirt, 1.25); for (const s of [-1, 1]) patch(1.13, 1.45, t => s * .002, t => s * (.012 + .125 * Math.sin(t * PI * .62)), .013, c); } }
  // arms
  const tgt = { down: [[.262, 1.14, -.02], [.252, .885, .075]], hip: [[.345, 1.17, -.06], [.205, .99, .07]], table: [[.27, 1.12, .16], [.1, 1.19, .37]], lap: [[.255, 1.13, .04], [.1, .985, .3]], tray: [[.262, 1.13, .02], [.2, 1.12, .3]], arms: [[.31, 1.13, -.03], [.298, 1.075, .2]], reins: [[.255, 1.13, .06], [.08, 1.1, .34]], reach: [[.28, 1.52, .16], [.2, 1.8, .24]], sow: [[.262, 1.14, -.01], [.252, .9, .03]] };
  const mow = { '-1': [[.3, 1.13, .1], [.1, .985, .34]], 1: [[.35, 1.2, .05], [.25, 1.25, .25]] };
  for (const s of [-1, 1]) { let P = pose === 'mow' ? mow[s] : pose === 'sow' && s > 0 ? [[.285, 1.15, -.02], [.17, 1.08, .24]] : tgt[pose] ?? tgt.down; if (pose === 'hip' && s > 0 || pose === 'tray' && s < 0 || pose === 'reach' && s < 0 && seed % 1 > .5) P = tgt.down; if (pose === 'armR' && s < 0 || pose === 'armL' && s > 0) P = [[.26, 1.13, .02], [.12, 1.1, .22]]; if (basket && s > 0) P = [[.275, 1.14, -.01], [.2, 1.1, .2]];
    const [e, h] = P.map(p => [p[0] * s * (fem ? .92 : 1), p[1], p[2]]), sh = [s * (fem ? .136 : .163), 1.368, -.004], bn = s < 0 ? 3 : 4, mid = (a, b, k, o = 0) => a.map((v, i) => lerp(v, b[i], k) + (i === 2 ? o : 0)), sl = fem ? .9 : 1, puff = fem ? 1.22 : 1.04;
    m.limb([[s * .1, 1.388, -.004], sh, mid(sh, e, .22), mid(sh, e, .6), e, mid(e, h, .35), mid(e, h, .75), mid(e, h, .97), h], [.034, .06 * sl * puff, .063 * sl * puff, .056 * sl, .053 * sl, .051 * sl, .043 * sl, .042 * sl, .03], { c: (v) => mul(o.sleeve ?? coat, .95 - .12 * Math.abs(v - .5)), bone: bn, n: 14, fold: (w, j) => .05 * Math.sin(w * 2 + j * 2.1 + seed) });
    if (!fem) m.limb([mid(e, h, .95), mid(e, h, 1.03)], [.0405, .037], { c: W, bone: bn, n: 12 });
    if (o.dress === 'postman') { for (const v of [.7, .88]) m.limb([mid(e, h, v), mid(e, h, v + .035)], [.0475, .0465], { c: GOLD, bone: bn, n: 12 }); const c = mid(e, h, .79); for (let i = 0; i < 3; i++) { const a = i * 1.3 - 1.3; m.limb([0, 1, 2, 3, 4, 5, 6].map(j => { const b = j / 6 * 2 * PI; return [c[0] + Math.sin(a) * .049 + Math.cos(b) * .012, c[1] + Math.cos(a) * .049, c[2] + Math.sin(b) * .014]; }), Array(7).fill(.0022), { c: GOLD, bone: bn, n: 4 }); } }
    // hand: palm, fingers and thumb
    const d = new THREE.Vector3(h[0] - e[0], h[1] - e[1], h[2] - e[2]).normalize(); if (pose === 'mow') d.set(-.7, -.6, .3).normalize(); if (pose === 'table' || pose === 'lap' || pose === 'arms') d.y *= .3, d.normalize(); const side = new THREE.Vector3(pose === 'down' || pose === 'reach' ? 0 : 1, 0, pose === 'down' || pose === 'reach' ? 1 : 0); side.addScaledVector(d, -side.dot(d)).normalize(); const nr = new THREE.Vector3().crossVectors(d, side), G = (a, b, c = 0) => [h[0] + d.x * a + side.x * b + nr.x * c, h[1] + d.y * a + side.y * b + nr.y * c, h[2] + d.z * a + side.z * b + nr.z * c], cv = s * .014;
    m.limb([G(-.03, 0), G(0, 0), G(.035, 0), G(.075, 0), G(.092, 0)], [.022, .026, .037, .038, .026], { c: skin, bone: bn, n: 10, flat: .48 }); if (q > .7) { for (const [b, l] of FINGERS) m.limb([G(.08, b), G(.08 + l * .5, b * 1.08, cv * .5), G(.08 + l, b * .95, cv * 1.8)], [.0098, .0092, .006], { c: mul(skin, .97), bone: bn, n: 6 }); m.limb([G(.02, .026), G(.055, .05, cv * .4), G(.092, .052, cv)], [.013, .0115, .007], { c: skin, bone: bn, n: 6 }); } }
  const s1 = start(); head(m, F, face, hat, skin); warp(s0); void s1;
  // below the waist
  if (fem && !sit) { const N = 11 + (seed * 5 | 0) % 4, pl = (a, y) => sstep(1.02, .4, y) * (.055 * Math.sin(a * N + seed) + .03 * Math.sin(a * 5 + 2)); m.tower([[.035, .3, .31, -.03], [.05, .305, .315, -.03], [.2, .285, .29, -.026], [.4, .255, .255, -.022], [.62, .22, .215, -.016], [.8, .192, .178, -.012], [.92, .165, .142, -.006], [1, .137, .11, 0]], { c: v => mul(skirt, .78 + .26 * v), n: 40, fold: pl, bone: 6, us: 5 });
    if (apron) null; for (const s of [-1, 1]) m.limb([[s * .08, .035, .16], [s * .085, .035, .27], [s * .085, .028, .33]], [.035, .034, .012], { c: [.08, .06, .06], bone: 6, n: 7 }); }
  else if (fem) { m.tower([[.6, .19, .16, .02], [.66, .175, .14, 0], [.72 - .06, .142, .112]], { c: skirt, fold: wr }); m.limb([[0, .56, -.08], [0, .56, .1], [0, .55, .36], [0, .47, .5], [0, .25, .52], [0, .04, .54]], [.15, .19, .21, .22, .235, .25], { c: skirt, n: 26, flat: .72, fold: w => .05 * Math.sin(w * 9) }); }
  else for (const s of [-1, 1]) { const b = s < 0 ? 1 : 2, X = s * .092, lc = v => mul(legs, .82 + .22 * v), cr = (w, j) => .035 * Math.sin(w * 3 + j * 1.7 + s);
    const P = sit ? [[X, .53, -.06], [X, .53, .08], [X * 1.15, .525, .28], [X * 1.25, .51, .4], [X * 1.25, .44, .46], [X * 1.2, .28, .45], [X * 1.2, .08, .44]] : [[X * .75, .95, 0], [X, .86, 0], [X * 1.03, .7, .006], [X * 1.05, .5, .014], [X * 1.05, .44, .01], [X * 1.05, .28, -.004], [X * 1.05, .075, -.012]];
    m.limb(P, sit ? [.1, .102, .088, .076, .07, .064, .066] : [.1, .103, .09, .072, .069, .066, .069], { c: lc, bone: b, n: 14, fold: cr }); const fz = sit ? .43 : -.03, fx = P.at(-1)[0];
    m.skin([[-.055, .03, .04], [-.05, .04, .085], [0, .045, .1], [.06, .046, .07], [.12, .048, .05], [.17, .04, .04], [.2, .012, .02]].map(([z, w, h]) => { const r = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * 2 * PI; r.push([fx + s * z * .12 + Math.sin(a) * w, Math.max(.002, h / 2 + Math.cos(a) * h * .55), fz + z]); } return r; }), { c: o.shoes ?? [.1, .065, .055], bone: b, us: 1 }); }
  if (o.gear === 'scythe') for (let i = 0; i < m.p.length / 3; i++) { const b = m.b[i * 2]; if (b === 1 || b === 2) { const s = b === 1 ? -1 : 1, k = clamp((.9 - m.p[i * 3 + 1]) / .9); m.p[i * 3] += s * .13 * k; m.p[i * 3 + 2] += s * .16 * k; } }   // feet planted wide
  if (apron && !fem) { const R = []; for (let j = 0; j <= 8; j++) { const r = [], y = lerp(.42, 1.02, j / 8); for (let i = 0; i <= 8; i++) { const a = (i / 8 - .5) * 2.3; r.push([Math.sin(a) * .2, y, Math.cos(a) * .145 + .012 + .01 * Math.sin(a * 9)]); } R.push(r); } m.skin(R, { c: [1.05, 1.03, .95], closed: false }); }
  if (o.gear === 'painter') { // everything he carries to work on the road to Tarascon
    for (const s of [-1, 1]) patch(1.08, 1.44, t => s * (.105 - .02 * t), t => s * (.135 - .02 * t), .012, [.85, .66, .2]);
    m.box(0, 1.08, -.215, .4, .36, .12, { c: [.5, .15, .07] }); m.box(.02, 1.16, -.295, .34, .3, .03, { c: [.72, .3, .12] }); m.box(-.03, 1.13, -.325, .4, .34, .022, { c: [.9, .82, .6] });
    for (const [a, b, y] of [[-.34, .32, 1.47], [-.3, .38, 1.45]]) m.limb([[a, y, -.2], [b, y - .05, -.23]], [.014, .014], { c: [.62, .2, .1], n: 6 });
    m.box(.252, .86, .0, .03, .34, .46, { c: [.95, .8, .3] });
    m.box(-.262, .6, .1, .1, .15, .32, { c: [.6, .1, .05], bone: 3 }); m.limb([[-.262, .75, .02], [-.262, .79, .05], [-.262, .79, .14], [-.262, .75, .17]], [.008, .008, .008, .008], { c: [.25, .1, .06], bone: 3, n: 5 });
    m.limb([[.245, .86, .06], [.262, .77, .11], [.3, .04, .42]], [.012, .012, .009], { c: [.6, .24, .1], bone: 4, n: 6 }); }
  if (o.gear === 'sower') { // the seed bag slung from his shoulder, a wrinkled brown thing, and the seed itself
    const c = [.42, .23, .13], cr = (a, y) => .07 * Math.sin(a * 5 + y * 30) + .05 * Math.sin(a * 9 - y * 50);
    m.tower([[.7, .02, .02, .13, .2], [.71, .1, .075, .13, .2], [.78, .145, .105, .135, .19], [.9, .14, .105, .15, .175], [1.0, .115, .09, .165, .16], [1.05, .13, .1, .17, .16], [1.04, .1, .075, .17, .16], [.98, .001, .001, .17, .16]], { c: v => mul(c, .8 + .4 * v), fold: cr, n: 18, bone: 0 });
    for (const [z, k] of [[1, 1], [-1, .8]]) { const P = []; for (let i = 0; i <= 7; i++) { const t = i / 7, y = lerp(1.03, 1.47, t), x = lerp(.17, .085, t * t); P.push(z > 0 ? surf(x, Math.min(y, 1.44), .014 + .03 * (1 - t)) : [x + .02 * (1 - t), y, lerp(.07, -.02, t) - .105 * Math.sin(t * PI * .8) - .02]); } P[7] = [.088, 1.468, .01]; m.limb(P, P.map((_, i) => .036 - .001 * i), { c: mul(c, k), flat: .32, n: 8, fold: (w, j) => .1 * Math.sin(w * 3 + j) }); }
    for (let i = 0; i < 26; i++) m.blob(0, 0, 0, .009, .013, .009, { c: [[.95, .6, .12], [.8, .42, .08], [1, .74, .3]][i % 3], bone: 8 + i / 26, n: 5 }); }
  if (o.gear === 'scythe') { // held as he leans into it: the pole past his shoulder, the blade flat to the ground
    const L = bend([.215, 1.235, .3]), Q = bend([-.06, .94, .37]), g = [0, 1, 2].map(i => Q[i] - L[i]), t = (.07 - Q[1]) / g[1], at = k => L.map((v, i) => v + g[i] * k), H = at(1 + t);
    m.limb([at(-.62), at(-.2), at(.5), at(1.3), at(1 + t * .8), H], [.015, .017, .018, .019, .019, .021], { c: [.5, .5, .14], bone: 7, n: 8 });
    const R = []; for (let i = 0; i <= 10; i++) { const u = i / 10, w = .085 * (1 - u ** 3) + .004, x = H[0] + .86 * u, z = H[2] + .3 * Math.sin(u * 1.9) ; R.push([[x - .02, H[1] + .012, z + w * .6], [x, H[1], z], [x + .01, H[1] - .012, z - w * .6]]); }
    m.skin(R, { closed: false, bone: 7, c: (v, u) => u < .3 ? [.25, .3, .36] : [.75, .83, .9] }); }
  if (basket) { const x = .21, y = .82, z = .2, c = [.62, .42, .18]; m.tower([[y, .09, .12, z, x], [y + .1, .12, .16, z, x], [y + .1, .108, .148, z, x], [y + .06, .001, .001, z, x]], { c, bone: 0, us: 6 }); m.limb([0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 6 * PI; return [x, y + .1 + Math.sin(a) * .2, z + Math.cos(a) * .14]; }), Array(7).fill(.009), { c, bone: 0, n: 5 }); for (let i = 0; i < 9; i++) m.blob(x + Math.sin(i * 2.4) * .06, y + .1, z + Math.cos(i * 2.4) * .085, .03, .028, .03, { c: [[.8, .2, .08], [.9, .6, .14], [.4, .52, .2]][i % 3], n: 7 }); }
  return m.geometry();
}

// ---------- paint: brushed cloth, a painted face, soft form, and his dark contour ----------
const shared = { cloth: { value: tex('cloth') }, faces: { value: tex('faces') }, ...U };
const VERT = `attribute vec2 aB; attribute vec3 color; uniform float time,uGait,uPh,uSit,uTurn,uNod,uAct; uniform vec3 uNeck; varying vec2 vUv; varying vec3 vC,vN,vV; varying float vT,vF,vY;
  void rx(inout vec3 p,inout vec3 n,vec3 o,float a){ float c=cos(a),s=sin(a); p-=o; p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c); p+=o; n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c); }
  void ry(inout vec3 p,inout vec3 n,vec3 o,float a){ float c=cos(a),s=sin(a); p-=o; p.xz=vec2(p.x*c+p.z*s,-p.x*s+p.z*c); p+=o; n.xz=vec2(n.x*c+n.z*s,-n.x*s+n.z*c); }
  // the sower's arm: out of the bag, up, and round in a wide sweep
  void sow(inout vec3 p,inout vec3 n,float a,float k){ vec3 o=vec3(-.16,1.37,0.); float s=.5+.5*sin(a); rx(p,n,o,-(.95+.3*cos(a))*k); ry(p,n,o,mix(-.75,1.35,s)*k); }
  void main(){ vec3 p=position,n=normal; float b=aB.x, ph=uPh; vUv=uv; vC=color; vT=aB.y; vY=p.y;
    if(b>.5&&b<2.5&&uGait>.001){ float s=ph+(b>1.5?3.14159:0.); rx(p,n,vec3(0.,.5,.01),uGait*(.12+.95*max(0.,sin(s-1.9)))*smoothstep(.56,.42,p.y)); rx(p,n,vec3(0.,.9,0.),-uGait*.46*sin(s)*smoothstep(.98,.8,p.y)); }
    if(b>2.5&&b<4.5){ float s=ph+(b<3.5?3.14159:0.); if(uAct>.5&&uAct<1.5){ if(b<3.5) sow(p,n,ph,uGait*smoothstep(1.43,1.27,p.y)); } else if(uSit<.5&&uAct<.5) rx(p,n,vec3(0.,1.39,0.),(-.42*uGait*sin(s)+.012*sin(time*1.1+uNeck.x+uPh))*smoothstep(1.42,1.3,p.y)); }
    if(b>7.9){ float i=(b-8.)*26., q=fract(sin(i*12.99)*43758.5), a=-.9+q*1.5, t=mod(ph-a,6.2832)/4.6; vec3 h=vec3(-.25,.8,.05),d=vec3(0.,0.,1.); sow(h,d,a,1.); vec3 v=vec3((h.x+.16)*3.,.7+q,h.z*2.6)+.9*(fract(vec3(q*7.,q*13.,q*29.))-.5); h+=v*t; h.y-=4.9*t*t; p=p*step(.05,h.y)*smoothstep(.5,.8,uGait)+h; }
    if(b>5.5&&b<6.5&&uGait>.001){ float k=1.-smoothstep(.1,.95,p.y); p.z+=k*uGait*(.07*sin(ph*2.)+.09*sin(ph)*sin(p.x*9.)); p.x+=k*uGait*.035*sin(ph); }
    if(b>4.5&&b<5.5){ float c=cos(uTurn),s=sin(uTurn),k=b>5.2?1.:smoothstep(uNeck.y-.02,uNeck.y+.05,p.y); vec3 q=p-uNeck; q=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c); p=mix(p,uNeck+q,k); n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c); rx(p,n,uNeck,uNod); }
    float up=smoothstep(.5,1.4,p.y+uSit*.36), br=sin(time*1.5+uNeck.x+uPh*(1.-uGait)); if(b<4.5&&b>-.5) p.xz*=1.+.011*br*exp(-pow((p.y+uSit*.36-1.24)/.16,2.)); p.y+=up*(.0035*br)+uGait*.022*abs(cos(ph)); p.x+=up*(1.-uGait)*.008*sin(time*.6+uPh*3.);
    if(uAct>1.5){ float a=sin(time*1.55+.5*sin(time*1.55)); ry(p,n,vec3(0.,0.,.02),(.12+.5*a)*(b>6.5?1.:smoothstep(.78,1.2,p.y))); }
    vec4 w=modelMatrix*vec4(p,1.); vN=mat3(modelMatrix)*n; vV=cameraPosition-w.xyz; vec4 mv=viewMatrix*w; vF=-mv.z; gl_Position=projectionMatrix*mv; }`;
const FRAG = `uniform sampler2D cloth,faces; uniform vec3 fogCol; uniform float fogNear,fogFar; varying vec2 vUv; varying vec3 vC,vN,vV; varying float vT,vF,vY; ${RELIEF}${OIL}
  void main(){ vec3 N=normalize(vN),V=normalize(vV); if(!gl_FrontFacing&&dot(N,V)<0.) N=-N; vec3 c; float far=length(vV);
    if(vT>.5) c=texture2D(faces,vUv).rgb; else { float t=texture2D(cloth,vUv).r; c=vC*(.36+1.05*t)*(far<14.?ridge(cloth,vUv,1.2*(1.-smoothstep(5.,14.,far))):1.); }
    float l=dot(N,normalize(vec3(-.45,.75,.5)))*.5+.5; vec3 cool=vec3(.62,.68,.95), warm=vec3(1.13,1.08,.98); c*=mix(cool,warm,smoothstep(.18,.86,l))*(vT>.5?mix(.95,1.,l):1.);
    float rim=abs(dot(N,V)); c=mix(c*.3+vec3(.006,.01,.03),c,smoothstep(.1,.3,rim+(1.-smoothstep(6.,30.,far))*.0+smoothstep(8.,40.,far)*.2));
    c=oil(c,N,cameraPosition-vV,vec2(vT>.5?.5:.75,0.),(1.-smoothstep(8.,24.,far))*.7);
    gl_FragColor=vec4(mix(c,fogCol,smoothstep(fogNear,fogFar,vF)*.92),1.);
    #include <colorspace_fragment>
  }`;
let proto; const cast = [], geos = new Map(), SK = ['cd6b40', 'efa84e', 'd7cd5f', 'e5bc76', 'ebd465', 'd49d7d', 'e3a35d', 'de986e', 'c3985b', 'c8b46c', 'cda155', 'eca676', 'dc9e7d', 'f0885c', 'b88953', 'bda956', 'bc9c81', 'd2af7e', 'd9a152', 'e99c54', 'c07852', 'cda164', 'c47f60'];

export function person(k, x, z, ry, o = {}) {
  proto ??= new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: FRAG });
  const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; o = { ...o, seed: h * 10 }; o.face ??= o.skirt ? 9 + (h * 9 | 0) : h * 9 | 0; o.skin = lin(SK[o.face]).map((v, i) => lerp(v, [.62, .36, .2][i], .3));
  const u = { ...shared, uGait: { value: 0 }, uPh: { value: h * 6.28 }, uSit: { value: o.sit ? 1 : 0 }, uTurn: { value: 0 }, uNod: { value: 0 }, uAct: { value: { sower: 1, scythe: 2 }[o.gear] ?? 0 }, uNeck: { value: new THREE.Vector3() } }, m = new THREE.Mesh(new THREE.BufferGeometry(), proto.clone()); m.material.uniforms = u;
  const fine = build(1, o), rough = build(.32, o); u.uNeck.value.set(0, o.neck[1] - (o.sit ? .36 : 0), o.neck[2]); m.geometry = rough; const s = o.scale ?? (o.skirt ? .945 : 1) * (.97 + .06 * h);
  m.scale.setScalar(o.sit ? 1 : s); m.rotation.y = ry; m.position.set(x, o.y ?? height(x, z), z); if (o.sit && o.y !== undefined) m.position.y -= .06; scene.add(m); const p = { m, u, o, fine, rough, ry, x, z, h, turn: 0, nod: 0 }; cast.push(p); if (!o.sit && !o.path) solidCircle(x, z, .3); return p;
}
// someone strolling up and down a path; they stop when you stand in their way
export function walker(path, o, at = 0) { const L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); const p = person(null, ...path[0], 0, { ...o, path: 1 }); Object.assign(p, { path, L, s: at * L.at(-1), dir: 1, v: 0, yaw: null }); return p; }
// a long blue shadow, always pointing away from the same sun
const up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3();
function lay(g, x, z) { const h = height(x, z), dx = height(x - .8, z) - height(x + .8, z), dz = height(x, z - .8) - height(x, z + .8); nrm.set(dx, 1.6, dz).normalize(); g.quaternion.setFromUnitVectors(up, nrm); g.position.set(x, h + .035, z); }
export function shadow(p) {
  const g = new THREE.Group(), k = new Kit(), D = [-.78, .62], E = [.62, .78], C = [[.09, .16, .36], [.13, .22, .46], [.07, .12, .3]]; let n = 0; k.warp = 0;
  const dab = (t, o, L, W, a = 0) => { const y = n++ * .0004, c = Math.cos(a), s = Math.sin(a), d = [D[0] * c + E[0] * s, D[1] * c + E[1] * s], e = [-d[1], d[0]], x = D[0] * t + E[0] * o, z = D[1] * t + E[1] * o, q = (u, v) => [x + d[0] * u * L / 2 + e[0] * v * W / 2, y, z + d[1] * u * L / 2 + e[1] * v * W / 2]; k.quad('cloth', q(-1, -1), q(1, -.7), q(1, .7), q(-1, 1), [0, 0, L, W * 2], C[n % 3]); };
  for (let i = 0; i < 26; i++) { const t = i / 25, w = t < .42 ? .1 : t < .8 ? .25 : .12, T = t * 2.5 + .1; for (const o of t < .42 ? [-.1 - .1 * (1 - t), .1 + .06 * (1 - t)] : [-w * .55, 0, w * .55]) dab(T, o + .02 * Math.sin(i * 7), .34, t < .42 ? .13 : .17, .14 * Math.sin(i * 5)); }
  dab(2.24, 0, .16, .62); dab(1.6, .3, .5, .14, .3); k.build(g); scene.add(g); p.shadow = g; return p;
}
export { cast };
const wrap = a => a - 2 * PI * Math.round(a / 2 / PI);
export function crowd(dt, cam, pos, playing) {
  const t = U.time.value;
  for (const p of cast) { const { m, u } = p;
    if (p.path) { const near = playing && Math.hypot(pos.x - m.position.x, pos.z - m.position.z) < 1.9, ahead = near && Math.cos(Math.atan2(pos.x - m.position.x, pos.z - m.position.z) - (p.yaw ?? 0)) > -.2, V = ahead ? 0 : .92 + .25 * p.h; p.v += (V - p.v) * (1 - Math.exp(-dt * 5)); p.s += p.v * p.dir * dt; const end = p.L.at(-1); if (p.s > end) { p.s = end; p.dir = -1; } if (p.s < 0) { p.s = 0; p.dir = 1; }
      let i = 1; while (i < p.L.length - 1 && p.L[i] < p.s) i++; const k = (p.s - p.L[i - 1]) / (p.L[i] - p.L[i - 1]), [a, b] = [p.path[i - 1], p.path[i]], x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k), Y = Math.atan2((b[0] - a[0]) * p.dir, (b[1] - a[1]) * p.dir); p.yaw ??= Y; p.yaw += wrap(Y - p.yaw) * (1 - Math.exp(-dt * 3.2)); m.position.set(x, height(x, z), z); m.rotation.y = p.yaw; p.ry = p.yaw; if (p.shadow) lay(p.shadow, x, z); u.uGait.value = clamp(p.v / .95); u.uPh.value += p.v * dt * 4.5; }
    const dx = cam.position.x - m.position.x, dz = cam.position.z - m.position.z, d = Math.hypot(dx, dz); m.visible = d < 95; if (!m.visible) continue; const g = d < 11 ? p.fine : p.rough; if (m.geometry !== g) m.geometry = g;
    if (d > 30) continue; const a = wrap(Math.atan2(dx, dz) - p.ry), look = d < 5.5 && Math.abs(a) < 1.9 && !p.o.slump; // they notice you
    const T = look ? clamp(a, -1.05, 1.05) : .32 * Math.sin(t * .23 + p.h * 40) + .14 * Math.sin(t * .61 + p.h * 90), N = look ? clamp(-(cam.position.y - (m.position.y + 1.6 - (p.o.sit ? .36 : 0))) / Math.max(1, d), -.35, .3) : .04 * Math.sin(t * .4 + p.h * 20), q = 1 - Math.exp(-dt * (look ? 4 : 1.5)); p.turn += (T - p.turn) * q; p.nod += (N - p.nod) * q; u.uTurn.value = p.turn; u.uNod.value = p.nod; }
}
