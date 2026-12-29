// The places: each painting rebuilt as somewhere to stand, wearing its own brushwork.
import { THREE, U, scene, Kit, INK, rng, height, solidBox, solidCircle, inflate, Cards, tex, paint, hex, lerp, WATER_Y } from './core.js';
import { blob, rect, trail, buildGround, buildWater } from './sky.js';
import * as F from './flora.js';
import { details, chimneys } from './details.js';
const r = rng(5), R = (a, b) => a + (b - a) * r(), pick = a => a[r() * a.length | 0], PI = Math.PI;

// yaw: 0 looks north (-z), PI/2 looks west, -PI/2 east, PI south
export const PLACES = [
  { id: 'cafe', title: 'Café Terrace at Night', year: 'Arles, September 1888', home: 'Kröller-Müller Museum, Otterlo', img: 'cafe', sky: 'rhone', at: [1.6, -6.5, .16, .05], c: [0, -16], r: 24, easel: [4.6, -7.5, -.5],
    text: 'Vincent painted this on the spot, at night, and was proud that it held no black: only blues, violets and greens around the gaslight. It is the first of his starry skies.' },
  { id: 'yellow', title: 'The Yellow House', year: 'Arles, September 1888', home: 'Van Gogh Museum, Amsterdam', img: 'yellow', sky: 'rhone', at: [3.5, 13.5, -1.36, .1], c: [10, 7], r: 15, easel: [7, 17, -.75],
    text: 'He rented the right-hand part of this house, with the green door, and dreamed of an artists’ colony here. Gauguin came for nine weeks. The door is open: his bedroom is inside.' },
  { id: 'bedroom', title: 'The Bedroom', year: 'Arles, first painted October 1888', home: 'Three versions: Amsterdam, Chicago and Paris', img: 'bedroom', sky: 'rhone', at: [18.75, 6.7, -1.6, -.12], c: [22.5, 7.5], r: 4.4, inside: [18.1, 3, 26.8, 11.9],
    text: 'Simple furniture, tilted floor, no shadows. Vincent wanted the colour alone to suggest rest. He liked it enough to paint it three times.' },
  { id: 'nightcafe', title: 'The Night Café', year: 'Arles, September 1888', home: 'Yale University Art Gallery, New Haven', img: 'nightcafe', sky: 'rhone', at: [-18.6, 10.2, 1.38, -.06], c: [-24, 8], r: 8, inside: [-32, 2, -17, 15],
    text: 'He sat up three nights to paint it, trying to “express the terrible passions of humanity by means of red and green”. It is the café where he had lodged on Place Lamartine.' },
  { id: 'rhone', title: 'Starry Night over the Rhône', year: 'Arles, September 1888', home: 'Musée d’Orsay, Paris', img: 'rhone', sky: 'rhone', at: [49.5, 9, -1.57, .06], c: [54, 8], r: 26, easel: [47.5, 14, -1.1],
    text: 'Gaslight on the river, minutes from the Yellow House. The Great Bear hangs over the town, and two lovers walk the bank.' },
  { id: 'starry', title: 'The Starry Night', year: 'Saint-Rémy, June 1889', home: 'Museum of Modern Art, New York', img: 'starry', sky: 'starry', at: [1, -73, -.1, .2], c: [8, -108], r: 50, easel: [5, -73, -.55],
    text: 'Painted from memory of the view through his asylum window. The village is imagined; its spire looks more Dutch than Provençal. Stand still and watch the sky.' },
  { id: 'church', title: 'The Church at Auvers', year: 'Auvers-sur-Oise, June 1890', home: 'Musée d’Orsay, Paris', img: 'church', sky: 'church', at: [-66.5, -48.5, 0, .16], c: [-66, -66], r: 27, easel: [-61, -50, -.5],
    text: 'In the last weeks of his life he painted the church as if it were breathing: no straight lines, a sky of pure cobalt, and a path that splits in two.' },
  { id: 'crows', title: 'Wheatfield with Crows', year: 'Auvers-sur-Oise, July 1890', home: 'Van Gogh Museum, Amsterdam', img: 'crows', sky: 'crows', at: [-78, -4, 1.57, .02], c: [-104, -4], r: 38, easel: [-76.5, .5, 1.05],
    text: 'Three paths, and none of them leaves the field. It is often called his last painting. It probably is not, but it was among the last.' },
  { id: 'cypress', title: 'Wheat Field with Cypresses', year: 'Saint-Rémy, summer 1889', home: 'Versions in New York and London', img: 'cypress', sky: 'cypress', at: [-62, 56, 1.66, .08], c: [-84, 58], r: 33, easel: [-61, 61, 1.2],
    text: 'He thought cypresses “beautiful as regards lines and proportions, like an Egyptian obelisk”, and was surprised nobody had painted them the way he saw them.' },
  { id: 'olive', title: 'Olive Trees with Yellow Sky and Sun', year: 'Saint-Rémy, November 1889', home: 'Minneapolis Institute of Art', img: 'olive', sky: 'olive', at: [-10, 68, 2.2, .06], c: [-24, 82], r: 23, easel: [-6.5, 71, 1.7],
    text: 'The sun sits in the west, yet the shadows fall as if it were elsewhere: he worked in the grove at different hours and kept them all. The sower striding here comes from another canvas.' },
  { id: 'irises', title: 'Irises', year: 'Saint-Rémy, May 1889', home: 'J. Paul Getty Museum, Los Angeles', img: 'irises', sky: 'garden', at: [15.5, 41.5, -2.3, -.22], c: [21, 47], r: 10, easel: [13.2, 46, -1.6],
    text: 'Begun in his first week at the asylum, in its overgrown garden. Every flower is different. Look for the single white one.' },
  { id: 'sunflowers', title: 'Sunflowers', year: 'Arles, August 1888 and January 1889', home: 'Versions in London, Amsterdam, Munich, Tokyo and Philadelphia', img: 'sunflowers', sky: 'garden', at: [28.4, 50.2, -2.05, .0], c: [40, 56], r: 11, easel: [29.4, 57, -1.4],
    text: 'Painted to decorate Gauguin’s room in the Yellow House, in a rush because “the flowers wilt quickly”. Walk in: they are taller than you are.' },
  { id: 'peach', title: 'Pink Peach Tree', year: 'Arles, spring 1888', home: 'Kröller-Müller Museum, Otterlo', img: 'peach', sky: 'garden', at: [16, 70.5, -2.9, .1], c: [22, 80], r: 13, easel: [11.8, 73, -2.2],
    text: 'He had arrived in snow, and weeks later the orchards broke into flower. He inscribed this one “Souvenir de Mauve” for his late teacher Anton Mauve.' },
  { id: 'boats', title: 'Fishing Boats on the Beach', year: 'Saintes-Maries-de-la-Mer, June 1888', home: 'Van Gogh Museum, Amsterdam', img: 'boats', sky: 'beach', at: [16.5, 97, -2.45, 0], c: [27, 106], r: 21, easel: [13, 98.5, -2],
    text: 'He drew the boats in a single hour one morning, before the fishermen put out to sea, and painted them back in Arles.' },
  { id: 'tarascon', title: 'The Painter on the Road to Tarascon', year: 'Arles, July 1888', home: 'Lost, believed burned in the Second World War', img: 'tarascon', sky: 'garden', at: [2.5, 33, 2.85, 0], c: [-1, 42], r: 10, easel: [4.5, 36, 2.2],
    text: 'Vincent himself, loaded with canvas and paints, walking out to work. The original has not been seen since 1945. Here he still has the road to himself.' },
];

const WIN = 0xffc23a, LIT = [1.25, .95, .42];
export function build() {
  layGround(); buildGround(); buildWater();
  const k = new Kit();
  cafe(k); eastSide(k); yellowHouse(k); nightCafe(k); townEdge(k); quay(k); village(k); church(k); fields(k); garden(k); beach(k); easels(k); details(k); k.build();
}

function layGround() {
  blob('bluehill', 10, -120, 75, 52); blob('bluehill', 0, -230, 300, 48); blob('bluehill', -235, -60, 62, 260); blob('bluehill', 62, 0, 16, 66); blob('bluehill', 0, -66, 30, 22);
  blob('bluehill', 10, -165, 150, 50); blob('wheat', -215, -8, 90, 105); blob('wheat', -105, -4, 41, 33); blob('wheat', -86, 60, 34, 26); blob('soil', -24, 83, 27, 21); blob('irissoil', 22, 48, 11, 9); blob('irissoil', 40, 56, 12, 10); blob('bloomground', 24, 80, 18, 11);
  lay2('beach');
  blob('sand', 6, 6, 27, 16); blob('sand', 34, 18, 22, 6); rect('cobble', -7, -62, 7, 4); blob('cobble', 0, -2, 11, 9); trail('sand', [[14, 18], [30, 19], [41, 17]], 7);
  trail('cobble', [[0, -40], [0, -60], [1, -72]], 6); trail('path', [[1, -72], [4, -88], [8, -104], [16, -114], [24, -124]], 3); trail('path', [[-4, -58], [-30, -52], [-54, -44], [-66, -46]], 4);
  trail('path', [[-66, -46], [-74, -54], [-81, -62], [-82, -78]], 3.6); trail('path', [[-66, -46], [-58, -54], [-51, -62], [-50, -78]], 3.6);
  trail('sand', [[-14, 18], [-38, 14], [-60, 2], [-76, -4]], 5); for (const [q, w] of [['meadow', 1.7], ['irissoil', .8]]) { trail(q, [[-76, -4], [-92, -5], [-108, -1], [-122, -6]], 3.2 * w); trail(q, [[-78, -3], [-84, 9], [-98, 19], [-116, 22]], 3 * w); trail(q, [[-78, -5], [-86, -17], [-100, -26], [-118, -27]], 3 * w); } trail('path', [[-68, -44], [-72, -28], [-78, -5]], 3.6);
  trail('path', [[-60, 2], [-58, 24], [-60, 46], [-60, 58]], 3.4); trail('path', [[-60, 56], [-76, 60], [-90, 70], [-106, 72]], 2.6);
  trail('sand', [[0, 16], [2, 32], [0, 46], [-2, 62], [-7, 68]], 4.4); trail('soil', [[-7, 68], [-22, 80], [-36, 88]], 3); trail('path', [[-60, 58], [-50, 64], [-44, 68]], 3); trail('soil', [[-44, 68], [-34, 72], [-22, 80]], 3); trail('path', [[0, 42], [12, 42], [16, 48], [26, 53], [31, 56], [44, 57], [51, 52]], 2.4); trail('path', [[-2, 62], [10, 68], [22, 78], [38, 84]], 2.8); trail('path', [[14, 71], [12, 86], [18, 98]], 3); trail('sand', [[51, 52], [52, 34], [48, 18]], 3.4);
}
function lay2(kind) { for (let x = -260; x < 90; x += 8) blob(kind, x, 109 + 4 * Math.sin(x * .05) * .6, 9, 17); }

