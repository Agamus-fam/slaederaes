// Familiens snemand: bygges én del ad gangen på tværs af alle løb. Intet laves ved import.
import * as THREE from 'three';
import { Kit, materials } from './world-kit.js';

export const SNEMAND = ['Den store kugle', 'Maven', 'Hovedet', 'Øjne, næse og smil', 'Halstørklædet', 'Arme og vanter', 'Hatten', 'Lyskæden', 'Nissen på hatten', 'Guldstjernen'].map((name) => ({ name }));

// Uden for vinteren er figuren af noget andet: buskmand, sandmand eller halmmand
const STOF = { vinter: ['#ffffff', '#b9cdf2'], foraar: ['#a6e06a', '#5fae44'], sommer: ['#ffe6ac', '#dcae62'], efteraar: ['#ffd878', '#c8902f'] };
let W = '#ffffff', B = '#b9cdf2';
const COAL = '#2a2540', RED = '#e5383b', GOLD = '#ffc93a', WOOD = '#6b4030', LYS = ['#ffd257', '#ff5a4a', '#59d98a', '#5ab8ff', '#ff8ad0'];
const FRONT = (y, r, a, b) => [Math.sin(a) * Math.cos(b) * r, y + Math.sin(b) * r, Math.cos(a) * Math.cos(b) * r]; // punkt på en kugle
const PARTS = [ // hver del: [omdrejningspunkt y, tegn(k)]
  [0, (k) => { k.sph(0, 0, 0, 2.3, B, { sy: .22, top: W }, 14); for (const [x, z, r] of [[-1.7, .9, .5], [1.6, 1, .42], [.4, 1.9, .36]]) k.sph(x, .15, z, r, B, { top: W }, 8);
    k.at(-2.25, 0, 1.5, .3, () => { k.box(0, -.2, 0, .14, 1.5, .14, WOOD); k.box(0, .95, .05, 2.2, .62, .1, WOOD); k.tex(k.bar ? 'HJEM' : 'VORES', 0, 1.26, .12, 2.1, .52); k.soft(0, 1.54, .05, 2.3, .2, .3, W); }); }],
  [1.5, (k) => { k.sph(0, 1.5, 0, 1.55, B, { top: W, sy: .95 }, 18); }],
  [3.4, (k) => { k.sph(0, 3.35, 0, 1.14, B, { top: W, sy: .95 }, 16); for (const b of [.25, -.15, -.5]) k.sph(...FRONT(3.35, 1.13, 0, b), .11, COAL, {}, 6); }],
  [4.8, (k) => { k.sph(0, 4.8, 0, .88, B, { top: W, sy: .97 }, 16); }],
  [4.8, (k) => { k.cone(0, 4.78 - .6, 1.4, .17, 1.2, '#ff8a1f', 9, { rx: 1.62 }); for (const s of [-1, 1]) { k.sph(...FRONT(4.8, .87, s * .36, .27), .13, COAL, { sy: 1.25 }, 8); k.sph(...FRONT(4.86, .97, s * .33, .3), .045, W, {}, 4); k.sph(...FRONT(4.8, .84, s * .72, -.12), .17, '#ffb0b8', { sz: .5 }, 8); } for (let i = -3; i <= 3; i++) k.sph(...FRONT(4.8, .87, i * .15, -.5 + i * i * .025), .065, COAL, {}, 6); }],
  [4.1, (k) => { k.torus(0, 4.12, 0, .84, .22, RED, { rx: 1.57 }, 18); for (let i = 0; i < 8; i++) { const a = i * .785 + .2; k.box(Math.cos(a) * .98, 4.0, Math.sin(a) * .98, .16, .26, .16, W, { ry: -a }); } k.at(.5, 4.05, 1.02, .2, () => { for (let i = 0; i < 5; i++) k.box(0, -.34 - i * .3, .03, .46, .31, .14, i % 2 ? W : RED); for (const x of [-.15, 0, .15]) k.box(x, -1.74, .03, .07, .2, .08, RED); }, 1, .1, -.12); }],
  [3.6, (k) => { k.beam([1, 3.6, 0], [2.15, 4.75, .3], .1, WOOD).beam([-1, 3.5, 0], [-2.2, 3.1, .5], .1, WOOD); k.beam([1.6, 4.2, .15], [1.95, 4.15, .3], .06, WOOD).beam([-1.6, 3.3, .25], [-1.8, 3.65, .3], .06, WOOD); for (const [x, y, z, s] of [[2.25, 4.9, .33, 1], [-2.32, 3.05, .54, -1]]) { k.sph(x, y, z, .33, '#2f9e6b', { sy: 1.15 }, 10); k.sph(x - s * .27, y + .05, z + .1, .14, '#2f9e6b', {}, 6); k.sph(x - s * .14, y - (s > 0 ? .3 : -.02), z - .05, .23, W, { sy: .5 }, 8); } }],
  [5.6, (k) => k.at(.06, 5.45, -.06, 0, () => { k.cyl(0, 0, 0, 1.08, 1.12, .14, '#3a3158', 16); k.cyl(0, .12, 0, .78, .66, 1.05, '#3a3158', 16); k.cyl(0, .14, 0, .705, .69, .26, RED, 16); k.sph(.5, .35, .5, .13, GOLD, {}, 6); k.sph(0, 1.17, 0, .74, B, { sy: .18, top: W }, 12); }, 1, -.05, -.1)],
  [2.8, (k) => { let o = null; const n = 26; for (let i = 0; i <= n; i++) { const t = i / n, a = -1.1 + t * 11.2, y = 1.0 + t * 2.75, R = y < 2.45 ? Math.sqrt(Math.max(.2, 2.4 - (y - 1.5) ** 2)) : Math.sqrt(Math.max(.2, 1.3 - (y - 3.35) ** 2)), q = Math.max(R, y > 2.1 && y < 2.8 ? .98 : 0) + .07, p = [Math.sin(a) * q, y, Math.cos(a) * q]; if (o) k.beam(o, p, .03, '#2f6b4a'); if (i % 1 === 0) { const c = LYS[i % 5]; k.sph(p[0] * 1.03, y - .07, p[2] * 1.03, .11, c, { lit: 1 }, 6); k.halo(p[0] * 1.08, y - .07, p[2] * 1.08, .6, c, .6, .6); } o = p; } }],
  [6.8, (k) => k.at(.1, 6.6, 0, .15, () => { k.cyl(0, .02, 0, .2, .36, .62, '#c92f35', 10, { top: RED }); for (const s of [-1, 1]) { k.beam([s * .14, .12, .2], [s * .18, .05, .72], .1, '#3f6fb5'); k.sph(s * .18, .1, .8, .14, WOOD, { sz: 1.3 }, 6); k.beam([s * .22, .52, 0], [s * .45, .22, .28], .08, RED); } k.sph(0, .84, 0, .28, '#ffd2b0', {}, 10); k.sph(0, .72, .15, .22, W, { sy: 1.15, sz: .7 }, 8); k.sph(0, .86, .28, .07, '#ff9a8a', {}, 6); for (const s of [-1, 1]) k.sph(s * .1, .94, .25, .035, COAL, {}, 4); k.cone(0, .95, -.03, .31, .85, RED, 10, { rx: -.12 }); k.cyl(0, .93, 0, .3, .31, .12, W, 10); k.sph(0, 1.82, -.13, .1, W, {}, 6); })],
  [5.7, (k) => { k.at(2.4, 6.0, .4, .1, () => { for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 1.5708, p = (t, R) => [Math.cos(t) * R, Math.sin(t) * R, 0]; for (const z of [.22, -.22]) k.poly([[0, 0, z], p(a, .95), p(a + .628, .42)], '#ffe27a', { lit: 1 }).poly([[0, 0, z], p(a, .95), p(a - .628, .42)], '#ffbe2e', { lit: 1 }); } k.halo(0, 0, .3, 2.6, '#ffcf5a', .55, .25); }); k.halo(0, 3.4, -1.2, 5.5, '#ffd27a', .22, .2); k.flat(0, .2, 0, 4.5, 4.5, '#ffb84a', .35); for (let i = 0; i < 9; i++) { const a = i * .7; k.halo(Math.sin(a) * 2.4, 1 + (i * 1.7) % 6, Math.cos(a) * 1.4, .4, '#fff0b0', .8, .95); } }],
];

