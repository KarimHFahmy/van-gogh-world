// Vincent's letters, waiting where he stood. While one is read the world leans towards what he felt.
// French from the manuscripts (vangoghletters.org, Van Gogh Museum and Huygens Institute); his spelling is tidied, his words are not. The English is translated afresh for this walk.
import { THREE, scene, U, height } from './core.js';
import { surge } from './sky.js';
const link = n => `https://vangoghletters.org/en/let${n}`;
// a page: says = plain words, fr/en = his, n = letter number; mood = how the world answers
export const LETTERS = {
  nightcafe: { head: 'Arles, 8 September 1888. To his brother Theo.', when: 1888.69, short: 'September 1888', side: .9, pages: [
    { says: 'Vincent is 35. He lodges at this café, and thinks he has paid too much for it. So he has told the landlord he will earn his money back by painting the place.', fr: '3 nuits durant j’ai veillé à peindre en me couchant pendant la journée.', en: 'For three nights running I sat up painting, and went to bed by day.', n: 676, mood: { bri: .86, only: ['clock', 'bar'] } },
    { fr: 'J’ai cherché à exprimer avec le rouge et le vert les terribles passions humaines.', en: 'I have tried to express, with the red and the green, the terrible human passions.', n: 676, mood: { sat: 1.45, con: 1.12, bri: .86, red: .55, beat: .5, only: ['clock'] } },
    { says: 'The next day he tried again to explain it.', fr: '…le café est un endroit où l’on peut se ruiner, devenir fou, commettre des crimes.', en: '…the café is a place where one can ruin oneself, go mad, commit crimes.', n: 677, mood: { sat: 1.75, con: 1.25, bri: .7, red: 1, beat: 1, sway: 1, only: ['clock'] } },
    { says: 'And yet he was not in despair that week. In the same letter as the red and the green, he is choosing furniture. What he wants is this:', fr: '…un pied à terre, un chez soi qui ôte de l’esprit cette mélancolie de se trouver dans la rue.', en: '…a foothold, a home of one’s own, which lifts from the mind that melancholy of finding yourself in the street.', n: 676, mood: { sat: 1.2, bri: 1.04, gold: .4, only: ['clock', 'bar'] } },
    { says: 'He got his home: the Yellow House, a short walk from this door. He slept there for the first time nine days later. Before the year was out he had the first of his breakdowns. For a while, though, he was happy, and you can walk there now.', mood: { sat: 1.15, gold: .25 } } ] },
  starry: { head: 'Saint-Rémy, May and June 1889. To his brother Theo.', when: 1889.45, short: 'June 1889', side: 1, pages: [
    { says: 'Vincent is 36. After months of attacks he could barely remember afterwards, he has asked to live in an asylum. This is what he had to look at.', fr: 'À travers la fenêtre barrée de fer j’aperçois un carré de blé dans un enclos…', en: 'Through the iron-barred window I can make out a square of wheat in an enclosure…', n: 776, mood: { sat: .3, bri: .42, bars: 1, flow: .1, only: ['wind'] } },
    { says: 'Then, around the start of June, he was awake one night long before dawn.', fr: 'Ce matin j’ai vu la campagne de ma fenêtre longtemps avant le lever du soleil avec rien que l’étoile du matin, laquelle paraissait très grande.', en: 'This morning I saw the countryside from my window long before sunrise, with nothing but the morning star, which looked very big.', n: 777, mood: { sat: .5, bri: .36, bars: 1, star: 1, flow: .25, only: ['crickets'] } },
    { says: 'It made him think of painters he loved, who had caught the peace of that hour and something so heartbreaking, so personal.', fr: 'Ces émotions-là je ne les déteste pas.', en: 'Those are feelings I do not dislike.', n: 777, mood: { sat: .8, bri: .6, bars: .55, star: .8, flow: .8, only: ['crickets'] } },
    { says: 'The bars are not in the painting. He most likely made it in a studio that had no such view, out of what he had seen, what he remembered and what he invented. No village could be seen from there. He gave himself one.', mood: { sat: 1.3, con: 1.06, bri: 1.08, flow: 2.6, pace: 1.5, only: ['crickets', 'wind'] } },
    { says: 'This is all he said when he told Theo about it:', fr: '…et aussi une nouvelle étude de ciel étoilé.', en: '…and also a new study of a starry sky.', n: 782, after: 'Later he called pictures like this one exaggerations, with lines twisted like those of old woodcuts. He never knew what it would come to mean to people.', mood: { sat: 1.12, bri: 1.03, flow: 1.4 } } ] },
  crows: { head: 'Auvers-sur-Oise, about 10 July 1890. To Theo and his wife Jo.', when: 1890.53, short: 'July 1890', side: 1, pages: [
    { says: 'Vincent is 37. He has come back shaken from a visit to Theo and Jo in Paris. Money is uncertain, their baby has been ill, and he is afraid of being a burden.', fr: '…ma vie à moi aussi est attaquée à la racine même, mon pas aussi est chancelant.', en: '…my life, too, is attacked at the very root; my step, too, is unsteady.', n: 898, mood: { sat: .8, bri: .82, only: ['wind', 'crow'] } },
    { says: 'He went back to work all the same.', fr: '…le pinceau pourtant me tombant presque des mains…', en: '…though the brush was almost falling from my hands…', n: 898, mood: { sat: .62, bri: .74, pace: .7, only: ['wind', 'crow'] } },
    { fr: 'Ce sont d’immenses étendues de blés sous des ciels troublés, et je ne me suis pas gêné pour chercher à exprimer de la tristesse, de la solitude extrême.', en: 'They are immense stretches of wheat under troubled skies, and I did not hold back from trying to express sadness, extreme loneliness.', n: 898, after: 'He gives no titles, but this field is very likely one of those he meant.', mood: { sat: .22, bri: .62, con: 1.08, pace: .35, flow: 1.5, only: ['wind'] } },
    { says: 'People often stop reading there. He did not stop writing there.', fr: '…ces toiles vous diront ce que je ne sais dire en paroles, ce que je vois de sain et de fortifiant dans la campagne.', en: '…these canvases will tell you what I cannot say in words: what I see that is healthy and strengthening in the countryside.', n: 898, mood: { sat: 1.3, bri: 1.1, gold: .8, only: ['leaves', 'garden', 'wind'] } },
    { says: 'He went on painting for more than two weeks. On 27 July he wounded himself, and two days later he died, with Theo beside him. This field was probably not his last picture. That was most likely a tangle of tree roots on a bank, in blue, green and gold.', after: 'Theo died six months after him. They lie side by side here in Auvers, and it was Jo who made sure we would know the paintings and the letters.', mood: { sat: 1.1, bri: 1, gold: .4 } } ] },
};
const REST = { sat: 1, bri: 1, con: 1, red: 0, gold: 0, beat: 0, sway: 0, bars: 0, star: 0, flow: 1, pace: 1 };
export const mood = { ...REST, only: null };                    // what main.js and the sound read each frame