// ---------- furniture ----------
export function table(k, x, z, y = 0, rad = .42, top = [1.05, 1.02, .9]) { k.lathe('plain', x, z, [[0, y + .78], [rad, y + .78], [rad, y + .74], [0, y + .73]], { n: 12, c: top }); k.lathe('plain', x, z, [[.05, y + .74], [.035, y + .3], [.22, y]], { n: 6, c: INK }); solidCircle(x, z, rad * .8); }
export function chair(k, x, z, ry, y = 0, wood = [1, .72, .25], seat = 'rush', s = 1) {
  k.at(x, y, z, ry, () => { const L = (a, b, w = .026) => k.line(a.map(v => v * s), b.map(v => v * s), w * s * 1.15, wood, 'wood');
    for (const [a, b] of [[-.2, .2], [.2, .2]]) L([a, 0, b], [a, .46, b]); for (const a of [-.2, .2]) L([a, 0, -.2], [a * 1.05, .98, -.27]);
    k.box(seat, 0, .43 * s, 0, .46 * s, .05 * s, .46 * s, { s: .8, c: seat === 'rush' ? undefined : wood }); for (const h of [.62, .76, .9]) L([-.21, h, -.24], [.21, h, -.24], .03); for (const h of [.16, .28]) { L([-.2, h, .2], [.2, h, .2], .018); L([-.2, h, -.2], [-.2, h, .2], .018); L([.2, h, -.2], [.2, h, .2], .018); } });
}
export function person(k, x, z, ry, { y = height(x, z), coat = [.16, .2, .4], legs = [.12, .13, .25], skirt, hat, skin = [.95, .68, .42], sit = 0, slump = 0 } = {}) {
  if (!sit) solidCircle(x, z, .3);
  k.at(x, y - (sit ? .36 : 0), z, ry, () => {
    if (skirt) k.lathe('plain', 0, 0, [[.34, .02], [.3, .4], [.17, .95]], { n: 9, c: skirt });
    else if (sit) for (const a of [-.1, .1]) k.tube('plain', [[a, .85, 0], [a, .84, .42], [a, .38, .46]], [.1, .085, .06], { n: 5, c: legs });
    else for (const a of [-.1, .1]) k.tube('plain', [[a, .95, 0], [a, .5, a * .6], [a, .03, a * 1.4]], [.11, .08, .06], { n: 5, c: legs });
    const f = slump * .35; k.tube('plain', [[0, .84, 0], [0, 1.1, f * .4], [0, 1.4, f], [0, 1.5, f * 1.1]], [.19, .21, .2, .08], { n: 8, c: coat });
    for (const a of [-1, 1]) k.tube('plain', [[a * .2, 1.4, f], [a * .28, 1.16, f + .05], [a * .16, 1.02, f + .3]], [.075, .065, .045], { n: 5, c: coat });
    const hy = 1.64 - slump * .22, hz = f * 1.5; k.ball('plain', 0, hy, hz, .115, { sy: 1.15, c: skin });
    k.ball('plain', 0, hy + .045, hz - .03, .122, { sy: .95, c: hat === 'none' ? [.5, .3, .1] : [.14, .1, .1] });
    const D = [.09, .05, .04], w = Math.sin(x * 12.9 + z * 7.3), low = c => c.map(v => v * .55), F0 = hz + .108;      // a face in a few strokes
    for (const a of [-1, 1]) { k.ball('plain', a * .042, hy + .012, F0 - .006, .013, { n: 5, c: D }); k.line([a * .02, hy + .045, F0], [a * .066, hy + .04, F0 - .018], .007, D); k.ball('plain', a * .112, hy, hz, .026, { n: 5, c: low(skin) });
      k.ball('plain', a * .155, 1.01, f + .33, .045, { n: 6, c: skin }); if (!skirt) k.tube('plain', sit ? [[a * .1, .4, .44], [a * .1, .37, .62]] : [[a * .1, .05, a * .14 - .06], [a * .1, .04, a * .14 + .17]], [.065, .045], { n: 6, c: [.12, .08, .07] }); }
    k.tube('plain', [[0, hy + .025, F0 - .005], [0, hy - .025, F0 + .024]], [.012, .019], { n: 5, c: skin.map(v => v * .92) }); k.line([-.032, hy - .062, F0 - .004], [.032, hy - .062, F0 - .004], .009, [.5, .14, .1]);
    if (!skirt && w > -.2) { k.tube('plain', [[-.055, hy - .05, F0 - .004], [0, hy - .038, F0 + .012], [.055, hy - .05, F0 - .004]], [.008, .017, .008], { n: 5, c: w > .5 ? [.5, .24, .07] : D }); if (w > .5) k.ball('plain', 0, hy - .1, F0 - .045, .058, { n: 7, c: [.5, .24, .07] }); }
    if (skirt) k.ball('plain', 0, hy + .06, hz - .13, .065, { n: 7, c: [.16, .1, .08] }); k.line([-.09, 1.46, f + .1], [0, 1.33, f + .19], .018, [.95, .92, .82]); k.line([.09, 1.46, f + .1], [0, 1.33, f + .19], .018, [.95, .92, .82]); if (!skirt) for (const q of [1.24, 1.15]) k.ball('plain', 0, q, f * .7 + .205, .013, { n: 5, c: [.85, .7, .35] }); else k.lathe('plain', 0, 0, [[.185, .93], [.19, 1]], { n: 9, c: low(skirt) });
    if (hat && hat !== 'none') k.lathe('plain', 0, hz, [[.128, hy + .085], [.125, hy + .13]], { n: 9, c: low(hat) });
    if (hat && hat !== 'none') k.lathe('plain', 0, hz, [[.25, hy + .05], [.13, hy + .08], [.12, hy + .2], [0, hy + .22]], { n: 9, c: hat }); });
}
function lampGlow(set, x, y, z, s) { set.add([x, y, z], [s, 0, 0], [0, s, 0], [0, 0, 1, 1], [1.25, 1.2, 1], -9); }
function windowAt(k, m, x, y, z, w, h, ry, { c, shut } = {}) { k.at(x, y, z, ry, () => { k.quad(m, [-w / 2, 0, .04], [w / 2, 0, .04], [w / 2, h, .04], [-w / 2, h, .04], [0, 0, 1, 1], c); k.box('plain', 0, -.13, .09, w + .24, .09, .2, { c: [.42, .42, .5] }); k.loop([[-w / 2, 0, .05], [w / 2, 0, .05], [w / 2, h, .05], [-w / 2, h, .05]], .035); if (m === 'plain!') { k.line([0, 0, .06], [0, h, .06], .025); k.line([-w / 2, h * .5, .06], [w / 2, h * .5, .06], .025); }
  if (shut) for (const a of [-1, 1]) { const X = a * (w * .5 + w * .27); k.quad(shut, [X - w * .25, -.05, .06], [X + w * .25, -.05, .06], [X + w * .25, h + .05, .06], [X - w * .25, h + .05, .06], a < 0 ? [0, 0, 1, 1] : [1, 0, 0, 1]); } }); }
