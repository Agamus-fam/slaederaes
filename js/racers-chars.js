// De otte figurer. Koordinater: hofte = y 0, hoved omkring y 0.98, næsen peger mod -Z.
import * as THREE from 'three';
import { mix } from './racers-build.js';
import { famParts } from './defs.js';
import { aar } from './aarstid.js';
import { buildFamily } from './racers-family.js';

const HY = 0.98, TAU = Math.PI * 2;
export const HEAD_Y = HY;
const HANDS = ['handL', 'handR'];
const N = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, -1);

// Punkt på hoved-ellipsoiden. az: mod højre, el: op (radianer fra næsen)
export function onHead(h, az, el, k = 1) {
  const x = Math.sin(az) * Math.cos(el), y = Math.sin(el), z = -Math.cos(az) * Math.cos(el);
  N.set(x / h[0], y / h[1], z / h[2]).normalize();
  return { x: x * h[0] * k, y: HY + y * h[1] * k, z: z * h[2] * k - 0.02, q: new THREE.Quaternion().setFromUnitVectors(Z, N) };
}
export function eyes(B, h, o = {}) {
  const az = o.az ?? 0.42, el = o.el ?? 0.1, s = o.s ?? 1, iris = o.iris;
  for (const d of [-1, 1]) {
    const p = onHead(h, az * d, el, 0.985);
    const put = (g, bone, c, dx, dy, out, sc, ex) => {
      const v = new THREE.Vector3(dx, dy, -out).applyQuaternion(p.q);
      B.add(g, bone, c, p.x + v.x, p.y + v.y, p.z + v.z, { q: p.q, sx: sc[0] * s, sy: sc[1] * s, sz: sc[2] * s, ...ex });
    };
    if (!o.noWhite) put(B.ball(1, 12, 9), 'eyes', '#ffffff', 0, 0, 0, [0.112, 0.142, 0.055], { gloss: .3, glow: .25 });
    if (iris) put(B.ball(1, 10, 8), 'pupils', iris, -0.012 * d, -0.005, 0.026 * s, o.soft ? [0.093, 0.114, 0.044] : [0.082, 0.108, 0.042], { gloss: .5 });
    put(B.ball(1, 10, 8), 'pupils', '#1d1a26', -0.014 * d, -0.005, (iris ? 0.042 : 0.03) * s, iris ? (o.soft ? [0.063, 0.08, 0.036] : [0.05, 0.082, 0.034]) : [0.078, 0.104, 0.042], { gloss: .8 });
    put(B.ball(1, 6, 5), 'pupils', '#ffffff', -0.034 * s, 0.045 * s, 0.068 * s, [0.026, 0.03, 0.014], { glow: 1 });
    if (o.soft) put(B.ball(1, 5, 4), 'pupils', '#ffffff', 0.03 * s, -0.045 * s, 0.072 * s, [0.014, 0.016, 0.009], { glow: .8 });
    for (const r of [-1, 1]) { // svimle krydsøjne
      const v = new THREE.Vector3(0, 0, -0.03).applyQuaternion(p.q), qq = p.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Z, r * Math.PI / 4));
      B.add(B.box(0.05, 0.27 * s, 0.06, 0.02), 'dizzy', '#1d1a26', p.x + v.x, p.y + v.y, p.z + v.z, { q: qq });
    }
    if (o.brow !== null) {
      const b = onHead(h, az * d, el + (o.browUp ?? 0.42), 1.01);
      B.add(B.cap(0.024, 0.1, 2, 5), 'brows', o.brow || '#3a2a22', b.x, b.y, b.z, { rz: Math.PI / 2 - d * 0.18, ry: -az * d });
    }
    if (o.cheek) { const b = onHead(h, (o.cheekAz ?? 0.72) * d, o.cheekEl ?? -0.22, 0.985); B.add(B.ball(1, 8, 6), 'head', o.cheek, b.x, b.y, b.z, { q: b.q, sx: 0.085, sy: 0.062, sz: 0.022 }); }
  }
  B.info.eyeY = HY + Math.sin(el) * h[1]; B.info.eyeZ = -Math.cos(el) * Math.cos(az) * h[2];
}
export function mouth(B, y, z, s = 1, c = '#5b2a26') {
  if (c) B.add(B.torus(0.085 * s, 0.017 * s, 5, 10, Math.PI), 'smile', c, 0, y + 0.03, z, { rz: Math.PI });
  B.add(B.ball(1, 10, 8), 'yell', '#6d1f2b', 0, y - 0.02, z + 0.012, { sx: 0.085 * s, sy: 0.095 * s, sz: 0.035 });
  B.add(B.ball(1, 8, 5), 'yell', '#ff7d8a', 0, y - 0.062 * s, z - 0.006, { sx: 0.055 * s, sy: 0.04 * s, sz: 0.03 });
  B.info.mouthY = y; B.info.mouthZ = z;
}
function scarf(B, c, r = 0.27) {
  const l = mix(c, '#ffffff', 0.62);
  B.add(B.torus(r, 0.095, 7, 18), 'body', c, 0, 0.6, 0.0, { rx: Math.PI / 2 - 0.08, sz: 1.15 });
  B.add(B.box(0.17, 0.17, 0.12, 0.05), 'body', mix(c, '#000000', .12), 0.1, 0.6, r + 0.05);
  for (let t = 0; t < 2; t++) for (let i = 0; i < (t ? 5 : 6); i++)
    B.add(B.box(0.2 + i * 0.014, 0.07, 0.135, 0.02), i < 2 ? 'scarf1' : i < 4 ? 'scarf2' : 'scarf3', i % 2 ? l : c, t ? 0.2 : -0.02, 0.6 - t * 0.09, r + 0.13 + i * 0.125, { ry: t ? 0.16 : -0.08 });
}
function body(B, c, belly, o = {}) {
  const w = o.w || 0.36, d = o.d || 0.32, h = o.h || 0.4;
  B.add(B.ball(1, 16, 12), 'body', c, 0, 0.27, 0.02, { sx: w, sy: h, sz: d, ao: .25 });
  if (belly) B.add(B.ball(1, 18, 13), 'body', belly, 0, 0.26, -0.115, { sx: w * .72, sy: h * .8, sz: d * .8 });
}
export function limbs(B, arm, hand, leg, boot, o = {}) {
  const w = o.w || 0.33, r = o.r || 0.088, f = B.info.feet, A = ['armL', 'armR'];
  B.both(B.cap(r, 0.2, 3, 9), A, arm, w, 0.31, 0);
  B.both(B.ball(r * 1.28, 9, 7), HANDS, hand, w, 0.135, 0);
  if (o.cuff) B.both(B.torus(r * 1.02, 0.035, 5, 10), HANDS, o.cuff, w, 0.21, 0, { rx: Math.PI / 2 });
  B.both(B.cap(0.105, 0.26, 3, 9), 'legs', leg, 0.17, 0.02 + f / 2, -0.32, { rx: Math.PI / 2 - f * 1.4 });
  B.both(B.ball(1, 10, 8), 'legs', boot, 0.18, 0.1 + f, -0.56, { sx: 0.12, sy: 0.17, sz: 0.11, ao: .2 });
}
function beanie(B, h, c, y = 0.24, sc = 1) { // strikhue i spillerens farve
  const l = mix(c, '#ffffff', .7);
  B.add(B.dome(16, 8), 'hat', c, 0, HY + y, 0, { sx: h[0] * .82 * sc, sy: 0.31 * sc, sz: h[2] * .82 * sc });
  B.add(B.torus(1, 0.17, 6, 18), 'hat', l, 0, HY + y + 0.01, 0, { rx: Math.PI / 2, sx: h[0] * .87 * sc, sy: h[2] * .87 * sc, sz: 0.42 });
  B.add(B.ball(0.105, 9, 7), 'hat', l, 0, HY + y + 0.33 * sc, 0);
}
const head = (B, h, c, ao = .12) => B.add(B.ball(1, 20, 14), 'head', c, 0, HY, -0.02, { sx: h[0], sy: h[1], sz: h[2], ao });
const EARS = ['earL', 'earR'];
const tailBone = (x, y) => ['tail1', 'tail2', Math.min(1, Math.max(0, (y - .15) / .5))];