// ---------- the folded page, afloat in its own small light ----------
const props = {};
function sheet() { const c = document.createElement('canvas'); c.width = 128; c.height = 168; const x = c.getContext('2d'); x.fillStyle = '#f4e6bd'; x.fillRect(0, 0, 128, 168); x.strokeStyle = '#2a3a78'; x.lineWidth = 2.2; for (let j = 0; j < 13; j++) { x.beginPath(); for (let i = 0; i <= 40; i++) { const u = 14 + i * (j === 12 ? .9 : 2.5), v = 18 + j * 11.4 + Math.sin(i * 1.9 + j * 5) * 2.3 + Math.sin(i * .7 + j) * 1.2; i ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function halo() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,200,90,.42)'); g.addColorStop(.35, 'rgba(255,180,60,.2)'); g.addColorStop(1, 'rgba(255,180,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
export function placeLetters(spots) {
  const page = new THREE.MeshBasicMaterial({ map: sheet(), side: THREE.DoubleSide }), glow = new THREE.SpriteMaterial({ map: halo(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.15, .2, 0, .15, .2, 0, -.15, .02, .05, .15, .02, .05, -.15, -.18, -.02, .15, -.18, -.02], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, .53, 1, .53, 0, 0, 1, 0], 2)); g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5]);
  for (const id in LETTERS) { const [x, z, yaw] = spots[id].at, s = LETTERS[id].side * (innerWidth < innerHeight ? .5 : 1), X = x - Math.sin(yaw) * 2.6 + Math.cos(yaw) * s, Z = z - Math.cos(yaw) * 2.6 - Math.sin(yaw) * s, o = new THREE.Group(), m = new THREE.Mesh(g, page), h = new THREE.Sprite(glow); h.scale.setScalar(1.5); o.add(h, m); o.position.set(X, (spots[id].inside ? .06 : height(X, Z)) + 1.25, Z); scene.add(o); props[id] = { o, m, y: o.position.y, yaw }; }
}
export const near = (pos, max) => { for (const id in props) { const o = props[id].o; if (o.visible && Math.hypot(o.position.x - pos.x, o.position.z - pos.z) < max) return id; } return null; };
const v = new THREE.Vector3();
export function tapped(px, py, cam) { for (const id in props) { const o = props[id].o; if (!o.visible || o.position.distanceTo(cam.position) > 16) continue; v.copy(o.position).project(cam); if (v.z < 1 && Math.hypot((v.x + 1) / 2 * innerWidth - px, (1 - v.y) / 2 * innerHeight - py) < 46) return id; } return null; }

