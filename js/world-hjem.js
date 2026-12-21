// Hjemme: familiens hus, have, låge, bål og de små personlige ting langs vejen. Lokalt: forside mod +Z, y=0 er sneen.
import * as THREE from 'three';
import { mul } from './world-kit.js';
import * as P from './world-props.js';
const { SNOW, WOOD, GOLD, BULBS } = P;
const pick = (r, a) => a[Math.floor(r() * a.length)], HVID = '#fff6ea';

/** Lille gammeldags lygte på en stolpe. Fylder kun .5 m til hver side */
export function lygte(k, x, y, z, glow = 1, h = 2.7) {
  k.cyl(x, y - .5, z, .07, .12, h + .5, '#2c3558', 6); k.cyl(x, y + h, z, .3, .2, .62, '#ffe6a0', 6, { lit: 1, top: '#ffc45a' }); k.cone(x, y + h + .6, z, .42, .34, '#2c3558', 6); k.sph(x, y + h + .86, z, .24, SNOW, { sy: .5 }, 6);
  k.halo(x, y + h + .3, z, 2.3, '#ffb04a', .6 * glow); k.flat(x, y + .1, z, 4.2, 4.2, '#ff9d3c', .5 * glow);
}
export function lanterne(k, x, y, z, s = 1) { k.cyl(x, y, z, .17 * s, .17 * s, .34 * s, '#ffe08a', 6, { lit: 1 }); k.cone(x, y + .34 * s, z, .22 * s, .16 * s, '#3a3158', 6); k.halo(x, y + .2 * s, z, 1.3 * s, '#ffb04a', .7, .25); k.flat(x, y - .02, z, 1.7 * s, 1.7 * s, '#ff9d3c', .4); }
export function kat(k, x, y, z, ry, c = '#3b3550') { k.at(x, y, z, ry, () => { k.sph(0, .28, 0, .26, c, { sz: 1.35, sy: 1.1 }, 8); k.sph(0, .62, .26, .21, c, {}, 8); for (const s of [-1, 1]) { k.cone(s * .12, .74, .25, .08, .2, c, 4); k.sph(s * .08, .65, .45, .04, '#ffe27a', { lit: 1 }, 4); } k.beam([0, .2, -.3], [.12, .75, -.55], .06, c); k.beam([.12, .75, -.55], [-.05, 1, -.5], .055, c); }); }
export function hund(k, x, y, z, ry, c = '#c98a4a') { k.at(x, y, z, ry, () => { k.sph(0, .42, 0, .32, c, { sz: 1.5 }, 8); k.sph(0, .82, .48, .27, c, {}, 8); k.sph(0, .75, .74, .15, HVID, {}, 6); k.sph(0, .8, .88, .06, '#2a2040', {}, 4); for (const s of [-1, 1]) { k.sph(s * .24, .82, .42, .12, '#7a4a2a', { sy: 1.7 }, 6); k.sph(s * .11, .9, .7, .04, '#2a2040', {}, 4); for (const q of [-.3, .3]) k.beam([s * .16, .3, q], [s * .16, 0, q], .08, c); } k.torus(0, .66, .36, .24, .06, '#e5383b', { rx: 1 }, 8); k.beam([0, .55, -.45], [0, .95, -.68], .06, c); }); }
export function baenk(k, x, z, ry) { k.at(x, 0, z, ry, () => { k.box(0, .45, 0, 2.2, .12, .6, WOOD); k.box(0, .75, -.3, 2.2, .5, .1, WOOD); for (const s of [-1, 1]) k.box(s * .9, 0, 0, .14, .5, .5, '#3a3158'); k.soft(0, .54, .02, 2.1, .26, .58, SNOW); k.soft(0, 1.2, -.3, 2.25, .16, .22, SNOW); }); }
export function krus(k, x, y, z, c) { k.cyl(x, y, z, .16, .14, .3, c, 8); k.cyl(x, y + .27, z, .13, .13, .04, '#5a3018', 8); k.torus(x + .2, y + .15, z, .09, .03, c, {}, 8); k.smoke(x, y + .35, z, '#fff4e6', 1.6, .2); }
export function stakit(k, x0, x1, z, c = HVID) { const n = Math.max(2, Math.round((x1 - x0) / .62)); k.box((x0 + x1) / 2, .42, z, x1 - x0, .1, .06, c); k.box((x0 + x1) / 2, .86, z, x1 - x0, .1, .06, c); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; k.box(x, 0, z + .05, .2, 1.12, .07, c); } k.soft((x0 + x1) / 2, .92, z, x1 - x0, .12, .18, SNOW); }
function mur(k, x0, x1, z) { const w = x1 - x0; k.box((x0 + x1) / 2, -.5, z, w, 1.45, .55, '#8d86a8', { top: '#b3a9c6' }); k.soft((x0 + x1) / 2, .92, z, w + .15, .3, .75, SNOW); }
function snor(k, w, z) { for (const s of [-1, 1]) k.cyl(s * w / 2, -.3, z, .08, .1, 3, WOOD, 5); k.beam([-w / 2, 2.6, z], [w / 2, 2.6, z], .03, '#4a4060'); const C = ['#e5383b', '#ffd257', '#5ab8ff', '#fff6ea', '#59d98a', '#ff8ad0']; for (let i = 0; i < 6; i++) { const x = -w / 2 + .6 + i * (w - 1.2) / 5, c = C[i]; k.bobv = [i * .8, -.12]; if (i % 3 === 0) k.poly([[x - .3, 2.6, z], [x + .3, 2.6, z], [x + .32, 1.6, z], [x - .32, 1.6, z]], c).poly([[x - .55, 2.55, z], [x - .3, 2.6, z], [x - .3, 2.2, z], [x - .55, 2.1, z]], c).poly([[x + .3, 2.6, z], [x + .55, 2.55, z], [x + .55, 2.1, z], [x + .3, 2.2, z]], c); else k.poly([[x - .13, 2.6, z], [x + .13, 2.6, z], [x + .13, 1.85, z], [x - .13, 1.85, z]], c).poly([[x - .13, 2.05, z], [x + .36, 2.0, z], [x + .36, 1.8, z], [x - .13, 1.8, z]], c); k.bobv = null; } }
/** nabo med lanterne */
export function nabo(k, r, x, z, ry, s = 1) { P.person(k, r, x, .05, z, ry, s); lanterne(k, x + .62 * s, .08, z + .15, .9); }
export const VIGNETTER = 5;
/** En lille have på ca. 6.5 m, vejkanten ligger ved z=0 */
export function have(k, r, i, w = 6.4) { const a = w / 2 - .1; i %= VIGNETTER;
  if (i === 0) { mur(k, -a, a, 0); kat(k, -1.2, 1.2, 0, .4); baenk(k, .9, -2, .15); P.spruce(k, -2, 0, -4, 1.4, r, true); lygte(k, 2.6, 0, -1.4, .8, 2.2); }
  else if (i === 1) { stakit(k, -a, a, 0); k.at(-1.1, 0, -2.6, .3, () => { k.box(0, 0, 0, 1.7, 1.2, 1.7, '#c8413f'); k.prism(0, 1.2, 0, 2, .9, 1.9, '#7a3b36'); for (const s of [-1, 1]) k.soft(s * .5, 1.42, 0, 1.25, .26, 2, SNOW, { rz: -s * .72 }); k.cyl(0, .4, .72, .42, .42, .3, '#2a2040', 10, { rx: 1.57 }); k.box(0, 0, .86, .84, .55, .02, '#2a2040'); }); hund(k, .5, 0, -1.5, .3); P.snowman(k, 2.2, 0, -2.4, .62); }
  else if (i === 2) { stakit(k, -a, a, 0, '#e9b04a'); snor(k, 5, -2.2); P.spruce(k, 2.2, 0, -5, 1.7, r, false); }
  else if (i === 3) { stakit(k, -a, -.9, 0); stakit(k, .9, a, 0); for (const s of [-1, 1]) { k.box(s * .85, -.2, 0, .3, 1.7, .3, HVID); k.soft(s * .85, 1.45, 0, .46, .26, .46, SNOW); } nabo(k, r, 0, -.7, .1); nabo(k, r, -1.5, -1.2, .4, .75); P.spruce(k, 1.9, 0, -3.6, 1.5, r, true); }
  else { k.at(0, 0, -1.5, 0, () => { P.stall(k, r); nabo(k, r, 2.3, .1, -.5, .9); krus(k, -.9, 1.2, .8, '#e5383b'); krus(k, .3, 1.2, .8, '#5ab8ff'); }); } }
