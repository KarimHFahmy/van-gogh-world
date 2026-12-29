// The small things: what lies on the ground, on the tables, along the river. Nearly all of it is in the canvases.
import { THREE, U, scene, INK, rng, height, solidBox, solidCircle, tex, hex, WATER_Y, shore } from './core.js';
import { onTrail } from './sky.js';
import * as F from './flora.js';
import { PLACES, chair, table, sign, put } from './places.js';
import { person, walker } from './people.js';
const r = rng(77), R = (a, b) => a + (b - a) * r(), pick = a => a[r() * a.length | 0], PI = Math.PI;
const C = s => s.split(' ').map(c => hex('#' + c));

export function details(k) {
  ground(); studio(k); cafe(k); square(k); viaduct(k); rooms(k); river(k); north(k); country(k); shoreline(k); air(); company(k);
}

// ---------- loose paint: ridged dabs lying on the ground, each a little tilted ----------
function strew(x, z, rx, rz, n, cols, { len = .34, dir, inside, lift = .02, maxDist = 42, up = 0 } = {}) {
  cols = C(cols);
  F.grove(maxDist, () => { for (let i = 0; i < n * F.DENS.v; i++) {
    const a = R(0, 6.283), q = Math.sqrt(r()), px = x + Math.cos(a) * q * rx, pz = z + Math.sin(a) * q * rz; if (inside && !inside(px, pz)) continue;
    const l = len * R(.6, 1.3), w = (dir ?? 0) + R(-.45, .45) + (dir === undefined ? R(0, PI) : 0), h = up * R(.5, 1.1), k = R(.8, 1.12), c = pick(cols);
    F.stroke([px, height(px, pz) + lift + l * .05 + h, pz], up ? [R(-.5, .5), 1, R(-.5, .5)] : [Math.cos(w), R(-.1, .1), Math.sin(w)], up ? [R(-1, 1), .3, R(-1, 1)] : [R(-.22, .22), 1, R(-.22, .22)], l, l * (up ? R(.5, .8) : R(.28, .42)), c.map(v => v * k), up ? .5 : 0);
  } });
}
function ground() {
  const road = (x, z) => onTrail(x, z, -.2), off = (x, z) => !onTrail(x, z, .2);
  strew(1.6, -20, 5, 34, 1500, '6d7fae 8f9cc4 c9863f 3b4a80 d9a860 55618f 2b3768', { len: .3, dir: 0, inside: (x, z) => x > -.9 || z < -31.5 });
  strew(5, 11, 18, 12, 1100, 'd8b45a e9cd7c b98a3e c9a05a 9a8a6a', { dir: 0, inside: (x, z) => x < 16 && Math.hypot(x, z - 3) > 2.6 && x > -15 });
  strew(40, 17, 14, 4, 420, 'c9a85a b59a62 dcc070 a98a55', { dir: 0 });
  strew(54, 6, 5, 24, 700, '3a4f86 55709c 7d86a0 8a7a5a 2a3a6c', { dir: 1.4 });
  strew(6, -88, 9, 17, 700, '5b74b0 86a0c8 3b518f a9b58a 2d4180', { inside: road, dir: 1.2 });
  strew(-66, -56, 19, 13, 1300, 'e0c48a c9a56a efe0b4 a98a58 d8b478', { inside: road, dir: 1.1 });
  strew(-66, -54, 26, 12, 1500, 'f2e27a f6f2dc 9cc05a e8d050 6fa04a', { inside: off, up: .3, len: .15, maxDist: 34 });
  strew(-94, -4, 24, 26, 1500, '7a9a3e a8763e 5a7f38 c08a4a 8a5a34 a9b04a', { inside: road, dir: 0 });
  strew(-80, 58, 20, 15, 1100, 'd8341f e8502a c42a1c', { inside: off, up: .95, len: .1, maxDist: 55 });
  strew(-18, 78, 19, 13, 1500, 'c8743a 7a6fae d89a58 5a62a0 b0603a e0b070', { dir: .5 });
  strew(0, 42, 4, 17, 700, 'e6d08a d8b86a c4b27a ecdca4 c9a45a', { inside: road, dir: 1.5 });
  strew(21, 48, 8, 7, 600, 'c86a34 a8502c d88a4a 8a4a34', { dir: .3 });
  strew(17.5, 54.5, 6, 2.6, 520, 'f08a1e f6a92c e86a18 f8c23c', { inside: off, up: .6, len: .15, maxDist: 60 });
  strew(37, 55, 9, 8, 700, 'f4c21e e8a818 d88a1c f8d850', { len: .2 });
  strew(23, 80, 14, 8, 1500, 'f6d3d6 f2b6c0 fff4ee e89aac fbe6dc', { len: .13, lift: .04 });
  strew(26, 101, 20, 7, 900, 'efe0b8 d8c08a c0a878 f4ecd0 a8a8a0', { dir: .2, inside: (x, z) => shore(x, z) > 1 });
}

