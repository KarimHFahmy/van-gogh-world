// The sound of each place, all synthesised: loops of wind, water, insects and talk, and now and then a bell, a crow or a glass.
import { clamp } from './core.js';
//            steady layers                                                   and what happens now and then: [sound, least gap, most gap, volume]
export const PLACE = {
  cafe: { murmur: .55, crickets: .1, wind: .12, on: [['clink', 1.5, 5, .5], ['hooves', 26, 50, .4]] },
  nightcafe: { murmur: .3, room: .5, on: [['tick', 1, 1, .32], ['billiard', 6, 14, .55], ['clink', 4, 11, .4]] },
  bedroom: { room: .35, wind: .07, on: [['sparrow', 7, 18, .12], ['creak', 14, 30, .25]] },
  yellow: { murmur: .12, wind: .2, crickets: .25, on: [['train', 30, 55, .5], ['hooves', 25, 45, .35]] },
  rhone: { water: .75, wind: .15, crickets: .35, on: [['creak', 6, 15, .35], ['plop', 5, 14, .4]] },
  starry: { wind: .7, crickets: .4, on: [['bell', 22, 38, .3], ['owl', 14, 30, .3]] },
  church: { wind: .4, rustle: .25, on: [['bell', 14, 24, .55], ['crow', 12, 26, .2]] },
  crows: { wind: .75, rustle: .7, on: [['crow', 1.6, 6, .55]] },
  cypress: { wind: .35, rustle: .6, cicadas: .45, on: [['sparrow', 5, 13, .22]] },
  olive: { wind: .2, rustle: .25, cicadas: .8, on: [['sparrow', 8, 18, .15]] },
  tarascon: { wind: .25, cicadas: .6, on: [['sparrow', 4, 10, .25], ['hooves', 30, 60, .2]] },
  irises: { wind: .15, rustle: .25, bees: .5, on: [['sparrow', 2, 6, .35], ['blackbird', 6, 13, .32]] },
  sunflowers: { wind: .2, rustle: .4, bees: .7, cicadas: .3, on: [['sparrow', 5, 12, .25]] },
  peach: { wind: .18, bees: .45, on: [['blackbird', 3, 8, .4], ['sparrow', 2, 6, .3]] },
  boats: { surf: 1, wind: .3, on: [['gull', 3, 10, .4], ['creak', 7, 16, .4]] },
};
const ELSE = { wind: .4, rustle: .15, on: [['sparrow', 9, 20, .15]] }, TAU = Math.PI * 2, R = (a, b) => a + (b - a) * Math.random();