const CHARS = {
  nisse(B, pc) {
    const h = [0.43, 0.41, 0.41], skin = '#ffd0ae', wool = '#8d99ab', w = '#fff8ee', red = '#e0322b';
    body(B, wool, null); B.add(B.torus(1, .05, 5, 18), 'body', '#5b3a26', 0, 0.12, 0.02, { rx: Math.PI / 2, sx: .355, sy: .315 });
    B.add(B.box(.12, .1, .04, .02), 'body', '#ffcf4a', 0, .12, -.33, { gloss: 1 });
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; B.add(B.box(.07, .07, .02, .01), 'body', '#ffffff', Math.sin(a) * .345, .34, .02 + Math.cos(a) * .305, { ry: a, rz: .78 }); }
    limbs(B, wool, pc, '#c5322b', '#4b3126', { cuff: '#ffffff' });
    head(B, h, skin);
    eyes(B, h, { iris: '#3f8fd8', brow: '#fff7ea', cheek: '#ff9a8c', cheekEl: -.12, cheekAz: .8, el: .08 });
    B.add(B.ball(.085, 10, 8), 'head', '#ff9b80', 0, HY - .06, -.455, { gloss: .3 });
    for (const [x, y, z, r] of [[0, -.33, -.29, .19], [.17, -.25, -.28, .14], [-.17, -.25, -.28, .14], [.31, -.12, -.2, .11], [-.31, -.12, -.2, .11], [0, -.47, -.27, .12]]) B.add(B.ball(r, 9, 7), 'head', w, x, HY + y, z);
    B.both(B.ball(1, 8, 6), 'head', w, .085, HY - .135, -.435, { sx: .1, sy: .05, sz: .05, rz: -.25 });
    mouth(B, HY - .215, -.475, .75);
    B.both(B.cone(.09, .24, 8), EARS, skin, .5, HY, .02, { rz: -1.35, sz: .5 });
    B.add(B.ball(1, 12, 8), 'head', w, 0, HY - .06, .13, { sx: .4, sy: .34, sz: .33 });
    B.add(B.torus(1, .2, 8, 20), 'hat', '#ffffff', 0, HY + .16, 0, { rx: Math.PI / 2 + .12, sx: .405, sy: .4, sz: .5 });
    B.add(B.taper([[0, HY + .14, 0], [0, HY + .38, .02], [.02, HY + .62, .1], [.08, HY + .78, .27], [.15, HY + .74, .45], [.19, HY + .56, .55]], t => .35 * Math.pow(1 - t, .75) + .05, 16, 14), (x, y, z) => ['hat', 'hatTip', Math.min(1, Math.max(0, (y - HY - .4 + z * .6) / .4))], red);
    B.add(B.ball(.125, 10, 8), 'hatTip', '#ffffff', .19, HY + .5, .56);
    B.info.top = HY + .45; B.info.label = 2.35;
  },
  bjorn(B, pc) {
    const h = [0.46, 0.42, 0.41], f = '#9a6238', l = '#ecc594', d = '#6d4325';
    body(B, f, l, { w: .39, h: .42, d: .35 }); limbs(B, f, d, f, d, { r: .1, w: .36 });
    B.both(B.ball(1, 8, 6), 'legs', '#ffb7a0', .18, .1 + B.info.feet, -.66, { sx: .07, sy: .09, sz: .03 });
    B.add(B.ball(.12, 9, 7), 'body', l, 0, .1, .37);
    head(B, h, f); eyes(B, h, { el: .14, cheek: '#e58a6a', brow: d, az: .4 });
    B.add(B.ball(1, 14, 10), 'head', l, 0, HY - .13, -.36, { sx: .215, sy: .165, sz: .15 });
    B.add(B.ball(1, 10, 7), 'head', '#33211a', 0, HY - .055, -.5, { sx: .08, sy: .055, sz: .045, gloss: 1 });
    mouth(B, HY - .17, -.51, .8);
    B.both(B.ball(1, 12, 9), EARS, f, .37, HY + .33, .02, { sx: .165, sy: .165, sz: .09, ry: -.2 });
    B.both(B.ball(1, 9, 7), EARS, l, .365, HY + .325, -.055, { sx: .1, sy: .1, sz: .045 });
    beanie(B, h, pc, .27, .8);
    B.info.top = HY + .5; B.info.label = 2.25;
  },
  pingvin(B, pc) {
    const h = [0.42, 0.41, 0.4], n = '#2b4a78', w = '#ffffff', o = '#ff9d2e', f = B.info.feet;
    body(B, n, w, { w: .4, h: .44, d: .36 });
    B.both(B.ball(1, 10, 8), ['armL', 'armR'], n, .37, .24, 0, { sx: .065, sy: .23, sz: .13 });
    B.both(B.ball(1, 10, 7), 'legs', o, .18, .08 + f, -.42, { sx: .15, sy: .17, sz: .07, rx: -.15 });
    for (const x of [-.27, -.18, -.09, .09, .18, .27]) B.add(B.ball(.055, 6, 5), 'legs', o, x, .21 + f, -.43);
    B.add(B.cone(.13, .28, 8), 'tail1', n, 0, 0, .38, { rx: 1.9, sz: .5 });
    head(B, h, n, 0);
    B.both(B.ball(1, 16, 13), 'head', w, .13, HY + .02, -.15, { sx: .225, sy: .275, sz: .295 });
    B.add(B.ball(1, 16, 11), 'head', w, 0, HY - .14, -.17, { sx: .27, sy: .22, sz: .27 });
    eyes(B, [.43, .41, .44], { el: .12, az: .38, cheek: '#ffa9b0', brow: '#1c3152', cheekEl: -.2, cheekAz: .66, noWhite: true, s: 1.1 });
    B.add(B.cone(1, 1, 10), 'head', o, 0, HY - .05, -.5, { rx: -Math.PI / 2, sx: .11, sz: .075, sy: .2, gloss: .4 });
    B.add(B.cone(1, 1, 8), 'yell', '#e87a17', 0, HY - .12, -.46, { rx: -Math.PI / 2 - .5, sx: .08, sz: .04, sy: .15 });
    B.info.mouthY = HY - .1; B.info.mouthZ = -.42;
    B.add(B.torus(1, .09, 6, 14, Math.PI), 'hat', mix(pc, '#ffffff', .55), 0, HY + .02, 0, { sx: .46, sy: .465, sz: .6 });
    B.both(B.ball(1, 12, 9), EARS, pc, .43, HY + .01, 0, { sx: .1, sy: .17, sz: .17 });
    for (const [x, r] of [[-.05, -.35], [.02, .05], [.07, .45]]) B.add(B.cone(.04, .2, 5), 'hat', n, x, HY + .5, .02, { rz: -r, rx: .35 });
    B.info.top = HY + .4; B.info.label = 2.12;
  },
  raev(B, pc) {
    const h = [0.45, 0.4, 0.39], f = '#f5822a', w = '#fff6ea', d = '#4a2a20';
    body(B, f, w, { w: .33 }); limbs(B, f, d, f, d);
    head(B, h, f);
    B.both(B.ball(1, 11, 8), 'head', w, .24, HY - .12, -.17, { sx: .22, sy: .2, sz: .22 });
    B.add(B.ball(1, 11, 8), 'head', w, 0, HY - .17, -.27, { sx: .22, sy: .16, sz: .2 });
    B.add(B.taper([[0, HY - .1, -.26], [0, HY - .11, -.45], [0, HY - .09, -.6]], t => .19 * (1 - t * .72), 5, 11), 'head', (x, y) => y > HY - .1 ? f : w);
    B.add(B.ball(.062, 9, 7), 'head', '#2a1a1c', 0, HY - .075, -.615, { gloss: 1 });
    eyes(B, h, { el: .13, az: .46, iris: '#3a9d57', brow: d }); mouth(B, HY - .235, -.46, .58);
    B.both(B.taper([[0, 0, 0], [0, .2, 0], [0, .43, .01]], t => .2 * (1 - t) + .012, 6, 10), EARS, (x, y) => y > .24 ? d : f, .27, HY + .24, .03, { rz: -.22, sz: .6 });
    B.both(B.cone(.1, .27, 7), EARS, '#ffd9c4', .3, HY + .37, -.075, { rz: -.24, sz: .35 });
    B.add(B.taper([[0, .06, .28], [0, .06, .5], [.02, .22, .74], [.05, .52, .86], [.06, .84, .8], [.03, 1.04, .66]], t => .04 + .235 * Math.pow(Math.max(0, Math.sin(Math.min(1, t * 1.02 + .01) * Math.PI)), .7) * (0.65 + .4 * t), 16, 11), tailBone, (x, y) => y > .66 ? w : f);
    B.info.top = HY + .42; B.info.label = 2.35;
  },
  snemand(B, pc) {
    const h = [0.42, 0.4, 0.4], w = '#f4fbff', k = '#2b2c3c', f = B.info.feet;
    B.add(B.ball(1, 18, 13), 'body', w, 0, .22, .02, { sx: .43, sy: .4, sz: .4, ao: .16 });
    for (const y of [.12, .3, .46]) B.add(B.ball(.045, 7, 6), 'body', k, 0, y, y > .4 ? -.3 : -.385, { gloss: .5 });
    for (const d of [-1, 1]) {
      const b = d < 0 ? 'armL' : 'armR', m = d < 0 ? 'handL' : 'handR';
      B.add(B.cap(.034, .36, 2, 6), b, '#7a4e30', d * .37, .26, 0);
      B.add(B.ball(.115, 9, 7), m, pc, d * .37, .08, 0); B.add(B.ball(.05, 7, 5), m, pc, d * .3, .12, -.05); B.add(B.torus(.075, .035, 5, 10), m, mix(pc, '#ffffff', .6), d * .37, .155, 0, { rx: Math.PI / 2 });
    }
    B.both(B.ball(1, 10, 8), 'legs', w, .2, .06 + f, -.42, { sx: .15, sy: .15, sz: .17 });
    head(B, h, w, .1); eyes(B, h, { cheek: '#ffb3c0', brow: k, el: .12, iris: '#4fb7e8', cheekEl: -.2 });
    B.add(B.cone(.075, .4, 9), 'head', '#ff8a25', 0, HY - .05, -.59, { rx: -Math.PI / 2 - .05 });
    mouth(B, HY - .2, -.385, 1.05, k);
    B.add(B.cyl(.46, .47, .055, 20), 'hat', k, 0, HY + .31, .02, { rx: .08 });
    B.add(B.cyl(.33, .28, .42, 18), 'hat', k, 0, HY + .53, .04, { rx: .08, ao: .2 });
    B.add(B.cyl(.302, .295, .11, 18), 'hat', pc, 0, HY + .39, .03, { rx: .08 });
    B.both(B.ball(1, 8, 6), 'hat', '#3fae5c', .25, HY + .43, -.2, { sx: .035, sy: .085, sz: .05, rz: -.9 });
    B.add(B.ball(.045, 7, 6), 'hat', '#ff3b3b', .25, HY + .41, -.24, { gloss: 1 });
    B.info.top = HY + .54; B.info.label = 2.35;
  },
  kat(B, pc) {
    const h = [0.46, 0.39, 0.39], f = '#8b8a9e', d = '#55536a', w = '#fdf6f2', pk = '#ffa9b8', l = mix(pc, '#ffffff', .7);
    body(B, f, w, { w: .33 }); limbs(B, f, w, f, w);
    B.both(B.ball(1, 6, 5), 'legs', pk, .18, .1 + B.info.feet, -.66, { sx: .05, sy: .06, sz: .02 });
    for (const y of [.16, .3, .43]) B.add(B.box(.3 - Math.abs(y - .3) * .5, .055, .1, .025), 'body', d, 0, y, .3 - Math.abs(y - .27) * .28);
    head(B, h, f);
    for (const [a, s] of [[-.22, .13], [0, .2], [.22, .13]]) {
      const p = onHead(h, a, 1.02), q = onHead(h, Math.PI + a * 1.6, .55);
      B.add(B.cap(.027, s, 2, 6), 'head', d, p.x, p.y, p.z + .02, { rx: 1.05 }); B.add(B.cap(.03, s + .06, 2, 6), 'head', d, q.x, q.y, q.z, { rx: -.6 });
    }
    B.both(B.ball(1, 10, 8), 'head', w, .075, HY - .15, -.35, { sx: .11, sy: .09, sz: .085 });
    B.add(B.ball(1, 8, 6), 'head', pk, 0, HY - .085, -.425, { sx: .045, sy: .032, sz: .03, gloss: .5 });
    for (const [r, y] of [[.12, 0], [-.12, -.06]]) B.both(B.cap(.009, .26, 1, 4), 'head', '#ffffff', .31, HY - .12 + y, -.33, { rz: Math.PI / 2 + r, ry: .35 });
    eyes(B, h, { iris: '#ffc928', el: .12, az: .45, s: 1.05, brow: null }); mouth(B, HY - .225, -.4, .75);
    B.both(B.taper([[0, 0, 0], [0, .16, 0], [0, .33, 0]], t => .185 * (1 - t) + .015, 5, 10), EARS, f, .3, HY + .24, .02, { rz: -.24, sz: .55 });
    B.both(B.cone(.095, .22, 7), EARS, pk, .335, HY + .36, -.065, { rz: -.26, sz: .35 });
    const c = new THREE.CatmullRomCurve3([[0, .02, .3], [0, .02, .52], [.03, .2, .7], [.03, .5, .74], [-.02, .8, .7], [-.1, 1.0, .74], [-.1, 1.08, .88]].map(p => new THREE.Vector3(...p)));
    for (let i = 0; i < 9; i++) B.add(B.tube([0, .5, 1].map(k => c.getPointAt(Math.min(1, (i + k * 1.12) / 9)).toArray()), .078, 3, 7), tailBone, i % 2 ? d : f);
    B.add(B.ball(.08, 8, 6), 'tail2', d, -.1, 1.08, .88);
    B.add(B.ball(.07, 9, 7), 'body', '#ffcf3a', 0, .5, -.34, { gloss: 1 });
    B.add(B.dome(12, 6), 'hat', pc, 0, HY + .33, .03, { sx: .21, sy: .2, sz: .21 });
    B.add(B.torus(.2, .045, 5, 14), 'hat', l, 0, HY + .345, .03, { rx: Math.PI / 2 }); B.add(B.ball(.075, 8, 6), 'hat', l, 0, HY + .56, .03);
    B.info.top = HY + .4; B.info.label = 2.25;
  },
  elg(B, pc) {
    const h = [0.4, 0.39, 0.38], f = '#7d5030', l = '#c99a6b', d = '#4a2d1b', a = '#e8c48d';
    body(B, f, l, { w: .37, h: .42 }); limbs(B, f, d, f, d, { r: .095 });
    B.add(B.ball(1, 8, 6), 'tail1', l, 0, .12, .37, { sx: .08, sy: .12, sz: .07 });
    head(B, h, f);
    B.add(B.ball(1, 14, 10), 'head', l, 0, HY - .17, -.4, { sx: .25, sy: .2, sz: .24 });
    B.both(B.ball(1, 6, 5), 'head', d, .1, HY - .1, -.61, { sx: .035, sy: .045, sz: .025 });
    eyes(B, h, { el: .3, az: .4, browUp: .38, brow: d }); mouth(B, HY - .24, -.62, 1);
    B.both(B.ball(1, 9, 7), EARS, f, .46, HY + .1, .05, { sx: .17, sy: .075, sz: .06, rz: -.15 });
    B.both(B.ball(1, 7, 5), EARS, l, .47, HY + .1, .005, { sx: .11, sy: .045, sz: .03, rz: -.15 });
    B.add(B.ball(1, 9, 7), 'head', d, 0, HY + .36, -.02, { sx: .15, sy: .1, sz: .16 });
    const L = ['#ff5a4d', '#ffd23f', '#59d96b', '#4db8ff'];
    for (const s of [-1, 1]) { // skovlgevir med lyskæde
      const m = (p) => p.map(([x, y, z]) => [x * s, y + HY, z]);
      B.add(B.taper(m([[.13, .3, .02], [.34, .42, .04], [.55, .5, .05]]), t => .055 + .02 * t, 6, 7), 'hat', a);
      B.add(B.ball(1, 12, 8), 'hat', a, s * .66, HY + .62, .05, { sx: .2, sy: .15, sz: .055, rz: s * .5 });
      for (const [p, q] of [[[.5, .6], [.45, .84]], [[.62, .68], [.61, .95]], [[.74, .7], [.79, .92]], [[.8, .62], [.95, .76]]]) B.add(B.cap(.043, Math.hypot(q[0] - p[0], q[1] - p[1]), 2, 6), 'hat', a, s * (p[0] + q[0]) / 2, HY + (p[1] + q[1]) / 2, .05, { rz: -s * Math.atan2(q[0] - p[0], q[1] - p[1]) });
      [[.28, .33], [.44, .4], [.6, .43], [.76, .5]].forEach(([x, y], i) => B.add(B.ball(.045, 6, 5), 'hat', L[(i + (s > 0 ? 0 : 2)) % 4], s * x, HY + y, .1, { glow: 1, sy: 1.25 }));
      B.add(B.tube(m([[.12, .36, .09], [.28, .37, .1], [.44, .44, .1], [.6, .47, .1], [.76, .54, .1]]), .012, 8, 4), 'hat', '#2f6b45');
    }
    B.info.top = HY + .42; B.info.label = 2.5; B.info.stiffHat = 1;
  },
  robot(B, pc) {
    const c = '#35c4b2', d = '#1f7f7c', g = '#dfe9ee', y = '#ffd04a', f = B.info.feet, A = ['armL', 'armR'], e = '#7dfff0';
    B.add(B.box(.68, .62, .58, .13), 'body', c, 0, .28, .02, { gloss: .8, ao: .25 });
    B.add(B.box(.4, .3, .06, .04), 'body', g, 0, .27, -.28, { gloss: .5 });
    for (const [x, k] of [[-.11, '#ff5a4d'], [0, '#ffd23f'], [.11, '#59d96b']]) B.add(B.ball(.04, 7, 5), 'body', k, x, .3, -.32, { glow: .8 });
    B.both(B.cap(.06, .2, 2, 8), A, g, .4, .3, 0, { gloss: .6 }); B.both(B.ball(.115, 9, 7), HANDS, y, .4, .13, 0, { gloss: .7 }); B.both(B.ball(.1, 9, 7), A, d, .4, .42, 0, { gloss: .5 });
    B.both(B.cap(.07, .24, 2, 8), 'legs', g, .18, .02 + f / 2, -.34, { rx: Math.PI / 2 - f * 1.4 }); B.both(B.box(.21, .26, .16, .06), 'legs', d, .18, .1 + f, -.56, { gloss: .5 });
    B.add(B.cyl(.16, .16, .1, 10), 'body', g, 0, .62, 0);
    B.add(B.box(.86, .7, .72, .19), 'head', c, 0, HY + .02, 0, { gloss: .9, ao: .15 });
    B.add(B.box(.7, .5, .08, .04), 'head', '#13283a', 0, HY + .01, -.35, { gloss: 1 });
    B.info.eyeY = HY + .06; B.info.eyeZ = -.4; B.info.mouthY = HY - .13; B.info.mouthZ = -.4;
    for (const s of [-1, 1]) {
      B.add(B.ball(1, 12, 9), 'eyes', e, s * .17, HY + .06, -.39, { sx: .095, sy: .12, sz: .025, glow: 1 }); B.add(B.ball(1, 8, 6), 'pupils', '#13283a', s * .155, HY + .05, -.41, { sx: .045, sy: .06, sz: .015 }); B.add(B.ball(1, 5, 4), 'pupils', '#ffffff', s * .155 - .02, HY + .08, -.425, { sx: .02, sy: .023, sz: .01, glow: 1 });
      for (const r of [-1, 1]) B.add(B.box(.045, .24, .03, .01), 'dizzy', '#ff7d6b', s * .17, HY + .06, -.4, { rz: r * .785, glow: 1 });
      B.add(B.ball(1, 8, 6), 'head', '#ff8fa8', s * .27, HY - .1, -.388, { sx: .05, sy: .032, sz: .012, glow: .7 });
    }
    B.add(B.torus(.08, .018, 5, 10, Math.PI), 'smile', e, 0, HY - .1, -.395, { rz: Math.PI, glow: 1 }); B.add(B.ball(1, 10, 7), 'yell', e, 0, HY - .14, -.395, { sx: .08, sy: .065, sz: .015, glow: 1 });
    B.both(B.cyl(.13, .13, .1, 12), EARS, y, .46, HY, 0, { rz: Math.PI / 2, gloss: .8 });
    B.add(B.cyl(.1, .15, .08, 10), 'head', d, 0, HY + .39, 0); B.add(B.cap(.022, .26, 1, 6), 'hat', g, 0, HY + .53, 0); B.add(B.ball(.115, 10, 8), 'hat', pc, 0, HY + .74, 0, { glow: .75, gloss: 1 });
    B.add(B.cyl(.035, .035, .2, 8), 'key', y, 0, .32, .4, { rx: Math.PI / 2, gloss: .8 }); B.both(B.torus(.095, .035, 6, 12), 'key', y, .12, .32, .52, { gloss: 1 });
    for (const x of [-.24, -.08, .08, .24]) B.add(B.box(.07, .3, .03, .012), 'head', d, x, HY + .02, .355);
    B.info.top = HY + .4; B.info.label = 2.35;
  },
};
export function buildChar(B, id, pc) { const v = famParts(id); if (v) buildFamily(B, v, pc); else (CHARS[id] || CHARS.nisse)(B, pc); scarf(B, pc, id === 'robot' ? .25 : .27); }

