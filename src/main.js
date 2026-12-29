// Walking, looking, menus, transitions and sound.
import { THREE, U, scene, height, collide, cardSets, clamp, textures, stream, spread, arrived, SMALL as touch } from './core.js';
import { setSky, skyTick, onTrail } from './sky.js';
import { loadPalettes, DENS } from './flora.js';
import { crowd } from './people.js';
import { PLACES, build } from './places.js';

const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const veil = $('veil'), canvas = $('view');
let gl; try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { $('start').textContent = 'This browser has 3D graphics (WebGL) switched off'; $('bar').remove(); throw new Error('no webgl'); }
let ratio = Math.min(devicePixelRatio, touch ? 1.5 : 1.75), maxRatio = ratio;
const cam = new THREE.PerspectiveCamera(62, 1, .08, 1500); cam.rotation.order = 'YXZ';
function resize() { gl.setPixelRatio(ratio); gl.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 76 : 62; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- player ----------
const pos = new THREE.Vector3(), vel = new THREE.Vector3(); let yaw = 0, pitch = 0, eye = 0, bob = 0, playing = false, here = null, tour = null;
const inBox = b => b && pos.x > b[0] && pos.x < b[2] && pos.z > b[1] && pos.z < b[3];
const ground = () => PLACES.some(p => inBox(p.inside)) ? .06 : (pos.x > -6 && pos.x < -1.2 && pos.z > -31 && pos.z < -13 ? .14 : height(pos.x, pos.z));
function stand(p) { [pos.x, pos.z, yaw, pitch] = p.at; vel.set(0, 0, 0); eye = ground() + 1.65; place(); }
function place() { cam.position.set(pos.x, eye + Math.sin(bob) * .035, pos.z); cam.rotation.set(pitch, yaw, 0); }
const spots = {}; for (const p of PLACES) spots[p.id] = p;

let veilTimer; // the painting fills the screen, then dissolves into the place itself
function visit(p, hold = 1000) {
  veil.style.transitionDuration = '.35s'; veil.style.backgroundImage = `url(assets/paintings/${p.img}.jpg)`; veil.style.opacity = 1; clearTimeout(veilTimer);
  const t0 = performance.now(), lift = () => { if (arrived(pos.x, pos.z, 25) < 1 && performance.now() - t0 < 7000) return veilTimer = setTimeout(lift, 120); veil.style.transitionDuration = calm ? '.01s' : '2.2s'; veil.style.opacity = 0; };   // wait for the paint
  veilTimer = setTimeout(() => { stand(p); setSky(p.sky, true); zone(true); veilTimer = setTimeout(lift, hold); }, 380);
}

let near;
function zone(now) {
  let best = null, bd = 9; for (const p of PLACES) { if (p.inside) { if (inBox(p.inside)) { best = p; bd = 0; break; } continue; } const d = Math.hypot(pos.x - p.c[0], pos.z - p.c[1]) / p.r; if (d < bd) { bd = d; best = p; } }
  if (best) { near = best; setSky(best.sky, now); }
  const show = bd < 1.05 ? best : null; if (show === here) return; here = show;
  const c = $('caption'); c.classList.toggle('off', !here); if (here) { c.querySelector('h2').textContent = here.title; c.querySelector('p').textContent = here.year; }
}

// ---------- input ----------
const keys = {}; let stick = null, look = null, dragging = false, locked = false;
const MOVE = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr', ShiftLeft: 'run', ShiftRight: 'run' };
const dialogOpen = () => document.querySelector('dialog[open]');
addEventListener('keydown', e => { if (!playing || dialogOpen()) return; if (MOVE[e.code]) { if (e.code.startsWith('Arrow')) e.preventDefault(); keys[MOVE[e.code]] = 1; endTour(); } if (e.repeat) return; if (e.code === 'KeyP' || e.code === 'KeyM') openPlaces(); if (e.code === 'KeyF' && here) openPainting(here); if (e.code === 'KeyV' && here) visit(here); });
addEventListener('keyup', e => { keys[MOVE[e.code]] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
document.addEventListener('pointerlockchange', () => locked = document.pointerLockElement === canvas);
const turn = (dx, dy, k) => { yaw -= dx * k; pitch = clamp(pitch - dy * k, -1.35, 1.35); };
canvas.addEventListener('pointerdown', e => {
  if (!playing) return; endTour();
  if (e.pointerType === 'mouse') { dragging = true; try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} return; }
  canvas.setPointerCapture(e.pointerId);
  if (e.clientX < innerWidth * .45 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; const s = $('stick'); s.style.display = 'block'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstChild.style.transform = ''; }
  else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { if (locked || dragging) turn(clamp(e.movementX, -120, 120), clamp(e.movementY, -120, 120), .0023); return; }
  if (stick?.id === e.pointerId) { let dx = (e.clientX - stick.x) / 52, dy = (e.clientY - stick.y) / 52; const l = Math.max(1, Math.hypot(dx, dy)); stick.dx = dx / l; stick.dy = dy / l; $('stick').firstChild.style.transform = `translate(${stick.dx * 40}px,${stick.dy * 40}px)`; }
  else if (look?.id === e.pointerId) { turn(e.clientX - look.x, e.clientY - look.y, .0052); look.x = e.clientX; look.y = e.clientY; }
});
const up = e => { dragging = false; if (stick?.id === e.pointerId) { stick = null; $('stick').style.display = 'none'; } if (look?.id === e.pointerId) look = null; };
addEventListener('pointerup', up); addEventListener('pointercancel', up);

// ---------- menus ----------
function openDialog(d) { document.exitPointerLock?.(); for (const k in keys) keys[k] = 0; d.showModal(); d.scrollTop = 0; }
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
// the map is the world itself, seen from above (tools/build_map.cjs)
const MAP = [-128, 78, -150, 118], pct = (v, a, b) => (v - a) / (b - a) * 100 + '%', onMap = (e, x, z) => { e.style.left = pct(clamp(x, MAP[0] + 3, MAP[1] - 3), MAP[0], MAP[1]); e.style.top = pct(clamp(z, MAP[2] + 3, MAP[3] - 3), MAP[2], MAP[3]); };
function openPlaces() { endTour(); const m = $('map'), y = $('you'); m.querySelector('img').src ||= 'assets/map.webp'; onMap(y, pos.x, pos.z); y.style.rotate = -yaw + 'rad'; for (const b of m.querySelectorAll('button')) b.toggleAttribute('aria-current', b.value === here?.id); openDialog($('places')); }
function openPainting(p) { endTour(); const d = $('painting'); d.querySelector('h2').textContent = p.title; const i = d.querySelector('img'); i.src = `assets/paintings/${p.img}.jpg`; const big = new Image(); big.onload = () => { if (d.open && d.querySelector('h2').textContent === p.title) i.src = big.src; }; big.src = `assets/large/${p.img}.jpg`; i.alt = `${p.title}, painting by Vincent van Gogh`; d.querySelector('.when').textContent = `${p.year}. ${p.home}.`; d.querySelector('.text').textContent = p.text; openDialog(d); }
const PIN = { cafe: [0, -27], yellow: [13, -4], bedroom: [29, 13], rhone: [56, 6], starry: [10, -104], irises: [18, 47], tarascon: [-3, 41], sunflowers: [41, 58] };      // nudged apart where they crowd
const go = p => { $('places').close(); visit(p); };
PLACES.forEach((p, n) => { const pin = document.createElement('button'), [x, z] = PIN[p.id] ?? p.c; pin.value = p.id; pin.textContent = n + 1; pin.title = p.title; pin.setAttribute('aria-label', p.title); onMap(pin, x, z); pin.onclick = () => go(p); $('map').insertBefore(pin, $('you')); const b = document.createElement('button'), i = document.createElement('img'), s = document.createElement('span'); i.loading = 'lazy'; i.alt = ''; i.src = `assets/easel/m/${p.img}.webp`; s.textContent = `${n + 1}. ${p.title}`; b.append(i, s); b.onclick = () => go(p); $('list').append(b); });
$('bPlaces').onclick = openPlaces; $('bPainting').onclick = () => here && openPainting(here); $('bStand').onclick = () => { endTour(); here && visit(here); };

// ---------- guided walk ----------
const ROUTE = ['cafe', 'nightcafe', 'yellow', 'bedroom', 'rhone', 'starry', 'church', 'crows', 'cypress', 'olive', 'tarascon', 'irises', 'sunflowers', 'peach', 'boats'];
function startTour() { tour = { i: -1, t: 0 }; $('caption').classList.add('touring'); nextStop(); }
function nextStop() { tour.i = (tour.i + 1) % ROUTE.length; tour.t = 0; tour.t0 = performance.now(); visit(spots[ROUTE[tour.i]], 1200); }
function endTour() { tour = null; }
function tourTick(dt) { tour.t = (performance.now() - tour.t0) / 1000; if (tour.t > 12) return nextStop(); if (tour.t > 1.7) { const k = calm ? 0 : dt; yaw += Math.sin((tour.t - 1.7) * .42) * .035 * k; pos.x -= Math.sin(yaw) * .32 * k; pos.z -= Math.cos(yaw) * .32 * k; collide(pos); } }

// ---------- sound (sound.js) ----------
let ac, band, walked = 0;
const ringing = () => ac?.state === 'running' && wanted();
const wanted = () => $('bSound').getAttribute('aria-pressed') === 'true';      // on from the start, unless switched off on an earlier visit
function setSound(on) { $('bSound').setAttribute('aria-pressed', on); $('bSound').textContent = on ? 'Sound on' : 'Sound off'; }
try { if (localStorage.getItem('sound') === 'off') setSound(false); } catch {}
async function sound() {        // browsers only allow this from a click or a key
  if (!ac && !wanted()) return;
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const { orchestra } = await import('./sound.js'); band = orchestra(ac, ac.destination, PLACES); band.warm(); }
  wanted() && !document.hidden ? ac.resume() : ac.suspend();
}
const underfoot = () => PLACES.some(p => inBox(p.inside)) || ground() === .14 ? 'wood' : pos.x > -7 && pos.x < 7 && pos.z > -62 && pos.z < 4 || Math.hypot(pos.x, pos.z + 2) < 9 ? 'stone' : pos.z > 92 ? 'sand' : onTrail(pos.x, pos.z, 0) || Math.hypot((pos.x - 6) / 27, (pos.z - 6) / 16) < 1 ? 'path' : 'grass';
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (wanted()) ac.resume(); });
$('bSound').onclick = () => { setSound(!wanted()); try { localStorage.setItem('sound', wanted() ? 'on' : 'off'); } catch {} sound(); };

