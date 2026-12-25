// Tegner alt på banen: forhindringer, gaver, pebernødder, fartfelter, tage og broer.
import * as THREE from 'three';
import { OB, entityX, clamp } from './defs.js';
import { aar } from './aarstid.js';
import { AARMODEL, FAELLES, KAST, PYT } from './entities-aar.js';
import { sne, C, box, rbox, ball, cyl, prism, merge, toyMaterial, uTime } from './entities-geo.js';
import { MODELS, vejviser, goose, wing, snowball, groed, byttegave } from './entities-models.js';

const BEHIND = 14, PI = Math.PI;
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const radial = () => canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const chevronTex = () => { const t = canvasTex(128, 128, (g) => { g.fillStyle = '#1398d8'; g.fillRect(0, 0, 128, 128); g.lineJoin = 'round';
  g.strokeStyle = '#8ff6ff'; g.lineWidth = 34; g.beginPath(); g.moveTo(6, 106); g.lineTo(64, 48); g.lineTo(122, 106); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.stroke(); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
const iceTex = (F = PYT[aar.nu] || ['rgba(96,196,240,.86)', 'rgba(240,252,255,.95)', 'rgba(255,255,255,.75)']) => canvasTex(256, 256, (g) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * PI * 2, r = 116 + 9 * Math.sin(a * 5) + 5 * Math.sin(a * 9 + 1); g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.closePath();
  g.fillStyle = F[0]; g.fill(); g.lineWidth = 9; g.strokeStyle = F[1]; g.stroke(); g.clip(); g.lineCap = 'round';
  g.strokeStyle = F[2]; for (const [x, y, l, w] of [[50, 110, 70, 12], [80, 126, 40, 8], [130, 190, 80, 12], [150, 70, 60, 10], [120, 206, 36, 7]]) { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * .7); g.stroke(); } });

/** tager en geometri i lokale (x, y, z=-s) og bøjer den efter banen */
function bend(track, geo, s0) {
  const p = geo.attributes.position, n = geo.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const s = s0 - p.getZ(i); track.toWorld(s, p.getX(i), p.getY(i), v); p.setXYZ(i, v.x, v.y, v.z);
    if (track.loop(s)) { const a = track.loopVinkel(s), y0 = n.getY(i), z0 = n.getZ(i); n.setY(i, y0 * Math.cos(a) - z0 * Math.sin(a)); n.setZ(i, y0 * Math.sin(a) + z0 * Math.cos(a)); }
    const h = track.heading(s), nx = n.getX(i), nz = n.getZ(i); n.setX(i, Math.cos(h) * nx - Math.sin(h) * nz); n.setZ(i, Math.sin(h) * nx + Math.cos(h) * nz); }
  geo.computeBoundingSphere(); return geo;
}
/** strimmel der ligger på en flade: y(s) */
function strip(track, s0, s1, x0, x1, yOf, vLen, pos, uv, idx) {
  const n = Math.max(1, Math.ceil((s1 - s0) / 1.2)), v = new THREE.Vector3(), b = pos.length / 3;
  for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; for (const x of [x0, x1]) { track.toWorld(s, x, yOf(s), v); pos.push(v.x, v.y, v.z); uv.push(x === x0 ? 0 : 1, (s - s0) / vLen); } if (i < n) { const a = b + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
}

const HOUSE = [['#d8492f', '#fff3dc'], ['#e9a92c', '#fff3dc'], ['#2f9c95', '#fff3dc'], ['#e7779a', '#fff3dc']];
// små billeder til vejviseren: hvad er der på hver rute?
const ORDER = ['gade', 'tag', 'is', 'skov', 'marked', 'bolger', 'lys', 'kfart', 'kgave', 'khop', 'kblad'], CELL = 128, NC = 12;
const IKON = {
  gade(g, R) { [['#e8352b', 12, 44], ['#ffc533', 48, 34], ['#1fa39a', 84, 44]].forEach(([c, x, y]) => { R(c, x, y + 14, 32, 104 - y); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - 4, y + 16); g.lineTo(x + 16, y - 8); g.lineTo(x + 36, y + 16); g.fill(); R('#fff3b0', x + 9, y + 26, 14, 18); }); },
  tag(g, R) { R('#e8352b', 10, 74, 46, 50); R('#ffc533', 74, 88, 46, 36); R('#fff', 6, 66, 54, 12); R('#fff', 70, 80, 54, 12); R('#fff3b0', 24, 88, 18, 20); R('#fff3b0', 88, 100, 18, 16); g.strokeStyle = '#8ff6ff'; g.lineWidth = 9; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(14, 48); g.quadraticCurveTo(64, -14, 104, 62); g.stroke(); g.setLineDash([]); },
  is(g) { g.strokeStyle = '#fff'; g.lineWidth = 11; for (let i = 0; i < 6; i++) { g.save(); g.translate(64, 64); g.rotate(i * PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -52); g.moveTo(-15, -44); g.lineTo(0, -28); g.lineTo(15, -44); g.stroke(); g.restore(); } },
  skov(g, R) { for (const [x, y, k] of [[38, 22, 1], [88, 38, .85]]) { R('#6b4020', x - 6, y + 76 * k, 12, 22); g.fillStyle = '#1f9a55'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x, y + i * 20 * k); g.lineTo(x - (20 + i * 7) * k, y + (36 + i * 22) * k); g.lineTo(x + (20 + i * 7) * k, y + (36 + i * 22) * k); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10, y + 18); g.lineTo(x + 10, y + 18); g.fill(); } },
  marked(g, R) { R('#8a5229', 16, 62, 8, 60); R('#8a5229', 104, 62, 8, 60); R('#dda263', 12, 88, 104, 34); for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#fff' : '#e8352b'; g.fillRect(9 + i * 22, 22, 22, 32); g.beginPath(); g.arc(20 + i * 22, 54, 11, 0, PI); g.fill(); } g.fillStyle = '#ffc533'; for (const x of [36, 64, 92]) { g.beginPath(); g.arc(x, 82, 10, 0, 7); g.fill(); } },
  bolger(g) { g.lineCap = 'round'; for (const [y, c] of [[92, '#8ff6ff'], [66, '#fff']]) { g.strokeStyle = c; g.lineWidth = 17; g.beginPath(); g.moveTo(8, y); g.bezierCurveTo(28, y - 62, 42, y - 62, 62, y); g.bezierCurveTo(78, y + 34, 90, y - 52, 120, y - 44); g.stroke(); } },
  lys(g) { g.lineJoin = g.lineCap = 'round'; for (const [y, c] of [[108, '#8ff6ff'], [76, '#ffe36b'], [44, '#fff']]) { g.strokeStyle = c; g.lineWidth = 17; g.beginPath(); g.moveTo(26, y); g.lineTo(64, y - 32); g.lineTo(102, y); g.stroke(); } },
};
IKON.kfart = IKON.lys; IKON.khop = IKON.tag && ((g, R) => { g.fillStyle = '#ffc533'; g.beginPath(); g.moveTo(10, 116); g.lineTo(78, 116); g.lineTo(78, 78); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 11; g.lineCap = 'round'; g.setLineDash([14, 18]); g.beginPath(); g.moveTo(66, 60); g.quadraticCurveTo(96, 0, 116, 70); g.stroke(); g.setLineDash([]); });
IKON.kgave = (g, R) => { R('#fff', 22, 54, 84, 62); R('#fff', 14, 38, 100, 24); R('#e8352b', 55, 38, 18, 78); g.strokeStyle = '#ffe36b'; g.lineWidth = 10; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(64 + m * 17, 26, 16, 11, m * .5, 0, 7); g.stroke(); } };
IKON.kblad = (g) => { for (const [x, y, c, a] of [[42, 76, '#ffb52e', -.5], [86, 70, '#e8432c', .5], [64, 42, '#ff8a34', 0]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(30, 0, 0, 34); g.quadraticCurveTo(-30, 0, 0, -36); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -20); g.lineTo(0, 44); g.stroke(); g.restore(); } };
const ikonTex = () => canvasTex(CELL * NC, CELL, (g) => ORDER.forEach((k, i) => { g.save(); g.beginPath(); g.rect(i * CELL, 0, CELL, CELL); g.clip(); g.translate(i * CELL, 0); IKON[k](g, (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }); g.restore(); }));