function gable(k, x, z, w, d, y, h, m, { ry = 0, wall, over = .35, c, s = 2.4 } = {}) { // ridge along local z
  k.at(x, y, z, ry, () => { const a = w / 2 + over, b = d / 2 + over, e = -over * h / (w / 2);
    k.wall(m, [-a, e, b], [-a, e, -b], [0, h, -b], [0, h, b], s, c).wall(m, [a, e, -b], [a, e, b], [0, h, b], [0, h, -b], s, c);
    if (wall) for (const q of [1, -1]) k.tri(wall, [-w / 2, 0, q * d / 2], [w / 2, 0, q * d / 2], [0, h, q * d / 2], [0, 0], [w / 3, 0], [w / 6, h / 3]);
    for (const q of [b, -b]) { k.line([-a, e, q], [0, h, q], .06); k.line([a, e, q], [0, h, q], .06); } k.line([0, h, -b], [0, h, b], .07); k.line([-a, e, -b], [-a, e, b], .06); k.line([a, e, -b], [a, e, b], .06); });
}
function darkHouse(k, x, z, w, d, h, { m = 'night', c = [1.7, 1.75, 2.1], face = [], lit = .4, roof = 'slate', rc = [.4, .5, .85], rh = 2.5, ry = 0 } = {}) {
  k.at(x, height(x, z) - .4, z, ry, () => { k.box(m, 0, 0, 0, w, h + .4, d, { c, ink: .05, s: 5 }); k.solid(0, 0, w, d); gable(k, 0, 0, w, d, h + .4, rh, roof, { wall: m, c: rc });
    const cx = w * .22, cz = -d * .24; k.box(m, cx, h + .4 + rh * .3, cz, .62, rh * .7 + .7, .62, { c, ink: .035 }); k.box('plain', cx, h + 1.1 + rh, cz, .76, .12, .76, { c: [.3, .3, .42] }); k.lathe('plain', cx, cz, [[.13, h + 1.2 + rh], [.1, h + 1.55 + rh]], { n: 7, c: [.6, .3, .2] });
    if (Math.sin(x * 3.1 + z * 1.7) > .1) chimneys.push([x + cx * Math.cos(ry) + cz * Math.sin(ry), height(x, z) + h + 1.2 + rh, z - cx * Math.sin(ry) + cz * Math.cos(ry), 0]);
    { const f = face[0], side = f === 'e' || f === 'w', L = side ? d : w, n = Math.max(1, Math.floor(L / 2.6)), t = n % 2 ? L / n / 2 : 0, [px, pz, yaw] = f === 'e' ? [w / 2, -t, PI / 2] : f === 'w' ? [-w / 2, t, -PI / 2] : f === 's' ? [t, d / 2, 0] : [-t, -d / 2, PI];
      if (f) k.at(px, .4, pz, yaw, () => { k.quad('wood', [-.5, 0, .07], [.5, 0, .07], [.5, 2.15, .07], [-.5, 2.15, .07], [0, 0, .6, 1], [.35, .5, .75]); k.loop([[-.5, 0, .08], [.5, 0, .08], [.5, 2.15, .08], [-.5, 2.15, .08]], .045); k.ball('plain', .36, 1.02, .12, .04, { n: 5, c: [.9, .7, .25] }); k.box('stone', 0, -.12, .3, 1.3, .16, .55, { c: [.6, .68, .95] }); for (const q of [-.25, .25]) k.line([q, .15, .085], [q, 1.95, .085], .012); }); }
    for (const f of face) { const side = f === 'e' || f === 'w', L = side ? d : w, n = Math.max(1, Math.floor(L / 2.6)); for (let fl = 0; fl < Math.floor(h / 2.9); fl++) for (let i = 0; i < n; i++) { const t = (i + .5) / n * L - L / 2, on = r() < lit, y = 1.4 + fl * 2.9; const [px, pz, yaw] = f === 'e' ? [w / 2, -t, PI / 2] : f === 'w' ? [-w / 2, t, -PI / 2] : f === 's' ? [t, d / 2, 0] : [-t, -d / 2, PI]; windowAt(k, 'plain' + (on ? '!' : ''), px, y, pz, .85, 1.35, yaw, { c: on ? pick([[1.3, .75, .15], [1.3, 1, .3], [1.25, .6, .15]]) : [.12, .16, .3] }); } } });
}
export function sign(text, w, h, fg = '#f6d365', bg = '#1b3a2a') { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 512, c.height); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = c.height * .66; x.font = `${s}px Caveat Brush, Georgia, serif`; s *= Math.min(1, 470 / x.measureText(text).width); x.font = `${s}px Caveat Brush, Georgia, serif`; x.fillText(text, 256, c.height * .54); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); }
export function put(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return o; }