// ---------- the loop ----------
const clock = new THREE.Clock(); let slow = 0, frames = 0, spent = 0;
function step(dt) {
  if (tour) tourTick(dt); else {
    yaw += ((keys.tl ? 1 : 0) - (keys.tr ? 1 : 0)) * dt * 1.7;
    let f = (keys.f ? 1 : 0) - (keys.b ? 1 : 0) - (stick?.dy ?? 0), s = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + (stick?.dx ?? 0); const l = Math.max(1, Math.hypot(f, s)), sp = keys.run ? 9.5 : stick ? 5.2 : 4.4; f *= sp / l; s *= sp / l;
    const S = Math.sin(yaw), C = Math.cos(yaw), k = 1 - Math.exp(-dt * 9); vel.x += (-S * f + C * s - vel.x) * k; vel.z += (-C * f - S * s - vel.z) * k;
    const n = Math.max(1, Math.ceil(Math.hypot(vel.x, vel.z) * dt / .2)); for (let i = 0; i < n; i++) { const ox = pos.x, oz = pos.z; pos.x += vel.x * dt / n; pos.z += vel.z * dt / n; collide(pos);
      if (height(pos.x, pos.z) < -.5) { const nx = pos.x; pos.x = ox; if (height(pos.x, pos.z) < -.5) { pos.x = nx; pos.z = oz; if (height(pos.x, pos.z) < -.5) pos.x = ox; } } // stop at the water's edge
      pos.x = Math.max(pos.x, -176); pos.z = Math.max(pos.z, -182); }
    const v = Math.hypot(vel.x, vel.z); bob += v * dt * 1.9 * (calm ? 0 : 1); if ((walked += v * dt) > (keys.run ? 1.25 : .85)) { walked = 0; if (ringing()) band?.foot(underfoot(), clamp(v / 5, .5, 1.2)); }
  }
  eye += (ground() + 1.65 - eye) * (1 - Math.exp(-dt * 12)); place(); zone();
}
function frame() {
  const raw = clock.getDelta(), dt = Math.min(raw, .05); U.time.value += dt;
  if (playing) step(dt); else if (!calm) { cam.rotation.set(.05 + Math.sin(U.time.value * .2) * .02, .16 + Math.sin(U.time.value * .13) * .07, 0); }
  stream(cam.position.x, cam.position.z, +veil.style.opacity); skyTick(dt, cam); for (const s of cardSets) s.m.visible = Math.hypot(s.c.x - cam.position.x, s.c.z - cam.position.z) - s.r < s.d;
  crowd(dt, cam, pos, playing); if (ringing()) band?.tick(pos.x, pos.z, PLACES.find(p => inBox(p.inside))?.id, near?.sky);
  gl.render(scene, cam);
  if (playing && raw < .5) { frames++; spent += raw; if (spent > 1.5) { const ms = spent / frames * 1000; frames = spent = 0; if (ms > 27 && ratio > .7) { ratio = Math.max(.7, ratio * .82); resize(); } else if (ms < 13 && ratio < maxRatio) { if (++slow > 4) { slow = 0; ratio = Math.min(maxRatio, ratio * 1.12); resize(); } } else slow = 0; } }
}

