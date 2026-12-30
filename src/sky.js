// The painted skies, wrapped round the world and set moving along their own brushstrokes; the water; the ground.
import { THREE, U, SMALL, tex, useAt, isLoaded, scene, height, WATER_Y, shore, sstep, RELIEF, OIL } from './core.js';
import { mirrorU, notMirrored } from './light.js';

// ar = height/width of the painted sky; az = compass bearing (radians, 0 = north, + = east) of its centre
// light: where in the picture the sun or moon stands (across, down), its colour, how strong its shafts are, and how much the stars glow
export const SKIES = {
  starry: { ar: .4376, az: .1, fog: 0x4f7ba6, flow: .05, zk: .9, light: [.9, .13, .5, .42, .2, .5, .9] }, rhone: { ar: .1919, az: .85, fog: 0x26346f, flow: .012, zk: .8, light: [.5, .3, .02, .03, .06, 0, 1] },
  crows: { ar: .1674, az: -Math.PI / 2, fog: 0x2f5da6, flow: .03, zk: .7, light: [.57, .5, .16, .24, .22, .45, 0] }, church: { ar: .7079, az: 0, fog: 0x274a96, flow: .04, zk: .7, light: [.3, .4, .08, .12, .2, 0, 0] },
  cypress: { ar: .457, az: -Math.PI / 2, fog: 0xa9c6d6, flow: .04, zk: .7, light: [.52, .5, .5, .46, .34, .4, 0] }, olive: { ar: .1153, az: -2.2, fog: 0xeecf6a, flow: .02, zk: .8, light: [.55, .46, 1, .72, .28, 1, 0] },
  garden: { src: 'cypress', ar: .457, az: 2.65, fog: 0xa9c6d6, flow: .04, zk: .7, light: [.52, .5, .5, .46, .34, .4, 0] },
  beach: { ar: .5, az: Math.PI, fog: 0xcfdde3, flow: .02, zk: .8, light: [.6, .4, .42, .42, .4, .2, 0] },
};
const S = (k, sfx) => tex(sfx + '_' + k, { mip: sfx === 'zen', data: sfx === 'flow' });
const slot = k => ({ sky: S(SKIES[k].src ?? k, 'sky'), flow: S(SKIES[k].src ?? k, 'flow'), zen: S(SKIES[k].src ?? k, 'zen'), p: new THREE.Vector4(SKIES[k].ar, SKIES[k].az, SKIES[k].flow, SKIES[k].zk) });
export const surge = { value: 1 };                          // how hard the sky turns
const su = { surge, skA: { value: null }, flA: { value: null }, zeA: { value: null }, pA: { value: null }, skB: { value: null }, flB: { value: null }, zeB: { value: null }, pB: { value: null }, mixv: { value: 1 }, time: U.time, sunD: U.sunD, sunC: U.sunC, star: { value: 0 } };
const dome = new THREE.Mesh(new THREE.SphereGeometry(700, 40, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: su,
  vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vD; uniform sampler2D skA,flA,zeA,skB,flB,zeB; uniform vec4 pA,pB; uniform float mixv,time,surge,star; uniform vec3 sunD; uniform vec4 sunC;
    #define PI 3.14159265
    vec3 sky(sampler2D sk,sampler2D fl,sampler2D ze,vec4 p,vec3 d){
      float az=atan(d.x,-d.z)-p.y, el=asin(clamp(d.y,-1.,1.)); float u=.5+az/PI; float k=mod(u,2.); float mir=k>1.?-1.:1.; float mu=k>1.?2.-k:k;
      float V=PI*p.x, v=clamp((el+.02)/V,.004,.996); vec2 q=vec2(clamp(mu,.003,.997),v);
      vec2 f=texture2D(fl,q).rg*2.-1.; f*=vec2(1.,-1./p.x)*p.z*surge;                 // image y runs down
      float t=time*.055, a=fract(t), b=fract(t+.5), w=abs(a*2.-1.);
      vec2 lo=vec2(.003), hi=vec2(.997);
      vec3 c=mix(texture2D(sk,clamp(q-f*(a-.5),lo,hi)).rgb, texture2D(sk,clamp(q-f*(b-.5)+.0007,lo,hi)).rgb, w);
      vec2 z=d.xz/(max(d.y,0.)+.3)*p.w; vec2 zf=vec2(-z.y,z.x)*.12*min(surge,2.);
      vec3 cz=mix(texture2D(ze,z-zf*(a-.5)).rgb, texture2D(ze,z-zf*(b-.5)+.37).rgb, w);
      float edge=min(V,1.25); return mix(c,cz,smoothstep(edge*.8,edge*.985,el));
    }
    void main(){ vec3 d=normalize(vD); vec3 b=sky(skB,flB,zeB,pB,d); if(mixv<.999) b=mix(sky(skA,flA,zeA,pA,d),b,mixv); float s=max(dot(d,sunD),0.); float g=sunC.w*(.5*smoothstep(.975,.992,s)+.22*pow(s,20.))*smoothstep(.1,.6,b.g)+star*smoothstep(.22,.6,min(b.r,b.g)-.6*b.b); gl_FragColor=vec4(b,1.-min(g,.9));
      #include <colorspace_fragment>
    }` }));
dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
const sunFrom = new THREE.Vector4(), sunTo = new THREE.Vector4(); let starFrom = 0;
function sunlight(t) { const [u, v, r, g, b, k, st] = SKIES[cur].light, az = SKIES[cur].az + (u - .5) * Math.PI, el = Math.PI * SKIES[cur].ar * (1 - v) - .02; U.sunD.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  U.sunC.value.copy(sunFrom).multiplyScalar(Math.max(0, 1 - t * 2)).addScaledVector(sunTo.set(r, g, b, k), Math.max(0, t * 2 - 1)); su.star.value = starFrom + (st - starFrom) * t; }
let cur = null, want = null, fogFrom = new THREE.Color(), fogTo = new THREE.Color();
function put(k) { const s = slot(k); su.skA.value = su.skB.value; su.flA.value = su.flB.value; su.zeA.value = su.zeB.value; su.pA.value = su.pB.value; su.skB.value = s.sky; su.flB.value = s.flow; su.zeB.value = s.zen; su.pB.value = s.p; if (!su.skA.value) { su.skA.value = s.sky; su.flA.value = s.flow; su.zeA.value = s.zen; su.pA.value = s.p; } cur = k; sunFrom.copy(U.sunC.value); starFrom = su.star.value; fogFrom.copy(U.fogCol.value); fogTo.set(SKIES[k].fog); }
for (const k in SKIES) slot(k);
export function skyAt(k, x, z, r) { const s = slot(k); for (const t of [s.sky, s.flow, s.zen]) useAt(t, x, z, r); }      // fetched as you come near
const here = k => { const s = slot(k); return isLoaded(s.sky) && isLoaded(s.flow) && isLoaded(s.zen); };
export function setSky(k, now) { want = k; if (now || !cur) { put(k); su.mixv.value = 1; U.fogCol.value.copy(fogTo); sunlight(1); } }
export function skyTick(dt, cam) {
  dome.position.copy(cam.position);
  if (su.mixv.value >= 1 && want !== cur && here(want)) { put(want); su.mixv.value = 0; }
  if (su.mixv.value < 1) { su.mixv.value = Math.min(1, su.mixv.value + dt / 2.6); U.fogCol.value.copy(fogFrom).lerp(fogTo, su.mixv.value); sunlight(su.mixv.value); }
  scene.fog.color.copy(U.fogCol.value); scene.fog.near = U.fogNear.value; scene.fog.far = U.fogFar.value;
}
scene.fog = new THREE.Fog(0x2b3a78, 45, 340);

// ---------- ground: ten painted soils blended by a hand-drawn map ----------
export const G = { x0: -270, z0: -280, w: 420, n: 1024 };
const KIND = ['cobble', 'sand', 'path', 'wheat', 'soil', 'irissoil', 'beach', 'bluehill', 'bloomground'], cvs = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = G.n; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, G.n, G.n); return x; });
const px = v => v / G.w * G.n;
const soil = (k, x, z, r) => useAt(tex(k), x, z, r);
function lay(kind, alpha, draw) { const i = KIND.indexOf(kind); cvs.forEach((c, j) => { c.save(); c.globalAlpha = alpha; c.fillStyle = c.strokeStyle = j === (i / 3 | 0) ? ['#f00', '#0f0', '#00f'][i % 3] : '#000'; c.setTransform(G.n / G.w, 0, 0, G.n / G.w, -px(G.x0), -px(G.z0)); draw(c); c.restore(); }); }
export const trails = [];
export function blob(kind, x, z, rx, rz = rx) { soil(kind, x, z, Math.max(rx, rz)); for (let k = 0; k < 6; k++) lay(kind, k === 5 ? 1 : .35, c => { c.beginPath(); c.ellipse(x, z, rx * (1.12 - k * .05), rz * (1.12 - k * .05), 0, 0, 7); c.fill(); }); }
export function rect(kind, x0, z0, x1, z1) { soil(kind, (x0 + x1) / 2, (z0 + z1) / 2, Math.min(60, Math.hypot(x1 - x0, z1 - z0) / 2)); lay(kind, 1, c => c.fillRect(x0, z0, x1 - x0, z1 - z0)); }
export function trail(kind, pts, w) {
  trails.push({ pts, w }); for (const p of pts) soil(kind, ...p, 8);
  for (const [k, a] of [[1.5, .35], [1.2, .5], [.9, 1]]) lay(kind, a, c => { c.lineWidth = w * k; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); c.lineTo(...pts.at(-1)); c.stroke(); });
}
export function onTrail(x, z, pad = .6) { for (const { pts, w } of trails) for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < w / 2 + pad) return true; } return false; }

export function buildGround() {
  const N = 210, g = new THREE.PlaneGeometry(G.w, G.w, N, N); g.rotateX(-Math.PI / 2); g.translate(G.x0 + G.w / 2, 0, G.z0 + G.w / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const land = { n: N + 1, h: new Float32Array(p.count) }; for (let i = 0; i < p.count; i++) land.h[i] = p.getY(i);
  const maps = cvs.map(c => { const t = new THREE.CanvasTexture(c.canvas); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; });
  const u = { ...U, base: { value: tex('meadow') }, grain: { value: tex('plain') } }; KIND.forEach((k, i) => u['t' + i] = { value: tex(k) }); maps.forEach((m, i) => u['m' + i] = { value: m });
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u,
    vertexShader: `varying vec3 vP,vN; varying float vF; void main(){ vP=position; vN=normal; vec4 mv=viewMatrix*vec4(position,1.); vF=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vP,vN; varying float vF; uniform vec3 fogCol; uniform float fogNear,fogFar; uniform sampler2D grain,base,m0,m1,m2,${KIND.map((_, i) => 't' + i).join(',')};
      ${RELIEF}${OIL} vec3 acc; float rgh=.7, hgt;
      void put(sampler2D t,float w,float s,float r){ if(w>.02){ vec3 c=texture2D(t,vP.xz/s).rgb; if(vF<24.) c*=ridge(t,vP.xz/s,1.3*(1.-smoothstep(8.,24.,vF))); float l=dot(c,vec3(.4)); float a=smoothstep(.36,.62,w+(l-.3)*.35*(1.-w)); acc=mix(acc,c,a); rgh=mix(rgh,r,a); if(vF<16.) hgt=mix(hgt,lumi(texture2D(t,vP.xz/s,1.5).rgb),a); } }
      void main(){ vec2 q=(vP.xz-vec2(${G.x0.toFixed(1)},${G.z0.toFixed(1)}))/${G.w.toFixed(1)};
        vec3 a=texture2D(m0,q).rgb,b=texture2D(m1,q).rgb,c=texture2D(m2,q).rgb; acc=texture2D(base,vP.xz/5.5).rgb; hgt=lumi(texture2D(base,vP.xz/5.5,1.5).rgb);
        put(t7,c.g,9.,.7); put(t6,c.r,6.,.55); put(t8,c.b,5.,.7); put(t3,b.r,4.5,.65); put(t4,b.g,6.,.6); put(t5,b.b,4.,.65); put(t1,a.g,7.,.7); put(t2,a.b,4.,.65); put(t0,a.r,4.2,.36);
        if(vF<11.) acc*=mix(1.,bristle(grain,vP.xz),1.-smoothstep(2.,11.,vF));
        float n=sin(vP.x*.11+sin(vP.z*.07)*2.)*sin(vP.z*.13+1.); vec3 N=normalize(vN);
        acc*=(.96+.1*n)*(.62+.42*clamp(dot(N,normalize(vec3(-.4,.8,.35)))*1.15,0.,1.));
        acc=oil(acc,bump(N,vP,hgt,.045*(1.-smoothstep(3.,14.,vF))),vP,vec2(clamp(rgh+.1-.16*hgt+.012*min(vF,14.),.2,1.),0.),1.-smoothstep(10.,${SMALL ? '22.' : '40.'},vF));
        gl_FragColor=vec4(mix(acc,fogCol,smoothstep(fogNear,fogFar,vF)*.88),1.);
        #include <colorspace_fragment>
      }` })); mesh.matrixAutoUpdate = false; scene.add(mesh); return { land, soils: { m0: u.m0, m1: u.m1, m2: u.m2, base: u.base, t3: u.t3, t5: u.t5, t7: u.t7, t8: u.t8 } };
}

// ---------- water ----------
export function buildWater() {
  const g = new THREE.PlaneGeometry(1400, 1400, 1, 1); g.rotateX(-Math.PI / 2); g.translate(300, WATER_Y, 100);
  useAt(tex('water'), 75, 0, 20); useAt(tex('seafar'), 20, 130, 30); useAt(tex('sea'), 20, 125, 20);
  scene.add(notMirrored(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...mirrorU, night: { value: tex('water') }, day: { value: tex('seafar') }, surf: { value: tex('sea') } },
    vertexShader: `varying vec3 vP; varying float vF; void main(){ vP=position; vec4 mv=viewMatrix*vec4(position,1.); vF=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vP; varying float vF; uniform float time,fogNear,fogFar; uniform vec3 fogCol; uniform sampler2D night,day,surf,refl; uniform mat4 reflM; uniform float reflK;
      vec3 fl(sampler2D t,vec2 q,vec2 d){ float s=time*.12,a=fract(s),b=fract(s+.5); return mix(texture2D(t,q+d*(a-.5)).rgb,texture2D(t,q+.37+d*(b-.5)).rgb,abs(a*2.-1.)); }
      void main(){ vec2 r=vP.xz; r+=vec2(sin(r.y*.7+time*.8),sin(r.x*.6+time*.7))*.12;
        vec3 n=fl(night,r.yx/vec2(9.,8.),vec2(.05,.03))*1.25;
        float sh=112.-vP.z+4.*sin(vP.x*.05); float wave=smoothstep(-30.,-2.,sh); vec2 dr=vec2(.02,.09);
        vec3 d=mix(fl(day,r/vec2(16.,9.),dr)*vec3(.72,.92,1.05),fl(surf,r/vec2(12.,8.),dr)*1.1,wave*.75);
        vec3 c=mix(n,d,smoothstep(52.,88.,vP.z+vP.x*.0)); float glow=0.;
        // the world upside down, broken up by the strokes the water is painted with
        if(reflK>.01){ vec4 q=reflM*vec4(vP,1.); float th=sqrt(dot(c,vec3(.3,.5,.2))+.002), up=normalize(cameraPosition-vP).y; vec2 uv=q.xy/q.w+vec2(sin(r.y*3.1+time*1.1)*.004,(th-.45)*.06)*min(1.,14./vF+.25);
          vec4 m=texture2D(refl,clamp(uv,.002,.998)); vec3 w=m.rgb*m.rgb; float k=reflK*mix(.18,.8,pow(1.-clamp(up,0.,1.),3.))*(1.-smoothstep(120.,320.,vF)*.6)*(1.-wave*.35*smoothstep(-8.,-2.,sh)); c=mix(c,w*(.55+.95*th),k); glow=(1.-m.a)*k*.7; }
        gl_FragColor=vec4(mix(c,fogCol,smoothstep(fogNear*1.5,fogFar*1.5,vF)*.9),1.-glow);
        #include <colorspace_fragment>
      }` }))));
}