// ---------- beside every easel: his stool, palette, brushes and tubes of colour ----------
function studio(k) {
  const paints = [[1, .78, .1], [.1, .22, .62], [.95, .93, .85], [.8, .12, .06], [.12, .42, .22], [.95, .5, .08], [.45, .7, .85]];
  for (const p of PLACES) { if (!p.easel) continue; const [x, z, yaw] = p.easel; k.at(x, height(x, z), z, yaw, () => {
    k.box('wood', 1.02, .42, .35, .46, .05, .4, { ink: .012, c: [.85, .6, .35] }); for (const a of [-.17, .17]) for (const b of [-.14, .14]) k.line([1.02 + a * 1.2, 0, .35 + b * 1.2], [1.02 + a, .42, .35 + b], .018, [.7, .5, .3]);
    k.lathe('plain', 1.0, .35, [[0, .485], [.21, .485], [.21, .5], [0, .5]], { n: 12, sz: .75, c: [.8, .52, .28] }); paints.forEach((c, i) => { const a = i * .62 + .4; k.ball('plain', 1 + Math.cos(a) * .15, .505, .35 + Math.sin(a) * .11, .026, { n: 5, sy: .7, c }); });
    k.lathe('plain', -.95, .3, [[.1, 0], [.12, .02], [.11, .26], [.09, .26], [.09, .1]], { n: 9, c: [.45, .6, .8] }); for (let i = 0; i < 6; i++) { const a = i * 1.05, X = -.95 + Math.cos(a) * .05, Z = .3 + Math.sin(a) * .05, X2 = -.95 + Math.cos(a) * .16, Z2 = .3 + Math.sin(a) * .16, h = .5 + (i % 3) * .07; k.line([X, .08, Z], [X2, h, Z2], .009, [.8, .55, .25]); k.ball('plain', X2, h + .03, Z2, .02, { n: 5, sy: 1.9, c: paints[i] }); }
    paints.slice(0, 5).forEach((c, i) => k.tube('plain', [[.45 + i * .09, .025, .72 + (i % 2) * .08], [.5 + i * .09, .022, .86 + (i % 2) * .08]], [.022, .012], { n: 5, c }));
    k.box('wood', -.45, 0, .75, .52, .13, .34, { ink: .012, c: [.72, .48, .28] }); }); }
}

// ---------- town ----------
function horse(k, x, z, ry, c = [.3, .2, .16]) { k.at(x, height(x, z), z, ry, () => { const d = c.map(v => v * .5);
  k.tube('plain', [[0, 1.2, -.95], [0, 1.26, -.75], [0, 1.2, -.1], [0, 1.24, .55], [0, 1.2, .8]], [.12, .31, .33, .3, .14], { n: 9, c }); k.tube('plain', [[0, 1.3, .6], [0, 1.65, .9], [0, 1.92, 1.08]], [.24, .16, .12], { n: 7, c }).tube('plain', [[0, 1.98, 1.02], [0, 1.86, 1.28], [0, 1.68, 1.5]], [.13, .11, .07], { n: 7, c });
  for (const s of [-.08, .08]) { k.line([s, 2.04, 1.02], [s * 1.2, 2.2, 1], .03, c); k.ball('plain', s * 1.35, 1.92, 1.2, .02, { n: 5, c: [.02, .02, .03] }); }
  for (const [a, b, q] of [[-.17, -.72, .08], [.17, -.72, -.1], [-.15, .55, .16], [.15, .55, -.04]]) { k.tube('plain', [[a, 1.1, b], [a, .6, b + q], [a, .1, b + q * .4]], [.13, .07, .05], { n: 6, c }); k.lathe('plain', a, b + q * .4, [[.075, 0], [.055, .12]], { n: 6, c: d }); }
  k.tube('plain', [[0, 1.35, -1], [0, 1.15, -1.22], [0, .6, -1.2]], [.05, .08, .02], { n: 5, c: d }); for (let i = 0; i < 6; i++) k.line([0, 1.55 + i * .09, .66 + i * .07], [.07 * (i % 2 ? 1 : -1), 1.42 + i * .09, .6 + i * .07], .035, d);
  k.solid(0, .1, .8, 2.6); }); }
