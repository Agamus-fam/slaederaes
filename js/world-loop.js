// Loops og broer: vejen, der går hele vejen rundt, og vejen, der krydser sig selv.
import * as THREE from 'three';
import { mix, mul } from './world-kit.js';
import { BRO } from './track.js';

// bund: undersiden, ben: stolper, lys: pærer eller blomster langs kanten
const STIL = {
  by: { bund: ['#c8413f', '#fff3df'], ben: '#8a4a34', lys: ['#ffd257', '#ff5a4a', '#59d98a', '#5ab8ff'] },
  havn: { bund: ['#8fd4f6', '#e4f6ff'], ben: '#5f9fd0', lys: ['#bff4ff', '#6fe0ff', '#ffffff'] },
  tivoli: { bund: ['#7a3fb0', '#e23c8a'], ben: '#fff3df', lys: ['#ffd257', '#ff7ac0', '#5ab8ff', '#59d98a'] },
  skov: { bund: ['#7a4a30', '#9a6240'], ben: '#6b3f28', lys: ['#7dffd8', '#ffd873', '#a98bff'] },
  eng: { bund: ['#ff9cc8', '#fff0f6'], ben: '#fff6ea', lys: ['#ff6fae', '#ffd23f', '#ffffff', '#a98bff'], blomst: 1 },
  aa: { bund: ['#b89a72', '#d8c09a'], ben: '#a8875f', lys: ['#ff8fc0', '#ffffff', '#ffd23f'], blomst: 1 },
  rutsj: { bund: ['#ffd23f', '#ff6f61'], ben: '#ffffff', lys: ['#ffffff', '#ffe14d', '#ff8ad0'] },
  strand: { bund: ['#ff7a59', '#fff2c8'], ben: '#c89a62', lys: ['#ffd35c', '#4fc3c7', '#ff7a6b'] },
  majs: { bund: ['#a8683a', '#c98a4c'], ben: '#8a5430', lys: ['#ff9a3c', '#ffd257'] },
  blad: { bund: ['#8a5230', '#a86a3c'], ben: '#70422a', lys: ['#ffb52e', '#ff7a2c', '#ffe2a0'] },
};

