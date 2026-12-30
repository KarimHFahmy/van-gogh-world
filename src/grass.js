// Short strokes that stand up out of the painted ground. Nothing is stored: one grid of cells moves with you, and each cell works out for
// itself where its stroke stands, how high the land is there, what grows on it, and which colour the painting has at that spot.
import { THREE, U, tex, scene, SMALL } from './core.js';
import { G } from './sky.js';

const N = SMALL ? 86 : 156, S = SMALL ? .22 : .19, R = N * S / 2;
export const eye = { value: new THREE.Vector3() }; let mesh;
export const thin = k => { if (mesh) { mesh.visible = k > 0; } };
export function buildGrass(land, soils, rooms) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1, 1, 3); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
  const c = new Float32Array(N * N * 2); for (let i = 0; i < N * N; i++) { c[i * 2] = i % N - N / 2; c[i * 2 + 1] = (i / N | 0) - N / 2; } g.setAttribute('cell', new THREE.InstancedBufferAttribute(c, 2)); g.instanceCount = N * N;
  const n = land.n, h = new THREE.DataTexture(land.h, n, n, THREE.RedFormat, THREE.FloatType); h.needsUpdate = true;
  mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, ...soils, rooms: { value: rooms.map(b => new THREE.Vector4(b[0] - .6, b[1] - .6, b[2] + .6, b[3] + .6)) }, eye, land: { value: h }, map: { value: tex('stroke', { ext: 'webp', data: true }) } },
    vertexShader: `attribute vec2 cell; uniform vec3 eye; uniform vec4 rooms[${rooms.length}]; uniform float time; uniform highp sampler2D land; uniform sampler2D m0,m1,m2,base,t3,t5,t7,t8; varying vec2 vUv; varying vec3 vC,vW; varying float vF;
      vec3 rnd(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
      float at(vec2 p){ vec2 s=(p-vec2(${G.x0}.,${G.z0}.))/${G.w}.*${n - 1}.; ivec2 i=ivec2(floor(s)); vec2 f=fract(s); return mix(mix(texelFetch(land,i,0).r,texelFetch(land,i+ivec2(1,0),0).r,f.x),mix(texelFetch(land,i+ivec2(0,1),0).r,texelFetch(land,i+ivec2(1,1),0).r,f.x),f.y); }
      void main(){ vec2 g=floor(eye.xz/${S})+cell; vec3 a=rnd(g+500.), b=rnd(g+917.); vec2 p=(g+a.xy)*${S}; vec2 q=(p-vec2(${G.x0}.,${G.z0}.))/${G.w}.;
        float d=length(p-eye.xz), here=1.-smoothstep(${(R * .55).toFixed(1)},${(R * .97).toFixed(1)},d+a.z*2.);
        vec3 A=textureLod(m0,q,0.).rgb,B=textureLod(m1,q,0.).rgb,C=textureLod(m2,q,0.).rgb; float bare=max(max(max(A.r,A.g),max(A.b,B.g)),C.r), mead=1.-max(bare,max(max(B.r,B.b),max(C.g,C.b)));
        float tall=(mead*.2+B.r*.24+B.b*.16+C.g*.15+C.b*.18)*(1.-smoothstep(.04,.22,bare)); tall*=(.55+.8*a.z)*(.7+.5*sin(p.x*.6+sin(p.y*.5)*2.)*sin(p.y*.7))*here;
        vec3 c=textureLod(base,p/5.5,2.).rgb*mead+textureLod(t3,p/4.5,2.).rgb*B.r+textureLod(t5,p/4.,2.).rgb*B.b+textureLod(t7,p/9.,2.).rgb*C.g+textureLod(t8,p/5.,2.).rgb*C.b; c/=max(mead+B.r+B.b+C.g+C.b,.01);
        for(int i=0;i<${rooms.length};i++){ vec4 b=rooms[i]; if(p.x>b.x&&p.y>b.y&&p.x<b.z&&p.y<b.w) tall=0.; }
        if(tall<.05){ gl_Position=vec4(2.,2.,2.,1.); return; }
        float w=(b.x-.5)*2.2+atan(eye.x-p.x,eye.z-p.y); vec3 side=vec3(cos(w),0.,-sin(w)); float up=uv.y;
        vec2 lean=(b.yz-.5)*.9+vec2(.16,.09)*(sin(time*1.3+p.x*.35+p.y*.22)+.5*sin(time*2.7+p.x*.9-p.y*.6)); vec2 away=p-eye.xz; lean+=away/(d+.01)*(1.-smoothstep(.2,1.1,d))*1.3;     // it gives way where you walk
        vec3 P=vec3(p.x,at(p)-.03,p.y)+side*position.x*(.04+.04*b.y)*(1.15-.6*up); P.y+=up*tall*(1.-.25*dot(lean,lean)*up); P.xz+=lean*tall*up*up;
        vC=c*(.72+.5*up)*(.82+.4*b.z); vUv=(vec2(position.x+.5,uv.y)+floor(vec2(b.x,b.y)*2.))*.5; vUv=vUv.yx; vW=P; vec4 mv=viewMatrix*vec4(P,1.); vF=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 fogCol,sunD; uniform vec4 sunC,lampP[4]; uniform float fogNear,fogFar; varying vec2 vUv; varying vec3 vC,vW; varying float vF;
      void main(){ vec4 t=texture2D(map,vUv); if(t.a<.4) discard; vec3 c=vC*(.55+.7*t.r), v=normalize(vW-cameraPosition), d=vec3(0.);
        d+=sunC.rgb*pow(max(dot(v,sunD),0.),4.)*1.1;                                   // the low sun comes through the blades
        for(int i=0;i<4;i++){ vec3 l=lampP[i].xyz-vW; d+=vec3(1.,.68,.3)*lampP[i].w*.9/(1.+dot(l,l)*.16); }
        c*=1.+d*(1.-c); gl_FragColor=vec4(mix(c,fogCol,smoothstep(fogNear,fogFar,vF)*.9),1.);
        #include <colorspace_fragment>
      }` })); mesh.frustumCulled = false; mesh.userData.everywhere = 1; scene.add(mesh); return mesh;
}