// ---------- start ----------
const fromHash = () => spots[location.hash.slice(1)];
function begin(mode) { playing = true; sound(); $('intro').classList.add('gone'); $('intro').inert = true; $('hud').hidden = false; const p = fromHash(); if (mode === 'tour') startTour(); else if (p) visit(p); else { yaw = .16; pitch = .05; zone(true); } }
$('start').onclick = () => begin(); $('tour').onclick = () => begin('tour'); addEventListener('hashchange', () => { const p = fromHash(); if (p && playing) { endTour(); visit(p); } });
$('help').textContent = touch ? 'Left thumb walks, right thumb looks. Tap a place’s caption to see its painting.' : 'W A S D or arrow keys to walk, Shift to hurry, mouse to look. M opens the map, F shows the painting.';
if (touch) DENS.v = .6;
await loadPalettes(); await Promise.race([document.fonts?.load('40px "Caveat Brush"') ?? 0, new Promise(r => setTimeout(r, 2500))]).catch(() => {});
build(); textures(gl); stand(spots.cafe);
for (let a; (a = arrived(pos.x, pos.z, 22)) < 1;) { $('bar').value = a; stream(pos.x, pos.z, true); await new Promise(r => setTimeout(r, 30)); }   // the café first; the rest follows while you walk
spread(); setSky('rhone', true); skyTick(0, cam); gl.compile(scene, cam); gl.setAnimationLoop(frame);
$('bar').hidden = true; $('bar').style.display = 'none'; $('start').disabled = false; $('start').textContent = 'Walk in'; $('tour').hidden = false; veil.style.opacity = 0;
window.world = { visit, stand, spots, begin, step, pos, keys, cam, gl, scene, U, look: (y, p) => { yaw = y; pitch = p; }, here: () => here }; // handy in the console