// ---------- Café Terrace at Night ----------
function cafe(k) {
  const X = -6, z0 = -31, z1 = -13, o = [1, .5, .22];
  k.wall('cafewall', [X, 0, z1], [X, 0, z0], [X, 4.9, z0], [X, 4.9, z1], 3.2, [1.15, 1.12, 1]).wall('lilac', [X, 4.9, z1], [X, 4.9, z0], [X, 10, z0], [X, 10, z1], 4, [.95, .95, 1.05]);
  k.box('lilac', -12.05, 0, (z0 + z1) / 2, 11.9, 10, z1 - z0, { s: 4, c: [.6, .65, .85] }); solidBox(-12, (z0 + z1) / 2, 12, z1 - z0); gable(k, -12, (z0 + z1) / 2, 12, z1 - z0, 10, 2.6, 'slate', { wall: 'lilac', c: [.5, .55, .9] });
  for (let i = 0; i < 5; i++) windowAt(k, 'shutter', X, 6.1, -15 - i * 3.6, 1.5, 2.4, PI / 2, { c: [1.3, 1.3, 1.3] });
  k.box('awning', -3.6, 0, (z0 + z1) / 2, 4.8, .14, z1 - z0 - .6, { s: 2.4, c: o, ink: .03 });       // the glowing terrace floor
  k.wall('awning', [X, 4.75, z1 + .3], [-1.3, 3.35, z1 + .3], [-1.3, 3.35, z0 - .2], [X, 4.75, z0 - .2], 5, [1.12, 1.05, .85], [1.12, 1.05, .85]);
  k.wall('awning', [-1.3, 2.72, z1 + .3], [-1.3, 2.72, z0 - .2], [-1.3, 3.36, z0 - .2], [-1.3, 3.36, z1 + .3], 3, [1, .92, .7]);
  for (const z of [z1 + .3, z0 - .2]) { k.tri('awning', [X, 3.35, z], [-1.3, 3.35, z], [X, 4.75, z], [0, 0], [1, 0], [0, .4], [1, .9, .7]); k.line([X, 4.75, z], [-1.3, 3.35, z], .045); k.line([-1.3, 2.72, z], [-1.3, 3.36, z], .035); }
  k.line([-1.3, 3.36, z1 + .3], [-1.3, 3.36, z0 - .2], .04).line([-1.3, 2.72, z1 + .3], [-1.3, 2.72, z0 - .2], .03);
  for (let i = 0; i < 5; i++) { const z = -15 - i * 3.5; if (i % 2) { k.quad('cafedoor', [X + .04, .14, z + .7], [X + .04, .14, z - .7], [X + .04, 2.9, z - .7], [X + .04, 2.9, z + .7], [0, .35, 1, 1], [1.15, 1.1, 1]); k.loop([[X + .05, .14, z + .7], [X + .05, .14, z - .7], [X + .05, 2.9, z - .7], [X + .05, 2.9, z + .7]], .04, [.45, .2, .05]); } else windowAt(k, 'plain!', X, 1, z, 1.7, 1.9, PI / 2, { c: [1.3, 1.02, .4] }); }
  const G = new Cards('lamp', { maxDist: 200 }); lampGlow(G, -5.1, 3.5, -15.6, 1.9); lampGlow(G, -5.1, 3.4, -26, 1.5);
  for (const z of [-15.6, -26]) { k.line([X, 3.9, z], [-5.1, 3.9, z], .03); k.lathe('plain!', -5.1, z, [[.08, 3.25], [.2, 3.6], [.1, 3.8]], { n: 6, c: [1.4, 1.25, .7] }); }
  G.build();
  const T = [[-4.9, -15], [-3.2, -14.7], [-2.1, -17], [-4.4, -18], [-2.7, -20], [-4.7, -21.4], [-2.2, -23], [-4, -24.8], [-2.6, -27], [-4.6, -28.6], [.6, -16.4], [.9, -20.6]];
  T.forEach(([x, z], i) => { const y = x < -1.2 ? .14 : 0; table(k, x, z, y); for (const a of [R(0, 1), R(2.4, 3.6)]) { const cx = x + Math.sin(a) * .78, cz = z + Math.cos(a) * .78; chair(k, cx, cz, a + PI, y, [1, .62, .2]); if (i > 2 && i < 10 && r() < .62) person(k, cx, cz, a + PI, { y: y + .06, sit: 1, coat: pick([[.13, .16, .32], [.3, .16, .12], [.12, .3, .26], [.4, .3, .12]]), hat: pick([undefined, [.12, .12, .2], [.8, .6, .2]]) }); } });
  person(k, -3.5, -22.2, .1, { y: .14, coat: [1.1, 1.08, 1], legs: [.95, .93, .85] });               // the waiter in white
  // the blue doorway that frames the left of the picture
  k.box('lilac', -9.5, 0, -10.2, 7, 8.5, 4.6, { s: 3, c: [.3, .42, .9], ink: .06 }); solidBox(-9.5, -10.2, 7, 4.6); gable(k, -9.5, -10.2, 7, 4.6, 8.5, 1.8, 'slate', { ry: PI / 2, c: [.5, .55, .9] });
  windowAt(k, 'plain!', -7.5, .9, -7.9, 1.8, 2.4, 0, { c: [1.2, 1.05, .45] }); windowAt(k, 'plain!', X, .9, -10.2, 1.7, 2.4, PI / 2, { c: [1.2, 1.05, .45] }); k.box('lilac', -9.5, 3.7, -10.2, 7.3, .45, 4.9, { c: [.25, .38, .85], ink: .04 });
  for (const [x, z, a, o] of [[2.6, -24, 2.6, { coat: [.7, .15, .1] }], [3.4, -24.4, 2.4, { coat: [.5, .5, .2], skirt: [.75, .7, .4] }], [1.6, -30, .2, { coat: [.8, .4, .12] }], [4.4, -31, 3, {}], [2.2, -38, .4, { coat: [.2, .4, .3], skirt: [.2, .35, .3] }]]) person(k, x, z, a, o);
}
function eastSide(k) {
  darkHouse(k, 12.5, -28, 12, 14, 8.6, { face: ['w', 's'], lit: .5 });
  k.quad('shopwin', [6.34, .2, -34.4], [6.34, .2, -21.6], [6.34, 3.5, -21.6], [6.34, 3.5, -34.4], [1, 0, 0, 1], [1.35, 1.25, 1.1]); k.box('plain', 6, 3.5, -28, 1.4, .25, 13.2, { c: [.14, .2, .4], ink: .04 });
  darkHouse(k, 13, -44, 13, 16, 11, { face: ['w'], lit: .35, c: [1.3, 1.4, 1.9] }); darkHouse(k, 11.5, -57, 9, 9, 7, { face: ['w', 'n'], lit: .3 });
  darkHouse(k, -11.5, -40, 10, 14, 12, { face: ['e'], lit: .35, c: [1.3, 1.4, 2] }); darkHouse(k, -12, -53, 9, 11, 8, { face: ['e', 'n'], lit: .35 });
  k.box('night', -13, 0, -47, 3.4, 17, 3.4, { c: [1.2, 1.3, 1.9], ink: .05 }); k.lathe('slate', -13, -47, [[2.4, 17], [1.2, 19], [.9, 20.5], [0, 24]], { n: 6, c: [.4, .5, .9] });
  darkHouse(k, 14, -13, 9, 8, 7, { face: ['w', 's'], lit: .5, m: 'lilac', c: [.6, .68, .95] });
}
// ---------- The Yellow House, with The Bedroom inside ----------
function yellowHouse(k) {
  const x = 18, z0 = 2, z1 = 12, H = 8, w = z1 - z0, U1 = .575, U2 = .79, V = .47, zu = u => z0 + u * w, F0 = [1.06, 1.05, 1];
  k.quad('yfront', [x, 0, z0], [x, 0, zu(U1)], [x, H, zu(U1)], [x, H, z0], [0, 0, U1, 1], F0).quad('yfront', [x, 0, zu(U2)], [x, 0, z1], [x, H, z1], [x, H, zu(U2)], [U2, 0, 1, 1], F0).quad('yfront', [x, H * V, zu(U1)], [x, H * V, zu(U2)], [x, H, zu(U2)], [x, H, zu(U1)], [U1, V, U2, 1], F0);
  k.tri('ygable', [x, H, z0], [x, H, z1], [x, H + 2.3, zu(.46)], [.02, .03], [.98, .03], [.46, .93], F0);
  k.quad('yside', [x, 0, z1], [x + 6, 0, z1], [x + 6, H, z1], [x, H, z1], [0, .02, 1, 1]).quad('yside', [x + 6, 0, z1], [x + 10, 0, z1], [x + 10, H, z1], [x + 6, H, z1], [.3, .02, 1, 1]);
  k.wall('ywall', [28, 0, z1], [28, 0, z0], [28, H, z0], [28, H, z1]).wall('ywall', [28, 0, z0], [x, 0, z0], [x, H, z0], [28, H, z0]);
  const ap = [H + 2.3, zu(.46)]; k.wall('roof', [x - .4, H - .15, z1 + .4], [28.4, H - .15, z1 + .4], [28.4, ...ap], [x - .4, ...ap], 3).wall('roof', [x - .4, H - .15, z0 - .4], [28.4, H - .15, z0 - .4], [28.4, ...ap], [x - .4, ...ap], 3); k.tri('ywall', [28, H, z0], [28, H, z1], [28, ...ap], [0, 0], [3, 0], [1.5, .8]);
  for (const z of [z0 - .4, z1 + .4]) k.line([x - .4, H - .15, z], [x - .4, ...ap], .07); k.line([x - .4, ...ap], [28.4, ...ap], .07); k.line([x - .4, H - .15, z1 + .4], [28.4, H - .15, z1 + .4], .07); k.line([x, 0, z1], [x, H, z1], .05); k.line([x, 0, z0], [x, H, z0], .05);
  const d0 = zu(U1), d1 = zu(U2); k.quad('yfront', [x - .02, 0, d1], [x - 1.55, 0, d1 + 1.2], [x - 1.55, H * V, d1 + 1.2], [x - .02, H * V, d1], [U1, 0, U2, V - .01]); k.line([x - .03, 0, d0], [x - .03, H * V, d0], .06, [.1, .25, .12]).line([x - .03, 0, d1], [x - .03, H * V, d1], .06, [.1, .25, .12]).line([x - .03, H * V, d0], [x - .03, H * V, d1], .07, [.1, .25, .12]);
  // walls of the room are solid too
  const X0 = 18.3, X1 = 26.6, Z0 = 3.2, Z1 = 11.7, h = 3.7, B = [1.02, 1.02, 1.02];
  solidBox(18.15, (z0 + d0) / 2, .4, d0 - z0); solidBox(18.15, (d1 + z1) / 2, .4, z1 - d1); solidBox(23, 2.6, 10, 1.2); solidBox(23, 12, 10, .6); solidBox(27.4, 7, 1.6, 10);
  k.wall('floor', [X0 - .3, .06, Z1], [X1, .06, Z1], [X1, .06, Z0], [X0 - .3, .06, Z0], 4).wall('plain', [X0, h, Z1], [X1, h, Z1], [X1, h, Z0], [X0, h, Z0], 4, [.86, .9, .84]);
  k.wall('bluewall', [X1, 0, Z0], [X1, 0, Z1], [X1, h, Z1], [X1, h, Z0], 3, B).wall('bluewall', [X0, 0, Z0], [X1, 0, Z0], [X1, h, Z0], [X0, h, Z0], 3, [.93, .95, 1]).wall('bluewall', [X1, 0, Z1], [X0, 0, Z1], [X0, h, Z1], [X1, h, Z1], 3, [.95, .97, 1]);
  k.wall('bluewall', [X0, 0, Z0], [X0, 0, d0], [X0, h, d0], [X0, h, Z0], 3, B).wall('bluewall', [X0, 0, d1], [X0, 0, Z1], [X0, h, Z1], [X0, h, d1], 3, B); k.quad('plain', [x, 0, d0], [X0, 0, d0], [X0, h, d0], [x, h, d0], undefined, [.9, .85, .5]).quad('plain', [x, 0, d1], [X0, 0, d1], [X0, h, d1], [x, h, d1], undefined, [.9, .85, .5]);
  k.loop([[X1 - .02, .06, Z0], [X1 - .02, .06, Z1], [X1 - .02, h, Z1], [X1 - .02, h, Z0]], .03, [.2, .25, .45]);
  const back = (m, z, y, w, hh, t = 0) => { const X = X1 - .06, X_ = X - t; k.quad(m, [X_, y, z - w / 2], [X_, y, z + w / 2], [X, y + hh, z + w / 2], [X, y + hh, z - w / 2]); }, right = (m, x, y, w, hh) => k.quad(m, [x - w / 2, y, Z1 - .14], [x + w / 2, y, Z1 - .14], [x + w / 2, y + hh, Z1 - .05], [x - w / 2, y + hh, Z1 - .05], [1, 0, 0, 1]);
  back('bwin', 6, 1.35, 1.75, 2.2); back('pic1', 4.1, 1.65, .75, 1.05, .1); back('pic2', 9.4, 2.35, 1.3, .92, .16); k.box('wood', X1 - .08, 1.95, 9.3, .1, .13, 2.6, { ink: .015 });
  k.quad('pic3', [23.6, 2.35, Z1 - .2], [24.4, 2.35, Z1 - .2], [24.4, 3.35, Z1 - .08], [23.6, 3.35, Z1 - .08]).quad('pic4', [22.3, 2.35, Z1 - .2], [23.1, 2.35, Z1 - .2], [23.1, 3.35, Z1 - .08], [22.3, 3.35, Z1 - .08]).quad('pic6', [22.2, 1.6, Z1 - .1], [23.1, 1.6, Z1 - .1], [23.1, 2.2, Z1 - .06], [22.2, 2.2, Z1 - .06]);
  k.quad('bdoorR', [19.6, .06, Z1 - .05], [20.7, .06, Z1 - .05], [20.7, 2.7, Z1 - .05], [19.6, 2.7, Z1 - .05]).quad('bdoorR', [23.4, .06, Z0 + .05], [24.6, .06, Z0 + .05], [24.6, 2.7, Z0 + .05], [23.4, 2.7, Z0 + .05]);
  for (const [i, z] of [8.6, 9.1, 9.6].entries()) k.tube('plain', [[X1 - .2, 1.95, z], [X1 - .25, 1.4, z], [X1 - .2, .95, z + .05]], [.05, .17, .13], { c: [[.5, .62, .9], [.35, .45, .75], [.6, .7, .9]][i], n: 6 });
  // the bed
  const bx0 = 21.7, bx1 = 26.2, bz0 = 8.5, bz1 = 11.1, L = (bx0 + bx1) / 2, M = (bz0 + bz1) / 2; solidBox(L, M, bx1 - bx0, bz1 - bz0);
  k.box('wood', bx0 + .09, .3, M, .18, 1.35, bz1 - bz0, { ink: .014, s: 2.4 }); k.quad('footboard', [bx0 - .01, .06, bz0 - .06], [bx0 - .01, .06, bz1 + .06], [bx0 - .01, 1.86, bz1 + .06], [bx0 - .01, 1.86, bz0 - .06], [.012, 0, .96, .9]);
  for (const z of [bz0, bz1]) { k.box('wood', bx0 + .09, .06, z, .24, 1.85, .2, { ink: .014 }); k.box('wood', bx1 - .1, .06, z, .24, 2.05, .2, { ink: .014 }); k.box('wood', L, .32, z, bx1 - bx0, .5, .12, { ink: .014 }); }
  k.box('wood', bx1 - .1, .4, M, .16, 1.5, bz1 - bz0, { ink: .014 }); k.box('linen', L, .5, M, bx1 - bx0 - .3, .42, bz1 - bz0 - .16, { s: 1.6 }); k.box('blanket', L - .8, .52, M, 2.5, .5, bz1 - bz0 - .1, { s: 1.5, ink: .02 }); for (const z of [M - .6, M + .6]) k.ball('linen', bx1 - .75, 1.06, z, .5, { sy: .38, sz: 1.05, sx: .85, s: 1.2 });
  // table with jug and bowl, chairs, towel, and the sunflowers
  k.box('wood', 25.4, .82, 4.6, 1.3, .1, 1.7, { ink: .014, c: [1, .8, .8] }); for (const [a, b] of [[24.9, 3.95], [25.9, 3.95], [24.9, 5.25], [25.9, 5.25]]) k.box('wood', a, .06, b, .11, .78, .11, { ink: .016, c: [1, .75, .7] }); k.box('wood', 25.4, .62, 4.6, 1.05, .2, 1.45, { ink: .02, c: [1, .75, .7] }); solidBox(25.4, 4.6, 1.3, 1.7);
  k.lathe('plain', 25.6, 4.15, [[.09, .92], [.17, 1.06], [.08, 1.25], [.12, 1.36]], { c: [.55, .68, 1], n: 9 }).lathe('plain', 25.3, 5.1, [[.08, .92], [.24, 1.06], [.25, 1.08], [.1, .98]], { c: [.5, .62, .95], n: 10 }).lathe('plain', 25.65, 5.05, [[.06, .92], [.08, 1.15], [.03, 1.25]], { c: [.7, .85, .75], n: 7 });
  inflate('cut_sunflowers', .95, .2, m => { m.position.set(25.5, .92, 4.62); m.rotation.y = -PI / 2; });
  chair(k, 25.3, 7.1, -PI / 2 + .2, .06, [1.05, .8, .3], 'rush', 1.12); chair(k, 20.6, 4.1, -.5, .06, [1.05, .8, .3], 'rush', 1.2); solidCircle(20.6, 4.1, .35); solidCircle(25.3, 7.1, .3);
  k.quad('plain', [22, 1, Z0 + .1], [22.7, .95, Z0 + .1], [22.5, 2.7, Z0 + .06], [22.3, 2.7, Z0 + .06], [0, 0, .5, 1], [1.05, 1, .85]);
  // neighbours on Place Lamartine
  k.quad('pinkshop', [x, 0, -8], [x, 0, 2], [x, H, 2], [x, H, -8]); k.box('ywall', 23, 0, -3, 9.9, H, 9.98, { c: [1, .85, .55] }); solidBox(23, -3, 10, 10); gable(k, 23, -3, 10, 10, H, 2.1, 'roof', { ry: PI / 2, wall: 'ywall' });
  k.wall('plain', [x, 4.5, 1.2], [x - 1.7, 3.5, 1.2], [x - 1.7, 3.5, -7.2], [x, 4.5, -7.2], 3, [1.05, .68, .62]); k.line([x - 1.7, 3.5, 1.2], [x - 1.7, 3.5, -7.2], .04);
  k.box('ywall', 35, 0, 5, 11, 13, 12, { c: [1, .93, .7] }); solidBox(35, 5, 11, 12); k.quad('tallside', [29.5, 0, 11.03], [35, 0, 11.03], [35, 13, 11.03], [29.5, 13, 11.03]).quad('tallside', [35, 0, 11.03], [40.5, 0, 11.03], [40.5, 13, 11.03], [35, 13, 11.03]).quad('tallfront', [29.47, 7, -1], [29.47, 7, 11], [29.47, 13, 11], [29.47, 13, -1]).quad('tallside', [40.53, 0, 11], [40.53, 0, 5], [40.53, 13, 5], [40.53, 13, 11]).quad('tallside', [40.53, 0, 5], [40.53, 0, -1], [40.53, 13, -1], [40.53, 13, 5]); gable(k, 35, 5, 12, 11, 13, 2, 'roof', { ry: PI / 2, wall: 'ywall' });
  for (const [a, b] of [[31, 9], [39, 1]]) k.box('ywall', a, 13, b, .9, 3, 1.1, { ink: .04 });
  for (const [a, b, y, o] of [[13.5, 4.5, 1.2, { coat: [.35, .35, .3], hat: [.3, .25, .15] }], [12, 15.5, .3, { coat: [.2, .3, .6], skirt: [.4, .5, .8] }], [12.8, 16, .1, { coat: [.8, .5, .2], skirt: [.95, .65, .25] }], [15.5, -2, -.8, { coat: [.4, .2, .15], skirt: [.35, .4, .7] }]]) person(k, a, b, y, o);
  // the postman has come to sit in the square
  inflate('cut_roulin', 1.72, .34, m => { m.position.set(9.4, .32, 1.2); m.rotation.y = -.5; }); k.box('wood', 9.4, 0, 1.12, 1.2, .5, .62, { ink: .03 }); solidCircle(9.4, 1.2, .7);
}
// ---------- The Night Café ----------
function nightCafe(k) {
  const x0 = -32, x1 = -17, z0 = 2, z1 = 15, h = 4.7, d0 = 8.3, d1 = 10.7, dh = 2.9, W = [1.12, 1, 1];
  // outside
  k.wall('lilac', [x1, 0, z1], [x1, 0, d1], [x1, 7, d1], [x1, 7, z1], 4, [.85, .95, .8]).wall('lilac', [x1, 0, d0], [x1, 0, z0], [x1, 7, z0], [x1, 7, d0], 4, [.85, .95, .8]).wall('lilac', [x1, dh, d1], [x1, dh, d0], [x1, 7, d0], [x1, 7, d1], 4, [.85, .95, .8]);
  k.wall('lilac', [x0, 0, z1], [x1, 0, z1], [x1, 7, z1], [x0, 7, z1], 4, [.7, .8, .8]).wall('lilac', [x1, 0, z0], [x0, 0, z0], [x0, 7, z0], [x1, 7, z0], 4, [.7, .8, .8]).wall('lilac', [x0, 0, z0], [x0, 0, z1], [x0, 7, z1], [x0, 7, z0], 4, [.7, .8, .8]); gable(k, -24.5, 8.5, 13, 15, 7, 2.4, 'redroof', { ry: PI / 2, wall: 'lilac', c: [.8, .6, .6] });
  for (const z of [4, 6.6, 12.8]) { windowAt(k, 'plain!', x1, 1.1, z, 1.3, 1.8, PI / 2, { c: LIT, shut: 'shutter' }); windowAt(k, 'shutter', x1, 5, z, 1.1, 1.5, PI / 2, {}); } k.loop([[x1 + .04, 0, d1], [x1 + .04, 0, d0], [x1 + .04, dh, d0], [x1 + .04, dh, d1]], .07, [.1, .3, .15]);
  put(sign('Café de Nuit', 5, .95, '#ffe27a', '#7d1c12'), x1 + .1, 3.95, 9.5, PI / 2);
  solidBox(x1 - .15, (z0 + d0) / 2, .4, d0 - z0); solidBox(x1 - .15, (d1 + z1) / 2, .4, z1 - d1); solidBox(x0 + .1, 8.5, .6, 13); solidBox(-24.5, z0 + .1, 15, .6); solidBox(-24.5, z1 - .1, 15, .6);
  // inside
  const a0 = x0 + .3, a1 = x1 - .25, b0 = z0 + .3, b1 = z1 - .3; k.wall('cafefloor', [a0, .05, b1], [a1 + .3, .05, b1], [a1 + .3, .05, b0], [a0, .05, b0], 3.4, [1.12, 1.1, 1]).wall('greenceil', [a0, h, b1], [a1, h, b1], [a1, h, b0], [a0, h, b0], 5, [1, 1.05, 1]);
  const side = (A, B, m = 'redwall') => { k.wall('wainscot', [A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], 1.35, B[1]], [A[0], 1.35, A[1]], 2.6).wall(m, [A[0], 1.35, A[1]], [B[0], 1.35, B[1]], [B[0], h, B[1]], [A[0], h, A[1]], 3.2, W); k.line([A[0], 1.35, A[1]], [B[0], 1.35, B[1]], .035, [.35, .12, .05]); };
  side([a0, b1], [a0, b0]); side([a0, b0], [a1, b0]); side([a1, b1], [a0, b1]); side([a1, b0], [a1, d0]); side([a1, d1], [a1, b1]); k.wall('redwall', [a1, dh, d0], [a1, dh, d1], [a1, h, d1], [a1, h, d0], 3.2, W); for (const d of [d0, d1]) k.quad('plain', [x1, 0, d], [a1, 0, d], [a1, dh, d], [x1, dh, d], undefined, [.25, .45, .2]); k.quad('plain', [x1, dh, d0], [a1, dh, d0], [a1, dh, d1], [x1, dh, d1], undefined, [.25, .45, .2]);
  const back = (m, z, y, w, hh, c, o = .05) => k.quad(m, [a0 + o, y, z + w / 2], [a0 + o, y, z - w / 2], [a0 + o, y + hh, z - w / 2], [a0 + o, y + hh, z + w / 2], [0, 0, 1, 1], c);
  back('clock', 8.8, 3, 2.3, 1.65, [1.2, 1.2, 1.1]); back('backdoor', 9.3, 0, 1.5, 2.95, [1.1, 1.08, 1]); back('pic1', 12, 1.8, .9, 1, [.7, 1, .7]);
  k.quad('mirror', [-23.6, 1.7, b0 + .05], [-22.5, 1.7, b0 + .05], [-22.5, 4, b0 + .05], [-23.6, 4, b0 + .05], undefined, [1.1, 1.1, 1.05]);
  // counter with bottles and the pale bouquet
  k.box('counter', a0 + .8, .05, 6.6, 1, 1.15, 2.6, { ink: .04, s: 1.8 }); k.box('wood', a0 + .8, 1.2, 6.6, 1.15, .08, 2.8, { ink: .025, c: [.6, .5, .3] }); solidBox(a0 + .6, 6.6, 1.6, 2.7); for (let i = 0; i < 12; i++) k.lathe('plain', a0 + .6 + (i % 2) * .22, 5.5 + i * .19, [[.05, 1.28], [.05, 1.52], [.02, 1.6], [.02, 1.7]], { n: 6, c: pick([[.1, .2, .12], [.4, .15, .05], [.5, .5, .2], [.12, .12, .2]]) }); k.lathe('plain', a0 + .9, 6.6, [[.08, 1.28], [.12, 1.45], [.06, 1.6]], { c: [.6, .9, .4] }); k.ball('plain', a0 + .9, 1.88, 6.6, .32, { c: [1.05, .98, .8], n: 9 });
  // billiard table and its shadow
  k.at(-24.4, .05, 8.4, 0.12, () => { k.wall('cafefloor', [-2.5, .015, 1.6], [2.9, .015, 1.6], [2.9, .015, -1.1], [-2.5, .015, -1.1], 2.6, [.52, .38, .3]); k.box('wood', 0, .62, 0, 3.3, .3, 1.9, { ink: .04, c: [.55, .36, .25] }); k.box('wood', 0, .88, 0, 3.6, .14, 2.2, { ink: .035, c: [.75, .5, .28] }); k.wall('felt', [-1.62, 1.025, .92], [1.62, 1.025, .92], [1.62, 1.025, -.92], [-1.62, 1.025, -.92], 2.2, [1.1, 1.15, 1]);
    for (const a of [-1.4, 1.4]) for (const b of [-.75, .75]) k.lathe('plain', a, b, [[.09, 0], [.12, .12], [.07, .3], [.14, .5], [.12, .64]], { n: 7, c: [.16, .12, .1] }); for (const [a, b, c] of [[.9, .3, [1, .95, .85]], [1.05, .1, [1, .95, .85]], [1.12, .36, [.85, .12, .08]]]) k.ball('plain', a, 1.07, b, .05, { c }); k.line([-.2, 1.06, .6], [1.5, 1.08, -.5], .014, [.8, .5, .2]); k.solid(0, 0, 3.6, 2.2); });
  // lamps
  const G = new Cards('lamp', { maxDist: 120 }); for (const [x, z] of [[-29, 11], [-24.4, 8.4], [-20.6, 5], [-28, 4.6]]) { k.line([x, 3.75, z], [x, h, z], .02); k.lathe('plain', x, z, [[.34, 3.62], [.2, 3.78], [.05, 3.88]], { n: 9, c: [.2, .26, .16] }); lampGlow(G, x, 3.42, z, 1.7); } G.build();
  // tables along the walls, sleepers and late drinkers
  const slump = (x, z, y, o) => person(k, x, z, y, { y: .1, sit: 1, slump: 1, ...o });
  for (const [x, z, a] of [[-29.4, 13.4, PI], [-26.6, 13.6, PI], [-23.2, 13.6, PI], [-20.2, 13.4, PI], [-28, 3.7, 0], [-25.2, 3.6, 0], [-20.4, 3.6, 0]]) { const s = a ? 1 : -1; k.box('felt', x, .74, z, 1.5, .08, .85, { ink: .025, s: 1.2, c: [1, 1.2, 1.25] }); k.lathe('plain', x, z, [[.05, .74], [.05, .3], [.3, .05]], { n: 6, c: [.12, .16, .12] }); solidBox(x, z, 1.5, .85); k.lathe('plain', x + .3, z, [[.05, .82], [.05, 1.05], [.02, 1.15], [.02, 1.22]], { n: 6, c: [.1, .25, .15] }); k.lathe('plain', x - .1, z + .1, [[.04, .82], [.05, .95]], { n: 6, c: [1, 1, .85] });
    chair(k, x, z - s * .75, s > 0 ? 0 : PI, .05, [.95, .55, .2], 'awning'); if (r() < .75) slump(x + .1, z + s * .62, a, { coat: pick([[.1, .25, .22], [.12, .16, .3], [.2, .2, .15]]), hat: pick([undefined, [.8, .65, .25], [.15, .12, .15]]) }); }
  person(k, -26.8, 7, .9, { y: .05, coat: [1.1, 1.1, .85], legs: [1.05, 1.05, .8] });           // Ginoux, the owner, in his white coat
}
function townEdge(k) {
  // south side of the square, with the road out between the houses
  for (const [x, z, w, d, h, m, c] of [[12, 27.5, 11, 8, 7, 'ywall', [1, .9, .62]], [24, 28.5, 11, 8, 8.5, 'plain', [1, .74, .55]], [-10, 27, 11, 8, 7.5, 'plain', [.95, .84, .5]], [-22.5, 27.5, 11, 9, 9, 'ywall', [.95, .95, .8]], [36.5, 28, 10, 8, 6.5, 'ywall', [.9, 1, .72]]]) {
    k.at(x, -.2, z, 0, () => { k.box(m, 0, 0, 0, w, h, d, { c, ink: .05 }); k.solid(0, 0, w, d); gable(k, 0, 0, d, w, h, 2.3, 'roof', { ry: PI / 2, wall: m, c: [1, .9, .85] });
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const t = (i - 1.5) * w / 4.3; windowAt(k, 'plain', s * t, h - 2.6, s * d / 2, .9, 1.4, s > 0 ? 0 : PI, { c: [.16, .24, .2], shut: 'shutter' }); if (i !== 1) windowAt(k, 'plain!', s * t, 1.2, s * d / 2, 1, 1.5, s > 0 ? 0 : PI, { c: s < 0 ? LIT : [.25, .32, .25] }); else { k.at(s * t, 0, s * d / 2, s > 0 ? 0 : PI, () => { k.quad('wood', [-.6, .2, .05], [.6, .2, .05], [.6, 2.5, .05], [-.6, 2.5, .05], [0, 0, .6, 1], [.5, .8, .5]); k.loop([[-.6, .2, .06], [.6, .2, .06], [.6, 2.5, .06], [-.6, 2.5, .06]], .04); }); } } }); }
  // fountain and gas lamps
  k.lathe('stone', 0, 3, [[2.3, 0], [2.4, .6], [2.05, .62], [2.0, .3], [0, .3]], { n: 14, c: [1.1, 1.05, 1] }).lathe('water', 0, 3, [[0, .48], [2.05, .48]], { n: 14, c: [2.4, 2.6, 2.6] }).lathe('stone', 0, 3, [[.5, .3], [.28, .8], [.24, 1.6], [.9, 1.9], [.95, 2], [.2, 2.1], [.15, 2.7], [0, 2.9]], { n: 10, c: [1.1, 1.05, 1] }); solidCircle(0, 3, 2.35);
  const G = new Cards('starlight', { maxDist: 200 }), L = new Cards('lamp', { maxDist: 250 });
  for (const [x, z] of [[15.3, 20], [-8, 10], [-9, -4], [8.6, -7], [5.4, -40], [-5.4, -56], [5, 22], [-4, 22], [46, 22], [50, -4], [52, 26], [48, -22]]) { const y = height(x, z); k.lathe('plain', x, z, [[.2, y - .2], [.1, y + .5], [.055, y + .8], [.05, y + 3.3]], { n: 6, c: [.1, .2, .22] }); k.lathe('plain!', x, z, [[.1, y + 3.3], [.2, y + 3.75]], { n: 6, c: [1.4, 1.2, .55] }); k.lathe('plain', x, z, [[.26, y + 3.75], [.05, y + 4]], { n: 6, c: [.1, .2, .22] }); solidCircle(x, z, .15); lampGlow(L, x, y + 3.55, z, 1.9); } L.build();
}
// ---------- Starry Night over the Rhone ----------
function quay(k) {
  const L = []; for (const z of [-86, -70, -58, -41, -30, -22, -14, -5, 3, 12, 19, 30, 41, 56]) L.push([190 + R(-6, 6), z * 1.35 + 6]);
  k.wall('bluehill', [205, -3, 210], [205, -3, -260], [205, 5, -260], [205, 5, 210], 30, [.55, .6, .85]); for (let i = 0; i < 46; i++) { const z = -230 + i * 9 + R(-3, 3), w = R(6, 13), h = R(4, 11); k.box('night', 206, 0, z, 8, h, w, { s: 8, c: [1.1, 1.25, 2.2] }); if (r() < .3) k.lathe('night', 204, z, [[2.4, h], [1.6, h + 6], [0, h + 12]], { n: 5, c: [1, 1.2, 2.2] }); }
  const G = new Cards('lamp', { maxDist: 500 }); for (const [x, z] of L) { const s = R(6, 11); G.add([x, R(2.6, 4.6), z], [0, 0, s], [0, s, 0], [0, 0, 1, 1], [1.7, 1.4, .8], -9); k.box('plain!', x, 1.2, z, .4, 1.8, 1.2, { c: [1.5, 1.1, .35] }); } G.build(); F.reflections(L, [50, 9]);
  for (const [x, z, a, c] of [[64, 15, 1.75, [.2, .3, .5]], [65.5, 20.5, 1.4, [.35, .3, .4]], [66, -4, 1.5, [.25, .35, .4]]]) boat(k, x, z, a, { y: WATER_Y - .28, stripes: [c, [.12, .16, .3], c, [.1, .12, .25]], mast: 5, sail: 0 });
  person(k, 54.4, 13.2, 2.3, { coat: [.14, .2, .42], hat: [.75, .6, .25] }); person(k, 55.05, 13, 2.4, { coat: [.2, .2, .38], skirt: [.45, .18, .2], hat: [.3, .5, .4] });
}
function boat(k, x, z, ry, { y = height(x, z), stripes, mast = 7, len = 6.4, beam = 1.15, lean = 0, yard = 1 } = {}) {
  k.at(x, y, z, ry, () => { const N = 14, prof = t => { const s = t * 2 - 1, w = Math.pow(1 - Math.abs(s) ** 2.4, .62) * beam, sheer = .95 + 1.0 * Math.pow(Math.abs(s), 2.6) * (s > 0 ? 1.15 : .8), keel = .55 * Math.pow(Math.abs(s), 3); return [s * len / 2 * (1 + .04 * sheer), w, sheer, keel]; }, ring = (t, v) => { const [X, w, sh, ke] = prof(t), y = ke + (sh - ke) * v; return [X, y, w * Math.pow(v, .45)]; }, V = [0, .42, .7, .86, 1], P = [];
    for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; for (let j = 0; j < 4; j++) for (const s of [1, -1]) { const q = (t, v) => { const p = ring(t, v); return [p[0], p[1], p[2] * s]; }; k.wall('plain', q(a, V[j]), q(b, V[j]), q(b, V[j + 1]), q(a, V[j + 1]), 1.6, stripes[j]); }
      const g = (t, s, v = .72, f = .86) => { const p = ring(t, v); return [p[0] * f, p[1], p[2] * s * f]; }; k.quad('wood', g(a, 1), g(b, 1), g(b, -1), g(a, -1), [a, 0, b, 1], [.75, .5, .4]); for (const s of [1, -1]) { const e = t => { const p = ring(t, 1); return [p[0], p[1], p[2] * s]; }; k.line(e(a), e(b), .055, [.16, .2, .38]); k.quad('plain', g(a, s), g(b, s), e(b), e(a), [0, 0, .5, .3], [.65, .35, .25]); } }
    for (const X of [-1.5, .9]) k.box('wood', X, .92, 0, .32, .07, 1.7, { c: [.9, .85, .4], ink: .015 });
    k.tube('plain', [[.3, .5, 0], [.3 + lean, mast, 0]], [.1, .06], { n: 6, c: [1.05, .8, .25] }); if (yard) { k.tube('plain', [[-2.7, mast * .42, .3], [.3 + lean * .6, mast * .62, .12], [3.6, mast * .84, -.2]], [.05, .08, .035], { n: 5, c: [.72, .3, .16] }); k.line([.3 + lean, mast, 0], [-3.1, 1.8, 0], .015); k.line([.3 + lean, mast, 0], [3.4, 2, 0], .015); } });
  solidBox(x, z, len * .8, beam * 1.8, ry);
}
// ---------- The Starry Night ----------
function village(k) {
  F.grove(320, () => { F.cypress(-7.5, -86, 21, 2.8, 'starcypress', 1500); F.cypress(-4.6, -87.5, 11, 1.7, 'starcypress', 700); F.cypress(-10.5, -84.5, 7.5, 1.4, 'starcypress', 420);
    for (let i = 0; i < 62; i++) { const a = R(0, 6.28), q = R(17, 50), x = 14 + Math.cos(a) * q * 1.25, z = -124 + Math.sin(a) * q * .7; if (z > -104 && x > -14 && x < 22 || Math.hypot(x, z + 76) < 20 || onRoad(x, z, 3)) continue; F.bush(x, z, R(1.6, 3.4), 'startree', 230, [.05, .1, .2]); } });
  const cx = 15, cz = -122; k.at(cx, height(cx, cz) - .2, cz, .12, () => { // church with its needle spire
    k.box('bluehill', 0, 0, 0, 5, 5, 9, { c: [1.1, 1.15, 1.2], ink: .06 }); k.solid(0, 0, 5, 9); gable(k, 0, 0, 5, 9, 5, 3.6, 'dark', { wall: 'bluehill', c: [1.6, 1.9, 2.6] }); k.box('bluehill', 0, 0, 5.4, 2.6, 8.6, 2.6, { c: [1.25, 1.3, 1.35], ink: .05 }); k.solid(0, 5.4, 2.6, 2.6);
    k.lathe('bluehill', 0, 5.4, [[1.9, 8.6], [.75, 11], [.35, 15], [.03, 20]], { n: 6, c: [1.2, 1.35, 1.5] }); for (const [s, a] of [[1, PI / 2], [-1, -PI / 2]]) for (const z of [-2.5, 0, 2.5]) windowAt(k, 'plain!', s * 2.5, 1.7, z, .7, 1.7, a, { c: [1.3, .95, .25] }); windowAt(k, 'plain!', 0, 5.8, 6.7, .7, 1.2, 0, { c: [1.3, .95, .25] }); });
  let n = 0; const placed = [[15, -120, 8]]; for (let i = 0; i < 400 && n < 24; i++) { const x = R(-12, 44), z = R(-141, -106), w = R(3.6, 5.6), d = R(4.4, 7), rad = Math.hypot(w, d) / 2 + .5; if (placed.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] + rad - 2.2 + 1.2) || onRoad(x, z, rad)) continue; placed.push([x, z, rad]); n++;
    darkHouse(k, x, z, w, d, R(2.9, 4), { m: 'bluehill', c: pick([[1, 1.05, 1.1], [1.3, 1.25, 1.1], [.8, .9, 1.1]]), roof: 'dark', rc: pick([[2.2, 2.4, 3.2], [2.8, 2, 1.8], [1.6, 2, 3]]), face: ['s', 'n', 'e', 'w'], lit: .8, rh: R(1.7, 2.6), ry: R(-.3, .3) }); }
}
const onRoad = (x, z, pad) => { const P = [[1, -72], [4, -88], [8, -104], [16, -114], [24, -124]]; return P.some((p, i) => { if (!i) return false; const [ax, az] = P[i - 1], dx = p[0] - ax, dz = p[1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) < pad + 1.4; }); };
// ---------- The Church at Auvers ----------
function church(k) {
  const x = -66, z = -72, y = height(x, z) - .15; k.warp = .3; k.at(x, y, z, 0, () => {
    const st = [1.75, 1.38, 1.5], A = [[-6.2, 1], [-5, 5.2], [-1.9, 7.4], [1.9, 7.4], [5, 5.2], [6.2, 1]], H = 6, ap = [.2, 9.6, -.5];
    for (let i = 0; i < 5; i++) { const [a, b] = A[i], [c, d] = A[i + 1]; k.wall('stone2', [a, 0, b], [c, 0, d], [c, H, d], [a, H, b], 3, st); k.solid((a + c) / 2 * .8, (b + d) / 2 * .8, 4, 4);
      const mx = (a + c) / 2, mz = (b + d) / 2, L = Math.hypot(c - a, d - b), ux = (c - a) / L, uz = (d - b) / L, nx = -uz * -1, w = 1.05, o = .07, ox = uz * -o, oz = ux * o; const n = [uz * -1, ux]; if (n[0] * mx + n[1] * mz < 0) { n[0] *= -1; n[1] *= -1; } const P = (s, h) => [mx + ux * s * w + n[0] * o, h, mz + uz * s * w + n[1] * o];
      k.quad(['cwin1', 'cwin1', 'cwin2', 'cwin3', 'cwin3'][i], P(-1, 1.35), P(1, 1.35), P(1, 5.3), P(-1, 5.3), undefined, [1.12, 1.12, 1.12]);
      k.tri(i < 3 ? 'slate' : 'slate', [a * 1.07, H - .1, b * 1.06], [c * 1.07, H - .1, d * 1.06], ap, [0, 0], [2, 0], [1, 2], [1.5, 1.35, 1.25]); k.line([a * 1.07, H - .1, b * 1.06], [c * 1.07, H - .1, d * 1.06], .1, [.95, .8, .5]); k.line([a * 1.07, H - .1, b * 1.06], ap, .09, [.98, .85, .6]); }
    for (const [a, b] of A.slice(1, 5)) { const l = Math.hypot(a, b), ax = a / l, az = b / l; k.at(a + ax * .35, 0, b + az * .35, Math.atan2(ax, az), () => { k.box('stone', 0, 0, 0, .85, 4.6, 1.1, { c: [1.15, 1.12, 1.02], ink: .04 }); k.quad('stone', [-.42, 4.6, .55], [.42, 4.6, .55], [.42, 5.6, -.5], [-.42, 5.6, -.5], [0, 0, .3, .4], st); }); }
    k.box('stone', 0, 0, -4.5, 19, 6.4, 7, { c: st, ink: .06 }); k.solid(0, -4.5, 19, 7);                                                                                       // transept
    gable(k, -4.75, -4.5, 7, 9.5, 6.4, 3.6, 'slate', { ry: PI / 2, wall: 'stone', c: [1.5, 1.2, 1] }); gable(k, 4.75, -4.5, 7, 9.5, 6.4, 3.6, 'redroof', { ry: PI / 2, wall: 'stone', c: [1.05, 1, 1] });
    k.box('stone', 0, 0, -14, 9, 7, 13, { c: st, ink: .05 }); k.solid(0, -14, 9, 13); gable(k, 0, -14, 9, 13, 7, 3.4, 'slate', { wall: 'stone', c: [1.3, 1.2, 1.1] });              // nave
    for (const s of [-1, 1]) { windowAt(k, 'cwin2', s * 7.4, 1.6, -.95, 1.5, 3.2, 0, { c: [1.1, 1.1, 1.1] }); for (const zz of [-10, -13.5, -17]) windowAt(k, 'cwin1', s * 4.5, 1.7, zz, 1.4, 3.4, s * PI / 2, { c: [1.1, 1.1, 1.1] }); }
    k.box('stone', .9, 6, -4.8, 5.6, 5.6, 5.6, { c: st, ink: .06 }); for (const [a, b, q] of [[.9, -2, 0], [.9, -7.6, PI], [3.7, -4.8, PI / 2], [-1.9, -4.8, -PI / 2]]) k.at(a, 11.4, b, q, () => k.quad('belfry', [-2.8, 0, .03], [2.8, 0, .03], [2.8, 5.4, .03], [-2.8, 5.4, .03], undefined, [1.08, 1.08, 1.08]));
    for (const a of [-1.9, 3.7]) for (const b of [-7.6, -2]) k.box('stone', a, 6, b, .7, 11.6, .7, { c: [1.2, 1.15, 1.05], ink: .045 }); gable(k, .9, -4.8, 5.6, 5.6, 16.8, 4.2, 'slate', { wall: 'stone', c: [1.5, 1.4, 1.2] }); k.line([.9, 21, -2], [.9, 22.6, -2], .08, [.9, .8, .6]);
    k.box('stone', 8.2, 0, 2, 4.6, 3.6, 4.6, { c: st, ink: .05 }); k.solid(8.2, 2, 4.6, 4.6); k.lathe('slate', 8.2, 2, [[3.6, 3.5], [0, 6.2]], { n: 4, c: [1.4, 1.25, 1.1] }); for (const a of [7.3, 9.1]) windowAt(k, 'bdoorR', a, 1.2, 4.3, .8, 1.7, 0, { c: [.35, .55, .75] }); k.box('stone', -8.4, 0, 1.4, 3, 2.6, 3.4, { c: st, ink: .05 }); k.solid(-8.4, 1.4, 3, 3.4);
  });
  k.warp = .13; person(k, -73.2, -53, .3, { coat: [1, .95, .85], skirt: [.35, .55, .5], hat: [.9, .7, .3] });
  F.grove(170, () => { F.blobTree(-88, -60, 6, 2.6, 'bush'); F.blobTree(-92, -70, 7, 3, 'bush'); F.blobTree(-42, -62, 6.4, 2.8, 'bush'); F.blobTree(-44, -74, 7, 3, 'yellowtree', { core: [.3, .22, .1] }); F.bush(-79, -67, 1.2); F.bush(-53, -67, 1.3); });
  const inC = (a, b) => !(Math.abs(a + 66) < 11 && b < -62.5 && b > -94); F.field(1, -66, -62, 34, 26, 6500, .4, { inside: inC, tint: [1.15, 1.1, .8], maxDist: 55 });
}
// ---------- the fields ----------
function fields(k) {
  F.field(0, -104, -4, 40, 32, 11000, 1.15, { maxDist: 95, pad: .3 }); F.crows(-98, -4, 46);
  F.field(3, -86, 60, 34, 25, 7500, 1, { maxDist: 90, pad: .3, tint: [1.12, 1.05, .9] }); F.field(1, -58, 34, 26, 40, 4200, .4, { maxDist: 50 }); F.field(1, 0, 60, 34, 34, 4600, .36, { maxDist: 50, inside: (x, z) => Math.hypot(x - 22, z - 48) > 12 && Math.hypot(x + 24, z - 83) > 26 && z > 36 });
  F.grove(260, () => {
    F.cypress(-97, 41, 17, 2.6, 'cypress', 1100); F.cypress(-93.6, 40, 11.5, 2.1, 'cypress', 700); F.cypress(-112, 80, 13, 2.1); F.cypress(-50, 30, 11, 1.7); F.cypress(-46, 33, 9, 1.5); F.cypress(-112, 40, 12, 2);
    F.bush(-75, 70, 2.8, 'bush', 300); F.bush(-79, 73, 2.2, 'bush', 220); F.bush(-88, 43, 2.2, 'bush', 200); F.bush(-103, 45, 2.6, 'bush', 200); F.bush(-108, 52, 2, 'bush', 160); F.bush(-83, 78, 2, 'bush', 160); });
  F.grove(170, () => { const P = []; for (let i = 0; i < 500 && P.length < 26; i++) { const a = R(0, 6.28), q = Math.sqrt(r()), x = -26 + Math.cos(a) * q * 25, z = 82 + Math.sin(a) * q * 18; if (P.some(p => Math.hypot(p[0] - x, p[1] - z) < 5.4) || z > 98 || Math.hypot(x + 10, z - 68) < 5 || tr(x, z, 2)) continue; P.push([x, z]); F.blobTree(x, z, R(4, 5.4), R(1.7, 2.3), 'olive', { N: 850, trunkC: [.75, .6, .55], core: [.14, .3, .24], bend: 2 }); }
    // the leaning tree from The Sower
    const y = height(-46, 86); K0(k, [[-46, y - .5, 86], [-46.8, y + 2, 85.6], [-48.2, y + 4.2, 85.2], [-48.6, y + 6.4, 85]], [.55, .48, .42, .3]); K0(k, [[-48.3, y + 4.6, 85.2], [-50, y + 6, 86.4], [-51, y + 7.6, 87]], [.2, .12, .05]); K0(k, [[-48.6, y + 6.2, 85], [-47, y + 7.6, 84], [-46.4, y + 9, 83.6]], [.22, .12, .04]); solidCircle(-46, 86, .6); });
  inflate('cut_sowerman', 1.85, .22, m => { m.position.set(-19, height(-19, 74.6) - .05, 74.6); m.rotation.y = 2.2; }); solidCircle(-19, 74.6, .4);
  inflate('cut_reaper', 1.85, .22, m => { m.position.set(-73, height(-73, 57) - .05, 57); m.rotation.y = 1.4; }); solidCircle(-73, 57, .4);
  inflate('cut_tarascon', 1.9, .24, m => { m.position.set(-.6, height(-.6, 40.5) - .04, 40.5); m.rotation.y = 2.75; painter = m; });
}
export let painter; const K0 = (k, P, R) => k.tube('bark', P, R, { n: 8, c: [1.3, 1.1, 1] }); import { onTrail as tr } from './sky.js';
// ---------- irises, sunflowers, orchard ----------
function garden(k) {
  F.irises(20.8, 48.4, 7.2, 7.2, 1250); F.sunflowerField(40, 56.5, 10.5, 8.5, 300, -1.09);
  inflate('cut_sunflowers2', 1.7, .36, m => { m.position.set(31.6, height(31.6, 52) + .74, 52); m.rotation.y = -2.05; }); table(k, 31.6, 52, height(31.6, 52), .75, [1.1, .72, .2]);
  F.grove(170, () => { F.blossom(18.8, 80.5, 6.4, 'peach', 1100); for (const [x, z, p] of [[27, 76, 'peach'], [31, 82, 'blossom'], [25, 85, 'blossom'], [35.5, 77, 'peach'], [38, 86, 'peach'], [12.5, 80, 'blossom'], [19, 88, 'peach'], [31, 89, 'peach']]) F.blossom(x, z, R(4.4, 5.6), p, 480);
    F.blobTree(5.5, 49, 7, 2.8, 'bush'); F.blobTree(-7, 53, 7.6, 3, 'bush'); F.blobTree(-9, 38, 8, 3.2, 'yellowtree', { core: [.3, .22, .1] }); F.blobTree(49, 44, 7, 2.8, 'bush'); });
  F.grove(120, () => { F.blobTree(8.8, -17.5, 9.5, 3.6, 'nightleaf', { N: 700, core: [.03, .09, .08], trunkC: [.4, .4, .5] }); F.blobTree(-14, -1.5, 8, 3, 'yellowtree', { core: [.14, .12, .1] }); F.blobTree(11, 20, 7, 2.6, 'yellowtree', { core: [.14, .12, .1] }); F.blobTree(44, -14, 8, 3, 'nightleaf', { core: [.03, .09, .08] }); F.blobTree(45, 32, 8, 3, 'nightleaf', { core: [.03, .09, .08] }); });
  for (let i = 0; i < 34; i++) { const x = 9 + i * .95, z = 92 + Math.sin(i * .4) * .4, y = height(x, z); if (tr(x, z, .4)) continue; k.box('wood', x, y - .2, z, .2, R(1.1, 1.6), .06, { c: pick([[.9, .6, .4], [.7, .7, .9], [1, .8, .5]]), ink: .012 }); }
}
// ---------- Fishing Boats on the Beach ----------
function beach(k) {
  const W = [1, .97, .88], B = [.1, .11, .16];
  boat(k, 24, 103, -.35, { stripes: [B, [.5, .13, .12], W, [.4, .55, .85]], mast: 7.4, lean: -.1, len: 7.4, beam: 1.35 }); boat(k, 28.5, 100.4, -.3, { stripes: [B, [.14, .3, .16], [.18, .4, .2], [.45, .65, .3]], mast: 6.6, lean: .3 }); boat(k, 33, 98.5, -.42, { stripes: [[.13, .15, .3], [.18, .26, .5], W, [.55, .65, .85]], mast: 7, lean: -.3 }); boat(k, 37.5, 97, -.2, { stripes: [B, [.2, .35, .3], [.75, .75, .6], [.2, .3, .5]], mast: 6.2 });
  k.box('plain', 17.5, height(17.5, 102.5), 102.5, .8, .45, .55, { c: [1, .85, .25], ink: .01 }).box('plain', 20, height(20, 98.5), 98.5, 1, .4, .5, { c: [1, .85, .3], ink: .01 });
  for (const [x, z, s, a] of [[34, 150, 1.1, .4], [48, 158, 1, .1], [8, 190, 1.2, -.3], [70, 200, 1.2, .3], [-30, 175, 1, .2]]) k.at(x, WATER_Y - .3, z, a, () => { k.box('plain', 0, 0, 0, 7 * s, .9, 1.8, { c: [.6, .25, .2], ink: .05 }); k.tri('plain', [-3.4 * s, 1, 0], [.3, 1, 0], [.1, 9 * s, 0], [0, 0], [1, 0], [.5, 2], [1.05, 1, .92]); k.tri('plain', [.5, 1, 0], [3.2 * s, 1.2, 0], [.2, 7.5 * s, 0], [0, 0], [1, 0], [.5, 2], [1.02, .92, .85]); k.line([.2, 0, 0], [.2, 9.5 * s, 0], .07); });
  F.field(1, 52, 8, 9, 26, 1100, .34, { tint: [.34, .46, .8], maxDist: 55 }); F.field(1, 0, 90, 60, 3, 700, .4, { tint: [1, 1, .7], maxDist: 60 });
}
// ---------- easels: the canvas itself, standing where it was painted ----------
export const easelMeshes = [];
function easels(k) {
  for (const p of PLACES) { if (!p.easel) continue; const [x, z, yaw] = p.easel, y = height(x, z), t = tex(p.img, { dir: 'paintings' });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t })), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw + 0; g.add(m); m.position.set(0, 1.42, .1); m.rotation.x = -.1; scene.add(g); easelMeshes.push({ p, m, t }); solidCircle(x, z, .5);
    k.at(x, y, z, yaw, () => { for (const [a, b] of [[-.5, .25], [.5, .25]]) k.line([a, -.1, b], [a * .15, 2.2, -.05], .035, [.8, .55, .3], 'wood'); k.line([0, -.1, -.75], [0, 2.15, -.08], .03, [.7, .5, .3], 'wood'); k.box('wood', 0, .84, .14, 1.1, .06, .16, { c: [.8, .55, .3] }); }); }
}
export function sizeEasels() { for (const { m, t } of easelMeshes) { const a = t.image.width / t.image.height, w = a > 1 ? 1.45 : 1.15 * a, h = w / a; m.scale.set(w, h, 1); m.position.y = .92 + h / 2; } }