export function loopOgBro({ k, on, W, V, hw, track, sheet, T, H, tema }) {
  const S = STIL[tema] || STIL.by, n0 = new THREE.Vector3(), stribe = (s, m = 4) => Math.floor(s / m) & 1;
  /** Vejens underside og kanter fra a til b. prof: [x ud over kanten, y] */
  const under = (a, b, tyk, step, aaben) => {
    const P = [[-1, .15, .02], [-1, .2, .75], [-1, .75, .75], [-1, .8, -.2], [-1, -.6, -tyk], [1, -.6, -tyk], [1, .8, -.2], [1, .75, .75], [1, .2, .75], [1, .15, .02]];
    const N = [[-1, 0, 1], [0, 1], [0, 1], [-1, 0], [0, -1], [0, -1], [1, 0], [0, 1], [0, 1], [-1, 0]];
    for (let s = a; s < b - .01; s += step) { const e = Math.min(b, s + step), ss = [s, e]; k.chunk(s);
      const pt = (q, j) => V(q, P[j][0] * (hw(q) + P[j][1]), P[j][2]), nor = (q, j) => { track.normal(ss[q], n0); const h = track.heading(ss[q]), l = N[j][0], u = N[j][1]; return [Math.cos(h) * l + n0.x * u, n0.y * u, Math.sin(h) * l + n0.z * u]; };
      const c = T.kerb[stribe(s)], bund = S.bund[stribe(s, 6)];
      for (const [i, j, f] of [[0, 1, c], [1, 2, c], [2, 3, c], [3, 4, mul(bund, .85)], [4, 5, bund], [5, 6, mul(bund, .85)], [6, 7, c], [7, 8, c], [8, 9, c]].filter((q) => !aaben || q[0] !== 4)) sheet(k.c.solid, ss.map((q) => [pt(q, i), pt(q, j)]), (q) => { const A = nor(q, i), B = nor(q, j), r = [A[0] + B[0], A[1] + B[1], A[2] + B[2]], L = Math.hypot(...r) || 1; return r.map((v) => v / L); }, () => f); }
  };
  const paere = (p, i) => { const c = S.lys[i % S.lys.length]; k.at(0, 0, 0, 0, () => { if (S.blomst) { for (let q = 0; q < 5; q++) k.sph(p[0] + Math.cos(q * 1.257) * .34, p[1] + Math.sin(q * 1.257) * .34, p[2], .27, c, {}, 5); k.sph(p[0], p[1], p[2], .26, '#ffd23f', { lit: 1 }, 5); } else { k.sph(p[0], p[1], p[2], .3, c, { lit: 1 }, 6); k.halo(p[0], p[1], p[2], 1.7, c, .55 * (T.glow > .5 ? 1 : .5), .4); } }); };
  return {
    loop({ l }) {
      under(l.s0, l.s1, .7, 2, true); // åben bund: bagfra ser man slæderne gennem ringen
      for (let s = l.s0 + 6; s < l.s1 - 5; s += 8) { k.chunk(s); k.beam(V(s, -hw(s) - .5, -.5), V(s, hw(s) + .5, -.5), .16, S.bund[stribe(s, 8)]); }
      for (let s = l.s0 + 4, i = 0; s < l.s1 - 3; s += 5, i++) { k.chunk(s); for (const x of [-1, 1]) paere(V(s, x * (hw(s) + .5), 1.15), i); }
      // stolper: to høje par, der bærer ringen fra siden
      const N = l.s1 - l.s0; for (const [u, x] of [[.3, -l.side], [.4, -l.side], [.6, l.side], [.7, l.side]]) { const s = l.s0 + N * u, p = V(s, x * (hw(s) + .7), -.3), fod = [p[0] + Math.cos(track.heading(s)) * x * 5, track.toGround(s, 0, 0).y - 5, p[2] + Math.sin(track.heading(s)) * x * 5]; k.chunk(s); k.beam(fod, p, .42, S.ben); k.sph(...p, .75, S.lys[0], { lit: 1 }, 7); }
      for (const x of [-1, 1]) { k.chunk(l.s0 + 40); const q = (u) => V(l.s0 + N * u, x * (hw(l.s0 + 30) + .7), -.3); k.beam(q(.36), q(.64), .22, S.ben); }
    },
    overbro({ k: q0 }) {
      const q = track.knuder.find((v) => v.s0 === q0.s0);
      const a = q.a - BRO, b = q.a + BRO, gab = q.spring ? track.spring.find((p) => Math.abs(p.s + p.s1 - 2 * q.s0) < 1) : null;
      for (const [f, t] of gab ? [[a, gab.s], [gab.s1, b]] : [[a, b]]) { under(f, t, 1.1, 4);
        for (let s = f + 2, i = 0; s < t; s += 4, i++) { k.chunk(s); for (const x of [-1, 1]) { const w = x * (hw(s) + .55); on(s, w, .6, 0, () => k.box(0, 0, 0, .26, 1.5, .26, S.ben)); if (i % 2 === 0) paere(V(s, w, 2.35), i); const e = Math.min(t, s + 4); k.beam(V(s, w, 1.75), V(e, x * (hw(e) + .55), 1.75), .13, T.kerb[i & 1]); } }
        // støtter ned til jorden, men aldrig på vejen nedenunder
        for (const s of gab ? [f === a ? t - 1.5 : f + 1.5] : [q.a - 18, q.a + 18]) { k.chunk(s); for (const x of [-1, 1]) { const p = V(s, x * (hw(s) - 1), -1), fod = [p[0], track.py[q.b] - 3, p[2]]; k.beam(fod, p, .85, S.ben); k.beam([p[0], (p[1] + fod[1]) / 2, p[2]], V(s, -x * (hw(s) - 1), -1.2), .3, mul(S.ben, .85)); } const l = V(s, -hw(s), -1.3), r = V(s, hw(s), -1.3); k.beam(l, r, .6, S.ben); }
        if (gab) { const s = f === a ? t : f, d = f === a ? 1 : -1; k.chunk(s); for (let i = 0; i < 7; i++) { const x = -hw(s) + (i + .5) * hw(s) / 3.5; on(s + d * .1, x, .03, 0, () => k.box(0, -.5, 0, hw(s) / 3.6, .55, .5, i & 1 ? '#ffffff' : '#e5383b')); } } }
      // landfæster: muren, hvor vejen forlader bakken
      for (const [s, d] of [[a, 1], [b, -1]]) { k.chunk(s); const h = track.heading(s), w = hw(s), C = T.night ? '#8a6a8c' : '#c9a98a', X = [-w - 23, -w - 20, -w - 4, -w, 0, w, w + 4, w + 20, w + 23]; sheet(k.c.solid, [X.map((x) => W(s, x, Math.abs(x) > w + 21 ? -6 : Math.abs(x) > w ? .35 : -.05)), X.map((x) => W(s, x, -26))], () => [Math.sin(h) * d, 0, -Math.cos(h) * d], (r, c) => mix(C, mul(C, .55), r)); }
    },
    underbro() {},
  };
}
