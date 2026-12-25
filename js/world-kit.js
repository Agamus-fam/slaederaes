// Byggesæt til verdenen: samler tusindvis af smådele i få store meshes pr. bid af banen.
import * as THREE from 'three';
import { aar } from './aarstid.js';

const C = new THREE.Color(), V = new THREE.Vector3(), N3 = new THREE.Matrix3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), SC = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const lin = new Map();
export function rgb(c) { // hex -> lineær [r,g,b]
  if (Array.isArray(c)) return c;
  let v = lin.get(c); if (!v) { C.set(c); v = [C.r, C.g, C.b]; lin.set(c, v); } return v;
}
export const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const mul = (a, k) => { a = rgb(a); return [a[0] * k, a[1] * k, a[2] * k]; };
const srgb = (c) => { const n = typeof c === 'number' ? c : parseInt(c.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

/* ---------- atlas: vinduer, døre, butikker, skilte. Alt tegnes her ---------- */
const FONT = '"Arial Rounded MT Bold","Nunito","Trebuchet MS","DejaVu Sans",sans-serif';
export const SHOPS = ['LEGETØJ', 'BOGHANDEL', 'SLIKBUTIK', 'BLOMSTER', 'CAFÉ', 'OSTEHANDEL', 'CYKLER', 'ISENKRAM', 'FISK', 'HATTE'];
const UV = {};
let atlasShared = null;
export function atlas() {
  if (atlasShared) return atlasShared;
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  let cx = 40, cy = 4, rowH = 0;
  const cell = (name, w, h, draw) => {
    if (cx + w + 4 > S) { cx = 4; cy += rowH + 6; rowH = 0; }
    g.save(); g.translate(cx, cy); g.beginPath(); g.rect(-2, -2, w + 4, h + 4); g.clip(); draw(w, h); g.restore();
    UV[name] = [(cx + 1) / S, 1 - (cy + h - 1) / S, (cx + w - 1) / S, 1 - (cy + 1) / S]; cx += w + 6; rowH = Math.max(rowH, h);
  };
  UV.white = [8 / S, 1 - 24 / S, 24 / S, 1 - 8 / S];
  const rr = (x, y, w, h, r) => { g.beginPath(); g.rect(x, y, w, h); if (g.roundRect) { g.beginPath(); g.roundRect(x, y, w, h, r); } };
  const circ = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const star = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
  const win = (kind) => (w, h) => {
    g.fillStyle = '#fffaf0'; g.fillRect(-2, -2, w + 4, h + 4);
    const lit = kind < 6, gr = g.createLinearGradient(0, 0, 0, h);
    if (lit) { gr.addColorStop(0, '#ffb63d'); gr.addColorStop(.55, '#ffdc7c'); gr.addColorStop(1, '#ff9f38'); }
    else { gr.addColorStop(0, '#5d7fb8'); gr.addColorStop(.5, '#8fb2dc'); gr.addColorStop(1, '#45639b'); }
    g.fillStyle = gr; g.fillRect(9, 9, w - 18, h - 18);
    g.save(); g.beginPath(); g.rect(9, 9, w - 18, h - 18); g.clip();
    if (kind === 0 || kind === 3) for (const sx of [0, 1]) { g.fillStyle = kind ? '#e2574c' : '#fff3da'; g.beginPath(); const x = sx ? w - 9 : 9, d = sx ? -1 : 1; g.moveTo(x, 9); g.lineTo(x + d * 30, 9); g.quadraticCurveTo(x + d * 24, h * .5, x + d * 7, h * .66); g.lineTo(x + d * 10, h); g.lineTo(x, h); g.fill(); }
    if (kind === 1) { star(w / 2, h * .33, 21, '#fff8d8'); star(w / 2, h * .33, 13, '#ff5a3c'); }
    if (kind === 2) for (let i = 0; i < 4; i++) { const x = 20 + i * (w - 40) / 3; g.fillStyle = '#fffdf2'; g.fillRect(x - 4, h - 40, 8, 26); circ(x, h - 47, 6, '#fff'); g.fillStyle = '#b8402c'; g.fillRect(12, h - 17, w - 24, 8); }
    if (kind === 4) { circ(w * .4, h - 26, 15, '#5b3431'); circ(w * .4, h - 47, 11, '#5b3431'); g.beginPath(); g.moveTo(w * .4 - 11, h - 48); g.lineTo(w * .4 - 9, h - 66); g.lineTo(w * .4, h - 56); g.lineTo(w * .4 + 9, h - 66); g.lineTo(w * .4 + 11, h - 48); g.fill(); }
    if (kind === 5) { g.fillStyle = '#2f8a5b'; g.beginPath(); g.moveTo(w / 2, h * .3); g.lineTo(w * .8, h - 8); g.lineTo(w * .2, h - 8); g.fill(); for (let i = 0; i < 6; i++) circ(w * (.35 + .1 * (i % 4)), h * (.55 + .07 * i), 4, i % 2 ? '#ffef9a' : '#ff5a4a'); }
    if (!lit) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(14, h * .6); g.lineTo(w * .6, 9); g.lineTo(w * .8, 9); g.lineTo(14, h * .85); g.fill(); }
    g.restore();
    g.fillStyle = '#fffaf0'; g.fillRect(w / 2 - 4, 6, 8, h - 12); g.fillRect(6, h * .36, w - 12, 7);
    g.fillStyle = 'rgba(70,60,120,.25)'; g.fillRect(9, 9, w - 18, 4); g.fillRect(9, 9, 3, h - 18);
  };
  for (let i = 0; i < 8; i++) cell('win' + i, 92, 128, win(i));
  ['#c23b34', '#1f6f78', '#2f5d3a', '#e0a02c'].forEach((c, i) => cell('dor' + i, 92, 160, (w, h) => {
    g.fillStyle = '#fff4e2'; g.fillRect(-2, -2, w + 4, h + 4); g.fillStyle = c; g.fillRect(8, 8, w - 16, h);
    g.fillStyle = 'rgba(0,0,0,.18)'; rr(18, 92, w - 36, 54, 5); g.fill(); g.fillStyle = '#ffd170'; rr(18, 18, w - 36, 34, 5); g.fill();
    g.lineWidth = 11; g.strokeStyle = '#276b44'; g.beginPath(); g.arc(w / 2, 70, 15, 0, 7); g.stroke(); for (let a = 0; a < 6; a++) circ(w / 2 + Math.cos(a) * 15, 70 + Math.sin(a) * 15, 3, '#ff6a55');
    circ(w - 18, 88, 4, '#ffe08a');
  }));
  for (let i = 0; i < 5; i++) cell('butik' + i, 256, 150, (w, h) => {
    g.fillStyle = ['#7b2d2a', '#1d5960', '#5a3a26', '#31557f', '#83408a'][i]; g.fillRect(-2, -2, w + 4, h + 4);
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffc85a'); gr.addColorStop(1, '#ffe7a8'); g.fillStyle = gr; rr(9, 9, w - 18, h - 26, 8); g.fill();
    g.save(); g.clip(); g.fillStyle = '#b9703f'; g.fillRect(9, 74, w - 18, 6); g.fillRect(9, 126, w - 18, 10);
    for (const y of [74, 126]) for (let k = 0; k < 8; k++) { const x = 26 + k * 29, c = ['#e8483f', '#2f9e8f', '#f3a63a', '#5a7fd6', '#e879b0', '#fff6e6'][(k * 5 + i * 3 + (y > 100 ? 2 : 0)) % 6];
      if (i === 0) { circ(x, y - 11, 11, c); circ(x, y - 27, 8, c); circ(x - 7, y - 34, 3.5, c); circ(x + 7, y - 34, 3.5, c); }
      else if (i === 1) { g.fillStyle = c; const b = 20 + (k * 7) % 16; g.fillRect(x - 11, y - b, 9, b); g.fillStyle = '#7a4a86'; g.fillRect(x, y - b + 5, 9, b - 5); }
      else if (i === 2) { circ(x, y - 10, 12, '#c9803c'); circ(x, y - 14, 8, '#f1bd6b'); }
      else if (i === 3) { g.fillStyle = '#e9f4ff'; rr(x - 11, y - 34, 22, 34, 5); g.fill(); g.fillStyle = c; rr(x - 9, y - 24, 18, 23, 4); g.fill(); }
      else { g.fillStyle = '#7d4b2c'; g.fillRect(x - 7, y - 14, 14, 14); circ(x - 6, y - 21, 8, c); circ(x + 6, y - 22, 8, c); circ(x, y - 30, 8, c); } }
    g.restore(); g.fillStyle = '#fff4e2'; g.fillRect(w / 2 - 3, 9, 6, h - 26);
  });
  const sign = (name, txt, bg, fg, w = 250, h = 50) => cell(name, w, h, () => {
    g.fillStyle = bg; g.fillRect(-2, -2, w + 4, h + 4); g.strokeStyle = fg; g.lineWidth = h * .045; rr(h * .09, h * .09, w - h * .18, h - h * .18, h * .2); g.stroke();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = h * .62; do { g.font = `900 ${f}px ${FONT}`; f -= 1; } while (g.measureText(txt).width > w - h * .5); g.fillText(txt, w / 2, h * .55);
  });
  SHOPS.forEach((t, i) => sign('skilt' + i, t, ['#b32f2b', '#17545c', '#7a3f8f', '#2c6b45', '#8a4a24'][i % 5], '#fff0c4'));
  sign('START', 'START', '#d9302c', '#fff6dc', 420, 104); sign('HJEM', 'HJEM', '#c43a2e', '#fff6dc', 420, 104); sign('BAGERI', 'BAGERI', '#8c3f1e', '#ffe3a0', 420, 104);
  sign('TIVOLI', 'TIVOLI', '#6b2a93', '#ffe08a', 250, 60); sign('KLAR', 'KLAR!', '#8c5a34', '#fff0c4', 250, 60); sign('VORES', 'VORES SNEMAND', '#8c5a34', '#fff0c4', 250, 60);
  cell('aaben', 92, 140, (w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ffc35a'); q.addColorStop(.6, '#ffe9ac'); q.addColorStop(1, '#ffb347'); g.fillStyle = q; g.fillRect(-2, -2, w + 4, h + 4); g.fillStyle = '#d98a3c'; g.fillRect(-2, h - 26, w + 4, 28); g.fillStyle = '#e2574c'; g.beginPath(); g.moveTo(20, h); g.lineTo(36, h - 24); g.lineTo(w - 36, h - 24); g.lineTo(w - 20, h); g.fill();
    g.fillStyle = '#a8573a'; g.fillRect(8, 40, 26, 5); for (let i = 0; i < 3; i++) { g.fillStyle = ['#2f9e8f', '#e5383b', '#5a7fd6'][i]; g.fillRect(9 + i * 9, 45, 8, 24 + i * 5); } g.fillStyle = '#fff6e0'; g.fillRect(56, 30, 26, 30); g.fillStyle = '#e58a5a'; g.beginPath(); g.moveTo(69, 54); g.arc(63, 41, 6, 2.6, 6.28); g.arc(75, 41, 6, 3.14, .5); g.fill(); circ(w / 2, 12, 8, '#fffbe6'); });
  cell('flag', 74, 56, (w, h) => { g.fillStyle = '#d2202f'; g.fillRect(-2, -2, w + 4, h + 4); g.fillStyle = '#fff'; g.fillRect(24, -2, 9, h + 4); g.fillRect(-2, h / 2 - 4.5, w + 4, 9); });
  cell('pil', 104, 104, (w, h) => { g.fillStyle = '#ffcf2b'; g.fillRect(-2, -2, w + 4, h + 4); g.strokeStyle = '#d2282e'; g.lineWidth = 24; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(36, 22); g.lineTo(70, 52); g.lineTo(36, 82); g.stroke(); });
  cell('ur', 104, 104, (w) => { g.fillStyle = '#d9a93a'; g.fillRect(-2, -2, w + 4, w + 4); circ(52, 52, 46, '#fff8e4'); for (let i = 0; i < 12; i++) circ(52 + Math.sin(i * Math.PI / 6) * 36, 52 - Math.cos(i * Math.PI / 6) * 36, 3.4, '#3a2c50'); g.strokeStyle = '#3a2c50'; g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(52, 52); g.lineTo(38, 34); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(52, 52); g.lineTo(52, 20); g.stroke(); });
  sign('GENVEJ', 'GENVEJ', '#1f7a4d', '#fff6dc', 250, 60);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  if (cy + rowH > S) console.warn('atlas fuldt', cy + rowH); return atlasShared = tex;
}

/* ---------- materialer ---------- */
export function materials() {
  const time = { value: 0 }, fogN = { value: 60 }, fogF = { value: 400 };
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const crowd = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  crowd.onBeforeCompile = (sh) => { sh.uniforms.uT = time; sh.vertexShader = 'uniform float uT; attribute vec2 bob;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    if(bob.y<0.){ vec3 tg=normalize(vec3(normal.z,0.,-normal.x)+1e-5); transformed+=tg*sin(uT*.55+bob.x)*-bob.y; } else { float bb = abs(sin(uT*4.+bob.x)); transformed.y += bb*.13*step(.01,bob.y); transformed.x += sin(uT*5.2+bob.x)*.16*max(0.,bob.y-1.); transformed.y += max(0.,bob.y-1.)*.12*sin(uT*9.+bob.x); }`); };
  const tex = new THREE.MeshBasicMaterial({ map: atlas(), vertexColors: true, side: THREE.DoubleSide });
  const fx = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uT: time, fogN, fogF },
    vertexShader: `attribute vec3 off; attribute vec4 col; attribute vec4 dat; uniform float uT,fogN,fogF; varying vec2 vU; varying vec4 vC; varying float vK;
    void main(){ vec3 p=position; vec3 o=off; float k=1.; vU=uv; vK=dat.w; vec4 mv;
      if(dat.x<.5){ mv=modelViewMatrix*vec4(p+o,1.); mv.xyz*=.997; }
      else { if(dat.x>1.5){ float f=fract(uT*.11+dat.y); p.y+=f*dat.z; p.x+=f*f*2.6+sin(f*9.+dat.y*20.)*.3; o*=.45+f*1.7; k=smoothstep(0.,.12,f)*(1.-f); }
        else k=1.-dat.z*(.5+.5*sin(uT*2.6+dat.y*6.283));
        mv=modelViewMatrix*vec4(p,1.); mv.xyz+=vec3(o.xy,0.); mv.xyz*=1.-min(.05,.35/max(1.,-mv.z)); }
      float d=-mv.z; k*=1.-smoothstep(fogN,fogF,d); vC=col*k; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 vU; varying vec4 vC; varying float vK; void main(){ float d=length(vU); if(d>1.) discard; float f=1.-d; f=vK<.5? f*f*.75+pow(f,9.)*.9 : f*f*(3.-2.*f); gl_FragColor=vC*f; }`,
  });
  return { aar: aar.nu, tema: null, solid, crowd, tex, fx, time, fogN, fogF, dispose() { solid.dispose(); crowd.dispose(); tex.dispose(); fx.dispose(); } };
}