/** Skygge af en der går frem og tilbage inde i et oplyst vindue */
export function skygge(k, r, x, y, z) { k.bobv = [r() * 6, -.2]; const c = '#6a3a2c', w = .24; k.poly([[x - w, y - .72, z], [x + w, y - .72, z], [x + w * .7, y + .02, z], [x - w * .7, y + .02, z]], c); const p = []; for (let i = 0; i < 8; i++) p.push([x + Math.cos(i * .785) * .19, y + .2 + Math.sin(i * .785) * .2, z]); k.poly(p, c); if (r() < .5) k.poly([[x - .2, y + .3, z], [x + .2, y + .3, z], [x + .05, y + .66, z]], c); k.bobv = null; }

/** Familiens eget hus. Døren står åben ved x=-1.9 */
export function hus(k, r) {
  const w = 11, d = 8, h = 4.5, rh = 4.2, c = '#cf4034', D = -1.9;
  k.box(0, -4, -d / 2, w + .4, 4.45, d + .4, '#8d86a8'); k.box(0, .4, -d / 2, w, h - .4, d, mul(c, .8), { top: c });
  k.at(0, 0, -d / 2, 0, () => { P.roof(k, w, d, h, rh, '#6b3340', 'x'); for (const s of [-1, 1]) k.poly([[s * w / 2, h, d / 2], [s * w / 2, h, -d / 2], [s * w / 2, h + rh, 0]], c); });
  for (const s of [-1, 1]) k.box(s * w / 2, .4, .02, .35, h - .4, .3, HVID); k.box(0, h - .3, .08, w + .3, .3, .3, HVID);
  // åben dør med lys og en der vinker
  k.tex('aaben', D, 1.85, .1, 1.9, 2.9); k.box(D - 1.35, .45, .75, .12, 2.75, 1.35, '#2b7a68'); k.box(D - 1.28, 1.7, .75, .03, .9, .8, '#ffd170', { lit: 1 }); k.box(D, 3.3, .14, 2.3, .22, .2, HVID); for (const s of [-1, 1]) k.box(D + s * 1.06, .4, .14, .22, 2.95, .2, HVID);
  P.person(k, r, D + .35, .5, .75, .1, 1.12); hund(k, D - .55, .5, 1.05, .25);
  // veranda
  k.box(D, -.3, 1.5, 4.3, .78, 3, '#a8764a'); k.box(D, -.3, 3.25, 2.6, .52, .8, '#a8764a'); for (const s of [-1, 1]) { k.box(D + s * 2, .4, 2.8, .2, 3, .2, HVID); k.box(D + s * 2, 1.25, 1.5, .1, .12, 2.7, HVID); for (let i = 0; i < 5; i++) k.box(D + s * 2, .45, .5 + i * .55, .08, .85, .1, HVID); lanterne(k, D + s * 1.55, .48, 2.7, .9); }
  k.at(D, 3.4, 1.35, 0, () => { k.prism(0, 0, 0, 4.4, 1.25, 3.2, c); P.roof(k, 4.4, 3.2, 0, 1.25, '#6b3340', 'z'); }); k.tex('HJEM', D, 3.78, 3.02, 1.9, .48); k.torus(D, 4.25, 3.05, .2, .07, '#2b8f5a', {}, 10);
  k.flat(D, .1, 5.2, 3, 5.5, '#ffb04a', .75); k.halo(D, 2, 1.6, 4.4, '#ffb04a', .42);
  // vinduer
  const vin = (x, y, n, W, H) => { k.tex('win' + n, x, y, .1, W, H); k.box(x, y - H / 2 - .22, .3, W + .3, .16, .5, HVID); k.soft(x, y - H / 2 - .08, .32, W + .3, .2, .5, SNOW); k.halo(x, y, .5, W * 1.3, '#ffb04a', .25); };
  vin(2.3, 2.15, 5, 2.3, 2.3); vin(4.4, 2.15, 2, 1.2, 1.9); vin(-4.6, 2.15, 1, 1.2, 1.9); skygge(k, r, 1.75, 2.1, .16); k.flat(3, .1, 2.6, 3.6, 2.6, '#ffa53c', .5);
  for (const x of [-2.4, 2.6]) k.at(x, h + .2, -1.9, 0, () => { k.box(0, 0, 0, 2.1, 2, 2.2, c); k.tex('win' + (x < 0 ? 4 : 0), 0, 1, 1.13, 1.3, 1.6); P.roof(k, 2.1, 2.2, 2, 1.15, '#6b3340', 'z'); k.halo(0, 1, 1.3, 1.8, '#ffb04a', .3); });
  k.box(4, h + 1.4, -5, 1.1, 3.6, 1.1, '#8d4334'); k.soft(4, h + 4.9, -5, 1.4, .45, 1.4, SNOW); k.smoke(4, h + 5.4, -5, '#e6e2f8', 11);
  for (let i = 0; i <= 18; i++) { const x = -w / 2 + i * w / 18, y = h - .5 - (i % 3 === 1 || i % 3 === 2 ? .16 : 0), q = BULBS[i % 5]; k.sph(x, y, .42, .11, q, { lit: 1 }, 4); k.halo(x, y, .5, .7, q, .6, .5); }
  baenk(k, 2.6, 1.2, 0); k.at(-5.2, 0, 1, .2, () => { for (let a = 0; a < 3; a++) for (let b = 0; b < 4 - a; b++) k.cyl(-.6 + b * .42 + a * .21, .06 + a * .36, 0, .2, .2, 1, '#a8764a', 7, { rx: 1.57 }); }); k.at(5.4, .1, .5, 0, () => { for (const s of [-.28, .28]) k.beam([s, 0, .55], [s, 1.9, 0], .06, '#e5383b'); for (let i = 0; i < 4; i++) k.box(0, .35 + i * .4, .42 - i * .11, .72, .1, .1, '#d9a05a'); });
}
/** Postkasse og lampe ved lågen */
export function postkasse(k, x, z, ry = 0) { k.at(x, 0, z, ry, () => { k.box(0, -.4, 0, .18, 1.7, .18, WOOD); k.box(0, 1.2, 0, .7, .5, 1, '#e5383b'); k.cyl(0, 1.45, 0, .35, .35, 1, '#e5383b', 10, { rx: 1.57 }); k.soft(0, 1.98, 0, .75, .2, 1.05, SNOW); k.box(0, 1.55, .52, .42, .07, .03, '#5a1a1a'); k.box(.4, 1.6, 0, .06, .5, .1, GOLD); k.box(0, 1.38, .6, .4, .28, .3, '#fff6ea'); }); }
/** Bålsted: sten og brænde. Flammen laves af flamme() så den kan leve */
export function baal(k, r, s = 1) { for (let i = 0; i < 11; i++) { const a = i * .571; k.sph(Math.cos(a) * 1.25 * s, .1, Math.sin(a) * 1.25 * s, .3 * s, '#8d86a8', { sy: .8, top: '#c9c2dc' }, 6); } for (let i = 0; i < 6; i++) { const a = i * 1.047; k.beam([Math.cos(a) * .95 * s, .05, Math.sin(a) * .95 * s], [Math.cos(a) * -.1 * s, 1.05 * s, Math.sin(a) * -.1 * s], .14 * s, WOOD); } k.halo(0, 1.1 * s, 0, 4.6 * s, '#ff9a3c', .4, .22); k.halo(0, .8 * s, 0, 2 * s, '#ffd27a', .5, .3); k.flat(0, .12, 0, 9 * s, 9 * s, '#ff9a48', .6); k.flat(0, .13, 0, 4.5 * s, 4.5 * s, '#ffd080', .6); k.smoke(0, 2.6 * s, 0, '#a9a0cc', 8); for (let i = 0; i < 7; i++) k.smoke((r() - .5) * s, 1.4 * s, (r() - .5) * s, '#ffb04a', 5, .045); }
export function flamme(k) { k.cone(0, .1, 0, .75, 2.1, '#ff7a1f', 7, { lit: 1, top: '#ffb52e' }); k.cone(.32, .1, .22, .42, 1.4, '#ff8a2a', 6, { lit: 1, top: '#ffd257' }); k.cone(-.3, .1, .25, .4, 1.25, '#ff6a1a', 6, { lit: 1, top: '#ffb52e' }); k.cone(0, .1, .3, .42, 1.3, '#ffd257', 7, { lit: 1, top: '#fff3b8' }); }
export function stamme(k, r, x, z, ry) { k.at(x, 0, z, ry, () => { k.cyl(0, .38 - 1.3, 0, .36, .36, 2.6, '#8a5a3c', 9, { rz: 1.57 }); for (const s of [-1, 1]) k.cyl(s * 1.31, .38 - .02, 0, .33, .33, .04, '#e9c08a', 9, { rz: 1.57 }); k.poly([[-.75, .77, -.3], [-.75, .77, .3], [.35, .77, .3], [.35, .77, -.3]], '#d9443c'); krus(k, -.9, .74, .05, '#5ab8ff'); krus(k, .75, .74, .05, '#ffd257'); }); }

