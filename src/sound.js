// The sound of each place, from public-domain recordings (assets/sound/SOURCES.md). Every place is heard from a distance
// and grows as you come near; its recordings are fetched only then.
import INFO from './soundinfo.js';
import { clamp, sstep } from './core.js';
//            always there: loop and level                          now and then: [call, least gap, most gap, level]
export const PLACE = {
  cafe: { bar: .8, crickets: .1, on: [['glass', 2, 7, .3], ['horse', 60, 110, .35]] },
  nightcafe: { bar: .3, clock: .5, on: [['billiard', 7, 16, .5], ['glass', 5, 13, .22]] },
  bedroom: { clock: .3, on: [['horse', 50, 90, .1]] },
  yellow: { bar: .12, crickets: .25, on: [['train', 35, 70, .5], ['horse', 60, 100, .3]] },
  rhone: { lapping: .8, crickets: .3, on: [] },
  starry: { crickets: .75, wind: .25, leaves: .1, on: [['owl', 14, 36, .45], ['farbell', 70, 130, .3]] },
  church: { leaves: .25, garden: .25, wind: .15, on: [['bell', 50, 95, .45], ['crow', 18, 40, .18]] },
  crows: { leaves: .4, wind: .4, on: [['crow', 2.5, 8, .55]] },
  cypress: { leaves: .35, cicadas: .3, wind: .15, on: [['finch', 9, 22, .2]] },
  olive: { cicadas: .7, leaves: .15, on: [['finch', 14, 30, .15]] },
  tarascon: { cicadas: .3, garden: .3, on: [['blackbird', 12, 28, .2]] },
  irises: { garden: .5, bees: .7, on: [['blackbird', 6, 15, .32]] },
  sunflowers: { bees: .9, cicadas: .25, garden: .2, on: [['finch', 9, 20, .2]] },
  peach: { garden: .6, bees: .45, on: [['blackbird', 5, 13, .4], ['finch', 9, 20, .25]] },
  boats: { waves: 1, on: [['gull', 5, 14, .32]] },
};
const NIGHT = new Set(['rhone', 'starry']), R = (a, b) => a + (b - a) * Math.random();

export function orchestra(ac, out, places) {
  const master = ac.createGain(), comp = ac.createDynamicsCompressor(); master.gain.value = 1.6; comp.threshold.value = -12; comp.ratio.value = 5; master.connect(comp).connect(out);
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const files = {}, file = n => files[n] ??= fetch(`assets/sound/${n}.mp3`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => files[n].buf = b).catch(() => { setTimeout(() => { files[n] = undefined; delete layers[n]; }, 5000); });
  // the end of a loop is folded over its start, so the join cannot be heard
  function fold(b, len, f) {
    const s = b.getChannelData(0), r = b.sampleRate, from = r * .08 | 0, n = Math.floor(Math.min((len ?? 1e4) * r, s.length - from * 2 - f * r)), F = f * r | 0, o = ac.createBuffer(1, n, r), d = o.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = i < F ? s[from + i] * Math.sqrt(i / F) + s[from + n + i] * Math.sqrt(1 - i / F) : s[from + i]; return o;
  }
  const layers = {}; let noise;
  function start(n) { // begins silent; the mix brings it up
    const g = gain(0, master), l = layers[n] = { g, v: 0 }, run = b => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(g); s.start(0, R(0, b.duration * .9)); };
    if (n !== 'wind') return file(n).then(b => b && layers[n] === l && run(fold(b, INFO[n][1], n === 'clock' ? .02 : 1)));
    noise ??= (() => { const N = ac.sampleRate * 7 | 0, b = ac.createBuffer(1, N, ac.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < N; i++) { q = q * .985 + (Math.random() * 2 - 1) * .12; d[i] = q; } return b; })();
    const v = gain(.16, g), f = filt('lowpass', 480, .8, filt('highpass', 130, .5, v)), s = ac.createBufferSource(), lfo = (hz, a, to) => { const o = ac.createOscillator(); o.frequency.value = hz; o.connect(gain(a, to)); o.start(); }; s.buffer = fold(noise, 5, 1); s.loop = true; s.connect(f); s.start(); lfo(.083, .08, v.gain); lfo(.031, 150, f.frequency);
  }
  const last = {};
  function call(n, v, t = ac.currentTime, pan = R(-.7, .7), rate) {
    const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = pan; p.connect(master);
    if (n === 'billiard') { for (const d of [0, R(.25, .5)]) { const o = ac.createOscillator(), g = gain(0, p); o.frequency.setValueAtTime(1900, t + d); o.frequency.exponentialRampToValueAtTime(1400, t + d + .03); g.gain.setValueAtTime(v * (d ? .3 : .6), t + d); g.gain.exponentialRampToValueAtTime(1e-4, t + d + .06); o.connect(g); o.start(t + d); o.stop(t + d + .08); } return true; }
    const f = file(n); if (!f.buf) return false;
    const cuts = INFO[n]; let i = Math.random() * cuts.length | 0; if (i === last[n]) i = (i + 1) % cuts.length; last[n] = i;
    const s = ac.createBufferSource(); s.buffer = f.buf; s.playbackRate.value = rate ?? (n.includes('bell') || n === 'train' ? 1 : R(.94, 1.06)); s.connect(gain(v, p)); s.start(t, cuts[i][0] + .02, cuts[i][1] + .06); return true;   // mp3 adds a breath of silence at the front
  }
  const due = {}; let mix = {}, near = {};
  // where you are decides how much of each place is heard
  function listen(x, z, inside, night) {
    const W = {}; for (const p of places) { if (!PLACE[p.id]) continue; W[p.id] = inside ? (p.id === inside ? 1 : p.inside ? 0 : .1 * sstep(2, .5, Math.hypot(x - p.c[0], z - p.c[1]) / p.r)) : (p.inside ? .35 : 1) * sstep(p.inside ? 1.5 : 1.9, .7, Math.hypot(x - p.c[0], z - p.c[1]) / p.r); }
    mix = {}; for (const id in W) for (const n in PLACE[id]) if (n !== 'on') mix[n] = Math.max(mix[n] ?? 0, PLACE[id][n] * W[id]);
    if (!inside) { const base = night ? { crickets: .3 } : { garden: .22, leaves: .1 }; for (const n in base) mix[n] = Math.max(mix[n] ?? 0, base[n]); }
    near = W;
  }
  return { layers, call, get mix() { return mix; }, files,
    tick(x, z, inside, sky, only = null, t = ac.currentTime) {      // only: what is left to hear while a letter is read
      listen(x, z, inside, NIGHT.has(sky));
      for (const n in mix) if (mix[n] > .01 && !layers[n]) start(n);
      for (const n in layers) { const v = (mix[n] ?? 0) * (only && !only.includes(n) ? .06 : 1), l = layers[n]; if (Math.abs(v - l.v) > .004) { l.v = v; l.g.gain.setTargetAtTime(v * .55, t, .5); } }
      for (const p in near) if (near[p] > .12) PLACE[p].on.forEach(([n, a, b, v], i) => { if (only && !only.includes(n)) return; const k = p + i; if (n !== 'billiard') file(n); due[k] ??= t + R(.15, .8) * Math.min(b, 25); if (t >= due[k]) due[k] = call(n, v * near[p], t + .02) ? t + R(a, b) : t + 1; });
    },
    warm() { for (const n of ['stone', 'wood', 'path', 'grass', 'sand']) file(n); },
    foot(on, hard = 1) { call(on, .3 * hard * ({ stone: 1.1, wood: .9 }[on] ?? .75), ac.currentTime, R(-.12, .12), R(.9, 1.1)); } };
}
