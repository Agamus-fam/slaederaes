// Genvejshuse: man kører ind ad porten, gennem huset og ud på den anden side. Taget er sit eget stykke, så det kan tages af, mens man er derinde.
import * as THREE from 'three';
import { Kit } from './world-kit.js';

const LOOK = {
  by: { mur: '#c8443a', mur2: '#a93228', tag: '#5a2d46', gulv: ['#d9a066', '#c98d52'], hylde: 0, trim: '#fff3df' },
  havn: { mur: '#2f7fa8', mur2: '#24678c', tag: '#23405e', gulv: ['#b9cfdc', '#a5bfd0'], hylde: 3, trim: '#f2fbff' },
  tivoli: { mur: '#8f45c0', mur2: '#7433a3', tag: '#d1447f', gulv: ['#ffd98a', '#ff9fb8'], hylde: 2, trim: '#ffe9a8' },
  strand: { mur: '#ff8a7a', mur2: '#f2705f', tag: '#2f9cb4', gulv: ['#f0d08c', '#e4bd70'], hylde: 1, trim: '#fff8ec' },
  blad: { mur: '#a86a38', mur2: '#8f552a', tag: '#7a3a2c', gulv: ['#c99560', '#b98250'], hylde: 4, trim: '#f3dcb0' },
  skov: { mur: '#9a6238', mur2: '#7f4d2a', tag: '#4a3528', gulv: ['#c99560', '#b98250'], hylde: 4, trim: '#f3dcb0' },
};
const SNOW = '#f4f8ff', LYS = ['#ff5a4a', '#ffd257', '#5ad17f', '#59b8ff', '#ff8fd0'];

/** Bygger banens huse. k: verdenens byggesæt. Returnerer [{hus, tag}], hvor tag er en gruppe, der kan skjules */
export function byg(k, root, mats, track, theme) {
  const L = LOOK[theme] || LOOK.by, out = [];
  for (const h of track.huse) {
    const kt = new Kit(mats), sd = h.side, MH = 2.5, TH = 4.7, RH = 2.6; // lav mur, tagkant, rejsning
    const sted = (kit, s, fn) => { const c = (track.husVaeg(h, s) + track.halfWidth(s) + .3) / 2, p = track.toWorld(s, sd * c, 0), hd = track.heading(s), sl = track.slopeAt(s); kit.chunk(s); kit.grade = [-sl * Math.sin(hd), sl * Math.cos(hd)]; kit.at(p.x, p.y, p.z, track.yaw(s), () => fn(kit), 1, track.pitch(s)); };
    const w = track.halfWidth(h.s0) + .3 - track.husVaeg(h, h.s0), q = w / 2, D = 2.3;
    for (let s = h.s0 + 1, i = 0; s < h.s1; s += 2, i++) {
      sted(k, s, () => {
        k.box(0, .015, 0, w, .03, D, L.gulv[i & 1]);
        for (const x of [-1, 1]) { k.box(x * q, -1.2, 0, .3, MH + 1.2, D, i & 1 ? L.mur : L.mur2); k.box(x * q, MH, 0, .44, .14, D, L.trim); }
        if (i % 2 === 1) { const n = (L.hylde + (i >> 1)) % 5; k.tex('butik' + n, sd * (q - .17), 1.25, 0, 3.7, 2.1, -sd * Math.PI / 2); k.tex('win' + (i % 6), -sd * (q + .17), 1.35, 0, 1.3, 1.7, -sd * Math.PI / 2); }
        if (i % 4 === 2) { k.flat(0, .1, 0, 2.6, 3.4, '#ffb45a', .5); for (const x of [-1, 1]) { k.sph(x * (q - .35), MH + .35, 0, .2, '#ffe29a', { lit: 1 }, 6); k.halo(x * (q - .35), MH + .35, 0, 1.7, '#ffb84d', .55); } }
      });
      sted(kt, s, () => { // øverste mur og tag
        for (const x of [-1, 1]) { kt.box(x * q, MH + .1, 0, .3, TH - MH, D, i & 1 ? L.mur : L.mur2);
          const a = [x * (q + .55), TH - .45, 0], b = [0, TH + RH, 0], z = D / 2; for (const [dy, c] of [[0, L.tag], [.3, kt.bar ? L.tag : SNOW]]) kt.poly([[a[0], a[1] + dy, z], [a[0], a[1] + dy, -z], [b[0], b[1] + dy, -z], [b[0], b[1] + dy, z]], c);
          kt.box(a[0], a[1], 0, .12, .34, D, kt.bar ? L.trim : SNOW); if (i % 2) { const c = LYS[(i >> 1) % 5]; kt.sph(a[0], a[1] - .15, 0, .14, c, { lit: 1 }, 5); kt.halo(a[0], a[1] - .15, 0, .9, c, .5, .5); } } });
    }
    for (const [s, d] of [[h.s0, 1], [h.s1, -1]]) {
      sted(k, s, () => { for (const x of [-1, 1]) { k.box(x * (q + .05), -1.2, d * .15, .75, MH + 1.4, .7, L.trim); k.soft(x * (q + .05), MH + .2, d * .15, .95, .3, .9, SNOW); // lygter på portens stolper
        k.sph(x * (q + .05), 1.7, d * .6, .24, '#ffe29a', { lit: 1 }, 6); k.halo(x * (q + .05), 1.7, d * .75, 2, '#ffb84d', .7); } if (d > 0) k.flat(0, .1, 3.5, 2.6, 4.5, '#ffb45a', .55); });
      sted(kt, s, () => { const z = d * .1; kt.box(0, 3.5, z, w + .7, TH - 3.5, .5, L.mur); for (const x of [-1, 1]) kt.box(x * (q + .05), MH + .1, z, .75, TH - MH, .6, L.trim);
        kt.poly([[-q - .5, TH, z + d * .26], [q + .5, TH, z + d * .26], [0, TH + RH, z + d * .26]], L.mur); for (const x of [-1, 1]) kt.beam([x * (q + .7), TH - .35, z + d * .35], [0, TH + RH + .25, z + d * .35], .2, kt.bar ? L.trim : SNOW);
        if (d > 0) { kt.tex('GENVEJ', 0, 4.35, z + .32, 4.3, 1.03); kt.tex('win1', 0, 5.75, z + .32, 1, 1.3); }
        for (let i = 0; i < 7; i++) { const x = (i / 6 - .5) * (w - .6), y = 3.42 - Math.sin(i / 6 * Math.PI) * .25; kt.sph(x, y, z + d * .35, .13, LYS[i % 5], { lit: 1 }, 5); kt.halo(x, y, z + d * .4, .8, LYS[i % 5], .5, .5); } });
    }
    const g = new THREE.Group(); kt.build(g); root.add(g); out.push({ hus: h, tag: g });
  }
  return out;
}