/** Skilt med familiens navne. Al tekst kommer udefra. Returnerer {mat, geo} til eget mesh */
export function navneskilt(names) {
  const N = (Array.isArray(names) ? names : []).map((n) => String(n ?? '').trim()).filter(Boolean).slice(0, 6), cv = document.createElement('canvas'); cv.width = 512; cv.height = 352; const g = cv.getContext('2d');
  g.fillStyle = '#a8703c'; g.fillRect(0, 0, 512, 352); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#b57c45' : '#a56b38'; g.fillRect(0, i * 88, 512, 86); g.strokeStyle = 'rgba(90,48,20,.35)'; g.lineWidth = 3; for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(0, i * 88 + 18 + j * 24); g.bezierCurveTo(170, i * 88 + 8 + j * 26, 330, i * 88 + 30 + j * 22, 512, i * 88 + 16 + j * 24); g.stroke(); } }
  g.strokeStyle = '#6b3f20'; g.lineWidth = 14; g.strokeRect(7, 7, 498, 338); g.textAlign = 'center'; g.textBaseline = 'middle'; const F = '"Arial Rounded MT Bold","Nunito","Trebuchet MS","DejaVu Sans",sans-serif';
  const txt = (t, x, y, w, size) => { let f = size; do { g.font = `900 ${f}px ${F}`; f -= 2; } while (f > 12 && g.measureText(t).width > w); g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#5a3018'; g.strokeText(t, x, y); g.fillStyle = '#fff6dc'; g.fillText(t, x, y); };
  if (!N.length) { txt('Her bor vi', 256, 180, 440, 92); } else { txt('Her bor', 256, 60, 300, 56); if (N.length < 4) { const h = 220 / N.length; N.forEach((n, i) => txt(n, 256, 105 + h * (i + .5), 440, Math.min(82, h * .8))); } else N.forEach((n, i) => txt(n, i % 2 ? 376 : 136, 142 + Math.floor(i / 2) * (N.length > 4 ? 72 : 96), 218, 54)); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t });
}
export function skiltRamme(k) { for (const s of [-1, 1]) { k.box(s * 1.85, -.6, -.12, .24, 4.3, .24, WOOD); k.soft(s * 1.85, 3.68, -.12, .42, .24, .42, SNOW); } k.box(0, .95, -.08, 3.9, 2.7, .1, '#6b3f20'); k.soft(0, 3.6, -.05, 4, .34, .5, SNOW); for (const s of [-1, 1]) lanterne(k, s * 2.25, 3.0, 0, 1); k.halo(0, 2.3, .5, 3, '#ffb04a', .22); }
