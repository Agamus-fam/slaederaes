// Partikler: ét tegnekald for alle effekter + ét for faldende sne.
// Hver partikel skrives én gang ved fødslen; banen regnes ud på grafikkortet, så CPU'en intet laver pr. billede.
import * as THREE from 'three';
import { aar } from './aarstid.js';

const T = { BLOED: 0, PUF: 1, GNIST: 2, STRIBE: 3, KONFETTI: 4, FNUG: 5, BAAND: 6, RING: 7 };
function atlas() { // hvidt på sort; rød kanal = dækning
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 256); g.globalCompositeOperation = 'lighter';
  const rad = (x, y, r, a, p = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); for (let i = 0; i <= 8; i++) { const u = i / 8; q.addColorStop(u, `rgba(255,255,255,${a * Math.pow(1 - u * u, p)})`); } g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const cell = (i, fn) => { g.save(); g.beginPath(); g.rect((i % 4) * 128, (i >> 2) * 128, 128, 128); g.clip(); g.translate((i % 4) * 128 + 64, (i >> 2) * 128 + 64); fn(); g.restore(); };
  cell(0, () => rad(0, 0, 58, 1, 1.6));
  cell(1, () => { for (const [x, y, r] of [[0, 4, 40], [-22, 8, 28], [22, 10, 28], [-10, -18, 28], [16, -14, 27], [0, 24, 26]]) rad(x, y, r * 1.12, 0.5, 1.1); });
  cell(2, () => { rad(0, 0, 22, 1, 1.5); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 9 : 58; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
  cell(3, () => { g.scale(0.2, 1); rad(0, 0, 58, 1, 0.9); });
  cell(4, () => { g.fillStyle = '#fff'; g.fillRect(-34, -48, 68, 96); });
  cell(5, () => { g.strokeStyle = '#fff'; g.lineWidth = 8; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -52); g.moveTo(-15, -46); g.lineTo(0, -31); g.lineTo(15, -46); g.stroke(); g.restore(); } });
  cell(6, () => { g.strokeStyle = '#fff'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); for (let y = -48; y <= 48; y += 3) g.lineTo(Math.sin(y * 0.085) * 22, y); g.stroke(); });
  cell(7, () => { g.strokeStyle = '#fff'; for (let i = 0; i < 6; i++) { g.globalAlpha = 0.22; g.lineWidth = 20 - i * 3; g.beginPath(); g.arc(0, 0, 46, 0, 7); g.stroke(); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
const FOG = `
#ifdef USE_FOG
 #ifdef FOG_EXP2
  uniform float fogDensity;
  float fogK(float d){ return exp(-fogDensity*fogDensity*d*d); }
 #else
  uniform float fogNear; uniform float fogFar;
  float fogK(float d){ return 1.0-smoothstep(fogNear,fogFar,d); }
 #endif
#else
 float fogK(float d){ return 1.0; }
#endif
`;
const PVERT = `
attribute vec4 aA; attribute vec4 aB; attribute vec4 aC; attribute vec4 aD; attribute vec2 aE;
uniform float uTime; varying vec2 vUv; varying vec2 vQ; varying vec4 vCol; varying float vAdd; varying float vShade;
${FOG}
void main(){
  float age=uTime-aA.w, life=aB.w, u=age/life;
  if(u<0.0||u>=1.0||life<=0.0){ gl_Position=vec4(2.0,2.0,2.0,1.0); vCol=vec4(0.0); vUv=vec2(0.0); vQ=vec2(0.0); vAdd=0.0; vShade=0.0; return; }
  float drag=aE.x, grav=aE.y; float type=floor(aC.w+0.01); float add=step(0.25,fract(aC.w+0.01));
  float k=(1.0-exp(-drag*age))/drag;                      // luftmodstand, lukket form
  vec3 p=aA.xyz+aB.xyz*k; p.y-=grav*(age-k)/drag;
  vec3 v=aB.xyz*exp(-drag*age); v.y-=grav*k;
  if(type==4.0||type==6.0){ p.x+=sin(age*3.1+aD.w*9.0)*0.35*u; p.z+=cos(age*2.6+aD.w*7.0)*0.35*u; }
  float size=mix(aD.x,aD.y,1.0-(1.0-u)*(1.0-u));
  vec4 mv=viewMatrix*vec4(p,1.0); vec2 q=position.xy; vQ=q+0.5;
  vec2 o;
  if(type==3.0){ vec3 vv=(viewMatrix*vec4(v,0.0)).xyz; vec2 d=vv.xy+vec2(0.0,1e-4); float l=length(vv);
    d=normalize(d-mv.xy/mv.z*vv.z+vec2(0.0,1e-4)); o=d*q.y*size*(1.0+l*0.14)+vec2(-d.y,d.x)*q.x*size; }
  else { float a=aD.z*age+aD.w*6.283; float c=cos(a),s=sin(a); vec2 r=q; float f=1.0;
    if(type==4.0){ f=cos(age*(7.0+aD.w*6.0)+aD.w*20.0); r.x*=f; }
    o=vec2(c*r.x-s*r.y,s*r.x+c*r.y); vQ=o+0.5; o*=size; vShade=type==4.0?(0.72+0.28*abs(f)):1.0; }
  if(type==3.0) vShade=1.0;
  mv.xy+=o; float dist=-mv.z;
  gl_Position=projectionMatrix*mv;
  vec4 b=projectionMatrix*vec4(mv.xy,mv.z+min(size*0.55,dist*0.3),1.0); gl_Position.z=b.z/b.w*gl_Position.w; // blødere møde med jorden
  float fade=type==4.0||type==6.0||type==2.0||type==5.0 ? 1.0-smoothstep(0.7,1.0,u) : (1.0-u)*(1.0-u*0.4)*smoothstep(0.0,0.06,u);
  if(type==2.0) fade*=0.65+0.35*sin(age*22.0+aD.w*30.0);
  float a=fade*smoothstep(2.5,7.0,dist)*fogK(dist);
  vCol=vec4(aC.rgb,a); vAdd=add*0.14;
  if(type==1.0) vShade=-1.0;
  vec2 cellv=vec2(mod(type,4.0),1.0-floor(type/4.0)); vUv=(cellv+mix(vec2(0.01),vec2(0.99),q+0.5))/vec2(4.0,2.0);
}`;
const PFRAG = `
uniform sampler2D uMap; uniform vec3 uSkygge; varying vec2 vUv; varying vec2 vQ; varying vec4 vCol; varying float vAdd; varying float vShade;
void main(){
  float m=texture2D(uMap,vUv).r; float a=m*vCol.a; if(a<0.004) discard;
  vec3 c=vCol.rgb*abs(vShade);
  if(vShade<0.0) c*=mix(uSkygge,vec3(1.0),smoothstep(0.12,0.66,vQ.y*0.75+m*0.3)); // snepuf: hvid top, blå skyggeside
  gl_FragColor=vec4(c,1.0);
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.0-vAdd));
}`;
// Faldende sne: et felt der foldes rundt om det kamera der tegner lige nu (cameraPosition), så 1-4 kameraer koster intet ekstra.
const SVERT = `
attribute vec4 aS; uniform float uTime; uniform vec3 uWind; uniform vec3 uBox; uniform float uSize; varying vec2 vQ; varying float vA; varying float vKind; varying float vR; uniform float uBlad;
${FOG}
void main(){
  vec3 fwd=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
  vec3 mid=cameraPosition+vec3(fwd.x,fwd.y*0.4,fwd.z)*uBox.z*0.42;
  vec3 p=aS.xyz*uBox+uWind*uTime*(0.7+0.6*aS.w); p.x+=sin(uTime*(0.7+aS.w)+aS.w*40.0)*0.6; p.z+=cos(uTime*(0.6+aS.w)+aS.w*70.0)*0.6;
  vec3 r=mod(p-mid+uBox*0.5,uBox)-uBox*0.5; vec3 e=abs(r)/(uBox*0.5);
  vec4 mv=viewMatrix*vec4(mid+r,1.0); float dist=-mv.z; vQ=position.xy+0.5; vKind=step(0.93,aS.w); vR=fract(aS.w*37.0);
  float s=uSize*(0.55+0.9*fract(aS.w*17.0))*(1.0+vKind*1.2);
  s=max(s,dist*0.0035); float ro=aS.w*6.28+uTime*(aS.w-0.5)*2.0; vec2 q=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*position.xy;
  if(uBlad>0.0){ s*=2.6; float f=cos(uTime*(1.6+aS.w*2.0)+aS.w*50.0); vec2 p2=position.xy; p2.x*=0.35+0.65*abs(f); q=mat2(cos(ro),sin(ro),-sin(ro),cos(ro))*p2; } mv.xy+=q*s; gl_Position=projectionMatrix*mv;
  vA=(1.0-smoothstep(0.75,1.0,max(e.x,max(e.y,e.z))))*smoothstep(2.5,7.0,dist)*mix(1.0,fogK(dist),0.6);
}`;
const SFRAG = `
uniform sampler2D uMap; uniform vec3 uCol; uniform float uAlpha; uniform float uBlad; uniform vec3 uCol2; uniform vec3 uCol3; varying vec2 vQ; varying float vA; varying float vKind; varying float vR;
void main(){ vec2 c=mix(vec2(0.0,1.0),vec2(1.0,0.0),vKind); float a=texture2D(uMap,(c+mix(vec2(0.01),vec2(0.99),vQ))/vec2(4.0,2.0)).r*vA*uAlpha; vec3 f=uCol;
  if(uBlad>0.0){ vec2 b=vQ*2.0-1.0; a=smoothstep(0.1,-0.05,abs(b.x)-0.62*(1.0-b.y*b.y))*vA*uAlpha; f=vR<0.4?uCol:vR<0.75?uCol2:uCol3; if(uBlad>1.5&&abs(b.x)<0.07) f*=0.72; }
  if(a<0.01) discard; gl_FragColor=vec4(f,1.0);
  #include <colorspace_fragment>
  gl_FragColor=vec4(gl_FragColor.rgb*a,a); }`;

// Det, der hvirvler op: sne, vand, sand, jord eller græs. [støv, klumper, skygge]
const STOEV = { sne: ['#ffffff', '#d3e6ff', [0.24, 0.45, 0.82]], vand: ['#e8fbff', '#7fdcff', [0.2, 0.6, 0.85]], sand: ['#fff0c8', '#f2cf86', [0.82, 0.62, 0.36]], jord: ['#e8c898', '#c98a4a', [0.6, 0.4, 0.24]], graes: ['#e6d2a4', '#8fcf52', [0.6, 0.48, 0.28]] };
const SPLAT = { foraar: ['#8a5a35', '#6b4226'], sommer: ['#c8f0ff', '#4ab8ff'], efteraar: ['#eef0a0', '#b8c040'] }, KLASK = { foraar: ['#ff9ab8', '#f27a9e', '#c8e08a'], sommer: ['#fff6ea', '#ffc2de', '#ff8ac0'], efteraar: ['#ffa040', '#f07f1f', '#fff0d0'] };
const THEMES = { by: { wind: [0.5, -1.5, 0.3], a: 0.9, col: '#ffffff' }, havn: { wind: [2.6, -1.9, 0.7], a: 0.85, col: '#f2f9ff' }, tivoli: { wind: [0.3, -1.1, 0.2], a: 0.95, col: '#fff6ea' }, skov: { wind: [0.4, -1.0, 0.2], a: 0.9, col: '#eafffb' }, menu: { wind: [0.25, -0.9, 0.1], a: 0.9, col: '#ffffff' },
  eng: { wind: [1.1, -0.7, 0.4], a: 0.95, blad: 1, col: '#ffc2de', col2: '#fff4f8', col3: '#ff9ac6', n: 0.4, stoev: STOEV.graes }, aa: { wind: [0.6, -0.6, 0.3], a: 0.95, blad: 1, col: '#ffd0e6', col2: '#ffffff', col3: '#ffb0d6', n: 0.4, stoev: STOEV.vand },
  rutsj: { a: 0, stoev: STOEV.vand }, strand: { a: 0, stoev: STOEV.sand },
  majs: { wind: [2.2, -1.0, 0.6], a: 1, blad: 2, col: '#f2cc5c', col2: '#e8a03a', col3: '#c98a3c', n: 0.3, stoev: STOEV.jord }, blad: { wind: [2.4, -1.5, 0.8], a: 1, blad: 2, col: '#ff9a2e', col2: '#e8452b', col3: '#ffcf3a', n: 0.75, stoev: STOEV.jord } };
Object.assign(THEMES, { 'menu-foraar': { ...THEMES.eng, wind: [0.4, -0.7, 0.1] }, 'menu-sommer': THEMES.strand, 'menu-efteraar': { ...THEMES.blad, wind: [0.6, -0.9, 0.1], n: 0.5 } });
const FEST = ['#ff4b3e', '#ffc21a', '#2fbf5b', '#2f8cff', '#b45cff', '#ff7ac0', '#19c8c8'].map((c) => new THREE.Color(c));
const HVID = new THREE.Color('#ffffff'), GULD = new THREE.Color('#ffb81c'), ILD = new THREE.Color('#ff7418'), ISB = new THREE.Color('#5cc4ff'), KRYMME = new THREE.Color('#c9803a'), HIMMEL = new THREE.Color('#a4d4ff'), KLUMP = new THREE.Color('#d3e6ff');
const REGN = Array.from({ length: 24 }, (_, i) => new THREE.Color().setHSL(i / 24, 1, 0.56));
const FJER = new THREE.Color('#ffffff'), KAST1 = new THREE.Color('#ffffff'), KAST2 = new THREE.Color('#d3e6ff'), SKYGGE = new THREE.Vector3(), LOEV = ['#ff9a2e', '#e8452b', '#ffcf3a', '#c98a3c'].map((c) => new THREE.Color(c));
const R = (a = 1) => (Math.random() * 2 - 1) * a, U = (a, b) => a + Math.random() * (b - a);

export function createFx(scene, quality = 'high') {
  const low = quality === 'low', Q = low ? 0.5 : 1, MAX = low ? 1300 : 2600, SNOW = low ? 420 : 840, STRIDE = 18;
  const map = atlas(), quad = new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]);
  const base = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(quad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const uTime = { value: 0 }, uMap = { value: map };
  const mat = (vertexShader, fragmentShader, extra) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, fog: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 1000 }, fogDensity: { value: 0 }, ...extra } });

  const data = new Float32Array(MAX * STRIDE), ib = new THREE.InstancedInterleavedBuffer(data, STRIDE, 1); ib.setUsage(THREE.DynamicDrawUsage);
  const pg = base(); [['aA', 4, 0], ['aB', 4, 4], ['aC', 4, 8], ['aD', 4, 12], ['aE', 2, 16]].forEach(([n, s, o]) => pg.setAttribute(n, new THREE.InterleavedBufferAttribute(ib, s, o)));
  pg.instanceCount = MAX; const pm = mat(PVERT, PFRAG, { uTime, uMap, uSkygge: { value: SKYGGE } });
  const parts = new THREE.Mesh(pg, pm); parts.frustumCulled = false; parts.renderOrder = 20; parts.matrixAutoUpdate = false; parts.name = 'fx'; scene.add(parts);
  parts.onAfterRender = () => { if (dirty) { dirty = false; dLo = MAX; dHi = -1; wrap = false; } }; // først nu er området sendt til grafikkortet

  const sd = new Float32Array(SNOW * 4); for (let i = 0; i < sd.length; i++) sd[i] = Math.random();
  const sg = base(); sg.setAttribute('aS', new THREE.InstancedBufferAttribute(sd, 4)); sg.instanceCount = SNOW;
  const wind = new THREE.Vector3(0.5, -1.5, 0.3), sm = mat(SVERT, SFRAG, { uTime, uMap, uWind: { value: wind }, uBox: { value: new THREE.Vector3(34, 20, 34) }, uSize: { value: 0.15 }, uCol: { value: new THREE.Color('#fff') }, uAlpha: { value: 0.9 }, uBlad: { value: 0 }, uCol2: { value: new THREE.Color() }, uCol3: { value: new THREE.Color() } });
  const snow = new THREE.Mesh(sg, sm); snow.frustumCulled = false; snow.renderOrder = 19; snow.matrixAutoUpdate = false; snow.name = 'snefald'; scene.add(snow);

  let head = 0, dLo = MAX, dHi = -1, wrap = false, dirty = false, now = 0;
  const focus = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; let nf = 0;
  // én partikel
  function P(type, add, c, x, y, z, vx, vy, vz, life, s0, s1, drag, grav, spin = 0, delay = 0) {
    const o = head * STRIDE, d = data;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = now + delay; d[o + 4] = vx; d[o + 5] = vy; d[o + 6] = vz; d[o + 7] = life;
    d[o + 8] = c.r; d[o + 9] = c.g; d[o + 10] = c.b; d[o + 11] = type + (add ? 0.5 : 0); d[o + 12] = s0; d[o + 13] = s1; d[o + 14] = spin; d[o + 15] = Math.random(); d[o + 16] = Math.max(0.05, drag); d[o + 17] = grav;
    if (head < dLo) dLo = head; if (head > dHi) dHi = head; if (++head >= MAX) { head = 0; wrap = true; }
  }
  const near = (p, r) => { if (!nf) return true; for (let i = 0; i < nf; i++) if (focus[i].distanceToSquared(p) < r * r) return true; return false; };
  const ids = new Map(), colors = new Map();
  const col = (c) => { if (c == null) return null; if (c.isColor) return c; let k = colors.get(c); if (!k) { k = new THREE.Color(c); if (colors.size < 64) colors.set(c, k); } return k; };
  const n = (v) => Math.max(1, Math.round(v * Q));

  // halvkugle-udbrud
  function pop(cnt, type, add, c, p, sp, up, life, s0, s1, drag, grav, spin = 0, lift = 0.3, rad = 0.4) {
    for (let i = n(cnt); i > 0; i--) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()), h = q * sp, cc = Array.isArray(c) ? c[(Math.random() * c.length) | 0] : c;
      P(type, add, cc, p.x + Math.cos(a) * rad * q, p.y + lift + R(0.2), p.z + Math.sin(a) * rad * q, Math.cos(a) * h, U(0.35, 1) * up, Math.sin(a) * h, life * U(0.7, 1.25), s0 * U(0.7, 1.3), s1 * U(0.7, 1.3), drag, grav, R(spin)); }
  }
  const CREME = (KLASK[aar.nu] || ['#fff0cf', '#fbe3b0', '#ffd982']).map((c) => new THREE.Color(c));
  const BURST = {
    fri(p) { pop(16, T.PUF, 0, KAST1, p, 5, 5, 0.8, 0.5, 1.5, 2.4, 7, 2); pop(26, T.BLOED, 0, KLUMP, p, 8, 8, 0.9, 0.3, 0.14, 0.8, 15); },
    sne(p, c) { pop(16, T.PUF, 0, c || HVID, p, 5, 4.5, 0.75, 0.35, 1.3, 2.6, 7, 2); pop(14, T.BLOED, 0, KLUMP, p, 6, 7, 0.8, 0.16, 0.08, 1, 14); },
    stoed(p) { pop(9, T.PUF, 0, HVID, p, 4, 3.5, 0.6, 0.35, 1.1, 2.6, 6, 2); pop(12, T.BLOED, 0, KLUMP, p, 5, 6, 0.7, 0.16, 0.08, 1, 14); pop(5, T.GNIST, 1, GULD, p, 4, 5, 0.5, 0.6, 0.2, 2, 3, 3, 0.8); },
    hop(p) { P(T.RING, 0, HVID, p.x, p.y + 0.15, p.z, 0, 0, 0, 0.45, 1, 6.5, 1, 0); P(T.RING, 1, GULD, p.x, p.y + 0.3, p.z, 0, 0, 0, 0.35, 0.6, 4.2, 1, 0); pop(26, T.PUF, 0, HVID, p, 7, 3.5, 0.7, 0.5, 1.6, 2.6, 6, 2); pop(12, T.BLOED, 0, KLUMP, p, 6, 8, 0.8, 0.2, 0.1, 1, 14); },
    duk(p) { P(T.RING, 0, HVID, p.x, p.y + 0.2, p.z, 0, 0, 0, 0.3, 0.8, 3.6, 1, 0); pop(18, T.PUF, 0, HVID, p, 9, 1, 0.55, 0.4, 1.2, 2.8, 3, 1); },
    tryk(p, d) { for (const m of [-1, 1]) { const w = m * U(0.7, 1), v = U(9, 13), u = m * U(1.5, 3); P(T.PUF, 0, HVID, p.x - d.z * w - d.x * 0.6, p.y + 0.12, p.z + d.x * w - d.z * 0.6, d.x * v - d.z * u, U(0.4, 1.2), d.z * v + d.x * u, 0.32, 0.22, 0.6, 1.5, 2, R(1)); } }, // man trykkes ned: lav sne tæt ved mederne (ingen streger, de ligner en fejl)
    crash(p, c) { pop(18, T.PUF, 0, HVID, p, 6, 5, 0.85, 0.5, 1.7, 2.4, 6, 2); pop(18, T.BLOED, 0, KLUMP, p, 7, 8, 0.9, 0.2, 0.1, 0.9, 15); pop(9, T.GNIST, 0, c || GULD, p, 5, 6, 1.0, 0.65, 0.4, 2.2, 2, 5, 1); P(T.RING, 0, HIMMEL, p.x, p.y + 0.8, p.z, 0, 0, 0, 0.35, 0.6, 4.2, 1, 0); },
    gave(p, c) { P(T.BLOED, 1, c || GULD, p.x, p.y + 1, p.z, 0, 0, 0, 0.35, 1.5, 4.5, 1, 0); P(T.RING, 1, c || GULD, p.x, p.y + 1, p.z, 0, 0, 0, 0.45, 0.8, 4.6, 1, 0);
      pop(16, T.BAAND, 0, FEST, p, 6, 9, 1.3, 0.5, 0.45, 1.8, 7, 7, 0.8); pop(14, T.KONFETTI, 0, FEST, p, 7, 8, 1.2, 0.24, 0.22, 1.8, 7, 6, 0.8); pop(10, T.GNIST, 1, GULD, p, 5, 6, 0.9, 0.7, 0.2, 2, 1, 3, 1); },
    kage(p, c) { pop(8, T.GNIST, 1, c || GULD, p, 3, 4, 0.55, 0.6, 0.15, 2.5, 1, 3, 0.8); pop(7, T.BLOED, 0, KRYMME, p, 3.5, 5, 0.6, 0.16, 0.12, 1, 13, 0, 0.8); P(T.RING, 1, c || GULD, p.x, p.y + 0.9, p.z, 0, 0, 0, 0.3, 0.4, 2.2, 1, 0); },
    tabt(p) { pop(3, T.BLOED, 0, KRYMME, p, 6, 11, 1.2, 0.62, 0.5, 0.8, 20, 0, 1.2); pop(3, T.GNIST, 1, GULD, p, 6, 10, 0.9, 0.7, 0.2, 0.9, 16, 3, 1.2); }, // kagerne ryger af slæden
    land(p, c) { const k = n(20); for (let i = 0; i < k; i++) { const a = (i + Math.random()) / k * 6.283, s = U(4, 7); P(T.PUF, 0, c || HVID, p.x + Math.cos(a) * 0.6, p.y + 0.15, p.z + Math.sin(a) * 0.6, Math.cos(a) * s, U(0.6, 2.2), Math.sin(a) * s, U(0.45, 0.8), 0.4, U(1, 1.7), 3.2, 2, R(2)); } pop(12, T.BLOED, 0, KLUMP, p, 5, 6, 0.7, 0.15, 0.08, 1, 15, 0, 0.1); },
    fryse(p, c) { if (!aar.vinter) c = KAST2; P(T.BLOED, aar.vinter ? 1 : 0, c || ISB, p.x, p.y + 0.9, p.z, 0, 0, 0, 0.4, 1.5, 5, 1, 0); P(T.RING, 1, c || ISB, p.x, p.y + 0.9, p.z, 0, 0, 0, 0.5, 0.6, 5, 1, 0); pop(18, aar.vinter ? T.FNUG : T.BLOED, 0, aar.vinter ? [HIMMEL, ISB, FEST[3]] : [KAST1, KAST2], p, 5.5, 5, 1.3, 0.55, 0.4, 2.2, 2.5, 4, 0.9); pop(16, T.PUF, 0, HVID, p, 4, 4, 0.9, 0.5, 1.6, 2.6, 2, 1.5, 0.6); },
    konfetti(p, c) { const cs = c ? [c, ...FEST] : FEST; pop(70, T.KONFETTI, 0, cs, p, 7, 15, 2.8, 0.3, 0.28, 1.7, 5.5, 5, 0.5); pop(18, T.BAAND, 0, cs, p, 6, 14, 2.8, 0.6, 0.55, 1.7, 5, 4, 0.5); pop(16, T.GNIST, 1, GULD, p, 6, 11, 1.4, 0.8, 0.3, 1.8, 3, 3, 0.8); },
    nitro(p) { P(T.BLOED, 1, ISB, p.x, p.y + 0.6, p.z, 0, 0, 0, 0.35, 2, 6, 1, 0); P(T.RING, 1, ISB, p.x, p.y + 0.7, p.z, 0, 0, 0, 0.45, 1, 7, 1, 0); P(T.RING, 0, HVID, p.x, p.y + 0.7, p.z, 0, 0, 0, 0.6, 0.6, 5, 1, 0, 0, 0.1); pop(26, T.STRIBE, 1, [ISB, HIMMEL, FEST[4]], p, 12, 8, 0.6, 0.5, 0.15, 2, 3, 0, 0.5); pop(16, T.PUF, 0, HVID, p, 8, 3, 0.7, 0.5, 1.7, 3, 2, 2, 0.1); },
    hale(p) { for (let i = 0; i < 2; i++) P(T.PUF, 0, KAST1, p.x + R(0.3), p.y + R(0.3), p.z + R(0.3), R(0.8), R(0.8), R(0.8), 0.5, 0.85, 0.25, 2, 0.5, R(3)); P(T.BLOED, 1, ISB, p.x, p.y, p.z, 0, 0, 0, 0.28, 1.5, 0.5, 1, 0); if (Math.random() < 0.4) P(T.GNIST, 1, HVID, p.x + R(0.5), p.y + R(0.5), p.z + R(0.5), R(1), 1, R(1), 0.5, 0.6, 0.2, 1, 1, 3); },
    fjer(p) { if (Math.random() < 0.6) P(T.BLOED, 0, FJER, p.x + R(0.6), p.y + R(0.4), p.z + R(0.6), R(1), 0.5, R(1), 0.8, 0.4, 0.2, 1.5, 1.5); if (Math.random() < 0.5) P(T.GNIST, 1, GULD, p.x + R(0.6), p.y + R(0.4), p.z + R(0.6), 0, 0, 0, 0.5, 0.6, 0.2, 1, 0, 3); },
    blade(p) { pop(46, T.KONFETTI, 0, LOEV, p, 7, 9, 1.5, 0.42, 0.36, 1.9, 6, 6, 0.5); pop(14, T.PUF, 0, HVID, p, 5, 4, 0.7, 0.5, 1.5, 2.4, 6, 2); },
    fjerbold(p) { pop(30, T.BLOED, 0, FJER, p, 6, 6, 1.3, 0.55, 0.25, 2, 4, 0, 1.4); pop(12, T.GNIST, 1, GULD, p, 5, 6, 0.9, 0.8, 0.2, 2, 3, 3, 1.4); P(T.RING, 1, GULD, p.x, p.y + 1.4, p.z, 0, 0, 0, 0.45, 0.6, 5.5, 1, 0); },
    klask(p) { P(T.BLOED, 0, CREME[0], p.x, p.y, p.z, 0, 0, 0, 0.25, 2, 5, 1, 0); P(T.RING, 1, GULD, p.x, p.y, p.z, 0, 0, 0, 0.4, 0.6, 5, 1, 0); pop(36, T.BLOED, 0, CREME, p, 9, 9, 1.0, 0.5, 0.2, 0.9, 16, 0, 0); pop(10, T.PUF, 0, CREME, p, 5, 5, 0.7, 0.5, 1.4, 2.4, 6, 2, 0, 0.4); },
    dryp(p) { P(T.BLOED, 0, CREME[(Math.random() * 3) | 0], p.x + R(0.7), p.y + R(0.3), p.z + R(0.5), R(2), 3, R(2), 0.7, 0.24, 0.12, 0.9, 14); },
    splat(p) { P(T.BLOED, 1, FJER, p.x, p.y, p.z, 0, 0, 0, 0.22, 3, 7.5, 1, 0); P(T.RING, 0, KAST1, p.x, p.y, p.z, 0, 0, 0, 0.45, 0.8, 8, 1, 0); P(T.RING, 1, ISB, p.x, p.y, p.z, 0, 0, 0, 0.6, 0.5, 6, 1, 0, 0, 0.07); pop(26, T.PUF, 0, KAST1, p, 9, 7, 0.9, 0.7, 2.2, 2.4, 6, 2, 0, 0.5); pop(34, T.BLOED, 0, KAST2, p, 11, 10, 1.0, 0.42, 0.18, 0.8, 16, 0, 0); pop(12, T.GNIST, 1, [ISB, HVID], p, 8, 8, 0.7, 0.9, 0.2, 2, 3, 3, 0); },
    boost(p, c) { P(T.BLOED, 1, c || ILD, p.x, p.y + 0.6, p.z, 0, 0, 0, 0.3, 1.5, 4, 1, 0); P(T.RING, 1, c || GULD, p.x, p.y + 0.7, p.z, 0, 0, 0, 0.4, 0.8, 5, 1, 0); pop(16, T.STRIBE, 1, [GULD, ILD], p, 9, 7, 0.5, 0.4, 0.15, 2, 3, 0, 0.5); pop(12, T.PUF, 0, HVID, p, 6, 2.5, 0.6, 0.4, 1.4, 3, 2, 2, 0.1); },
    stjerner(p, c) { pop(18, T.GNIST, 1, c ? [c, GULD, ILD] : [GULD, ILD, FEST[5], FEST[3]], p, 5, 7, 1.1, 0.85, 0.25, 2, 3, 3, 1); P(T.RING, 1, c || GULD, p.x, p.y + 1, p.z, 0, 0, 0, 0.4, 0.5, 4, 1, 0); },
  };

  return {
    get count() { return MAX; },
    setTheme(theme) { const t = THEMES[theme] || THEMES.by, s = t.stoev || STOEV.sne, k = SPLAT[aar.nu] || STOEV.sne; HVID.set(s[0]); KLUMP.set(s[1]); SKYGGE.fromArray(s[2]); KAST1.set(k[0]); KAST2.set(k[1]);
      snow.visible = t.a > 0; if (!snow.visible) return; const u = sm.uniforms; wind.fromArray(t.wind); u.uCol.value.set(t.col); u.uAlpha.value = t.a; u.uBlad.value = t.blad || 0; if (t.blad) { u.uCol2.value.set(t.col2); u.uCol3.value.set(t.col3); } sg.instanceCount = Math.round(SNOW * (t.n || 1)); },
    update(dt, cams) {
      now += Math.min(dt, 0.1); uTime.value = now;
      if (cams) { nf = Math.min(4, cams.length); for (let i = 0; i < nf; i++) { const c = cams[i]; if (c) focus[i].copy(c.isVector3 ? c : c.position); } }
      if (dHi >= 0) { dirty = true; ib.clearUpdateRanges(); if (!wrap) ib.addUpdateRange(dLo * STRIDE, (dHi - dLo + 1) * STRIDE); ib.needsUpdate = true; }
    },
    trail(id, pos, dir, o) {
      let s = ids.get(id); if (!s) { s = { p: pos.clone(), t: now, a: 0, b: 0, c: 0, h: 0 }; ids.set(id, s); return; }
      const dt = Math.min(0.1, now - s.t); s.t = now; const px = s.p.x, py = s.p.y, pz = s.p.z; const jump = s.p.distanceToSquared(pos) > 100; s.p.copy(pos);
      if (dt <= 0 || jump || !near(pos, 55)) return;
      const sp = o.speed || 0, st = Math.max(-1, Math.min(1, o.steer || 0)), f = Math.min(1.4, sp / 22), as = Math.abs(st);
      const L = Math.hypot(dir.x, dir.z) || 1, dx = dir.x / L, dz = dir.z / L, rx = -dz, rz = dx; // højre for slæden
      if (o.grounded && sp > 3) {
        s.a += dt * f * 26 * Q; // to fine striber fra mederne
        while (s.a >= 1) { s.a--; const u = Math.random(), side = Math.random() < 0.5 ? -1 : 1, w = side * 0.5;
          P(T.PUF, 0, HVID, px + (pos.x - px) * u + rx * w - dx * 0.8, py + (pos.y - py) * u + 0.1, pz + (pos.z - pz) * u + rz * w - dz * 0.8, dx * sp * 0.4 + rx * side * U(0.3, 1.4), U(0.6, 1.8), dz * sp * 0.4 + rz * side * U(0.3, 1.4), U(0.3, 0.55), 0.22, U(0.6, 1.0), 2.5, 3, R(2)); }
        if (as > 0.18 && sp > 6) { // snefane udad i svinget
          s.b += dt * f * (as - 0.1) * 130 * Q; const out = st > 0 ? -1 : 1;
          while (s.b >= 1) { s.b--; const u = Math.random(), k = U(0.5, 1), w = out * U(0.45, 0.75), al = U(-1, 0.5), chunk = Math.random() < 0.5, lat = out * k * (3 + 5 * as) * f, fw = sp * U(0.45, 0.7), up = U(2, 7) * (0.5 + 0.6 * as);
            P(chunk ? T.BLOED : T.PUF, 0, chunk ? KLUMP : HVID, px + (pos.x - px) * u + rx * w + dx * al, py + (pos.y - py) * u + 0.12, pz + (pos.z - pz) * u + rz * w + dz * al, dx * fw + rx * lat, up, dz * fw + rz * lat, U(0.4, 0.8), chunk ? 0.16 : 0.28, chunk ? 0.09 : U(0.9, 1.6), chunk ? 0.8 : 2, chunk ? 13 : 9, R(2)); }
        }
      }
      if (o.boost) { const nit = o.nitro, F1 = nit ? ISB : ILD, F2 = nit ? FEST[4] : GULD; s.c += dt * (nit ? 120 : 70) * Q; while (s.c >= 1) { s.c--; const w = R(0.75), h = U(0.15, 1.3), fl = Math.random() < 0.45;
        if (fl) P(T.BLOED, 1, Math.random() < 0.6 ? F1 : F2, pos.x + rx * w * 0.6 - dx, pos.y + 0.35, pos.z + rz * w * 0.6 - dz, dx * sp * 0.55 + rx * R(1.2), U(0.2, 1.6), dz * sp * 0.55 + rz * R(1.2), U(0.22, 0.45), 1.15, 0.2, 2, 0);
        else P(T.STRIBE, 1, Math.random() < 0.6 ? F2 : HIMMEL, pos.x + rx * w * 1.7 + dx * U(-1, 1.5), pos.y + h, pos.z + rz * w * 1.7 + dz * U(-1, 1.5), dx * sp * 0.45, 0, dz * sp * 0.45, U(0.2, 0.36), 0.32, 0.12, 0.5, 0); } } else s.c = 0;
      if (o.star) { s.h += dt * 48 * Q; while (s.h >= 1) { s.h--; const a = Math.random() * 6.283, r = U(0.6, 1.2), c = REGN[((now * 14 | 0) + (Math.random() * 5 | 0)) % 24];
        P(Math.random() < 0.55 ? T.GNIST : T.BLOED, 1, c, pos.x + rx * Math.cos(a) * r - dx * 0.4, pos.y + 0.8 + Math.sin(a) * r * 0.7, pos.z + rz * Math.cos(a) * r - dz * 0.4, dx * sp * 0.5 + R(0.8), U(-0.3, 1.4), dz * sp * 0.5 + R(0.8), U(0.45, 0.9), 0.95, 0.25, 1.5, 0, R(4)); } }
    },
    burst(kind, pos, color) { const f = BURST[kind]; if (f && near(pos, 90)) f(pos, color?.isVector3 ? color : col(color)); },
    dispose() { scene.remove(parts, snow); pg.dispose(); sg.dispose(); pm.dispose(); sm.dispose(); map.dispose(); ids.clear(); },
  };
}