export function createFamilySnowman(parent, { quality = 'high', mats = null } = {}) {
  const own = !mats, m = mats || materials(), group = new THREE.Group(), body = new THREE.Group(); parent.add(group); group.add(body);
  let base = null, neu = null, clock = 0, level = -1, pivot = 0;
  const make = (from, to) => { [W, B] = STOF[m.aar] || STOF.vinter; const k = new Kit(m), g = new THREE.Group(); for (let i = from; i <= to; i++) PARTS[i][1](k); k.build(g); body.add(g); return g; };
  const drop = (g) => { if (g) { body.remove(g); g.traverse((o) => o.geometry?.dispose()); } return null; };
  const api = {
    group, get level() { return level; },
    /** level 0..10. animate: den nye del falder ned og hopper på plads */
    set(l, animate = false) { l = Math.max(0, Math.min(10, Math.round(l || 0))); if (l === level && !animate) return; base = drop(base); neu = drop(neu); level = l;
      if (animate && l > 0) { base = make(0, l - 1); neu = make(l, l); pivot = PARTS[l][0]; clock = 0; pose(); } else base = make(0, l); },
    update(dt, t) { if (own) m.time.value = t % 4000; body.rotation.z = Math.sin(t * 1.3) * .012; if (!neu) return; clock += dt; pose(); if (clock > 1.5) { base = drop(base); neu = drop(neu); base = make(0, level); body.scale.set(1, 1, 1); } },
    dispose() { base = drop(base); neu = drop(neu); parent.remove(group); if (own) m.dispose(); },
  };
  function pose() { const T = .5, c = clock; let y = 0, sq = 0; if (c < T) y = 7 * (1 - (c / T) ** 2); else { const q = c - T; sq = Math.exp(-q * 5) * Math.cos(q * 17) * .3; y = Math.abs(Math.sin(q * 9)) * Math.exp(-q * 6) * .7; }
    const sy = 1 - sq, sx = 1 + sq * .7; neu.scale.set(sx, sy, sx); neu.position.y = y + pivot * (1 - sy); if (c > T) body.scale.set(1 + sq * .12, 1 - sq * .12, 1 + sq * .12); }
  api.set(0); return api;
}
