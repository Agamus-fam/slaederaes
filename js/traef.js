// Tegneseriemærker: hvem blev ramt, af hvad, og hvem rammer min snebold? Små og korte, så løbet er i fokus (brugeren 2026-12-22: behold dem, men mindre).
import * as THREE from 'three';
import { icon } from './icons.js';
import { clamp } from './defs.js';

const ORD = { fryse: ['BONK!', '#2f9bff'], glid: ['HOV!', '#19b8c8'], gaasland: ['RAP!', '#ff8a1f'], groed: ['KLASK!', '#e09a24'], skub: ['SKUB!', '#ff8a1f'], grebet: ['GREBET!', '#2fbf5b'], drys: ['PLASK!', '#2f9bff'], byttet: ['BYT!', '#9b4dff'], kuglet: ['BUM!', '#2f9bff'], skjoldvaek: ['PUF!', '#2fbf5b'], blok: ['PUF!', '#8fa6c8'], bump: ['BUM!', '#ff4b3e'] };
const DISP = '"Lilita One", ui-rounded, system-ui, sans-serif', MORK = '#152451';

function laerred(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
function brag(g, cx, cy, r, farve) { // takket stjerne som i en tegneserie
  const star = (k) => { g.beginPath(); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, q = r * k * (i % 2 ? 0.74 : 0.92 + 0.08 * Math.sin(i * 2.3)); g.lineTo(cx + Math.cos(a) * q * 1.25, cy + Math.sin(a) * q); } g.closePath(); };
  star(1); g.fillStyle = MORK; g.fill(); star(0.92); g.fillStyle = '#fff'; g.fill(); star(0.78); g.fillStyle = farve; g.fill();
}
const ikon = (k, done) => { const im = new Image(); im.onload = () => done(im); im.src = 'data:image/svg+xml,' + encodeURIComponent(icon(k).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" ')); };

export function createTraef(scene, antal) {
  const tex = new Map(), pops = [], sigter = [], tmp = new THREE.Vector3(); let n = 0;
  const ord = (k) => { let t = tex.get(k); if (!t) { const [s, c] = ORD[k] || ORD.blok; tex.set(k, t = laerred(320, 256, (g) => { brag(g, 160, 128, 124, c); g.font = `400 78px ${DISP}`; g.translate(160, 132); g.rotate(-0.09); g.lineWidth = 18; g.strokeStyle = MORK; g.strokeText(s, 0, 0, 230); g.fillStyle = '#fff'; g.fillText(s, 0, 0, 230); })); } return t; };
  const sigte = (k) => { let t = tex.get('s' + k); if (!t) { // rund boble med spids ned mod den, der bliver ramt
    const c = document.createElement('canvas'); c.width = 192; c.height = 232; const g = c.getContext('2d'); const bund = () => { g.fillStyle = MORK; g.beginPath(); g.moveTo(60, 170); g.lineTo(96, 230); g.lineTo(132, 170); g.fill(); g.beginPath(); g.arc(96, 94, 92, 0, 7); g.fill(); g.fillStyle = '#ff4b3e'; g.beginPath(); g.moveTo(72, 170); g.lineTo(96, 212); g.lineTo(120, 170); g.fill(); g.beginPath(); g.arc(96, 94, 82, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(96, 94, 66, 0, 7); g.fill(); };
    bund(); tex.set('s' + k, t = new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; ikon(k, (im) => { g.drawImage(im, 44, 42, 104, 104); t.needsUpdate = true; }); } return t; };
  const sprite = (order) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); s.renderOrder = order; s.visible = false; scene.add(s); return s; };
  for (let i = 0; i < 6; i++) pops.push({ s: sprite(40), t: 9, at: null }); for (let i = 0; i < antal; i++) sigter.push({ s: sprite(30), on: null, t: 0 });
  for (const k in ORD) ord(k); sigte('snebold'); sigte('gaas'); sigte('groed'); sigte('bytte');
  return {
    /** Et mærke, der følger med gruppen, der blev ramt */
    vis(kind, group) { const p = pops[n++ % pops.length]; p.s.material.map = ord(kind); p.s.material.needsUpdate = true; p.t = 0; p.at = group; },
    /** Boblen over den, min gave rammer. group = null skjuler den */
    sigt(i, kind, group) { const q = sigter[i]; if (!group) { q.on = null; return; } if (q.k !== kind) { q.k = kind; q.s.material.map = sigte(kind); q.s.material.needsUpdate = true; } if (q.on !== group) { q.on = group; q.t = 0; } },
    update(dt) { for (const p of pops) p.t += dt; for (const q of sigter) q.t += dt; },
    /** Kaldes lige før hvert udsnit tegnes: størrelsen på skærmen er næsten den samme på alle afstande */
    kamera(i, cam) {
      const h = Math.tan(cam.fov * Math.PI / 360) * 2, smal = clamp(cam.aspect / 0.75, 0.6, 1);
      for (const p of pops) { const u = p.t / 0.8; p.s.visible = u < 1 && !!p.at; if (!p.s.visible) continue; tmp.copy(p.at.position); const d = Math.max(4, tmp.distanceTo(cam.position)), pop = u < 0.16 ? u / 0.16 * 1.25 : 1 + 0.25 * Math.max(0, 1 - (u - 0.16) * 8), z = Math.min(d * h * (0.07 + 0.035 * clamp((d - 9) / 16, 0, 1)) * smal, 6) * pop; tmp.y += 1.9 + z * 0.3 + u * 0.7; p.s.position.copy(tmp); p.s.scale.set(z * 1.25, z, 1); p.s.material.opacity = clamp((1 - u) * 5, 0, 1); }
      sigter.forEach((q, k) => { q.s.visible = k === i && !!q.on; if (!q.s.visible) return; tmp.copy(q.on.position); const d = Math.max(4, tmp.distanceTo(cam.position)), z = Math.min(d * h * 0.072 * smal, 4) * Math.min(1, 0.4 + q.t * 3); tmp.y += 2.6 + z * 0.55; q.s.position.copy(tmp); q.s.scale.set(z * 0.83, z, 1); });
    },
    dispose() { for (const q of [...pops, ...sigter]) { scene.remove(q.s); q.s.material.dispose(); } for (const t of tex.values()) t.dispose(); },
  };
}