/* ---------- geometriskabeloner ---------- */
const cache = new Map();
const geo = (key, make) => { let g = cache.get(key); if (!g) { const b = make(); g = { p: b.attributes.position.array, n: b.attributes.normal.array, i: b.index ? b.index.array : Uint16Array.from({ length: b.attributes.position.count }, (_, i) => i) }; g.lo = Infinity; g.hi = -Infinity; for (let i = 1; i < g.p.length; i += 3) { g.lo = Math.min(g.lo, g.p[i]); g.hi = Math.max(g.hi, g.p[i]); } b.dispose(); cache.set(key, g); } return g; };
const BOX = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
const SOFT = () => geo('soft', () => { // snepude: kasse med afrundet overkant, 18 trekanter
  const ring = (w, y) => [[-w, y, w], [w, y, w], [w, y, -w], [-w, y, -w]], A = ring(.46, -.5), B = ring(.5, .02), D = ring(.4, .5), p = [], n = [], ix = [], q = (v, nn) => { const b = p.length / 3; v.forEach((x, i) => { p.push(...x); n.push(...nn[i]); }); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const dirs = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, d = dirs[i], m = [d[0] * .8, .5, d[2] * .8], u = [d[0] * .35, .93, d[2] * .35]; q([A[i], A[j], B[j], B[i]], [d, d, m, m]); q([B[i], B[j], D[j], D[i]], [m, m, u, u]); } q(D, [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g; });

const SNE = new Set(['#f3f8ff', '#f4f8ff']), HVIDT = new Set(['#f3f8ff', '#f4f8ff', '#ffffff', '#fff']);
export class Kit {
  constructor(mats, chunkLen = 80) { this.m = mats; this.bar = mats.aar !== 'vinter'; this.len = chunkLen; this.chunks = new Map(); this.st = [new THREE.Matrix4()]; this.bobv = null; this.chunk(0); }
  chunk(s) { const id = Math.floor(s / this.len); let c = this.chunks.get(id); if (!c) { c = { id, solid: { p: [], n: [], c: [], i: [] }, crowd: { p: [], n: [], c: [], i: [], b: [] }, tex: { p: [], u: [], c: [], i: [] }, fx: { p: [], o: [], u: [], c: [], d: [], i: [] } }; this.chunks.set(id, c); } this.c = c; return this; }
  get top() { return this.st[this.st.length - 1]; }
  /** Kør fn i et lokalt koordinatsystem */
  at(x, y, z, ry, fn, sc = 1, rx = 0, rz = 0) { const m = new THREE.Matrix4(); E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); m.compose(V.set(x, y, z), Q, SC.set(sc, sc, sc)); m.premultiply(this.top); this.st.push(m); fn(this); this.st.pop(); return this; }
  add(g, x, y, z, sx, sy, sz, col, o = {}) {
    E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); Q.setFromEuler(E); M.compose(V.set(x, y, z), Q, SC.set(sx, sy, sz)); M.premultiply(this.top); this.raw(g, M, col, o);
  }
  raw(g, m, col, o = {}) { if (this.bar && SNE.has(col)) return; // uden for vinteren ligger der ikke sne
    const b = this.bobv ? this.c.crowd : o.lit ? this.c.tex : this.c.solid, a = rgb(col), t = o.top ? rgb(o.top) : a, e = m.elements, base = b.p.length / 3, P = g.p, N = g.n;
    N3.getNormalMatrix(m); const ne = N3.elements, h = g.hi - g.lo || 1, w = UV.white;
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2], f = (y - g.lo) / h;
      b.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      b.c.push(a[0] + (t[0] - a[0]) * f, a[1] + (t[1] - a[1]) * f, a[2] + (t[2] - a[2]) * f);
      if (b.n) { const nx = N[i], ny = N[i + 1], nz = N[i + 2]; let p = ne[0] * nx + ne[3] * ny + ne[6] * nz, q = ne[1] * nx + ne[4] * ny + ne[7] * nz, r = ne[2] * nx + ne[5] * ny + ne[8] * nz; const l = 1 / (Math.hypot(p, q, r) || 1); b.n.push(p * l, q * l, r * l); }
      else b.u.push((w[0] + w[2]) / 2, (w[1] + w[3]) / 2);
      if (b.b) b.b.push(this.bobv[0], this.bobv[1]);
    }
    for (let i = 0; i < g.i.length; i++) b.i.push(base + g.i[i]);
  }
  // y er altid bunden
  box(x, y, z, w, h, d, c, o) { this.add(BOX(), x, y + h / 2, z, w, h, d, c, o); return this; }
  soft(x, y, z, w, h, d, c, o) { if (this.bar && HVIDT.has(c)) return this; this.add(SOFT(), x, y + h / 2, z, w, h, d, c, o); return this; }
  cyl(x, y, z, rt, rb, h, c, seg = 8, o) { const k = Math.round(rt / rb * 50) / 50; this.add(geo('c' + k + '_' + seg, () => new THREE.CylinderGeometry(k, 1, 1, seg)), x, y + h / 2, z, rb, h, rb, c, o); return this; }
  cone(x, y, z, r, h, c, seg = 8, o) { this.add(geo('k' + seg, () => new THREE.ConeGeometry(1, 1, seg, 1, true)), x, y + h / 2, z, r, h, r, c, o); return this; }
  sph(x, y, z, r, c, o = {}, seg = 8) { this.add(seg < 6 ? geo('oct', () => new THREE.OctahedronGeometry(1.12)) : geo('s' + seg, () => new THREE.SphereGeometry(1, seg, Math.max(4, Math.round(seg * .65)))), x, y, z, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1), c, o); return this; }
  /** rund, blød klump til løv: 80 trekanter, bløde normaler */
  blob(x, y, z, r, c, o = {}) { this.add(o.fjern ? geo('blob0', () => { const g = new THREE.IcosahedronGeometry(1.06, 0); g.setAttribute('normal', g.attributes.position.clone()); return g; }) : geo('blob', () => { const g = new THREE.IcosahedronGeometry(1, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const f = 1 + .09 * Math.sin(q.getX(i) * 7 + q.getZ(i) * 5) ; q.setXYZ(i, q.getX(i) * f, q.getY(i) * f, q.getZ(i) * f); } g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new THREE.IcosahedronGeometry(1, 1).attributes.position.array), 3)); return g; }), x, y, z, r, r * .92, r * (o.sz || 1), c, o); return this; }
  torus(x, y, z, r, t, c, o = {}, seg = 20) { const k = Math.round(t / r * 100) / 100; this.add(geo('t' + k + '_' + seg, () => new THREE.TorusGeometry(1, k, 6, seg)), x, y, z, r, r, r, c, o); return this; }
  beam(a, b, r, c, o) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).divideScalar(L || 1)); m.compose(A.add(B).multiplyScalar(.5), q, new THREE.Vector3(r, L, r)); m.premultiply(this.top); this.raw(r < .06 ? geo('b3', () => new THREE.CylinderGeometry(1, 1, 1, 3, 1, true)) : geo('b', () => new THREE.CylinderGeometry(1, 1, 1, 4, 1, true)), m, c, o); return this; }
  /** fri flade: 3-n punkter i lokale koordinater */
  poly(pts, c, o = {}) { const n = pts.length, p = pts.flat(), a = pts[0], b = pts[1], d = pts[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0]; const nn = []; let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { nn.push(nx, ny, nz); lo = Math.min(lo, pts[i][1]); hi = Math.max(hi, pts[i][1]); } const ix = []; for (let i = 2; i < n; i++) ix.push(0, i - 1, i); this.raw({ p, n: nn, i: ix, lo, hi }, this.top, c, o); return this; }
  prism(x, y, z, w, h, d, c, o) { const a = [x - w / 2, y, z - d / 2], b = [x + w / 2, y, z - d / 2], t = [x, y + h, z - d / 2], a2 = [a[0], y, z + d / 2], b2 = [b[0], y, z + d / 2], t2 = [x, y + h, z + d / 2]; this.poly([b, a, t], c, o).poly([a2, b2, t2], c, o).poly([a, a2, t2, t], c, o).poly([b2, b, t, t2], c, o); return this; }
  /** billede fra atlas. x,y,z = midte */
  tex(name, x, y, z, w, h, ry = 0, tint = 1, flip = false) { if (this.bar && (name === 'win5' || name === 'win1')) name = 'win0';
    const b = this.c.tex, r = UV[name], base = b.p.length / 3, e = this.top.elements, c = Math.cos(ry), s = Math.sin(ry), t = Array.isArray(tint) ? tint : [tint, tint, tint];
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = x + c * i * w / 2, Y = y + j * h / 2, Z = z - s * i * w / 2; b.p.push(e[0] * X + e[4] * Y + e[8] * Z + e[12], e[1] * X + e[5] * Y + e[9] * Z + e[13], e[2] * X + e[6] * Y + e[10] * Z + e[14]); const ii = flip ? -i : i; b.u.push(ii < 0 ? r[0] : r[2], j < 0 ? r[1] : r[3]); b.c.push(...t); }
    b.i.push(base, base + 1, base + 2, base, base + 2, base + 3); return this;
  }
  _fx(x, y, z, offs, col, dat) { const b = this.c.fx, base = b.p.length / 3, e = this.top.elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; const uv = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { b.p.push(X, Y, Z); b.o.push(...offs[i]); b.u.push(...uv[i]); b.c.push(...col); b.d.push(...dat); } b.i.push(base, base + 1, base + 2, base, base + 2, base + 3); }
  halo(x, y, z, r, c, k = .6, tw = 0) { const q = srgb(c); this._fx(x, y, z, [[-r, -r, 0], [r, -r, 0], [r, r, 0], [-r, r, 0]], [q[0] * k, q[1] * k, q[2] * k, 0], [1, Math.random(), tw, 0]); return this; }
  /** lysplet/skygge på jorden; følger det lokale system */
  flat(x, y, z, rx, rz, c, k, dark) { const e = this.top.elements, q = srgb(c), G = this.grade, f = (i, j) => { const dx = e[0] * i * rx + e[8] * j * rz, dz = e[2] * i * rx + e[10] * j * rz; return [dx, G ? G[0] * dx + G[1] * dz : e[1] * i * rx + e[9] * j * rz, dz]; }; this._fx(x, y, z, [f(-1, -1), f(1, -1), f(1, 1), f(-1, 1)], [q[0] * k, q[1] * k, q[2] * k, dark ? k : k * .8], [0, 0, 0, 1]); return this; }
  smoke(x, y, z, c = '#ece6f5', h = 9, q0 = 1) { const q = srgb(c); for (let i = 0; i < 5; i++) this._fx(x, y, z, [[-1.5 * q0, -1.5 * q0, 0], [1.5 * q0, -1.5 * q0, 0], [1.5 * q0, 1.5 * q0, 0], [-1.5 * q0, 1.5 * q0, 0]], [q[0] * .5, q[1] * .5, q[2] * .5, .5], [2, i / 5 + Math.random() * .1, h, 1]); return this; }
  /** lav meshes; returnerer [{group,id}] */
  build(parent) {
    const out = [], A = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    for (const c of this.chunks.values()) {
      const g = new THREE.Group();
      for (const k of ['solid', 'crowd', 'tex', 'fx']) { const b = c[k]; if (!b.i.length) continue; const G = new THREE.BufferGeometry(); G.setAttribute('position', A(b.p, 3)); if (b.n) G.setAttribute('normal', A(b.n, 3)); if (b.u) G.setAttribute('uv', A(b.u, 2));
        if (k === 'fx') { G.setAttribute('off', A(b.o, 3)); G.setAttribute('col', A(b.c, 4)); G.setAttribute('dat', A(b.d, 4)); } else G.setAttribute('color', A(b.c, 3));
        if (b.b) G.setAttribute('bob', A(b.b, 2));
        G.setIndex(new THREE.BufferAttribute(b.p.length / 3 > 65535 ? new Uint32Array(b.i) : new Uint16Array(b.i), 1)); G.computeBoundingSphere(); if (k === 'fx') G.boundingSphere.radius += 12;
        const m = new THREE.Mesh(G, this.m[k]); if (k === 'fx') m.renderOrder = 2; if (k === 'crowd') g.userData.crowd = m; g.add(m); }
      parent.add(g); out.push({ group: g, id: c.id });
    }
    this.chunks.clear(); return out;
  }
}
export const disposeTree = (o) => o.traverse((m) => { if (m.geometry) m.geometry.dispose(); });
