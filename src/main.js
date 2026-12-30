// Walking, looking, menus, transitions and sound.
import { THREE, U, scene, height, collide, cardSets, clamp, textures, stream, spread, arrived, SMALL as touch } from './core.js';
import { setSky, skyTick, onTrail } from './sky.js';
import { loadPalettes, DENS } from './flora.js';
import { crowd } from './people.js';
import { eye as grassEye, thin } from './grass.js';
import { fx, start as lightsOn, render } from './light.js';
import { PLACES, build } from './places.js';
import { LETTERS, BY_LIFE, placeLetters, reader, near as letterNear, tapped, mood } from './letters.js';

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const veil = $('veil'), canvas = $('view');
let gl; try { gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch { $('start').textContent = 'This browser has 3D graphics (WebGL) switched off'; $('bar').remove(); throw new Error('no webgl'); }
let ratio = Math.min(devicePixelRatio, touch ? 1.5 : 1.75), maxRatio = ratio;
const cam = new THREE.PerspectiveCamera(62, 1, .08, 1500); cam.rotation.order = 'YXZ';
function resize() { gl.setPixelRatio(ratio); gl.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 76 : 62; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- player ----------
const pos = new THREE.Vector3(), vel = new THREE.Vector3(); let yaw = 0, pitch = 0, eye = 0, bob = 0, playing = false, here = null, tour = null, goal = null;
const inBox = b => b && pos.x > b[0] && pos.x < b[2] && pos.z > b[1] && pos.z < b[3];
const ground = () => PLACES.some(p => inBox(p.inside)) ? .06 : (pos.x > -6 && pos.x < -1.2 && pos.z > -31 && pos.z < -13 ? .14 : height(pos.x, pos.z));
function stand(p) { [pos.x, pos.z, yaw, pitch] = p.at; vel.set(0, 0, 0); goal = null; eye = ground() + 1.65; place(); }
function place() { cam.position.set(pos.x, eye + Math.sin(bob) * .035, pos.z); cam.rotation.set(pitch, yaw, cam.rotation.z); }
const spots = {}; for (const p of PLACES) spots[p.id] = p;

let veilTimer; // the painting fills the screen, then dissolves into the place itself
function visit(p, hold = 1000) {
  veil.style.transitionDuration = '.35s'; veil.style.backgroundImage = `url(assets/paintings/${p.img}.jpg)`; veil.style.opacity = 1; clearTimeout(veilTimer);
  const t0 = performance.now(), lift = () => { if (arrived(pos.x, pos.z, 25) < 1 && performance.now() - t0 < 7000) return veilTimer = setTimeout(lift, 120); veil.style.transitionDuration = calm ? '.01s' : '2.2s'; veil.style.opacity = 0; };   // wait for the paint
  veilTimer = setTimeout(() => { stand(p); setSky(p.sky, true); zone(true); veilTimer = setTimeout(lift, hold); }, 380);
}

let near;
function zone(now) {
  let best = null, bd = 9; for (const p of PLACES) { if (p.inside) { if (inBox(p.inside)) { best = p; bd = 0; break; } continue; } const d = Math.min(Math.hypot(pos.x - p.c[0], pos.z - p.c[1]) / p.r, Math.hypot(pos.x - p.at[0], pos.z - p.at[1]) / 6); if (d < bd) { bd = d; best = p; } }
  if (best) { near = best; setSky(best.sky, now); }
  const show = bd < 1.05 ? best : null; if (show === here) return; here = show;
  const c = $('caption'); c.classList.toggle('off', !here); c.tabIndex = here ? 0 : -1; if (here) { c.querySelector('b').textContent = here.title; c.querySelector('small').textContent = 'See the painting'; c.querySelector('img').src = `assets/easel/m/${here.img}.webp`; }
}

// ---------- input ----------
const keys = {}; let stick = null, look = null, dragging = false;
const MOVE = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr', ShiftLeft: 'run', ShiftRight: 'run' };
const dialogOpen = () => document.querySelector('dialog[open]');
addEventListener('keydown', e => { if (!playing || dialogOpen() || letter.id) return; if (MOVE[e.code]) { if (e.code.startsWith('Arrow')) e.preventDefault(); keys[MOVE[e.code]] = 1; endTour(); if (/^[fblr]$/.test(MOVE[e.code])) { goal = null; learnt('walk'); } } if (e.repeat) return; if (e.code === 'KeyP') openPlaces(); if (e.code === 'KeyM') openMap(); if (e.code === 'KeyF' && here) openPainting(here); if (e.code === 'KeyV' && here) visit(here); });
addEventListener('keyup', e => { keys[MOVE[e.code]] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
const turn = (dx, dy, k) => { yaw -= dx * k; pitch = clamp(pitch - dy * k, -1.35, 1.35); };
let press = null;                                                      // a finger or button that has not moved yet: let go quickly, it is a tap
const knob = $('stick').firstChild;
function push(e) { const dx = (e.clientX - stick.x) / 52, dy = (e.clientY - stick.y) / 52, d = Math.hypot(dx, dy), l = Math.max(1, d), s = $('stick').style; if (d < .16) { stick.dx = stick.dy = 0; return; } stick.dx = dx / l; stick.dy = dy / l; s.left = stick.x + 'px'; s.top = stick.y + 'px'; knob.style.transform = `translate(${stick.dx * 40}px,${stick.dy * 40}px)`; goal = null; learnt('walk'); }
function letGo() { stick = null; $('stick').removeAttribute('style'); knob.style.transform = ''; }
canvas.addEventListener('pointerdown', e => {
  if (!playing || letter.id || e.button > 0) return; press = press || stick || look ? null : { id: e.pointerId, x: e.clientX, y: e.clientY }; if (tour) { endTour(); press = null; }
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  if (e.pointerType === 'mouse') { dragging = true; canvas.classList.add('drag'); return; }
  document.body.classList.add('thumbs'); const r = $('stick').getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
  if (!stick && Math.hypot(e.clientX - cx, e.clientY - cy) < 66) { stick = { id: e.pointerId, x: cx, y: cy, dx: 0, dy: 0 }; press = null; push(e); }     // on the stick itself: it answers at once
  else if (e.clientX < innerWidth * .45 && !stick) stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
  else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
addEventListener('pointermove', e => {
  if (press?.id === e.pointerId) { if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < 7) return; press = null; }
  if (e.pointerType === 'mouse') { if (dragging) { turn(clamp(e.movementX, -120, 120), clamp(e.movementY, -120, 120), .0034); learnt('look'); } return; }
  if (stick?.id === e.pointerId) push(e);
  else if (look?.id === e.pointerId) { turn(e.clientX - look.x, e.clientY - look.y, .0052); look.x = e.clientX; look.y = e.clientY; learnt('look'); }
});
const up = e => { if (press?.id === e.pointerId) { if (e.type === 'pointerup') walkTo(e.clientX, e.clientY); press = null; } dragging = false; canvas.classList.remove('drag'); if (stick?.id === e.pointerId) letGo(); if (look?.id === e.pointerId) look = null; };
addEventListener('pointerup', up); addEventListener('pointercancel', up);

// ---------- tap the ground and walk there ----------
const mark = new THREE.Mesh(new THREE.RingGeometry(.2, .3, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffcf3f, transparent: true, depthWrite: false })), ray = new THREE.Vector3(); mark.visible = false; scene.add(mark);
function walkTo(px, py) {
  cam.updateMatrixWorld(); const note = tapped(px, py, cam); if (note) return letter.open(note);
  ray.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, .5).unproject(cam).sub(cam.position).normalize(); let x, z, t = .6;
  for (; t < 45; t += .06 + t * .012) { x = cam.position.x + ray.x * t; z = cam.position.z + ray.z * t; if (cam.position.y + ray.y * t < Math.max(height(x, z), -.6)) break; }
  if (t >= 45) { const l = Math.hypot(ray.x, ray.z) || 1; x = pos.x + ray.x / l * 14; z = pos.z + ray.z / l * 14; }      // the sky: walk that way
  goal = { x, z, best: Infinity, still: 0 }; mark.position.set(x, Math.max(height(x, z), -.6) + .09, z); learnt('walk');
}

// ---------- the first minute: show how, until it has been done once ----------
const recall = k => { try { return localStorage.getItem(k); } catch { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const has = id => (recall('letters') ?? '').split(' ').includes(id);
// ---------- his letters (letters.js) ----------
let aim = null, whole = false, back = -1;      // back: the stop of the guided walk to return to
const letter = reader({ calm, kept: has, keep: id => { if (has(id)) return; keep('letters', [recall('letters'), id].filter(Boolean).join(' ')); whole = BY_LIFE.every(has); }, onPlace: id => visit(spots[id], 1200),
  onOpen: id => { back = tour ? tour.i : -1; if (tour) { tour = null; document.body.classList.remove('touring'); $('touring').hidden = true; } goal = null; letGo(); for (const k in keys) keys[k] = 0; aim = spots[id]?.at ?? null; if (id === 'after') { back = -1; whole = false; keep('ended', 1); } },
  onClose: id => { aim = null; canvas.focus(); if (id === 'after') teach(); else if (whole || back === ROUTE.length - 1) letter.open('after'); else if (back >= 0) startTour(back + 1); } });
function readAt(p) { for (const d of document.querySelectorAll('dialog[open]')) d.close(); endTour(); if (here === p) letter.open(p.id); else { visit(p); setTimeout(() => letter.open(p.id), 1500); } }
$('bLetter').onclick = () => letter.open($('bLetter').value); $('bRead').onclick = () => readAt($('painting').place);
const todo = new Set();
function teach() { if (recall('taught')) return; todo.add('walk').add('look'); document.body.classList.add('teach'); if (!document.body.classList.contains('thumbs')) $('coach').querySelector('.tap').textContent = 'Click the ground to walk there. Drag to look around.'; $('coach').classList.add('show'); }
function learnt(k) { if (!todo.delete(k)) return; $('coach').querySelector('.' + k).classList.add('done'); if (k === 'walk') document.body.classList.remove('teach'); if (k === 'walk' && document.body.classList.contains('thumbs') || !todo.size) $('coach').querySelector('.tap').classList.add('done'); if (!todo.size) { keep('taught', 1); setTimeout(() => $('coach').classList.remove('show'), 600); } }

// ---------- menus ----------
function openDialog(d) { for (const k in keys) keys[k] = 0; goal = null; letGo(); d.showModal(); d.scrollTop = 0; }
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
// the map is the world itself, seen from above (tools/build_map.cjs); its pins are the paintings
const MAP = [-128, 78, -150, 118], pct = (v, a, b) => (v - a) / (b - a) * 100 + '%', onMap = (e, x, z) => { e.style.left = pct(clamp(x, MAP[0] + 3, MAP[1] - 3), MAP[0], MAP[1]); e.style.top = pct(clamp(z, MAP[2] + 3, MAP[3] - 3), MAP[2], MAP[3]); };
const PIN = { cafe: [0, -33], nightcafe: [-23, 6], yellow: [6, -2], bedroom: [32, 4], rhone: [58, 8], starry: [10, -104], tarascon: [-5, 35], irises: [20, 37], sunflowers: [45, 52], peach: [24, 73], boats: [30, 99] };      // nudged apart where they crowd
let chosen = null;
function choose(p) { chosen = p; const k = $('pick'), at = p ?? here; for (const b of $('map').querySelectorAll('button')) b.setAttribute('aria-pressed', b.value === p?.id); k.classList.toggle('chosen', !!p); k.querySelector('h3').textContent = p ? p.title : here ? `You are at ${here.title}` : 'You are between paintings'; k.querySelector('p').textContent = p ? p.year : 'Tap a painting on the map to go there.'; k.querySelector('img').hidden = !at; if (at) k.querySelector('img').src = `assets/easel/m/${at.img}.webp`; }
function openPlaces() { endTour();
  const f = BY_LIFE.filter(has), r = $('found').lastChild; $('found').hidden = !f.length && !recall('ended'); $('found').firstChild.textContent = !f.length ? 'You have followed his life to the end.' : f.length < BY_LIFE.length ? `Letters you have kept: ${f.length} of ${BY_LIFE.length}. Read one again:` : 'You have kept all fifteen letters. Here they are, in the order he lived them:'; r.replaceChildren(...f.map(id => { const b = document.createElement('button'); b.textContent = `${LETTERS[id].short}, ${spots[id].title}`; b.onclick = () => readAt(spots[id]); return b; }));
  if (recall('ended')) { const b = document.createElement('button'); b.className = 'main'; b.textContent = 'What came after'; b.onclick = () => { $('places').close(); letter.open('after'); }; r.prepend(b); }
  openDialog($('places')); }
function openMap() { endTour(); const m = $('map'), y = $('you'); m.querySelector('img').src ||= 'assets/map.webp'; for (const b of m.querySelectorAll('button')) b.style.backgroundImage ||= `url(assets/easel/m/${spots[b.value].img}.webp)`; onMap(y, pos.x, pos.z); y.style.rotate = -yaw + 'rad'; choose(null); openDialog($('atlas')); }
const go = p => { $('places').close(); $('atlas').close(); $('painting').close(); endTour(); visit(p); };
$('bGo').onclick = () => go(chosen); $('bMap').onclick = openMap;
function openPainting(p) { endTour(); const d = $('painting'); d.place = p; d.querySelector('h2').textContent = p.title; const i = d.querySelector('img'); i.src = `assets/paintings/${p.img}.jpg`; const big = new Image(); big.onload = () => { if (d.open && d.querySelector('h2').textContent === p.title) i.src = big.src; }; big.src = `assets/large/${p.img}.jpg`; i.alt = `${p.title}, painting by Vincent van Gogh`; d.querySelector('.when').textContent = `${p.year}. ${p.home}.`; d.querySelector('.text').textContent = p.text; openDialog(d); }
for (const p of PLACES) {
  const pin = document.createElement('button'); pin.value = p.id; pin.title = p.title; pin.setAttribute('aria-label', p.title); onMap(pin, ...(PIN[p.id] ?? p.c)); pin.onclick = () => choose(p); pin.ondblclick = () => go(p); $('map').insertBefore(pin, $('you'));
  const b = document.createElement('button'), i = document.createElement('img'), s = document.createElement('span'); i.loading = 'lazy'; i.alt = ''; i.src = `assets/easel/m/${p.img}.webp`; s.textContent = p.title; b.append(i, s); b.onclick = () => go(p); $('list').append(b);
}
$('bPlaces').onclick = openPlaces; $('caption').onclick = () => here && openPainting(here); $('bStand').onclick = () => go($('painting').place);

// ---------- guided walk ----------
const ROUTE = BY_LIFE;      // his life in order
function startTour(at = 0) { tour = { i: at - 1, t: 0 }; document.body.classList.add('touring'); $('touring').hidden = false; nextStop(); }
function nextStop() { if (tour.i === ROUTE.length - 1) return letter.open('after'); tour.i++; tour.t = 0; tour.t0 = performance.now(); visit(spots[ROUTE[tour.i]], 1200); $('touring').firstChild.textContent = LETTERS[ROUTE[tour.i]].life; }
function endTour() { if (!tour) return; tour = null; document.body.classList.remove('touring'); $('touring').hidden = true; teach(); }
function tourTick(dt) { tour.t = (performance.now() - tour.t0) / 1000; if (tour.t > 14) return nextStop(); if (tour.t > 1.7) { const k = calm ? 0 : dt; yaw += Math.sin((tour.t - 1.7) * .42) * .035 * k; pos.x -= Math.sin(yaw) * .32 * k; pos.z -= Math.cos(yaw) * .32 * k; collide(pos); } }

// ---------- sound (sound.js) ----------
let ac, band, walked = 0;
const ringing = () => ac?.state === 'running' && wanted();
const wanted = () => $('bSound').getAttribute('aria-pressed') === 'true';      // on from the start, unless switched off on an earlier visit
function setSound(on) { $('bSound').setAttribute('aria-pressed', on); $('bSound').lastChild.textContent = on ? 'Sound on' : 'Sound off'; }
if (recall('sound') === 'off') setSound(false);
async function sound() {        // browsers only allow this from a click or a key
  if (!ac && !wanted()) return;
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const { orchestra } = await import('./sound.js'); band = orchestra(ac, ac.destination, PLACES); band.warm(); }
  wanted() && !document.hidden ? ac.resume() : ac.suspend();
}
const underfoot = () => PLACES.some(p => inBox(p.inside)) || ground() === .14 ? 'wood' : pos.x > -7 && pos.x < 7 && pos.z > -62 && pos.z < 4 || Math.hypot(pos.x, pos.z + 2) < 9 ? 'stone' : pos.z > 92 ? 'sand' : onTrail(pos.x, pos.z, 0) || Math.hypot((pos.x - 6) / 27, (pos.z - 6) / 16) < 1 ? 'path' : 'grass';
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (wanted()) ac.resume(); });
$('bSound').onclick = () => { setSound(!wanted()); keep('sound', wanted() ? 'on' : 'off'); sound(); };

// ---------- the loop ----------
const clock = new THREE.Clock(); let slow = 0, heavy = 0, hung = 0, frames = 0, spent = 0;
function step(dt) {
  if (aim) { const k = 1 - Math.exp(-dt * 1.6), a = aim[2] - yaw; pos.x += (aim[0] - pos.x) * k; pos.z += (aim[1] - pos.z) * k; yaw += Math.atan2(Math.sin(a), Math.cos(a)) * k; pitch += (aim[3] - pitch) * k; vel.set(0, 0, 0); }
  else if (tour) tourTick(dt); else {
    yaw += ((keys.tl ? 1 : 0) - (keys.tr ? 1 : 0)) * dt * 1.7;
    let f = (keys.f ? 1 : 0) - (keys.b ? 1 : 0) - (stick?.dy ?? 0), s = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + (stick?.dx ?? 0); const l = Math.max(1, Math.hypot(f, s)), sp = keys.run ? 9.5 : stick ? 5.2 : 4.4; f *= sp / l; s *= sp / l;
    const S = Math.sin(yaw), C = Math.cos(yaw), k = 1 - Math.exp(-dt * 9); let tx = -S * f + C * s, tz = -C * f - S * s;
    if (goal) { const dx = goal.x - pos.x, dz = goal.z - pos.z, d = Math.hypot(dx, dz), v = Math.min(4.6, d * 3 + .5); if (d < goal.best - .02) { goal.best = d; goal.still = 0; } else goal.still += dt;
      if (d < .35 || goal.still > .7) goal = null; else { tx = dx / d * v; tz = dz / d * v; const a = Math.atan2(-dx, -dz) - yaw; if (!look && !dragging && d > 1) yaw += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-dt * 2.4)); } }
    mark.visible = !!goal; if (goal) { mark.scale.setScalar(1 + .16 * Math.sin(U.time.value * 7)); }
    vel.x += (tx - vel.x) * k; vel.z += (tz - vel.z) * k;
    const n = Math.max(1, Math.ceil(Math.hypot(vel.x, vel.z) * dt / .2)); for (let i = 0; i < n; i++) { const ox = pos.x, oz = pos.z; pos.x += vel.x * dt / n; pos.z += vel.z * dt / n; collide(pos);
      if (height(pos.x, pos.z) < -.5) { const nx = pos.x; pos.x = ox; if (height(pos.x, pos.z) < -.5) { pos.x = nx; pos.z = oz; if (height(pos.x, pos.z) < -.5) pos.x = ox; } } // stop at the water's edge
      pos.x = Math.max(pos.x, -176); pos.z = Math.max(pos.z, -182); }
    const v = Math.hypot(vel.x, vel.z); bob += v * dt * 1.9 * (calm ? 0 : 1); if ((walked += v * dt) > (keys.run ? 1.25 : .85)) { walked = 0; if (ringing()) band?.foot(underfoot(), clamp(v / 5, .5, 1.2)); }
  }
  const n = !letter.id && letterNear(pos, 6.5), b = $('bLetter'); if (n) b.value = n; b.hidden = !n;
  eye += (ground() + 1.65 - eye) * (1 - Math.exp(-dt * 12)); place(); zone();
}
function frame() {
  const raw = clock.getDelta(), dt = Math.min(raw, .05); U.time.value += dt * mood.pace;
  if (playing) step(dt); else if (!calm) { cam.rotation.set(.05 + Math.sin(U.time.value * .2) * .02, .16 + Math.sin(U.time.value * .13) * .07, 0); }
  letter.tick(dt, cam); stream(cam.position.x, cam.position.z, +veil.style.opacity); skyTick(dt, cam); for (const s of cardSets) s.m.visible = Math.hypot(s.c.x - cam.position.x, s.c.z - cam.position.z) - s.r < s.d;
  crowd(dt, cam, pos, playing); if (ringing()) band?.tick(pos.x, pos.z, PLACES.find(p => inBox(p.inside))?.id, near?.sky, mood.only);
  grassEye.value.copy(cam.position); render(cam, PLACES.find(p => inBox(p.inside))?.inside);
  hung = raw < .5 ? 0 : hung + 1;                                     // one long frame is loading; several in a row is a device that cannot keep up
  if (playing && !document.hidden && (!hung || hung > 2)) { frames++; spent += raw; if (spent > 1.5) { const ms = spent / frames * 1000; frames = spent = 0; if (ms > 27 && ratio > 1) { ratio = Math.max(1, ratio * .82); resize(); } else if (ms > 27 && fx.level && !fx.fixed) { if (++heavy > 1) { heavy = 0; thin(--fx.level); } } else if (ms > 27 && ratio > .7) { ratio = Math.max(.7, ratio * .82); resize(); } else if (ms < 13 && ratio < maxRatio) { if (++slow > 4) { slow = 0; ratio = Math.min(maxRatio, ratio * 1.12); resize(); } } else slow = heavy = 0; } }
}