// ---------- reading ----------
const $ = id => document.getElementById(id);
export function reader({ calm, onOpen, onClose, kept, keep }) {
  let id = null, at = 0, lift = 0; const box = $('letter'), canvas = $('view');
  const el = (t, cls, text) => { const e = document.createElement(t); if (cls) e.className = cls; e.textContent = text; return e; };
  function show() {
    const L = LETTERS[id], p = L.pages[at], b = $('leaf'); b.replaceChildren(); b.scrollTop = 0;
    if (p.says) b.append(el('p', 'says', p.says)); if (p.en) { const q = el('blockquote', '', ''); q.append(el('p', 'en', p.en)); const f = el('p', 'fr', p.fr); f.lang = 'fr'; q.append(f); b.append(q); } if (p.after) b.append(el('p', 'says', p.after));
    b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    $('from').textContent = L.head; $('step').textContent = `${at + 1} of ${L.pages.length}`; $('lBack').disabled = !at; $('lNext').textContent = at < L.pages.length - 1 ? 'Read on' : 'Keep this letter'; const a = $('proof'); a.hidden = !p.n; if (p.n) { a.href = link(p.n); a.textContent = `Letter ${p.n}`; }
  }
  const close = () => { if (!id) return; const was = id; id = null; box.classList.remove('open'); box.inert = true; document.body.classList.remove('reading'); onClose(was); };
  $('lNext').onclick = () => { if (at < LETTERS[id].pages.length - 1) { at++; show(); } else { keep(id); close(); } }; $('lBack').onclick = () => { if (at) { at--; show(); } }; $('lClose').onclick = close;
  addEventListener('keydown', e => { if (!id) return; if (e.code === 'Escape') close(); else if (e.code === 'ArrowRight') $('lNext').click(); else if (e.code === 'ArrowLeft') $('lBack').click(); });
  const now = { ...REST };
  return { get id() { return id; }, get page() { return at; }, close,
    open(i) { id = i; at = 0; show(); box.inert = false; box.classList.add('open'); document.body.classList.add('reading'); $('lNext').focus({ preventScroll: true }); onOpen(i); },
    tick(dt, cam) {
      const t = U.time.value, want = id ? LETTERS[id].pages[at].mood : REST, k = 1 - Math.exp(-dt * 1.1); let far = 0;
      for (const n in REST) { let w = want[n] ?? REST[n]; if (calm && (n === 'beat' || n === 'sway' || n === 'pace' || n === 'flow')) w = REST[n]; now[n] += (w - now[n]) * k; if (Math.abs(now[n] - REST[n]) < .004 && w === REST[n]) now[n] = w; far += Math.abs(now[n] - REST[n]); }
      Object.assign(mood, now); mood.only = id ? want.only ?? null : null; surge.value = now.flow;
      const pulse = 1 - now.beat * (.16 + .16 * Math.sin(t * 2.1)), tint = $('mood').style; canvas.style.filter = far ? `saturate(${now.sat.toFixed(3)}) contrast(${now.con.toFixed(3)}) brightness(${(now.bri * (1 + now.beat * .07 * Math.sin(t * 2.1))).toFixed(3)})` : '';
      $('mood').hidden = !far; if (far) { tint.setProperty('--red', (now.red * pulse).toFixed(3)); tint.setProperty('--gold', now.gold.toFixed(3)); tint.setProperty('--bars', now.bars.toFixed(3)); tint.setProperty('--star', (now.star * (.92 + .08 * Math.sin(t * 1.3))).toFixed(3)); }
      cam.rotation.z = now.sway * .035 * Math.sin(t * .8);
      lift += ((id ? 1 : 0) - lift) * (1 - Math.exp(-dt * 3)); if (lift > .003) cam.setViewOffset(innerWidth, innerHeight, innerWidth > innerHeight * 1.15 ? innerWidth * (innerHeight < 480 ? .22 : .17) * lift : 0, innerWidth > innerHeight * 1.15 ? 0 : innerHeight * .2 * lift, innerWidth, innerHeight); else if (cam.view?.enabled) cam.clearViewOffset();
      for (const i in props) { const p = props[i]; p.o.visible = i !== id; p.o.position.y = p.y + (calm ? 0 : .045 * Math.sin(t * 1.4)); p.m.rotation.y = Math.atan2(cam.position.x - p.o.position.x, cam.position.z - p.o.position.z) + .25 * Math.sin(t * .7); p.o.children[0].material.opacity = kept(i) ? .4 : 1; }
    } };
}