// Ting der kun vises indimellem: sne, stjerner, gås
export function buildExtras(B, pc) {
  const w = { foraar: '#8a5c38', sommer: '#7fd0ff', efteraar: '#c6cc5a' }[aar.nu] || '#f3faff', T = B.info.top, G = '#ffffff', o = '#ff9626';
  B.add(B.ball(1, 14, 10), 'snowHead', w, 0, HY, -.04, { sx: .56, sy: .5, sz: .56, ao: .15 });
  for (const [x, y, z, r] of [[-.3, .3, .1, .2], [.28, .33, 0, .22], [0, .42, .12, .2], [.35, -.1, .25, .2], [-.38, -.05, .2, .2]]) B.add(B.ball(r, 8, 6), 'snowHead', w, x, HY + y, z);
  for (const s of [-1, 1]) {
    const x = s * .2;
    B.add(B.ball(1, 10, 8), 'snowHead', '#ffffff', x, HY + .06, -.535, { sx: .13, sy: .15, sz: .06, glow: .3 }); B.add(B.ball(1, 8, 6), 'snowHead', '#1d1a26', x * .9, HY + .05, -.585, { sx: .068, sy: .085, sz: .03, gloss: 1 }); B.add(B.ball(.022, 5, 4), 'snowHead', '#ffffff', x * .9 - .025, HY + .09, -.61, { glow: 1 });
  }
  B.add(B.ball(1, 14, 10), 'snowBody', w, 0, .2, 0, { sx: .55, sy: .46, sz: .55, ao: .2 });
  B.add(B.ball(1, 9, 7), 'snowBody', w, .15, .06, -.42, { sx: .3, sy: .22, sz: .26 }); B.add(B.ball(1, 9, 7), 'snowBody', w, -.2, .05, -.38, { sx: .28, sy: .24, sz: .26 });
  B.add(B.torus(.36, .11, 6, 16), 'snowBody', pc, 0, .6, 0, { rx: Math.PI / 2 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; B.add(B.star(i % 2 ? .13 : .17), 'stars', i % 2 ? '#fff3a8' : '#ffcf1f', Math.sin(a) * .66, HY + .38 + (i % 2) * .08, Math.cos(a) * .66, { ry: a, glow: .8 }); }
  B.add(B.ball(1, 12, 9), 'goose', G, 0, T + .17, .05, { sx: .21, sy: .19, sz: .3, ao: .18 }); B.add(B.cone(.13, .26, 7), 'goose', G, 0, T + .24, .38, { rx: 1.05, sz: .5 });
  B.both(B.ball(1, 9, 7), ['gwL', 'gwR'], '#e6eef5', .32, T + .22, .08, { sx: .19, sy: .045, sz: .17 });
  B.both(B.ball(1, 6, 5), 'goose', o, .12, T + .01, -.16, { sx: .07, sy: .03, sz: .1 });
  B.add(B.taper([[0, T + .22, -.15], [0, T + .4, -.25], [0, T + .58, -.2]], t => .095 - .03 * t, 6, 8), 'gneck', G);
  B.add(B.ball(1, 10, 8), 'gneck', G, 0, T + .64, -.22, { sx: .115, sy: .11, sz: .13 }); B.add(B.cone(.065, .2, 7), 'gneck', o, 0, T + .62, -.41, { rx: -Math.PI / 2, sz: .7 });
  B.both(B.ball(.026, 6, 5), 'gneck', '#1d1a26', .092, T + .67, -.28, { gloss: 1 });
}