const wheel = (k, x, y, z, q, c = [.55, .2, .1]) => { const P = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * 2 * PI; P.push([x, y + Math.cos(a) * q, z + Math.sin(a) * q]); } k.tube('plain', P, P.map(() => .04), { n: 4, c }); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; k.line([x, y, z], [x, y + Math.cos(a) * q, z + Math.sin(a) * q], .02, c); } k.tube('plain', [[x - .07, y, z], [x + .07, y, z]], [.07, .07], { n: 6, c }); };
function cafe(k) {
  // the carriage coming down the dark street behind the terrace
  horse(k, -2.3, -40.6, 0); k.at(-2.3, 0, -43.6, 0, () => { const b = [.1, .14, .2]; k.box('plain', 0, .75, 0, 1.45, .75, 1.7, { c: b, ink: .025 }); k.box('plain', 0, 1.5, -.15, 1.4, 1, 1.35, { c: [.16, .24, .3], ink: .025 }); k.box('plain', 0, 2.5, -.1, 1.6, .07, 1.7, { c: b }); k.box('plain', 0, 1.25, 1.05, 1.2, .1, .5, { c: [.4, .2, .1], ink: .015 });
    for (const s of [-1, 1]) { wheel(k, s * .82, .62, -.55, .6); wheel(k, s * .82, .5, .8, .48); k.line([s * .5, .95, .9], [s * .42, 1.1, 3.4], .03, [.5, .3, .15]); k.quad('plain!', [s * .705, 1.7, -.55], [s * .705, 1.7, .25], [s * .705, 2.3, .25], [s * .705, 2.3, -.55], undefined, [1, .7, .25]); k.lathe('plain!', s * .78, .95, [[.05, 1.55], [.09, 1.7], [.05, 1.85]], { n: 6, c: [1.5, 1.2, .5] }); } k.solid(0, 0, 1.8, 2.2); });
  person(k, -2.3, -42.75, 0, { y: .62, sit: 1, coat: [.12, .14, .22], hat: [.1, .1, .14], face: 6, pose: 'reins' });
  // glasses, saucers and carafes on the terrace
  const T = [[-4.9, -15], [-3.2, -14.7], [-2.1, -17], [-4.4, -18], [-2.7, -20], [-4.7, -21.4], [-2.2, -23], [-4, -24.8], [-2.6, -27], [-4.6, -28.6], [.6, -16.4], [.9, -20.6]];
  T.forEach(([x, z], i) => setTable(k, x, (x < -1.2 ? .14 : 0) + .78, z, i));
  for (const [x, z] of [[-1.9, -15.2], [-3.4, -17.2], [-3.6, -21.5], [-3.1, -24.2], [-3.5, -28.4], [1.6, -18.6]]) { const y = x < -1.2 ? .14 : 0; table(k, x, z, y); setTable(k, x, y + .78, z, 5); chair(k, x + .2, z + .8, PI + .2, y, [1, .62, .2]); }
  k.at(-3.5, .14, -22.2, .1, () => { k.lathe('plain', .2, .42, [[0, 1.1], [.2, 1.1], [.21, 1.13]], { n: 10, c: [.75, .78, .8] }); for (const a of [.13, .27]) k.lathe('plain', a, .42, [[.03, 1.12], [.04, 1.26]], { n: 6, c: [.95, .8, .4] }); });
  put(sign('Café Terrasse', 3.6, .6, '#ffd95a', '#a8461a'), -3.65, 3.98, -12.64, 0).rotation.x = 0;
  for (let i = 0; i < 26; i++) { const z = -13 - i * .7; k.quad('awning', [-1.29, 2.52, z], [-1.29, 2.52, z - .66], [-1.29, 2.74, z - .66], [-1.29, 2.74, z], [0, 0, .2, .1], i % 2 ? [1.05, .95, .7] : [1, .6, .25]); }
  for (let z = -60; z < -31; z += 5) k.lathe('stone', 5.3, z, [[.2, -.1], [.17, .55], [.1, .66], [0, .68]], { n: 7, c: [.5, .58, .85] });       // guard stones by the walls
}
function setTable(k, x, y, z, i) {
  k.lathe('plain', x + .1, z - .08, [[0, y + .012], [.09, y + .012], [.1, y + .025]], { n: 9, c: [1.1, 1.1, 1.05] }).lathe('plain', x + .1, z - .08, [[.03, y + .02], [.05, y + .1], [.045, y + .1], [0, y + .07]], { n: 7, c: [1, .97, .9] });
  k.lathe('plain', x - .14, z + .1, [[.025, y], [.012, y + .06], [.045, y + .1], [.05, y + .17]], { n: 7, c: i % 2 ? [.75, .9, .4] : [.95, .6, .2] }); if (i % 3 === 0) k.lathe('plain', x - .05, z - .18, [[.05, y], [.055, y + .16], [.02, y + .22], [.025, y + .3]], { n: 7, c: [.25, .5, .32] });
}
function square(k) {
  // tables under the pink awning next to the Yellow House, and the bank of dug earth that runs along the road in the painting
  for (const z of [-5.8, -3.6, -.4]) { table(k, 16.7, z, 0); setTable(k, 16.7, .78, z, z | 0); chair(k, 16.7, z + .75, PI, 0, [.55, .75, .5]); chair(k, 16.1, z - .6, .6, 0, [.55, .75, .5]); }
  F.grove(60, () => { const c = C('c99a4a e0b862 a87a3a 8a6a48 d8aa58'); for (let i = 0; i < 700; i++) { const x = R(19, 38), a = R(-1.2, 1.2), h = .5 * Math.cos(a) * (.7 + .3 * Math.sin(x * 1.3)); F.stroke([x, height(x, 15.1) + h, 15.1 + Math.sin(a) * .75], [1, R(-.3, .3), R(-.3, .3)], [0, Math.cos(a), Math.sin(a)], R(.4, .7), R(.14, .22), pick(c)); } });
  for (let x = 19.5; x < 38; x += 1.6) k.ball('sand', x, .06, 15.1, .72, { sy: .55, sx: 1.4, c: [.85, .75, .6] }); solidBox(28.5, 15.1, 19, 1.2);
  k.line([24, .1, 15.1], [24.5, 1.35, 15.5], .025, [.8, .55, .3]); k.quad('plain', [23.86, .0, 15], [24.12, .0, 15.05], [24.18, .34, 15.15], [23.92, .34, 15.1], undefined, [.4, .45, .5]);
  k.box('stone', 17.75, -.02, 8.8, .6, .1, 2.5, { c: [1.1, 1, .85], ink: .015 }); for (const [z, c] of [[7.2, [.85, .3, .15]], [10.8, [.9, .4, .2]]]) { k.lathe('plain', 17.6, z, [[.13, 0], [.2, .32], [.22, .33], [.17, .33]], { n: 9, c }); F.grove(60, () => { for (let i = 0; i < 90; i++) { const a = R(0, 6.28), e = R(0, 1.5), n = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]; F.stroke([17.6 + n[0] * .26, .5 + n[1] * .34, z + n[2] * .26], [n[0], 1, n[2]], n, .17, .06, pick(C(i % 3 ? '3f7a3a 6fa04a 2f5f38' : 'e8452a f07a3a f6d050')), .2); } }); }
  person(k, -5.5, 14.5, 2.4, { coat: [.5, .3, .15], hat: [.8, .65, .3] }); person(k, -4.9, 15, 2.6, { coat: [.3, .35, .55], skirt: [.7, .4, .35], hat: 'none' });
}
// In The Yellow House a train steams over the bridge at the end of the road.
function viaduct(k) {
  const X = 44, w = 3, top = 6.4, S = 6, z0 = -9, n = 6, s = [1.05, .92, .72], st = 'stone';
  for (let i = 0; i <= n; i++) { const z = z0 + i * S; k.box(st, X, -.4, z, w, top + .4, 1, { c: s, ink: .035 }); k.box(st, X, 3, z, w + .24, .2, 1.24, { c: [1.2, 1.1, .85] }); solidBox(X, z, w, 1);
    if (i < n) for (let j = 0; j < 8; j++) { const A = j / 8 * PI, B = (j + 1) / 8 * PI, q = S / 2 - .5, a = [z + S / 2 - Math.cos(A) * q, 3.2 + Math.sin(A) * q], b = [z + S / 2 - Math.cos(B) * q, 3.2 + Math.sin(B) * q]; for (const x of [X - w / 2, X + w / 2]) { k.quad(st, [x, a[1], a[0]], [x, b[1], b[0]], [x, top, b[0]], [x, top, a[0]], [a[0] / 2, a[1] / 2, b[0] / 2, top / 2], s); k.line([x, a[1], a[0]], [x, b[1], b[0]], .06, [.5, .38, .3]); } k.quad(st, [X - w / 2, a[1], a[0]], [X + w / 2, a[1], a[0]], [X + w / 2, b[1], b[0]], [X - w / 2, b[1], b[0]], [0, 0, 1, .5], [.55, .5, .55]); } }
  const L = n * S + 1, M = z0 + n * S / 2; k.box(st, X, top, M, w + .3, .3, L, { c: [1.15, 1.05, .8], ink: .04 }); for (const x of [-1.5, 1.5]) k.box(st, X + x, top + .3, M, .2, .55, L, { c: s, ink: .02 });
  k.at(X, top + .3, 11, 0, () => { const b = [.09, .13, .12];                                                       // the engine faces south
    k.tube('plain', [[0, 1.45, 1], [0, 1.45, 4.5], [0, 1.45, 4.55]], [.62, .62, .1], { n: 12, c: b }); for (const z of [1.6, 2.6, 3.6]) k.tube('plain', [[0, 1.45, z], [0, 1.45, z + .08]], [.65, .65], { n: 12, c: [.75, .55, .2] }); k.lathe('plain', 0, 4, [[.16, 1.9], [.16, 2.7], [.3, 2.95], [.24, 2.95]], { n: 9, c: b }).lathe('plain', 0, 2.8, [[.28, 1.9], [.26, 2.3], [0, 2.5]], { n: 9, c: [.75, .5, .18] });
    k.box('plain', 0, .7, .2, 1.7, 2, 1.7, { c: [.16, .3, .22], ink: .03 }); k.box('plain', 0, 2.7, .2, 1.95, .1, 2, { c: b }); for (const x of [-.86, .86]) k.quad('plain!', [x, 1.7, -.2], [x, 1.7, .6], [x, 2.35, .6], [x, 2.35, -.2], undefined, [1, .55, .15]); k.box('plain', 0, .5, 2.2, 1.4, .25, 5, { c: b }); k.lathe('plain!', 0, 4.75, [[.02, 1], [.13, 1.1], [.02, 1.22]], { n: 7, c: [1.5, 1.2, .6] });
    for (const x of [-.8, .8]) for (const z of [0, 1.3, 2.6, 3.9]) wheel(k, x, .45, z, .42, [.5, .14, .08]); k.box('plain', 0, .55, -2, 1.6, 1.2, 2, { c: b, ink: .025 });
    for (const [z, c] of [[-6, [.5, .2, .12]], [-11.6, [.42, .4, .2]], [-17.2, [.2, .32, .4]]]) { k.box('plain', 0, .7, z, 1.8, 1.9, 5, { c, ink: .03 }); k.box('plain', 0, 2.6, z, 2, .12, 5.2, { c: [.25, .28, .34] }); for (const x of [-.91, .91]) for (let i = 0; i < 4; i++) { const q = z - 1.8 + i * 1.2; k.quad('plain!', [x, 1.5, q - .35], [x, 1.5, q + .35], [x, 2.2, q + .35], [x, 2.2, q - .35], undefined, [1.15, .82, .32]); } for (const x of [-.8, .8]) for (const q of [-1.7, 1.7]) wheel(k, x, .4, z + q, .36, b); } });
}
function rooms(k) {
  // The Bedroom: brush, soap, glass and drawer on the washstand; nails and cords for the pictures; boots by the bed
  k.box('plain', 25.55, .92, 4.5, .12, .05, .2, { c: [.95, .75, .4], ink: .008 }).box('plain', 25.05, .92, 4.05, .09, .04, .16, { c: [1, .95, .8] }); k.lathe('plain', 25.1, 4.75, [[.035, .92], [.045, 1.06]], { n: 8, c: [.75, .92, .95] }); k.lathe('plain', 25.05, 5.28, [[.03, .92], [.035, 1.04], [.015, 1.1], [.018, 1.14]], { n: 7, c: [.3, .55, .4] });
  k.quad('wood', [24.735, .64, 4.1], [24.735, .64, 5.1], [24.735, .8, 5.1], [24.735, .8, 4.1], [0, 0, .7, .2], [1.05, .8, .55]); k.loop([[24.73, .64, 4.1], [24.73, .64, 5.1], [24.73, .8, 5.1], [24.73, .8, 4.1]], .01); k.ball('plain', 24.7, .72, 4.6, .03, { n: 6, c: [.4, .22, .1] });
  for (const [z, y] of [[4.1, 2.95], [9.4, 3.5]]) { k.ball('plain', 26.5, y, z, .02, { n: 5, c: INK }); for (const s of [-.3, .3]) k.line([26.5, y, z], [26.48, y - .24, z + s], .006); }
  for (const [x, z, a] of [[21.2, 9.2, .3], [21.25, 9.5, .1]]) k.at(x, .06, z, -PI / 2 + a, () => { k.tube('plain', [[0, .05, -.1], [0, .055, .06], [0, .04, .17]], [.05, .055, .035], { n: 6, c: [.25, .15, .1] }).tube('plain', [[0, .05, -.09], [0, .2, -.1]], [.05, .06], { n: 6, c: [.3, .18, .12] }); });
  k.lathe('plain', 26.3, 8.62, [[.24, 2.02], [.23, 2.05], [.12, 2.07], [.11, 2.16], [0, 2.18]], { n: 11, c: [1.05, .85, .35] });      // the straw hat on its peg
  for (const z of [9.5, 10.1]) for (const y of [.95, 1.3, 1.65]) k.ball('plain', 21.66, y, z, .014, { n: 5, c: [.4, .2, .08] });
  // The Night Café: saucers pile up, cues in the rack, flowers behind the bar, coats on pegs
  for (const [i, [x, z]] of [[-29.4, 13.4], [-26.6, 13.6], [-23.2, 13.6], [-20.2, 13.4], [-28, 3.7], [-25.2, 3.6], [-20.4, 3.6]].entries()) { setTable(k, x - .35, .82, z, i); setTable(k, x + .5, .82, z + .1, i + 1); for (let j = 0; j < 2 + i % 3; j++) k.lathe('plain', x + .05, z - .2, [[0, .83 + j * .02], [.08, .83 + j * .02], [.09, .845 + j * .02]], { n: 8, c: [1.05, 1.05, .95] }); }
  k.box('wood', -21.4, 1.5, 2.4, 1.1, .1, .1, { c: [.6, .35, .2], ink: .012 }).box('wood', -21.4, .5, 2.42, 1.1, .1, .16, { c: [.6, .35, .2], ink: .012 }); for (let i = 0; i < 5; i++) k.line([-21.8 + i * .2, .55, 2.5], [-21.8 + i * .2, 2.05, 2.42], .014, [.9, .62, .3]);
  for (const [x, c] of [[-29.6, [.12, .2, .3]], [-30.2, [.25, .15, .1]]]) { k.tube('plain', [[x, 2.25, 14.6], [x, 2.1, 14.58], [x + .04, 1.7, 14.56], [x - .03, 1.25, 14.57]], [.02, .09, .13, .15], { n: 7, c }); k.box('wood', x + .15, 2.2, 14.64, .62, .09, .05, { c: [.5, .3, .18] }); k.lathe('plain', x + .33, 14.5, [[.19, 2.16], [.1, 2.18], [.09, 2.3], [0, 2.31]], { n: 9, c: x < -30 ? [.9, .7, .3] : [.12, .1, .12] }); }
  F.grove(40, () => { const c = C('fbe9d0 f6c8c0 fff6e0 f0a8a0 8fc06a'); for (let i = 0; i < 170; i++) { const a = R(0, 6.28), e = R(-.5, 1.5), n = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]; F.stroke([-30.8 + n[0] * .34, 1.88 + n[1] * .34, 6.6 + n[2] * .34], [R(-1, 1), 1, R(-1, 1)], n, .17, .08, pick(c)); } });
  chair(k, -22, 6.1, 2.5, .05, [.95, .55, .2], 'awning'); chair(k, -27.6, 10.9, -.5, .05, [.95, .55, .2], 'awning'); chair(k, -20.8, 11.2, 1.1, .05, [.95, .55, .2], 'awning'); for (const [x, z] of [[-22, 6.1], [-27.6, 10.9], [-20.8, 11.2]]) solidCircle(x, z, .28);
}
// ---------- Rhone ----------
function river(k) {
  const P = []; for (let z = -26; z <= 30; z += 4) { const x = 57.4 + 3 * Math.sin(z * .06), y = height(x, z); P.push([x, y + .85, z]); k.lathe('wood', x, z, [[.13, y - .3], [.12, y + .95], [.15, y + .97], [0, y + 1.05]], { n: 7, c: [.45, .45, .65] }); }
  P.forEach((p, i) => { const q = P[i + 1]; if (q) k.tube('plain', [0, .25, .5, .75, 1].map(t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - .3 * Math.sin(t * PI), p[2] + (q[2] - p[2]) * t]), [.022, .022, .022, .022, .022], { n: 4, c: [.65, .55, .4] }); });
  for (let i = 0; i < 9; i++) k.box('wood', 59.6 + i * .52, -.32, 17.4, .46, .08, 1.7, { c: [.55 + (i % 3) * .08, .5, .6], ink: .012 }); for (const x of [61, 63.6]) for (const z of [16.6, 18.2]) k.line([x, -1.6, z], [x, .35, z], .08, [.3, .28, .4]);
  for (const [z, x] of [[15, 62], [-4, 63.6]]) k.tube('plain', [[57.6, height(57.6, z) + .7, z], [60, -.1, z], [x, .15, z]], [.02, .02, .02], { n: 4, c: [.6, .5, .35] });
  for (const [x, z, s] of [[56.4, 20, .5], [56.9, 20.8, .4], [56, 21, .38]]) { const y = height(x, z); k.lathe('wood', x, z, [[s * .5, y], [s * .62, y + s * .6], [s * .5, y + s * 1.2], [0, y + s * 1.18]], { n: 10, c: [.55, .42, .38] }); for (const q of [.25, .95]) k.lathe('plain', x, z, [[s * .6, y + s * q], [s * .62, y + s * (q + .1)]], { n: 10, c: INK }); }
}
// ---------- the north ----------
function picket(k, pts, c = [.75, .85, 1.1]) { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [d, e] = pts[i], n = Math.round(Math.hypot(d - a, e - b) / .55); for (let j = 0; j < n; j++) { const x = a + (d - a) * j / n, z = b + (e - b) * j / n, y = height(x, z), h = 1 + .16 * Math.sin(j * 2.3); k.line([x, y - .1, z], [x + .04 * Math.sin(j * 5), y + h, z], .035, c); } for (const h of [.35, .8]) { const m = 3; for (let j = 0; j < m; j++) { const f = t => { const x = a + (d - a) * t, z = b + (e - b) * t; return [x, height(x, z) + h, z]; }; k.line(f(j / m), f((j + 1) / m), .028, c); } } } }
function north(k) {
  picket(k, [[7.2, -89], [9.4, -96], [11.6, -103]]); picket(k, [[.6, -90], [3, -97.5], [5, -104]]);
  F.grove(90, () => { const c = C('2f4f8f 5f86b8 8fb0c8 3f6a5a 6f9a7a a8b878'); for (const [x, z] of [[-3.5, -96], [-3, -101], [13.6, -94], [15.5, -99.5]]) for (let i = 0; i < 260; i++) { const row = i % 6, X = x + (row - 2.5) * .85, Z = z + R(-2, 2); F.stroke([X + R(-.1, .1), height(X, Z) + R(.08, .42), Z], [R(-.6, .6), 1, R(-.6, .6)], [R(-1, 1), .4, 1], R(.3, .5), R(.1, .17), pick(c), .4); } });   // kitchen gardens before the village
  k.at(8.6, height(8.6, -107), -107, .3, () => { k.lathe('stone', 0, 0, [[.85, -.2], [.85, .8], [.65, .8], [.65, .2]], { n: 11, c: [.7, .85, 1.15] }); for (const s of [-.75, .75]) k.line([s, .7, 0], [s, 2.1, 0], .06, [.35, .35, .5], 'wood'); k.line([-.75, 1.75, 0], [.75, 1.75, 0], .07, [.4, .35, .45], 'wood'); k.wall('dark', [-1.1, 1.95, .8], [1.1, 1.95, .8], [1.1, 2.7, 0], [-1.1, 2.7, 0], 2, [1.8, 2, 2.8]).wall('dark', [1.1, 1.95, -.8], [-1.1, 1.95, -.8], [-1.1, 2.7, 0], [1.1, 2.7, 0], 2, [1.8, 2, 2.8]); k.line([0, 1.7, 0], [0, 1, 0], .012); k.lathe('wood', 0, 0, [[.1, .72], [.15, 1], [.12, 1]], { n: 7, c: [.7, .6, .6] }); k.solid(0, 0, 1.6, 1.6); });
  picket(k, [[-90, -57], [-83, -53.5], [-79.5, -50.5]], [.85, .7, .45]); picket(k, [[-51, -50.5], [-45, -53], [-39, -57]], [.85, .7, .45]);
}
// ---------- fields, groves, garden ----------
function basket(k, x, z, s, fill) { const y = height(x, z); k.lathe('wood', x, z, [[s * .7, y], [s, y + s * .8], [s * .92, y + s * .8], [s * .8, y + s * .55], [0, y + s * .6]], { n: 11, c: [1, .8, .5] }); const H = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * PI; H.push([x + Math.cos(a) * s * .95, y + s * .8 + Math.sin(a) * s * .8, z]); } k.tube('plain', H, H.map(() => s * .07), { n: 4, c: [.75, .5, .25] }); for (let i = 0; i < 16; i++) { const a = R(0, 6.28), q = Math.sqrt(r()) * s * .68; k.ball('plain', x + Math.cos(a) * q, y + s * .68 + R(0, .05), z + Math.sin(a) * q, s * .14, { n: 5, c: pick(fill) }); } }
function country(k) {
  const olives = [[.2, .3, .12], [.3, .4, .16], [.16, .14, .22]]; basket(k, -12.6, 72.2, .32, olives); basket(k, -12, 73, .26, olives); basket(k, -22, 81.6, .32, olives);
  k.at(-14.6, height(-14.6, 74.6), 74.6, .7, () => { for (const s of [-1, 1]) k.line([s * .36, -.1, .5], [s * .14, 3.1, -.35], .035, [.75, .55, .35], 'wood'); k.line([0, -.1, -1.1], [0, 3.1, -.35], .03, [.7, .5, .35], 'wood'); for (let i = 1; i < 8; i++) { const t = i / 8.4; k.line([-.36 + t * .22, t * 3.2, .5 - t * .85], [.36 - t * .22, t * 3.2, .5 - t * .85], .022, [.8, .6, .4]); } k.solid(0, 0, .8, 1.4); });
  // sheaves stacked where the reaper has passed
  for (const [x, z] of [[-70.5, 53.2], [-68.4, 52], [-72.6, 51.2]]) { const y = height(x, z); solidCircle(x, z, .55); k.lathe('gold', x, z, [[.62, y - .1], [.36, y + .8], [.36, y + .95], [.42, y + 1.3], [.3, y + 1.55], [0, y + 1.68]], { n: 9, s: .9, c: [1.1, .95, .6] }).lathe('plain', x, z, [[.44, y + .78], [.44, y + .9]], { n: 9, c: [.6, .4, .15] });
    F.grove(80, () => { const c = C('e8c050 f4d870 c89030 d8a840 a87828'); for (let i = 0; i < 420; i++) { const a = R(0, 6.28), t = r(), q = t < .5 ? .66 - t * .5 : t < .8 ? .41 + (t - .5) * .2 : .47 * (1.15 - t) / .35; F.stroke([x + Math.cos(a) * q, y + t * 1.55, z + Math.sin(a) * q], [Math.cos(a) * (t < .5 ? -.35 : .22), 1, Math.sin(a) * (t < .5 ? -.35 : .22)], [Math.cos(a), .1, Math.sin(a)], R(.4, .65), R(.08, .14), pick(c), t * .3); } }); }
  // the painter's own blue shadow on the road to Tarascon
  F.grove(70, () => { const c = C('3f5a96 5470a8 34487f'); for (let i = 0; i < 150; i++) { const t = r(), w = t < .4 ? .2 : t < .8 ? .42 : .22, x = -.6 - t * 1.5 + R(-w, w) * .55, z = 40.5 + t * 1.1 + R(-w, w) * .8; F.stroke([x, height(x, z) + .03, z], [-1.5, 0, 1.1], [0, 1, 0], R(.3, .5), R(.12, .18), pick(c)); } });
  for (const [x, z] of [[2.9, 45], [-3, 56]]) { const y = height(x, z); k.lathe('stone', x, z, [[.24, y - .2], [.22, y + .6], [.12, y + .78], [0, y + .8]], { n: 8, c: [1.3, 1.25, 1.1] }); solidCircle(x, z, .22); }
  basket(k, 12.4, 74.4, .34, [[.95, .7, .72], [1, .85, .82]]); k.line([20.6, height(20.6, 79), 79], [19.4, height(19.4, 80.2) + 1.7, 80.2], .024, [.8, .6, .4], 'wood'); k.line([20.35, height(20.4, 79) + .04, 78.75], [20.85, height(20.8, 79) + .04, 79.25], .03, [.5, .4, .35]);
  // cut sunflowers waiting by the vase, and a watering can
  const y = height(30.6, 53.4); k.lathe('plain', 30.4, 53.6, [[.17, y], [.18, y + .34], [.1, y + .4], [.09, y + .4]], { n: 10, c: [.35, .5, .42] }); k.tube('plain', [[30.24, y + .1, 53.6], [30, y + .3, 53.6], [29.86, y + .46, 53.6]], [.04, .03, .05], { n: 6, c: [.35, .5, .42] }); k.tube('plain', [[30.5, y + .36, 53.6], [30.72, y + .4, 53.6], [30.6, y + .1, 53.6]], [.02, .02, .02], { n: 4, c: [.3, .42, .36] });
}
// ---------- Saintes-Maries ----------
function shoreline(k) {
  F.grove(120, () => { const c = C('ffffff e8f4f0 bfe0e0 8fc8d0'); for (let i = 0; i < 1500; i++) { const x = R(-30, 66), b = pick([0, 0, 1.6, 4.2, 8.5]), z = 113.2 + 4 * Math.sin(x * .05) + b + .4 * Math.sin(x * .9 + b) + R(-.25, .25); if (shore(x, z) > -.6) continue; F.stroke([x, WATER_Y + .05 + R(0, .06), z], [1, 0, .4 * Math.cos(x * .9 + b)], [0, 1, .15], R(.6, 1.5), R(.1, .24), pick(c), .12); } });
  const name = new THREE.Group(); name.position.set(24, height(24, 103), 103); name.rotation.y = -.35; scene.add(name); const s = sign('AMITIÉ', .95, .2, '#1f2f66', '#e6e0cf'); s.position.set(-1.7, .86, -1.13); s.rotation.set(.56, PI + .23, 0, 'YXZ'); name.add(s);
  // nets drying on poles, oars, floats, an anchor
  k.at(19, height(19, 104.5), 104.5, .5, () => { for (const x of [-2, 0, 2]) k.line([x, -.3, 0], [x, 1.7, 0], .045, [.7, .5, .32], 'wood'); const f = (u, v) => [u * 2, 1.6 - v * 1.35 - .22 * (1 - Math.cos(u * PI * 2)) / 2 * (1 - v), .12 * Math.sin(u * 5 + v * 3) + v * .35]; for (let i = 0; i <= 22; i++) for (let j = 0; j < 5; j++) { const u = i / 11 - 1; k.line(f(u, j / 5), f(Math.min(1, u + .06), (j + 1) / 5), .009, [.35, .3, .3]); k.line(f(u, j / 5), f(Math.max(-1, u - .06), (j + 1) / 5), .009, [.35, .3, .3]); } for (let i = 0; i < 9; i++) k.ball('plain', ...f(i / 4 - 1, 1), .06, { n: 6, c: i % 2 ? [.9, .45, .15] : [.95, .85, .5] }); k.solid(0, 0, 4.2, .4); });
  for (const [x, z, a] of [[21.6, 99.4, .5], [22, 99.7, .62]]) k.at(x, height(x, z), z, a, () => { k.line([-1.6, .06, 0], [1.2, .12, 0], .03, [.95, .75, .4], 'wood'); k.quad('plain', [1.2, .1, -.09], [2, .1, -.1], [2, .14, .1], [1.2, .14, .09], undefined, [.3, .5, .75]); });
  k.at(15.6, height(15.6, 104), 104, 1, () => { const c = [.22, .2, .26]; k.line([0, .12, -.7], [0, .22, .6], .04, c); k.line([-.32, .2, .5], [.32, .2, .5], .025, c); k.tube('plain', [[-.5, .3, -.35], [-.3, .14, -.65], [0, .12, -.75], [.3, .14, -.65], [.5, .3, -.35]], [.02, .04, .05, .04, .02], { n: 5, c }); const Q = []; for (let i = 0; i < 26; i++) { const a = i * .7; Q.push([.9 + Math.cos(a) * (.38 - i * .004), .03 + i * .006, .4 + Math.sin(a) * (.38 - i * .004)]); } k.tube('plain', Q, Q.map(() => .025), { n: 4, c: [.85, .7, .45] }); });
  basket(k, 19.2, 100.9, .3, [[.55, .65, .75], [.75, .8, .85], [.35, .45, .6]]); basket(k, 19.9, 101.4, .26, [[.9, .45, .2], [.7, .75, .8]]);
}
// ---------- things in the air: steam, chimney smoke, falling petals ----------
export const chimneys = [];
function air() {
  const P = [], D = [], Cc = [], Q = [], add = (p, d, c, q) => { P.push(...p); D.push(...d); Cc.push(...c); Q.push(...q); };   // q: phase, speed, start size, end size
  const smoke = (x, y, z, n, s, rise, cols) => { for (let i = 0; i < n; i++) add([x, y, z], [rise * R(.5, .9), rise * R(.8, 1.1), rise * R(-.35, .15)], pick(cols), [i / n, .055 * R(.92, 1.08), s * .3, s * R(1.2, 1.7)]); };
  smoke(44, 9.7, 15, 46, 1.1, 7, C('e8e4d8 c8d0dc f4f0e0 a8b4c8')); for (const [x, y, z, near] of chimneys) smoke(x, y, z, near ? 16 : 11, near ? .55 : .45, 4, C('8fa0c0 b8c4d8 6f82ac d8dce0')); smoke(31, 16, 9, 18, .6, 4.5, C('c8b8a0 e8e0cc a8a8b0'));
  const petal = C('fbdfe2 f4b8c4 fff2ee f0a0b4'); for (let i = 0; i < 260 * F.DENS.v; i++) add([R(12, 38), R(2.4, 6), R(74, 90)], [R(.5, 2.2), -R(2.4, 5.6), R(-1, 1)], pick(petal), [r(), R(.05, .11), .1, .1]);
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; for (const [n, a, s] of [['aP', P, 3], ['aD', D, 3], ['aC', Cc, 3], ['aQ', Q, 4]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), s)); g.instanceCount = Q.length / 4;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { map: { value: tex('stroke', { ext: 'webp', data: true }) }, ...U },
    vertexShader: `attribute vec3 aP,aD,aC; attribute vec4 aQ; uniform float time; varying vec2 vUv; varying vec3 vC; varying float vA,vF;
      void main(){ float t=fract(aQ.x+time*aQ.y), h=aQ.x*61.; bool sm=aD.y>0.; vec3 p=aP+aD*t+(sm?vec3(sin(t*9.+h),cos(t*7.+h)*.4,cos(t*8.+h))*t*.7:vec3(sin(t*16.+h),0.,cos(t*13.+h))*.3);
        float s=mix(aQ.z,aQ.w,t), a=(sm?t*5.+h:time*1.4+h); vec2 q=position.xy*vec2(1.5,sm?.62:.8)*s; q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
        vA=smoothstep(0.,.08,t)*(sm?1.-smoothstep(.35,1.,t):1.-smoothstep(.94,1.,t)); vec4 mv=viewMatrix*vec4(p,1.); mv.xy+=q; vF=-mv.z; vC=aC; vec2 k=vec2(step(.5,fract(h)),step(.5,fract(h*1.7))); vUv=(uv+k)*.5; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 fogCol; uniform float fogNear,fogFar; varying vec2 vUv; varying vec3 vC; varying float vA,vF;
      void main(){ vec4 t=texture2D(map,vUv); float a=t.a*vA; if(a<.03) discard; gl_FragColor=vec4(mix(vC*pow(t.r*1.25,1.3),fogCol,smoothstep(fogNear,fogFar,vF)*.9),a*.85);
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
}

// ---------- people with somewhere to go ----------
function company(k) {
  walker([[2.6, -11], [4.6, -20], [4.8, -27], [4.7, -32.5], [3.4, -36], [3.4, -42], [1.2, -60]], { coat: [.16, .2, .4], hat: [.12, .13, .2], face: 5 });
  walker([[.9, -58], [.6, -37], [.5, -27.5], [2.3, -20], [2.5, -9], [3.6, 9]], { coat: [.45, .16, .14], skirt: [.24, .26, .5], face: 17, hat: 'none' }, .4);
  walker([[-12, 16.5], [-3, 17.5], [10, 18.4], [24, 18.8], [38, 18]], { coat: [.72, .5, .14], legs: [.2, .24, .4], hat: [.95, .78, .3], face: 0 }, .55);
  walker([[36, 17.4], [16, 16.6], [6, 9.5], [4.5, -4]], { coat: [.2, .36, .34], skirt: [.62, .52, .3], face: 11, hat: 'bonnet', basket: 1 }, .1);
  walker([[52.4, -20], [53.8, -6], [53, 6], [51.4, 18], [50.4, 30]], { coat: [.12, .16, .34], legs: [.7, .12, .08], hat: 'kepi', face: 2 }, .3);
  walker([[3.2, -80], [5.2, -91], [8.8, -102.5], [16, -113.4]], { coat: [.2, .3, .5], skirt: [.16, .2, .36], face: 13, hat: 'bonnet' }, .2);
  walker([[-60, -45.6], [-66.8, -47.4], [-71.6, -53.4], [-74.6, -55.6], [-81, -63], [-82, -76]], { coat: [.12, .14, .22], hat: [.1, .1, .14], face: 4 }, .6);
  walker([[-60, 6], [-58.4, 24], [-60, 44], [-61, 57]], { coat: [.3, .42, .24], legs: [.25, .24, .3], hat: [.95, .78, .32], face: 7 }, .8);
  walker([[.8, 60], [10, 68], [21, 77], [36, 83.4]], { coat: [.7, .5, .56], skirt: [.36, .46, .66], face: 16, hat: [.98, .84, .44], basket: 1 }, .35);
  walker([[17, 98.8], [22.6, 95.8], [31, 93.4]], { coat: [.24, .38, .62], legs: [.32, .3, .32], hat: [.62, .16, .1], face: 6 }, .5);
  person(k, 12.9, 103.6, 2.2, { coat: [.86, .84, .76], legs: [.2, .27, .45], hat: [.14, .2, .4], face: 1, pose: 'hip' });          // a fisherman looking at the weather
  person(k, -13.6, 73.6, .7, { coat: [.4, .5, .72], skirt: [.62, .36, .34], face: 14, hat: 'bonnet', basket: 1 });             // picking olives, as in his canvases of that December
  person(k, -21, 80.8, 1.2, { coat: [.74, .62, .36], skirt: [.3, .38, .5], face: 10, hat: 'scarf' });
}
