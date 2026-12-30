// Light: the lamps and the sun, thick wet paint that shines, bloom, shafts of light in the air, and the world mirrored in the water.
// The picture is painted into a target first. Its alpha says how much a surface glows by itself (1 = not at all), so bloom comes only from
// lamps, windows, stars and the sun, never from a pale wall. fx: 3 everything, 2 lighter (phones), 1 no mirror and no shafts, 0 plain.
import { THREE, U, scene, SMALL, WATER_Y, shore, clamp, sstep, tex, LAMPS } from './core.js';

const asked = new URLSearchParams(location.search).get('fx');
export const fx = { level: asked ? clamp(+asked, 0, 3) : SMALL ? 2 : 3, fixed: !!asked };
let gl, W = 0, H = 0, frame = 0;
// colours are kept as they will be shown, exactly as when painting straight to the screen
const target = (o = {}) => { const t = new THREE.WebGLRenderTarget(4, 4, { ...o, colorSpace: THREE.SRGBColorSpace }); t.isXRRenderTarget = true; t.texture.internalFormat = 'RGBA8'; return t; };
const small = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
const main = target({ samples: 4 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
const mirror = target(), B = [4, 8, 16, 32].map(small), air = small();
export const mirrorU = { refl: { value: mirror.texture }, reflM: { value: new THREE.Matrix4() }, reflK: { value: 0 } };

// ---------- full-screen passes ----------
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const pass = (uniforms, fragmentShader, o = {}) => { const m = new THREE.Mesh(tri, new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; ' + fragmentShader, ...o })); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); s.matrixWorldAutoUpdate = false; return { u: uniforms, to(t) { gl.setRenderTarget(t); gl.render(s, flat); } }; };
const px = () => ({ t: { value: null }, e: { value: new THREE.Vector2() } });
const FOUR = f => `(${[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => f.replace('@', `vec2(${a}.,${b}.)`)).join('+')})*.25`;
const pick = pass(px(), `uniform sampler2D t; uniform vec2 e; vec3 g(vec2 q){ vec4 c=texture2D(t,q); return c.rgb*clamp(1.-c.a,0.,1.); } void main(){ gl_FragColor=vec4(${FOUR('g(v+@*e)')},1.); }`);
const down = pass(px(), `uniform sampler2D t; uniform vec2 e; void main(){ gl_FragColor=vec4(${FOUR('texture2D(t,v+@*e).rgb')},1.); }`);
const upw = pass(px(), `uniform sampler2D t; uniform vec2 e; void main(){ vec3 c=texture2D(t,v).rgb*4.; for(int i=0;i<4;i++){ float s=i<2?1.:-1.; vec2 a=(i==0||i==2)?vec2(s,0.):vec2(0.,s); c+=texture2D(t,v+a*e).rgb*2.; vec2 b=vec2((i==0||i==3)?1.:-1.,s); c+=texture2D(t,v+b*e).rgb; } gl_FragColor=vec4(c/16.*.85,1.); }`, { transparent: true, blending: THREE.AdditiveBlending });
// shafts: the glow smeared away from the sun, so trees and steeples cut into it; and the haze round each lamp, stopped by whatever stands in front
const shafts = pass({ t: { value: B[0].texture }, dep: { value: main.depthTexture }, brush: { value: tex('plain') }, sun: { value: new THREE.Vector3() }, inv: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, lampP: U.lampP, time: U.time, asp: { value: 1 }, N: { value: 28 }, haze: { value: 1 } },
  `uniform sampler2D t,dep,brush; uniform vec3 sun,eye; uniform mat4 inv; uniform vec4 lampP[4]; uniform float time,asp,haze; uniform int N;
  void main(){ float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 c=vec3(0.); vec2 to=sun.xy-v; float far=length(to*vec2(asp,1.));
    if(sun.z>0.){ float w=1.,n=float(N); vec2 q=v+to*j/n*.92; for(int i=0;i<N;i++){ c+=texture2D(t,clamp(q,0.,1.)).rgb*w; w*=.965; q+=to/n*.92; }
      float a=atan(to.y,to.x*asp); c*=sun.z/n*3.4*(.2+1.5*texture2D(brush,vec2(a*1.9,far*.22-time*.006)).r)*(1.-smoothstep(.5,1.7,far)); }
    vec4 p=inv*vec4(v*2.-1.,texture2D(dep,v).r*2.-1.,1.); vec3 d=p.xyz/p.w-eye; float L=length(d); d/=L; L=min(L,60.);
    for(int i=0;i<4;i++){ if(lampP[i].w<.01) continue; vec3 o=lampP[i].xyz-eye; float b=dot(o,d), h=sqrt(max(dot(o,o)-b*b,0.))+.28; float I=(atan((L-b)/h)+atan(b/h))/h; vec3 k=eye+d*clamp(b,0.,L)-lampP[i].xyz;
      float s=texture2D(brush,vec2(atan(k.y,k.x+k.z)*.8,length(k)*.3-time*.01)).r; c+=vec3(1.,.66,.25)*lampP[i].w*haze*.055*max(I-.12,0.)*(.6+.8*s); }
    gl_FragColor=vec4(c,1.); }`);
const last = pass({ t: { value: main.texture }, b: { value: B[0].texture }, a: { value: air.texture }, k: { value: new THREE.Vector2(.5, 1) }, time: U.time },
  `uniform sampler2D t,b,a; uniform vec2 k; uniform float time; void main(){ vec4 p=texture2D(t,v); vec3 c=p.rgb; if(k.x>0.){ vec3 g=1.-exp(-(texture2D(b,v).rgb*k.x+texture2D(a,v).rgb*k.y)); g*=1.-.8*smoothstep(0.,.45,1.-p.a);       // what glows lights its surroundings and keeps its own brushstrokes
      c=1.-(1.-c)*(1.-g); c+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.; } gl_FragColor=vec4(c,1.); }`);

// ---------- the mirror: seen from below the water ----------
const cam2 = new THREE.PerspectiveCamera(), dir = new THREE.Vector3(), up = new THREE.Vector3(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q4 = new THREE.Vector4(), hide = [];
export const notMirrored = m => (hide.push(m), m);
const waterAhead = cam => { cam.getWorldDirection(dir); const a = Math.atan2(dir.x, dir.z), w = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect); for (const t of [-w, -w / 2, 0, w / 2, w]) for (const d of [4, 12, 25, 45, 70]) if (shore(cam.position.x + Math.sin(a + t) * d, cam.position.z + Math.cos(a + t) * d) < 3) return true; return false; };
function reflect(cam, indoors) {
  const near = fx.level > 1 && !indoors ? sstep(85, 50, shore(cam.position.x, cam.position.z)) : 0; mirrorU.reflK.value = near;
  if (!near || !waterAhead(cam) || (fx.level < 3 && frame % 2)) return;
  cam.getWorldDirection(dir); up.set(0, 1, 0).applyQuaternion(cam.quaternion); cam2.position.set(cam.position.x, 2 * WATER_Y - cam.position.y, cam.position.z); cam2.up.set(up.x, -up.y, up.z).negate(); dir.y *= -1;
  cam2.lookAt(cam2.position.x + dir.x, cam2.position.y + dir.y, cam2.position.z + dir.z); cam2.projectionMatrix.copy(cam.projectionMatrix); cam2.updateMatrixWorld();
  mirrorU.reflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam2.projectionMatrix).multiply(cam2.matrixWorldInverse);
  // cut away what lies under the surface (Lengyel's oblique near plane)
  plane.set(up.set(0, 1, 0), -WATER_Y + .06).applyMatrix4(cam2.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const m = cam2.projectionMatrix, e = m.elements;
  q4.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q4)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; cam2.projectionMatrixInverse.copy(m).invert();
  const was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; }); gl.setRenderTarget(mirror); gl.render(scene, cam2); hide.forEach((o, i) => { o.visible = was[i]; });
}

// ---------- which lamps matter from here ----------
const sorted = [];
function lamps(cam, room) {
  const inside = l => room ? l.x > room[0] && l.x < room[2] && l.z > room[1] && l.z < room[3] : !l.indoors; sorted.length = 0; cam.getWorldDirection(dir);
  for (const l of LAMPS) if (inside(l)) { l.d = Math.hypot(l.x - cam.position.x - dir.x * 6, l.z - cam.position.z - dir.z * 6); sorted.push(l); }
  sorted.sort((a, b) => a.d - b.d); const R = Math.min(46, sorted[4]?.d ?? 46);           // the fifth is where they fade out, so none pops in
  for (let i = 0; i < 4; i++) { const l = sorted[i], v = U.lampP.value[i]; if (l) v.set(l.x, l.y, l.z, l.s * sstep(R, R * .7, l.d) * (1 + .05 * Math.sin(U.time.value * 7 + l.x * 9))); else v.set(0, -99, 0, 0); }
}

const size = new THREE.Vector2(), v3 = new THREE.Vector3();
export function start(renderer) { gl = renderer; }
export function render(cam, room) {
  gl.getDrawingBufferSize(size); frame++; U.wet.value = fx.level ? 1 : 0; const fit = (t, k) => { const w = Math.max(2, Math.ceil(size.x / k)), h = Math.max(2, Math.ceil(size.y / k)); if (t.width !== w || t.height !== h) t.setSize(w, h); };
  if (size.x !== W || size.y !== H) { W = size.x; H = size.y; fit(main, 1); [4, 8, 16, 32].forEach((k, i) => fit(B[i], k)); fit(air, 4); } fit(mirror, fx.level > 2 ? 2 : 3);
  cam.updateMatrixWorld(); lamps(cam, room); reflect(cam, room);
  gl.setRenderTarget(main); gl.render(scene, cam);
  const on = fx.level > 0; last.u.k.value.set(on ? .6 : 0, fx.level > 1 ? 1 : 0);
  if (on) {
    const go = (p, from, to, k) => { p.u.t.value = from.texture; p.u.e.value.set(k / from.width, k / from.height); p.to(to); };
    go(pick, main, B[0], 1);
    if (fx.level > 1) { const s = shafts.u; v3.copy(cam.position).addScaledVector(U.sunD.value, 100).project(cam); cam.getWorldDirection(dir); s.sun.value.set(v3.x * .5 + .5, v3.y * .5 + .5, room ? 0 : U.sunC.value.w * sstep(.1, .5, dir.dot(U.sunD.value))); s.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); s.eye.value.copy(cam.position); s.asp.value = cam.aspect; s.N.value = fx.level > 2 ? 28 : 14; s.haze.value = room ? .3 : 1; shafts.to(air); }
    for (let i = 0; i < 3; i++) go(down, B[i], B[i + 1], 1);
    gl.autoClear = false; for (let i = 3; i > 0; i--) go(upw, B[i], B[i - 1], 1); gl.autoClear = true;
  }
  last.to(null);
}