// ---------- start ----------
const fromHash = () => spots[location.hash.slice(1)];
function begin(mode) { playing = true; sound(); $('intro').classList.add('gone'); $('intro').inert = true; $('hud').hidden = false; const p = fromHash(); if (mode === 'tour') startTour(); else if (p) visit(p); else { yaw = .16; pitch = .05; zone(true); } if (mode !== 'tour') teach(); }
$('start').onclick = () => begin(); $('tour').onclick = () => begin('tour'); addEventListener('hashchange', () => { const p = fromHash(); if (p && playing) { endTour(); visit(p); } });
if (touch) document.body.classList.add('thumbs');
$('help').textContent = touch ? 'Tap where you want to walk, or use the round stick. Drag to look around.' : 'Click the ground to walk there and drag to look around. Or use W A S D, with Shift to hurry.';
if (touch) DENS.v = .6;
await loadPalettes(); await Promise.race([document.fonts?.load('40px "Caveat Brush"') ?? 0, new Promise(r => setTimeout(r, 2500))]).catch(() => {});
build(); placeLetters(spots); textures(gl); lightsOn(gl); thin(fx.level); stand(spots.cafe);
for (let a; (a = arrived(pos.x, pos.z, 22)) < 1;) { $('bar').value = a; stream(pos.x, pos.z, true); await new Promise(r => setTimeout(r, 30)); }   // the café first; the rest follows while you walk
spread(); setSky('rhone', true); skyTick(0, cam); gl.compile(scene, cam); gl.setAnimationLoop(frame);
$('bar').hidden = true; $('bar').style.display = 'none'; $('start').disabled = false; $('start').textContent = 'Walk in'; $('tour').hidden = false; veil.style.opacity = 0;
window.world = { fx, thin, render, letter, walkTo, visit, stand, spots, begin, step, pos, keys, cam, gl, scene, U, look: (y, p) => { yaw = y; pitch = p; }, here: () => here }; // handy in the console
