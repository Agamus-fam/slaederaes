// De seks slæder. y=0 er sneen, -Z er fremad.
import * as THREE from 'three';
import { mix } from './racers-build.js';
import { aar } from './aarstid.js';
import { SEATS_AAR, SLED_AAR } from './racers-aar.js';
/** Pladsen på slæden i den årstid, der er sat lige nu */
export const saede = (id) => SEATS_AAR[aar.nu]?.[id] || SEATS[id];

// duck: hvor meget rytteren synker, feet: hvor højt fødderne hviler, flame: flammernes plads, gad: dimsens omdrejningspunkt
export const SEATS = {
  klassisk: { seat: .44, z: .12, duck: 0, feet: 0, flame: [.3, .3, .85] },
  badekar: { seat: .3, z: .22, duck: .16, feet: .22, flame: [.24, .42, 1.02], gad: [0, .5, -.72] },
  sofa: { seat: .5, z: .02, duck: 0, feet: 0, flame: [.4, .28, .62] },
  ring: { seat: .34, z: .12, duck: .02, feet: .1, flame: [.3, .25, .95], gad: [0, .45, -.72] },
  gryde: { seat: .34, z: .08, duck: .16, feet: .27, flame: [.3, .35, .8], gad: [.42, .7, .2] },
  brod: { seat: .34, z: .12, duck: 0, feet: .03, flame: [.36, .2, .95] },
};
const H = Math.PI / 2;
const SLED = {
  klassisk(B, pc) {
    const w = '#d99a55', d = '#a9652f', m = '#d23c2f';
    for (const s of [-1, 1]) {
      B.add(B.tube([[s * .4, .06, .92], [s * .4, .045, .3], [s * .4, .045, -.5], [s * .4, .12, -.86], [s * .38, .36, -1.06], [s * .36, .56, -.98], [s * .35, .58, -.82]], .052, 22, 6), 'sled', m, 0, 0, 0, { gloss: .4 });
      for (const z of [-.5, .05, .62]) B.add(B.box(.075, .32, .09, .03), 'sled', d, s * .39, .21, z, { rz: s * .06 });
      B.add(B.box(.1, .07, 1.5, .03), 'sled', d, s * .34, .36, .05);
    }
    for (let i = 0; i < 4; i++) B.add(B.box(.175, .055, 1.62, .026), 'sled', i % 2 ? w : mix(w, '#ffffff', .18), -.3 + i * .2, .4, .08);
    for (const z of [-.48, .72]) B.add(B.box(.86, .06, .11, .025), 'sled', d, 0, .355, z);
    B.add(B.cap(.04, .62, 2, 7), 'sled', d, 0, .56, -.84, { rz: H });
    B.add(B.box(.66, .1, .66, .05), 'sled', pc, 0, .44, .22);
    B.add(B.tube([[-.3, .56, -.84], [-.33, .62, -.55], [-.3, .72, -.36], [0, .75, -.42], [.3, .72, -.36], [.33, .62, -.55], [.3, .56, -.84]], .022, 16, 5), 'sled', mix(pc, '#ffffff', .4));
  },
  badekar(B, pc) {
    const e = '#fdfdff', g = '#f0b63c', y = '#ffd52e';
    B.add(B.lathe([[.47, .26], [.53, .42], [.57, .62]], 24), 'sled', pc, 0, 0, .05, { sz: 1.62, gloss: .9 });
    B.add(B.lathe([[0, .16], [.34, .17], [.47, .26]], 24), 'sled', e, 0, 0, .05, { sz: 1.62, gloss: .9 });
    B.add(B.lathe([[.53, .62], [.49, .42], [.4, .27], [0, .25]].reverse().map(p => p), 20), 'sled', '#dfeaf4', 0, 0, .05, { sz: 1.62 });
    B.add(B.torus(.56, .05, 7, 26), 'sled', e, 0, .63, .05, { rx: H, sy: 1.6, gloss: 1 });
    for (const x of [-1, 1]) for (const z of [-.42, .55]) { B.add(B.ball(.09, 8, 6), 'sled', g, x * .4, .15, z, { gloss: 1 }); B.add(B.ball(1, 8, 6), 'sled', g, x * .44, .05, z, { sx: .085, sy: .05, sz: .16, gloss: 1 }); }
    for (const [x, py, z, r] of [[-.36, .62, -.3, .15], [.34, .64, -.38, .17], [.1, .6, -.55, .16], [-.16, .63, -.6, .14], [-.42, .62, .28, .13], [.43, .62, .32, .15], [.4, .66, .05, .1], [-.3, .63, .66, .14], [.26, .63, .7, .16], [-.02, .62, .78, .15], [-.52, .54, .1, .09], [.5, .5, .55, .1]]) B.add(B.ball(r, 8, 6), 'sled', '#ffffff', x, py, z, { glow: .25 });
    B.add(B.ball(.045, 7, 5), 'gadget', '#bfe8ff', .3, .92, -.5, { gloss: 1 }); B.add(B.ball(.06, 7, 5), 'gadget', '#d6f1ff', -.2, .9, -.6, { gloss: 1 });
    B.add(B.tube([[0, .6, -.88], [0, .86, -.86], [0, .93, -.74], [0, .84, -.66]], .042, 10, 7), 'sled', g, 0, 0, 0, { gloss: 1 }); B.both(B.ball(.06, 7, 6), 'sled', '#ff5a4d', .14, .72, -.86, { gloss: 1 });
    B.add(B.ball(1, 9, 7), 'gadget', y, -.36, .76, -.38, { sx: .1, sy: .08, sz: .13, gloss: .6 }); B.add(B.ball(.075, 8, 6), 'gadget', y, -.36, .88, -.44, { gloss: .6 }); B.add(B.cone(.035, .08, 5), 'gadget', '#ff8a1f', -.36, .87, -.54, { rx: -H });
  },
  sofa(B, pc) {
    const v = '#e9a63a', d = '#c47f22', w = '#7a4a2a', l = mix(pc, '#ffffff', .25), c = '#fff8ec';
    B.add(B.box(1.3, .24, .98, .08), 'sled', d, 0, .29, .02);
    B.both(B.box(.56, .15, .76, .06), 'sled', pc, .275, .45, -.08);
    B.add(B.box(1.26, .62, .24, .11), 'sled', v, 0, .6, .5, { rx: .13, ao: .2 });
    B.both(B.box(.52, .36, .13, .06), 'sled', l, .27, .68, .37, { rx: .16 });
    for (const x of [-.45, .45]) for (const y of [.5, .7]) B.add(B.ball(.035, 6, 5), 'sled', d, x, y, .635 + (y - .5) * .13);
    B.both(B.box(.22, .36, .98, .1), 'sled', v, .62, .46, .02, { ao: .15 }); B.both(B.cap(.13, .72, 3, 10), 'sled', v, .63, .65, .02, { rx: H });
    B.both(B.cyl(.085, .085, .02, 10), 'sled', d, .63, .65, -.485, { rx: H });
    for (const s of [-1, 1]) { B.add(B.tube([[s * .5, .05, .68], [s * .5, .04, 0], [s * .5, .05, -.5], [s * .5, .14, -.74], [s * .5, .28, -.76]], .045, 12, 6), 'sled', w); for (const z of [-.34, .38]) B.add(B.cyl(.05, .035, .16, 7), 'sled', w, s * .5, .12, z); }
    B.add(B.box(.5, .02, .28, .01), 'sled', c, 0, .915, .54, { rx: .13 }); B.add(B.box(.5, .26, .025, .01), 'sled', c, 0, .79, .655, { rx: .13 });
    for (const x of [-.16, 0, .16]) B.add(B.ball(.05, 7, 5), 'sled', pc, x, .77, .67, { sz: .4 });
  },
  ring(B, pc) {
    const y = '#ffd52e', a = Math.PI / 6;
    for (let i = 0; i < 12; i++) B.add(new THREE.TorusGeometry(.62, .235, B.seg(10), 2, a * 1.01), 'sled', i % 2 ? y : i % 4 ? '#ffffff' : pc, 0, .27, .05, { q: new THREE.Quaternion().setFromEuler(new THREE.Euler(H, 0, a * i)), gloss: .9 });
    B.add(B.cyl(.5, .5, .05, 16), 'sled', '#f3b81f', 0, .2, .05);
    B.add(B.taper([[0, .36, -.62], [0, .62, -.76], [0, .82, -.78]], t => .2 - .05 * t, 6, 10), 'gadget', y, 0, 0, 0, { gloss: .8 });
    B.add(B.ball(.25, 14, 10), 'gadget', y, 0, .98, -.82, { gloss: .9 });
    B.add(B.ball(1, 10, 7), 'gadget', '#ff8a1f', 0, .95, -1.1, { sx: .15, sy: .055, sz: .14, gloss: .6 }); B.add(B.ball(1, 8, 6), 'gadget', '#ef6f12', 0, .9, -1.07, { sx: .11, sy: .04, sz: .1 });
    B.both(B.ball(1, 9, 7), 'gadget', '#ffffff', .13, 1.05, -1.0, { sx: .07, sy: .085, sz: .05, ry: -.5 }); B.both(B.ball(1, 7, 6), 'gadget', '#1d1a26', .137, 1.05, -1.035, { sx: .042, sy: .055, sz: .03, ry: -.5, gloss: 1 });
    B.add(B.cone(.05, .18, 6), 'gadget', y, 0, 1.26, -.8, { rx: .5 });
    B.add(B.cone(.2, .4, 9), 'sled', y, 0, .55, .92, { rx: .75, sz: .55, gloss: .8 });
    B.both(B.ball(1, 9, 7), 'sled', '#ffc31f', .8, .38, .15, { sx: .09, sy: .15, sz: .26, rx: .3, gloss: .7 });
  },
  gryde(B, pc) {
    const st = '#e8edf2', w = '#a9652f';
    B.add(B.lathe([[.62, .2], [.66, .36], [.66, .68]], 24), 'sled', pc, 0, 0, .05, { gloss: .9 }); B.add(B.lathe([[0, .13], [.5, .13], [.62, .2]], 24), 'sled', '#4a4d5a', 0, 0, .05);
    B.add(B.torus(.645, .045, 7, 26), 'sled', st, 0, .69, .05, { rx: H, gloss: 1 });
    B.add(new THREE.CircleGeometry(.64, B.seg(20)), 'sled', '#ffab3d', 0, .6, .05, { rx: -H, gloss: .3 });
    for (const [x, z] of [[-.42, -.2], [.4, .35], [-.38, .4], [.12, -.45]]) B.add(B.cyl(.085, .085, .05, 9), 'sled', '#ff6a1e', x, .62, z, { rx: .15 });
    for (const [x, z] of [[.42, -.18], [-.5, .1], [.1, .55], [-.18, -.47], [.5, .1]]) B.add(B.ball(.05, 6, 5), 'sled', '#5cc24f', x, .62, z);
    B.both(B.ball(1, 8, 6), 'sled', '#fff3cf', .24, .62, .5, { sx: .1, sy: .07, sz: .08 });
    for (const s of [-1, 1]) B.add(B.torus(.14, .042, 6, 10, Math.PI), 'sled', st, s * .65, .5, .05, { rz: -s * H, gloss: 1 });
    B.add(B.cap(.032, .78, 2, 7), 'gadget', w, .5, 1.0, .3, { rz: -.35, rx: .25 }); B.add(B.ball(.07, 7, 6), 'gadget', '#c23a2e', .645, 1.38, .41);
    for (const s of [-1, 1]) B.add(B.tube([[s * .36, .05, .85], [s * .36, .045, 0], [s * .36, .05, -.6], [s * .36, .15, -.86], [s * .36, .32, -.88]], .055, 14, 6), 'sled', w);
    for (const z of [-.35, .45]) B.add(B.box(.9, .06, .12, .025), 'sled', w, 0, .1, z);
    B.add(B.torus(.665, .022, 4, 24), 'sled', '#ffffff', 0, .42, .05, { rx: H });
  },
  brod(B, pc) {
    const c = '#e29a45', d = '#b8692a', pts = [], ice = [], z = [];
    for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * 14.77 + .6, r = .14 + t * .66; pts.push([Math.sin(a) * r, .2 + .03 * (1 - t), Math.cos(a) * r * 1.16 + .05]); const q = r + .14, k = 1 + Math.sin(a * 5) * .035; ice.push([Math.sin(a) * Math.min(q, .74), .27, Math.cos(a) * Math.min(q, .74) * 1.16 + .05]); if (t > .12 && t < .97) z.push([Math.sin(a) * r * k, .355 + .03 * (1 - t), Math.cos(a) * r * k * 1.16 + .05]); }
    B.add(B.taper(pts, t => .155 * Math.min(1, (1.04 - t) * 9), 52, 8), 'sled', (x, y) => y > .27 ? '#f0b464' : y < .12 ? d : c, 0, 0, 0, { sy: 1.05, gloss: .35 });
    B.add(B.taper(ice, t => .05 * Math.min(1, (1.01 - t) * 12), 44, 5), 'sled', '#6b3520', 0, 0, 0, { gloss: .7 });
    B.add(B.cyl(.62, .55, .1, 18), 'sled', d, 0, .11, .05, { sz: 1.16 });
    B.add(B.taper(z, t => .062 + .016 * Math.sin(t * 60), 60, 6), 'sled', '#fffdf8', 0, 0, 0, { gloss: .8 });
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .5 + (i % 4) * .085; B.add(B.cap(.024, .06, 1, 5), 'sled', i % 3 ? pc : '#ffffff', Math.sin(a) * r, .415, Math.cos(a) * r * 1.15 + .05, { rz: H, ry: a * 3 }); }
    B.add(B.box(.5, .1, .46, .05), 'sled', pc, 0, .36, .16);
  },
};
export function buildSled(B, id, pc) {
  (SLED_AAR[aar.nu]?.[id] || SLED[id] || SLED.klassisk)(B, pc);
}
export function buildFlames(B, f) {
  B.both(B.cone(.13, .7, 7), 'flame', '#ff7a1a', f[0], f[1], f[2] + .3, { rx: H, glow: 1 });
  B.both(B.cone(.075, .46, 6), 'flame', '#fff07a', f[0], f[1] + .07, f[2] + .22, { rx: H, glow: 1 });
}