export function orchestra(ac, out) {
  const SR = ac.sampleRate, LR = Math.min(SR, 24000), master = ac.createGain(), comp = ac.createDynamicsCompressor(); master.gain.value = 1.5; comp.threshold.value = -14; comp.ratio.value = 5; master.connect(comp).connect(out);
  const buf = (sec, fill, r = SR) => { const b = ac.createBuffer(1, r * sec | 0, r); fill(b.getChannelData(0)); return b; };
  // loops are made a little long and folded over their own start, so the join is silent
  const loop = (sec, fill) => buf(sec, d => { const f = LR * .5 | 0, t = new Float32Array(d.length + f); fill(t); for (let i = 0; i < d.length; i++) d[i] = i < f ? t[i] * Math.sqrt(i / f) + t[d.length + i] * Math.sqrt(1 - i / f) : t[i]; }, LR);
  const white = buf(3, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }), brown = loop(6, d => { let l = 0; for (let i = 0; i < d.length; i++) { l = l * .985 + (Math.random() * 2 - 1) * .12; d[i] = l; } });
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const play = (b, to, rate = 1) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(); }, lfo = (f, depth, to) => { const o = ac.createOscillator(); o.frequency.value = f; o.connect(gain(depth, to)); o.start(); };
  const L = {}, layer = n => L[n] = gain(0, master), MAKE = {      // each is made the first time a place needs it
  wind() { const v = gain(.2, layer('wind')), f = filt('lowpass', 520, .8, filt('highpass', 130, .5, v)); play(brown, f); lfo(.083, .09, v.gain); lfo(.031, 160, f.frequency); lfo(.19, 70, f.frequency); },
  rustle() { const v = gain(.11, layer('rustle')), f = filt('bandpass', 3400, .5, v); play(white, f, .8); lfo(.11, .06, v.gain); lfo(.43, .035, v.gain); },
  room() { const v = gain(.16, layer('room')); play(brown, filt('lowpass', 260, .3, filt('highpass', 70, .5, v))); },
  // small waves slapping stone and hulls
  water() { const w = loop(9, d => { let next = 0; const E = []; while (next < d.length) { E.push([next, R(.18, .5) * LR, R(.3, 1), R(300, 900)]); next += R(.25, .9) * LR; } for (const [s, len, a, f] of E) { let l = 0, b = 0; const k = TAU * f / LR; for (let i = 0; i < len * 3 && s + i < d.length; i++) { const x = (Math.random() * 2 - 1); l += k * b; b += k * (x - l - .9 * b); const t = i / len; d[s + i | 0] += b * a * Math.min(1, t * 4) * Math.exp(-t * 2.2); } } }); play(w, gain(1.4, layer('water'))); },
  // the sea: a long swell that draws back over the shingle
  surf() { const s = loop(18, d => { let l = 0; for (let i = 0; i < d.length; i++) { const t = i / LR, p = (t / 6) % 1, q = (t / 6 + .43) % 1, a = Math.min(1, p / .18) * Math.exp(-p * 3.4), b = .6 * Math.min(1, q / .22) * Math.exp(-q * 3), x = Math.random() * 2 - 1; l += (x - l) * (.03 + .32 * a + .1 * b); d[i] = l * (.1 + 1.5 * a + b); } }); play(s, gain(.75, layer('surf'))); },
  crickets() { const c = loop(5, d => { for (const [f, r, a, p] of [[4150, 2.1, .5, 0], [4480, 1.7, .35, .4], [3850, 2.6, .22, .7]]) for (let i = 0; i < d.length; i++) { const t = i / LR, u = (t * r + p) % 1; if (u < .42) d[i] += Math.sin(TAU * f * t) * a * Math.pow(Math.sin(TAU * 22 * t), 2) * Math.sin(u / .42 * Math.PI); } }); play(c, gain(.23, layer('crickets'))); },
  cicadas() { const c = loop(7, d => { let b = 0, l = 0; const k = TAU * 5200 / LR; for (let i = 0; i < d.length; i++) { const t = i / LR, x = Math.random() * 2 - 1; l += k * b; b += k * (x - l - .16 * b); b = clamp(b, -8, 8); l = clamp(l, -8, 8); const sw = .55 + .45 * Math.sin(TAU * t / 3.5 - 1); d[i] = b * Math.pow(.5 + .5 * Math.sin(TAU * 92 * t), 3) * sw * .4; } }); play(c, gain(.2, layer('cicadas'))); },
  bees() { const c = loop(8, d => { for (const [f, p] of [[196, 0], [228, .37], [171, .71]]) { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / LR, u = (t / 4 + p) % 1; ph += f * (1 + .06 * Math.sin(t * 3 + p * 9) + .03 * Math.sin(t * 11)) / LR; const s = ph % 1; d[i] += (s * 2 - 1) * .4 * Math.pow(Math.max(0, Math.sin(u * Math.PI)), 3); } } }); play(c, filt('lowpass', 900, .6, gain(.14, layer('bees')))); },
  // talk without words: several voices, each a buzz shaped by two moving vowels
  murmur() { const V = [[730, 1090], [530, 1840], [390, 1990], [570, 840], [440, 1020], [300, 870], [660, 1720]];
    const m = loop(13, d => { for (let v = 0; v < 6; v++) { const base = [105, 122, 138, 196, 214, 96][v], amp = [.9, .7, .8, .55, .5, .7][v]; let i = R(0, 1.5) * LR | 0, ph = 0, a1 = 0, b1 = 0, a2 = 0, b2 = 0;
      while (i < d.length) { const syl = R(3, 12) | 0; for (let s = 0; s < syl; s++) { const n = R(.11, .24) * LR | 0, [f1, f2] = V[Math.random() * V.length | 0], up = v > 2 && v < 5 ? 1.16 : 1, k1 = TAU * f1 * up / LR, k2 = TAU * f2 * up / LR, p0 = base * R(.88, 1.22) * (1.12 - .22 * s / syl);
          for (let j = 0; j < n && i < d.length; j++, i++) { const u = j / n; ph += p0 * (1 + .05 * Math.sin(u * 3)) / LR; const g = (ph % 1 < .1 ? 1 : -.11) + (Math.random() - .5) * .08; a1 += k1 * b1; b1 += k1 * (g - a1 - .14 * b1); a2 += k2 * b2; b2 += k2 * (g - a2 - .1 * b2); d[i] += (b1 + b2 * .45) * amp * Math.pow(Math.sin(u * Math.PI), .7) * .14; } i += R(0, .05) * LR | 0; }
        i += R(.5, 2.6) * LR | 0; } } });
    play(m, filt('lowpass', 1900, .5, gain(.6, layer('murmur')))); } };

  // ---------- single sounds ----------
  const at = (t, v, pan = R(-.8, .8)) => { const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = pan; p.connect(master); return gain(v, p); };
  const env = (g, t, pts) => { g.setValueAtTime(Math.max(1e-4, pts[0][1]), t + pts[0][0]); for (const [d, v] of pts.slice(1)) g.exponentialRampToValueAtTime(Math.max(1e-4, v), t + d); };
  const tone = (to, type, t, f, pts) => { const o = ac.createOscillator(), g = gain(0, to); o.type = type; for (const [i, [d, v]] of f.entries()) i ? o.frequency.exponentialRampToValueAtTime(v, t + d) : o.frequency.setValueAtTime(v, t + d); env(g.gain, t, pts); o.connect(g); o.start(t); o.stop(t + pts.at(-1)[0] + .02); };
  const puff = (to, t, type, f, q, pts, rate = 1) => { const s = ac.createBufferSource(), g = gain(0, to); s.buffer = white; s.playbackRate.value = rate; env(g.gain, t, pts); s.connect(filt(type, f, q, g)); s.start(t, R(0, 2)); s.stop(t + pts.at(-1)[0] + .02); };
  const S = {
    clink(t, v) { const o = at(t, v * .16), f = R(2100, 3300); for (const [m, a] of [[1, 1], [2.32, .5], [3.9, .25]]) tone(o, 'sine', t, [[0, f * m]], [[0, a], [.5 / m, .001]]); if (Math.random() < .4) tone(o, 'sine', t + .13, [[0, f * 1.12]], [[0, .7], [.35, .001]]); },
    tick(t, v) { const o = at(t, v * 2.2, .35), hi = (S.n = !S.n); puff(o, t, 'bandpass', hi ? 2300 : 1700, 6, [[0, 1], [.03, .001]]); },
    billiard(t, v) { const o = at(t, v * .5, -.2); for (const d of [0, R(.25, .5), R(.6, 1.1)]) { tone(o, 'sine', t + d, [[0, 1900], [.03, 1500]], [[0, d ? .5 : 1], [.05, .001]]); puff(o, t + d, 'bandpass', 2600, 3, [[0, .7], [.02, .001]]); } },
    bell(t, v) { const o = at(t, v * .34, R(-.3, .3)); for (let i = 0, n = R(2, 5) | 0; i < n; i++) for (const [m, a, l] of [[.5, .5, 5], [1, 1, 3.6], [1.19, .55, 2.8], [1.5, .35, 2.2], [2, .4, 1.8], [2.74, .2, 1]]) tone(o, 'sine', t + i * 2.3, [[0, 311 * m]], [[0, .001], [.006, a], [l, .001]]); },
    crow(t, v) { const o = filt('bandpass', 1350, 1.1, at(t, v * .8)), p = R(.9, 1.15); for (let i = 0, n = R(1, 4.5) | 0; i <= n; i++) { const u = t + i * R(.36, .46), l = R(.2, .3); tone(o, 'sawtooth', u, [[0, 480 * p], [.06, 590 * p], [l, 420 * p]], [[0, .001], [.03, .7], [l * .7, .5], [l, .001]]); puff(o, u, 'bandpass', 1500, 1.5, [[0, .001], [.03, .8], [l, .001]]); } },
    gull(t, v) { const o = filt('bandpass', 1900, .8, at(t, v * .8)); for (let i = 0, n = R(2, 6) | 0; i < n; i++) { const u = t + i * .34, l = .28; tone(o, 'sawtooth', u, [[0, 900], [.07, 1500], [l, 950]], [[0, .001], [.05, .6], [l, .001]]); } },
    sparrow(t, v) { const o = at(t, v * .34); for (let i = 0, n = R(2, 7) | 0; i < n; i++) { const f = R(3300, 4700), u = t + i * R(.12, .2); tone(o, 'sine', u, [[0, f], [.03, f * 1.25], [.08, f * .85]], [[0, .001], [.015, 1], [.09, .001]]); } },
    blackbird(t, v) { const o = at(t, v * .32); let u = t; for (let i = 0, n = R(4, 8) | 0; i < n; i++) { const f = [1650, 1850, 2080, 2350, 2640][Math.random() * 5 | 0], l = R(.12, .3); tone(o, 'sine', u, [[0, f], [l * .5, f * R(.88, 1.16)], [l, f * R(.9, 1.1)]], [[0, .001], [.03, 1], [l, .001]]); u += l + R(.02, .1); } },
    owl(t, v) { const o = at(t, v * .4); for (const [d, l] of [[0, .45], [.9, .16], [1.12, .7]]) tone(o, 'sine', t + d, [[0, 340], [l * .4, 375], [l, 345]], [[0, .001], [.06, 1], [l * .7, .7], [l, .001]]); },
    creak(t, v) { const o = filt('bandpass', 700, 3, at(t, v * 1.5)), l = R(.5, 1.1), g = gain(.6, o); tone(g, 'sawtooth', t, [[0, R(38, 60)], [l * .5, R(70, 110)], [l, R(40, 60)]], [[0, .001], [.1, 1], [l * .7, .6], [l, .001]]); },
    plop(t, v) { const o = at(t, v * .4); tone(o, 'sine', t, [[0, 260], [.09, 720]], [[0, .001], [.02, 1], [.13, .001]]); puff(o, t + .05, 'bandpass', 900, 1, [[0, .4], [.3, .001]]); },
    hooves(t, v) { const o = at(t, 1), p = o; const n = 18; for (let i = 0; i < n; i++) { const a = Math.sin((i + .5) / n * Math.PI) * v * .6, u = t + (i >> 1) * .62 + (i % 2 ? .27 : 0); puff(p, u, 'bandpass', i % 2 ? 900 : 1150, 5, [[0, a + .001], [.06, .001]]); tone(p, 'sine', u, [[0, 210], [.04, 130]], [[0, a * .5 + .001], [.06, .001]]); } },
    train(t, v) { const o = at(t, 1, R(-.5, .5)), n = 34; for (let i = 0; i < n; i++) { const a = Math.sin((i + .5) / n * Math.PI) * v * .7; puff(o, t + i * .26, 'lowpass', i % 4 ? 420 : 640, .7, [[0, .001], [.03, a + .001], [.2, .001]]); } for (const f of [523, 659]) tone(o, 'triangle', t + 3.5, [[0, f * .96], [.12, f], [1, f * .97]], [[0, .001], [.1, v * .07], [.8, v * .06], [1.1, .001]]); },
  };
  let place = ELSE, id = null, next = [];
  const go = (i, t, fade = .9) => { id = i; place = PLACE[i] ?? ELSE; for (const n in MAKE) if (place[n] && !L[n]) MAKE[n](); for (const n in L) L[n].gain.setTargetAtTime(place[n] ?? 0, t, fade); next = place.on.map(([, a, b]) => t + R(.4, 1) * Math.min(b, 6) * (a === b ? .3 : 1)); };
  go(null, ac.currentTime);
  return { make: MAKE, go: (i, t = ac.currentTime, fade) => i !== id && go(i, t, fade), layers: L, sounds: S,
    tick(t = ac.currentTime) { place.on.forEach(([n, a, b, v], i) => { if (t + .1 >= next[i]) { S[n](Math.max(t, next[i]) + .02, v); next[i] = Math.max(t, next[i]) + R(a, b); } }); },
    foot(on, hard = 1, t = ac.currentTime) { const o = at(t, .5 * hard, R(-.15, .15)), j = R(.85, 1.15); // heel, then sole
      if (on === 'stone') { puff(o, t, 'bandpass', 1500 * j, 2, [[0, .5], [.045, .001]]); tone(o, 'sine', t, [[0, 170 * j], [.05, 90]], [[0, .4], [.07, .001]]); puff(o, t + .07, 'highpass', 2600, .5, [[0, .001], [.02, .1], [.09, .001]]); }
      else if (on === 'wood') { tone(o, 'sine', t, [[0, 140 * j], [.08, 75]], [[0, .8], [.12, .001]]); puff(o, t, 'bandpass', 520 * j, 2, [[0, .6], [.06, .001]]); }
      else if (on === 'grass') { puff(o, t, 'bandpass', 2600 * j, .6, [[0, .001], [.05, .17], [.2, .001]], .8); puff(o, t, 'lowpass', 260, .6, [[0, .3], [.08, .001]]); }
      else { const s = on === 'sand'; puff(o, t, 'bandpass', (s ? 1300 : 2100) * j, .7, [[0, .001], [.03, s ? .28 : .38], [s ? .22 : .13, .001]]); puff(o, t + .08, 'bandpass', (s ? 1000 : 2900) * j, .8, [[0, .001], [.02, .2], [.12, .001]]); } } };
}