/** Platforme i lokale koordinater (z = -(s - s0)), delt i 2 m stykker så de kan bøjes */
function platformGeo(p, k, track) {
  const g = [], L = p.s1 - p.s0, W = p.x1 - p.x0, cx = (p.x0 + p.x1) / 2, r = p.rampIn || 0, n = Math.ceil(L / 2), dz = L / n, yAt = (z) => track.platformY(p, clamp(p.s0 - z, p.s0 - r, p.s1), cx) ?? 0;
  const mid = (i) => -(i + .5) * dz, rn = r ? Math.ceil(r / 1.2) : 0, rz = rn ? r / rn : 0;
  const ramp = (fn) => { for (let i = 0; i < rn; i++) { const z0 = r - i * rz, z1 = z0 - rz, y0 = yAt(z0), y1 = yAt(z1); fn((z0 + z1) / 2, (y0 + y1) / 2, Math.atan2(y1 - y0, rz), Math.hypot(rz, y1 - y0) + .05, i); } };
  if (p.kind === 'tag') {
    const [wall, trim] = HOUSE[k % HOUSE.length], wh = p.y - .35;
    for (let i = 0; i < n; i++) { const z = mid(i);
      g.push(box(W - .3, wh, dz + .01, wall, { p: [cx, wh / 2, z], glow: .14 }), box(W + .3, .38, dz + .01, C.snow, { p: [cx, p.y - .19, z] }));
      for (const x of [p.x0 - .12, p.x1 + .12]) g.push(cyl(.21, .21, dz + .02, i % 2 ? C.red : C.white, { glow: .22, p: [x, p.y - .12, z], r: [PI / 2, 0, 0], seg: 8 }));
      const xs = Math.abs(p.x0) < Math.abs(p.x1) ? p.x0 : p.x1, o = xs === p.x0 ? -1 : 1, xf = xs - o * .15; // siden ind mod vejen: vinduer, døre, lyskæde
      if (i % 2 === 0) g.push(rbox(.14, 1.15, 1.1, trim, { p: [xf, wh * .52, z], rad: .05 }), rbox(.18, .9, .84, C.glass, { p: [xf, wh * .52, z], rad: .04, glow: .85 }), box(.22, .9, .08, trim, { p: [xf, wh * .52, z] }), rbox(.3, .14, 1.2, C.snow, { p: [xf + o * .1, wh * .52 - .6, z], rad: .06 }));
      else g.push(box(.16, wh, .12, trim, { p: [xf, wh / 2, z] }));
      g.push(ball(.11, [C.yellow, C.red, C.cyan, C.pink][i % 4], { p: [xs + o * .22, p.y - .5, z], glow: 1, seg: 7, rows: 5 }));
    }
    if (rn) ramp((z, y, a, l, i) => { g.push(box(W, .3, l, C.snow, { p: [cx, y - .15, z], r: [a, 0, 0] }), box(W - .2, Math.max(.02, y - .16 - rz * Math.tan(a) / 2), rz + .01, wall, { p: [cx, Math.max(.02, y - .16 - rz * Math.tan(a) / 2) / 2, z], glow: .14 })); for (const x of [p.x0 + .1, p.x1 - .1]) g.push(rbox(.24, .28, l + .05, i % 2 ? C.white : C.blue, { p: [x, y + .1, z], r: [a, 0, 0], rad: .07, glow: .25 })); });
    // skorsten i yderkanten
    const xc = Math.abs(p.x0) > Math.abs(p.x1) ? p.x0 + .45 : p.x1 - .45; for (const f of [.3, .72]) g.push(rbox(.8, 1.3, .8, '#b5452f', { p: [xc, p.y + .6, -L * f], rad: .06 }), rbox(1, .24, 1, C.snow, { p: [xc, p.y + 1.3, -L * f], rad: .1 }));
  } else if (p.kind === 'bro') {
    for (let i = 0; i < n * 2; i++) { const z = -(i + .5) * dz / 2; g.push(box(W, .16, dz / 2 - .1, i % 2 ? C.wood : C.woodLight, { p: [cx, p.y - .08, z] })); }
    for (let i = 0; i < n; i++) { const z = mid(i); for (const x of [p.x0 + .05, p.x1 - .05]) { g.push(box(.2, .3, dz + .01, C.woodDark, { p: [x, p.y - .28, z] }), cyl(.055, .055, dz + .01, i % 2 ? C.white : C.red, { p: [x, p.y + .62, z], r: [PI / 2, 0, 0], seg: 6, glow: .2 }), rbox(.16, .8, .16, C.woodDark, { p: [x, p.y + .32, z], rad: .04 }));
      if (i % 3 === 1) g.push(ball(.15, C.yellow, { p: [x, p.y + .85, z], glow: 1, seg: 8, rows: 6 }), cyl(.12, .16, p.y, C.woodDark, { p: [x, p.y / 2 - .2, z], seg: 7 })); } }
    if (rn) ramp((z, y, a, l, i) => { g.push(box(W, .18, l - .06, i % 2 ? C.wood : C.woodLight, { p: [cx, y - .09, z], r: [a, 0, 0] })); for (const x of [p.x0 + .1, p.x1 - .1]) g.push(rbox(.24, .28, l + .05, i % 2 ? C.white : C.blue, { p: [x, y + .1, z], r: [a, 0, 0], rad: .07, glow: .25 })); if (i > 2 && i % 3 === 0) for (const x of [p.x0 + .3, p.x1 - .3]) g.push(cyl(.12, .14, y - .35, C.woodDark, { p: [x, y / 2 - .17, z], seg: 7 })); });
  } else { // disken i bageriet: glasmontre med kager
    for (let i = 0; i < n; i++) { const z = mid(i); g.push(box(W - .2, p.y - .12, dz + .01, i % 2 ? '#e7779a' : '#fff3dc', { p: [cx, (p.y - .12) / 2, z] }), rbox(W + .2, .16, dz + .04, C.woodLight, { p: [cx, p.y - .08, z], rad: .05 }));
      for (const x of [p.x0, p.x1]) g.push(rbox(.1, .5, dz * .8, C.glass, { p: [x, p.y * .55, z], rad: .04, glow: .8 }), ball(.2, i % 2 ? '#c9762f' : C.pink, { p: [x, p.y * .5, z], s: [.8, .7, 1.2], seg: 8, rows: 6, glow: .2 })); }
    if (rn) ramp((z, y, a, l) => g.push(box(W, .14, l, C.woodLight, { p: [cx, y - .07, z], r: [a, 0, 0] }), box(W - .2, Math.max(.02, y - .1 - rz * Math.tan(a) / 2), rz, '#fff3dc', { p: [cx, Math.max(.02, y - .1 - rz * Math.tan(a) / 2) / 2, z] })));
  }
  if (!rn && p.solid) for (let i = 0; i < 6; i++) g.push(box(W / 6, .4, .1, i % 2 ? C.white : C.red, { p: [p.x0 + (i + .5) * W / 6, p.y - .6, .06], glow: .4 })); // væg forfra: tydelig advarsel
  return bend(track, merge(g), p.s0);
}

export function createEntities(scene, track, entities, theme = 'by', quality = 'high') {
  sne.med = aar.vinter; const AM = { ...FAELLES, ...AARMODEL[aar.nu] };
  const AHEAD = quality === 'low' ? 125 : 165;
  const root = new THREE.Group(); scene.add(root); const dispose = [], keep = (o) => { dispose.push(o); return o; };
  const toy = keep(toyMaterial(theme === 'tivoli' || theme === 'skov' ? 1 : 0)), list = entities.slice().sort((a, b) => a.s - b.s), N = list.length, byId = new Map();
  // --- platforme (bøjet, ét træk pr. stk.) ---
  track.platforms.forEach((p, i) => { const m = new THREE.Mesh(keep(platformGeo(p, i, track)), toy); m.matrixAutoUpdate = false; root.add(m); });
  // --- vejvisere i gaflerne ---
  if (track.forks?.length) { const P = [], U = [], I = [], w = new THREE.Vector3(), sg = keep(vejviser());
    for (const f of track.forks) { const m = new THREE.Mesh(sg, toy); track.place(m, f.s0 + 15, 0, 0, false); m.updateMatrix(); m.updateMatrixWorld(); m.matrixAutoUpdate = false; root.add(m);
      for (const [side, r, y] of [[-1, f.left, 5.05], [1, f.right, 4.45]]) { const k = Math.max(0, ORDER.indexOf(r.stil)), b = P.length / 3; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { w.set(side * 2.35 + a * 1.02, y + c * 1.02, .47).applyMatrix4(m.matrixWorld); P.push(w.x, w.y, w.z); U.push((k + .5 + a * .5) / NC, .5 + c * .5); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); } }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = new THREE.Mesh(g, keep(new THREE.MeshBasicMaterial({ map: keep(ikonTex()), transparent: true, depthWrite: false }))); m.matrixAutoUpdate = false; root.add(m); }
  // --- fartpile: ét samlet net med rullende tekstur ---
  const cv = keep(chevronTex()), pos = [], uv = [], idx = [];
  for (const e of list) if (e.type === 'fartpil') strip(track, e.s - 2.5, e.s + 2.5, e.x - 1.7, e.x + 1.7, () => e.y + .07, 1.7, pos, uv, idx);
    else if (e.type === 'rampe') strip(track, e.s - 2.4, e.s + 2.5, e.x - 1.5, e.x + 1.5, (s) => { const t = (s - e.s + 2.5) / 5; return e.y + .11 + 1.34 * t * t * (1.6 - .6 * t); }, 1.7, pos, uv, idx);
  for (const p of track.platforms) if (p.rampIn) { const c = (p.x0 + p.x1) / 2, w = Math.min(1.5, (p.x1 - p.x0) / 2 - .4); strip(track, p.s0 - p.rampIn + .3, p.s0, c - w, c + w, (s) => (track.platformY(p, Math.min(s, p.s0), c) || 0) + .08, 1.9, pos, uv, idx); }
  if (pos.length) { const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const m = new THREE.Mesh(g, keep(new THREE.MeshBasicMaterial({ map: cv, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))); m.frustumCulled = false; m.matrixAutoUpdate = false; root.add(m); }
  // --- instanser ---
  const types = {}, inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(keep(geo), mat, Math.max(1, n)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; root.add(m); dispose.push(m); return m; };
  const count = {}; for (const e of list) count[e.type] = (count[e.type] || 0) + 1;
  for (const t in count) { const f = AM[t] || MODELS[t]; if (f) types[t] = inst(f(), toy, count[t]); }
  const flat = () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
  if (count.is) types.is = inst(flat(), keep(new THREE.MeshBasicMaterial({ map: keep(iceTex()), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), count.is);
  const rad = keep(radial());
  const shadow = inst(flat(), keep(new THREE.MeshBasicMaterial({ map: rad, color: '#1d3a78', transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), N);
  const halo = inst(new THREE.PlaneGeometry(1, 1), keep(new THREE.MeshBasicMaterial({ map: rad, transparent: true, opacity: theme === 'tivoli' || theme === 'skov' ? .55 : .24, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), N);
  // --- pr. ting: fast grundstilling ---
  const o = new THREE.Object3D(), rec = list.map((e) => { const r = { e, mesh: types[e.type] || null, base: new THREE.Vector3(), q: new THREE.Quaternion(), rx: Math.cos(track.heading(e.s)), rz: Math.sin(track.heading(e.s)), gone: 0, mode: 0, ph: (e.id * 1.7) % 6.28, op: track.loop(e.s) ? track.normal(e.s) : null };
    track.place(o, e.s, 0, e.y, true); r.base.copy(o.position); if (track.skaal) { r.base.y -= track.rejs(e.s, 0); if (!e.motion) { o.rotation.z = track.krumning(e.s, e.x); } } r.q.copy(o.quaternion); byId.set(e.id, r); return r; });
  const q2 = new THREE.Quaternion(), qa = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), m4 = new THREE.Matrix4(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const skaal = (r, x) => { if (!track.skaal) return; v.y += track.rejs(r.e.s, x); };
  const put = (mesh, p, q, s) => { if (mesh.count < mesh.instanceMatrix.count) mesh.setMatrixAt(mesh.count++, m4.compose(p, q, s)); };
  const all = [...Object.values(types), shadow, halo], colors = { gave: new THREE.Color('#ff8fc0'), kage: new THREE.Color('#ffb347'), fartpil: new THREE.Color('#35d6ff') };
  for (let i = 0; i < N; i++) halo.setColorAt(i, colors.kage);
  let clock = 0; const stamp = new Int32Array(N); let frame = 0;
  const lower = (s) => { let a = 0, b = N; while (a < b) { const m = (a + b) >> 1; if (list[m].s < s) a = m + 1; else b = m; } return a; };

  function draw(r, t) {
    const e = r.e, ob = OB[e.type]; let k = 1, lift = 0;
    if (r.mode) { const a = clock - r.gone, back = e.type === 'bladbunke' ? 14 : r.mode === 2 ? 8 : 5; if (a < .28) { const p = a / .28; k = r.mode === 2 ? (1 - p) * (1 + p) : 1 + p * .8 - p * p * 1.8; lift = r.mode === 2 ? 0 : p * 1.4; } else if (a < back) return; else if (a < back + .35) { const p = (a - back) / .35; k = p * (1 + .5 * Math.sin(p * PI)); } else r.mode = 0; }
    if (k <= .01) return;
    const x = entityX(e, t), hw = track.halfWidth(e.s); if (e.motion?.kind === 'cross') k *= clamp((hw + 2.2 - Math.abs(x)) / 1.6, 0, 1); if (k <= .01) return;
    v.copy(r.base); v.x += r.rx * x; v.z += r.rz * x; skaal(r, x); sc.setScalar(k); const wide = e.type === 'snor' ? hw / 9.6 : (e.w || ob.w) / ob.w;
    if (e.type !== 'fartpil' && e.type !== 'is' && e.type !== 'snor' && e.type !== 'rampe') { const g = v.y; v.y += .05; const w = e.type === 'port' || e.type === 'kage' ? 1 : 1.35; sc.set(ob.w * wide * w * k, 1, ob.d * w * k); put(shadow, v, r.q, sc); v.y = g; sc.setScalar(k); }
    if (e.type === 'fartpil') { v.y += .5; sc.set(6, 3.4, 1); halo.setColorAt(halo.count, colors.fartpil); put(halo, v, r.q, sc); return; }
    if (e.type === 'is') { v.y += .05; sc.set(ob.w * wide * 1.06, 1, ob.d * 1.06); put(r.mesh, v, r.q, sc); return; }
    if (e.type === 'gave') { v.y += 1.12 + Math.sin(t * 2.4 + r.ph) * .16 + lift; q2.setFromAxisAngle(Y, t * 1.6 + r.ph); if (r.op) { v.y -= 1.12; v.addScaledVector(r.op, 1.12); } put(r.mesh, v, q2, sc); sc.set(3.3 * k, 3.3 * k, 1); halo.setColorAt(halo.count, colors.gave); put(halo, v, r.q, sc); return; }
    if (e.type === 'kage') { v.y += .8 + Math.sin(t * 3 - e.s * .5) * .07 + lift; q2.setFromAxisAngle(Y, t * 2.6 - e.s * .25); if (r.op) { v.y -= .8; v.addScaledVector(r.op, .8); } put(r.mesh, v, q2, sc); sc.set(1.7 * k, 1.7 * k, 1); halo.setColorAt(halo.count, colors.kage); put(halo, v, r.q, sc); return; }
    q2.copy(r.q); sc.x *= wide;
    if (e.type === 'kaempebold') { v.y += 1.75 * k; q2.multiply(qa.setFromAxisAngle(Z, -x / 1.75)); }
    else if (e.type === 'gaes') { if (e.motion && e.motion.to < e.motion.from) q2.multiply(qa.setFromAxisAngle(Y, PI)); q2.multiply(qa.setFromAxisAngle(X, Math.sin(t * 9) * .09)); v.y += Math.abs(Math.sin(t * 9)) * .06; }
    else if (e.type === 'plov') { const d = entityX(e, t + .1) - x; q2.multiply(qa.setFromAxisAngle(Y, clamp(d * 1.1, -.5, .5))); v.y += Math.abs(Math.sin(t * 16)) * .035; }
    else if (e.type === 'snemand') q2.multiply(qa.setFromAxisAngle(Z, Math.sin(t * 2 + r.ph) * .05));
    else if (e.type === 'tonde' || e.type === 'kasser') q2.multiply(qa.setFromAxisAngle(Y, r.ph * .1));
    else if (e.type === 'hvirvel') { q2.multiply(qa.setFromAxisAngle(Y, -t * 5)); }
    else if (e.type === 'bladbunke') sc.y *= 1 + Math.sin(t * 2 + r.ph) * .03;
    else if (e.type === 'trampolin') sc.y *= 1 + Math.sin(t * 5) * .06;
    put(r.mesh, v, q2, sc);
  }
  return {
    update(t, dt, focus) {
      clock += dt; frame++; uTime.value = t % 1000; cv.offset.y = -(t * 1.5) % 1;
      for (const m of all) m.count = 0;
      for (let f = 0; f < focus.length; f++) for (let i = lower(focus[f] - BEHIND); i < N && list[i].s < focus[f] + AHEAD; i++) if (stamp[i] !== frame) { stamp[i] = frame; draw(rec[i], t); }
      for (const m of all) { m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = true; } }
      if (halo.count) halo.instanceColor.needsUpdate = true;
    },
    hit(id, kind) { const r = byId.get(id); if (!r) return; if (r.mode && clock - r.gone < 1) return; r.mode = OB[r.e.type].effect === 'smash' || OB[r.e.type].effect === 'crash' ? 2 : 1; r.gone = clock; },
    dispose() { scene.remove(root); for (const d of dispose) d.dispose(); },
  };
}

export function createItemViews(scene, track) {
  sne.med = true; const K = KAST[aar.nu], gL = K ? K.stor() : null, gB1 = K?.is?.() || null;
  const root = new THREE.Group(); scene.add(root); const toy = toyMaterial(0), gB = K ? K.lille() : snowball(), gR = groed(K?.klat), gY = byttegave(), gG = goose(), gW = wing(), gI = new THREE.PlaneGeometry(3.4, 3.4).rotateX(-PI / 2), tI = iceTex(), mI = new THREE.MeshBasicMaterial({ map: tI, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), live = new Map(), pool = { snebold: [], is: [], gaas: [], groed: [], bytte: [], kugle: [], klat: [] }; let n = 0;
  const make = (kind) => { const g = new THREE.Group(); g.rotation.order = 'YXZ';
    if (kind === 'gaas') { const b = new THREE.Group(); b.add(new THREE.Mesh(gG, toy)); const w1 = new THREE.Mesh(gW, toy), w2 = new THREE.Mesh(gW, toy); w1.position.set(.3, .15, 0); w2.position.set(-.3, .15, 0); w2.rotation.y = PI; b.add(w1, w2); b.scale.setScalar(1.9); g.add(b); g.userData = { b, w1, w2 }; }
    else g.add(new THREE.Mesh(kind === 'is' ? gB1 || gI : kind === 'kugle' && gL ? gL : kind === 'groed' || kind === 'klat' ? gR : kind === 'bytte' ? gY : gB, kind === 'is' && !gB1 ? mI : toy)); return g; };
  return {
    sync(items, t, dt, fx) { n++;
      for (const it of items) { if (!pool[it.kind]) continue; let L = live.get(it.id); if (!L) { const g = pool[it.kind].pop() || make(it.kind); root.add(g); L = { g, kind: it.kind, n, t0: t }; live.set(it.id, L); } L.n = n;
        const g = L.g, y = it.y || 0; track.place(g, it.s, it.x, it.kind === 'is' ? y + .08 : y + (it.kind === 'snebold' || it.kind === 'groed' ? .7 : it.kind === 'kugle' ? it.R || 1 : it.kind === 'bytte' ? .5 : 0), true);
        const age = t - L.t0, k = age < .3 ? 1.35 * Math.sin(clamp(age / .3, .1, 1) * 1.9) : 1 + Math.sin(t * 5) * .03;
        if (it.kind === 'snebold') { g.children[0].rotation.x = (it.v < 0 ? 1 : -1) * t * 14; g.scale.setScalar(1.75); g.position.y += Math.sin(clamp(age / .55, 0, 1) * PI) * 1.1; }  else if (it.kind === 'is') g.scale.set(k, 1, k);
        else if (it.kind === 'snebold' && it.b) { g.scale.setScalar(2); g.position.y += Math.sin(clamp(age / 1.4, 0, 1) * PI) * 5; }
        else if (it.kind === 'groed') { g.children[0].rotation.x = -t * 7; g.scale.setScalar(1.5); g.position.y += Math.sin(clamp(age / .6, 0, 1) * PI) * 1.8; }
        else if (it.kind === 'bytte') { g.children[0].rotation.y = t * 9; g.scale.setScalar(1.15); g.position.y += 1 + Math.sin(t * 8) * .25; }
        else if (it.kind === 'kugle') { const R = it.R || 1; g.scale.setScalar(R / .42); g.children[0].rotation.x -= it.v * dt / R; }
        else if (it.kind === 'gaas') { const f = Math.sin(t * 15), u = g.userData; u.w1.rotation.z = f * .75; u.w2.rotation.z = -f * .75; u.b.position.y = -f * .12; u.b.rotation.z = Math.sin(t * 3) * .12; }  if (fx && it.kind !== 'is') it.kind !== 'kugle' && fx.burst(it.kind === 'gaas' || it.kind === 'bytte' ? 'fjer' : it.kind === 'groed' ? 'dryp' : 'hale', g.position); }
      for (const [id, L] of live) if (L.n !== n) { root.remove(L.g); pool[L.kind].push(L.g); live.delete(id); } },
    /** Risengrød på dem, der er ramt: en klat på slæden, som bliver mindre, efterhånden som den rystes af */
    klatter(racers, views, t) { for (const r of racers) { const v = views.get(r.id); if (!v) continue; const k = clamp(r.groedT / .5, 0, 1); if (!v.klat && k <= 0) continue; const m = v.klat ||= (() => { const q = new THREE.Mesh(gR, toy); v.v.group.add(q); return q; })(); m.visible = k > 0; if (k > 0) { m.position.set(Math.sin(t * 11) * .05, .55, -.95); m.scale.set(1.5 * k, (1.15 + Math.sin(t * 9) * .12) * k, 1.3 * k); } } },
    dispose() { scene.remove(root); gL?.dispose(); gB1?.dispose(); for (const d of [toy, gB, gR, gY, gG, gW, gI, tI, mI]) d.dispose(); live.clear(); },
  };
}
