// Familiens egne figurer: bygges af koden i FAM (alder, hud, hår, hårfarve, ansigt, hue, trøje).
import * as THREE from 'three';
import { HUD, HAARFARVE, TROJE } from './defs.js';
import { mix } from './racers-build.js';
import { HEAD_Y as HY, onHead, eyes, mouth, limbs } from './racers-chars.js';

const TAU = Math.PI * 2, st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// Fælles valg så ikon og 3D altid ligner hinanden
export function famLook([alder, hud, haar, hf, ansigt, hue, troje]) {
  const skin = HUD[hud], hair = HAARFARVE[hf], dark = hud > 2;
  return {
    alder, haar, hue, skin, hair, knit: TROJE[troje],
    pat: troje === 2 ? '#c5322b' : '#fff8ee', pat2: ['#2c6a4a', '#ffd24a', '#2f6fd0', '#ffd24a', '#ffd24a', '#8d3fc4', '#ffd24a', '#a8321f'][troje],
    hat: hue === 1 ? '#e0322b' : ['#2f7fe0', '#e5392f', '#7a45c9', '#ffc62b', '#19b8b8', '#7a45c9', '#ff8a1f', '#2f7fe0'][troje],
    iris: dark || hf < 2 ? ['#6b3f22', '#7a4a26', '#56351f'][(hud + hf) % 3] : ['#3f8fd8', '#4a9a5c', '#4d86b8'][(hud + hf) % 3],
    cheek: mix(skin, dark ? '#e0452f' : '#ff5a55', dark ? .24 : .3), line: mix(skin, '#5a2413', dark ? .42 : .34), nose: mix(skin, '#ff5a45', dark ? .16 : .24),
    brow: hf > 5 ? mix(hair, '#8b8078', .3) : mix(hair, '#2a1a14', hf > 2 ? .25 : .1), lip: mix(skin, '#7a1f2c', .82),
    glasses: ansigt === 1 || ansigt === 5, beard: ansigt === 2 || ansigt === 5, stache: ansigt === 2 || ansigt === 3 || ansigt === 5, freckles: ansigt === 4,
    rim: ['#e0393e', '#33303f', '#b8862f'][alder],
  };
}

/** Skal uden på hovedet mellem kanterne hi(a) og lo(a) (a = |azimut|). Kanterne følger nettets rækker og dykker ind under huden, så hårgrænsen er blød med få trekanter. */
function shell(B, h, hi, lo, kf, bone, color, o = {}) {
  const W = B.seg(o.w || 30), R = o.r || 7, P = [], I = [], us = [];
  if (!o.top) us.push([0, -.09, .93], [0, 0, 1.03]);
  for (let j = 0; j <= R; j++) us.push([o.top || o.bot ? j / R * (o.top ? .93 : 1) + (o.top ? 0 : .07 * (1 - j / R)) : .1 + j / R * .8, 0, 0]);
  if (!o.bot) us.push([1, 0, 1.03], [1, .09, .93]);
  for (const [u, off, k0] of us) for (let i = 0; i <= W; i++) {
    const az = -Math.PI + i / W * TAU, a = Math.abs(az), H = hi(a, az), L = lo(a, az), el = H + (L - H) * u - off, k = k0 ? Math.min(k0, kf(a, el, u)) : kf(a, el, u);
    P.push(Math.sin(az) * Math.cos(el) * h[0] * k, HY + Math.sin(el) * h[1] * k, -Math.cos(az) * Math.cos(el) * h[2] * k - .02);
  }
  const dep = (q) => Math.hypot(P[q * 3] / h[0], (P[q * 3 + 1] - HY) / h[1], (P[q * 3 + 2] + .02) / h[2]);
  for (let j = 0; j < us.length - 1; j++) for (let i = 0; i < W; i++) {
    const a = j * (W + 1) + i, b = a + 1, c = a + W + 1, d = c + 1;
    if (Math.max(dep(a), dep(b), dep(c), dep(d)) < .97) continue; // gemt under huden
    if (!(o.top && j === 0)) I.push(a, b, c); if (!(o.bot && j === us.length - 2)) I.push(b, d, c);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal, v = new THREE.Vector3();
  for (let j = 0; j < us.length; j++) { const a = j * (W + 1), b = a + W; v.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  if (o.top) for (let i = 0; i <= W; i++) N.setXYZ(i, 0, 1, 0);
  if (o.bot) for (let i = 0, q = (us.length - 1) * (W + 1); i <= W; i++) N.setXYZ(q + i, 0, -1, 0);
  B.add(g, bone, color, 0, 0, 0, { gloss: o.gloss || 0 });
}
const TOP = () => Math.PI / 2, BOT = () => -Math.PI / 2;

export function buildFamily(B, v, pc) {
  const L = famLook(v), { alder, haar, hue, skin, hair, knit } = L, kid = alder === 0, old = alder === 2, cap = hue === 1 || hue === 2;
  const h = kid ? [.45, .42, .42] : old ? [.44, .41, .41] : [.42, .42, .405];
  B.info.k = kid ? .84 : 1; B.info.hk = kid ? 1.13 : 1; B.info.stiffHat = 1;

  // krop: strikketrøje med nordisk bort
  const w = kid ? .32 : old ? .41 : .355, d = kid ? .29 : old ? .37 : .315, bh = old ? .42 : .4;
  B.add(B.ball(1, 16, 12), 'body', knit, 0, .27, .02, { sx: w, sy: bh, sz: d, ao: .22 });
  const ring = (y, r, c) => { const q = Math.sqrt(1 - ((y - .27) / bh) ** 2); B.add(B.torus(1, r, 4, 20), 'body', c, 0, y, .02, { rx: Math.PI / 2, sx: w * q, sy: d * q, sz: .32 }); };
  ring(.21, .05, L.pat); ring(.43, .05, L.pat); ring(-.02, .09, mix(knit, '#000000', .22));
  const n = 10; for (let i = 0; i < n; i++) {
    const a = (i + .5) / n * TAU, s = Math.sin(a), c = Math.cos(a);
    B.add(B.box(.105, .105, .03, .01), 'body', L.pat, s * w * 1.0, .32, .02 + c * d * 1.0, { ry: Math.atan2(s / w, c / d), rz: Math.PI / 4 });
    B.add(B.box(.045, .045, .03, .01), 'body', L.pat2, s * w * 1.025, .32, .02 + c * d * 1.025, { ry: Math.atan2(s / w, c / d), rz: Math.PI / 4 });
  }
  limbs(B, knit, pc, ['#3f5f9a', '#36405c', '#6b5344'][alder], ['#c8452f', '#4b3126', '#4b3126'][alder], { cuff: L.pat, w: w - .02, r: old ? .096 : .088 });
  B.both(B.torus(.09, .018, 4, 10), ['armL', 'armR'], L.pat, w - .02, .33, 0, { rx: Math.PI / 2 });

  // ansigt
  B.add(B.ball(1, 20, 14), 'head', skin, 0, HY, -.02, { sx: h[0], sy: h[1], sz: h[2], glow: .3 });
  const eo = kid ? { s: 1.16, el: .0, az: .44, browUp: .47 } : old ? { s: .9, el: .06, az: .41, browUp: .39 } : { s: .98, el: .07, az: .42, browUp: .41 };
  eyes(B, h, { ...eo, soft: true, iris: L.iris, brow: L.brow, cheek: L.cheek, cheekEl: kid ? -.36 : -.27, cheekAz: kid ? .8 : .76 });
  if (old) B.both(B.cap(.03, .1, 2, 6), 'brows', L.brow, .165, B.info.eyeY + .175, -.375, { rz: Math.PI / 2 - .12, ry: -.42 });
  const on = (g, bone, c, az, el, k, sc, rz = 0, ex) => { const p = onHead(h, az, el, k); B.add(g, bone, c, p.x, p.y, p.z, { q: p.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rz)), sx: sc[0], sy: sc[1], sz: sc[2], ...ex }); };
  for (const s of [-1, 1]) { // øjenlåg og vippekant giver et varmt blik
    if (!kid) on(new THREE.SphereGeometry(1, B.seg(14), 4, 0, TAU, 0, old ? 1.02 : .86), 'eyes', mix(skin, L.line, .28), eo.az * s, eo.el, .985, [.124 * eo.s, .152 * eo.s, .1], s * -.16);
    if (kid) on(B.torus(1, .11, 4, 12, Math.PI * .8), 'eyes', '#33222a', eo.az * s, eo.el, 1.02, [.112 * eo.s, .142 * eo.s, .2], Math.PI * .1);
    else on(B.torus(1, .1, 4, 10, Math.PI * .8), 'eyes', '#3a2730', eo.az * s, eo.el + (old ? .1 : .135), 1.12, [.112 * eo.s, (old ? .05 : .07) * eo.s, .2], Math.PI * .1 - s * .16);
    B.add(B.ball(1, 9, 7), 'head', skin, s * h[0] * .985, HY - .05, .0, { sx: .07, sy: .105, sz: .075, glow: .3 }); B.add(B.ball(1, 6, 5), 'head', L.cheek, s * h[0] * 1.09, HY - .05, -.03, { sx: .03, sy: .06, sz: .045 });
    if (old) { // smilerynker
      for (const [e, r] of [[.0, .35], [-.09, 0], [-.18, -.35]]) on(B.cap(.009, .055, 1, 4), 'head', L.line, s * (eo.az + .4), eo.el + e + .06, 1.0, [1, 1, 1], Math.PI / 2 + s * r);
      on(B.torus(.12, .011, 4, 8, 1.5), 'head', L.line, s * .36, -.33, .995, [1, 1, 1], s > 0 ? -.75 : Math.PI + .75 - 1.5);
    }
    if (L.freckles) for (const [a, e] of [[.2, -.2], [.32, -.29], [.42, -.17], [.55, -.27], [.68, -.14]]) on(B.ball(.017, 5, 4), 'head', mix(skin, '#8a3d1a', .6), s * a, e - (kid ? .1 : .03), 1.0, [1, 1, .4]);
  }
  const ne = eo.el - (kid ? .2 : .17), nr = kid ? .058 : old ? .09 : .072; on(B.ball(1, 10, 8), 'head', L.nose, 0, ne, 1.02, [nr * 1.12, nr, nr], 0, { gloss: .25 });
  const my = kid ? -.215 : -.2, mz = -.02 - h[2] * Math.sqrt(1 - (my / h[1]) ** 2) - .012; mouth(B, HY + my, mz, 1.15, null);
  const mr = kid ? .125 : .14, ma = 1.05; B.add(B.torus(mr, .015, 5, 14, ma * 2), 'smile', L.lip, 0, HY + my + mr - .035, mz + .004, { rz: -Math.PI / 2 - ma });
  B.both(B.ball(.021, 6, 5), 'smile', L.lip, Math.sin(ma) * mr, HY + my + mr - .035 - Math.cos(ma) * mr, mz + .008);
  B.add(B.box(.11, .034, .03, .012), 'yell', '#ffffff', 0, HY + my + .04, mz - .022);
  if (kid) B.add(B.box(.02, .036, .03, .004), 'yell', '#6d1f2b', .012, HY + my + .038, mz - .026); // mælketand mangler

  if (L.glasses) {
    const R = .15 * (kid ? 1.06 : 1), k = 1.13;
    for (const s of [-1, 1]) {
      on(B.torus(1, .105, 5, 18), 'head', L.rim, eo.az * s, eo.el, k, [R, R * 1.04, .16], 0, { gloss: .8 });
      const p = onHead(h, eo.az * s, eo.el, k), x0 = p.x + s * R * .9, z0 = p.z + .06, x1 = s * (h[0] + .035), z1 = .0, len = Math.hypot(x1 - x0, z1 - z0);
      B.add(B.box(.022, .03, len, .005), 'head', L.rim, (x0 + x1) / 2, p.y + .03, (z0 + z1) / 2, { ry: Math.atan2(x1 - x0, z1 - z0) });
    }
    const p = onHead(h, 0, eo.el + .06, 1.13); B.add(B.box(.08, .025, .025, .005), 'head', L.rim, 0, p.y, p.z - .0, { gloss: .8 });
  }
  const strand = (c) => (x, y, z) => mix(c, Math.sin(Math.atan2(x, -z) * 11 + y * 5) > 0 ? '#ffffff' : '#000000', .07), hc = strand(hair);
  if (L.beard) shell(B, h, (a) => (a < .42 ? -.68 + a * .2 : a < 1.3 ? -.596 + (a - .42) * .72 : Math.max(-1.3, .04 - (a - 1.3) * 2.4)), BOT, (a, el) => 1.03 + (.1 + (old ? .17 : .08) * st(-.5, -1.1, el) * st(1.3, 0, a)) * st(1.8, 1.35, a), 'head', hc, { bot: true, r: 5 });
  if (L.stache) for (const s of [-1, 1]) B.add(B.taper([[0, HY - .125, -.425], [s * .09, HY - .125, -.44], [s * .18, HY - .165, -.4], [s * .245, HY - .135, -.36]], (t) => .058 * Math.sin(Math.PI * (.3 + t * .68)) + .008, 7, 7), 'head', L.beard ? mix(hair, '#ffffff', .1) : hair);

  buildHair(B, h, L, { kid, old, cap, on, hc });
  buildHat(B, h, L);
  B.info.top = HY + (hue === 1 ? .5 : hue === 2 ? .52 : hue === 5 ? .5 : .46); B.info.label = (hue === 1 || hue === 2 || hue === 5 ? 2.4 : 2.25) - (kid ? .12 : 0);
}

const EAR = ['earL', 'earR'];
function buildHair(B, h, L, { kid, old, cap, on, hc }) {
  const { haar, hair, hue } = L, dk = mix(hair, '#000000', .14), band = L.pat2 === '#ffd24a' ? '#ff5a6e' : L.pat2;
  // hårgrænse: el som funktion af az. front = pandehår, side = tinding, nape = nakke
  const cut = (front, side, nape, thick, part = 0, sweep = 0) => shell(B, h, TOP, (a, az) => {
    const f = front + sweep * az + part * st(.4, 0, a);
    return f + (side - f) * st(.62, 1.12, a) + (nape - side) * st(1.3, 1.75, a);
  }, (a, el) => thick + (cap ? -.02 : .05 * st(.3, 1.2, el)), 'head', hc, { top: true, gloss: .12 });
  const F = cap ? .42 : hue === 4 ? .5 : .56;
  if (haar === 7) {
    if (kid) { if (!cap) for (const [x, r] of [[0, 0], [.05, .5], [-.05, -.5]]) B.add(B.taper([[0, 0, 0], [0, .1, -.01], [.03, .16, -.05]], (t) => .032 * (1 - t) + .006, 5, 5), 'head', hair, x * .4, HY + h[1] * .97, -.02, { rz: -r }); return; }
    if (old) { shell(B, h, (a) => .1 + .32 * st(1.15, 1.6, a), (a) => .02 - .6 * st(1.3, 1.8, a), (a) => 1.0 + .13 * st(1.15, 1.4, a), 'head', hc); for (const s of [-1, 1]) on(B.ball(1, 8, 7), 'head', hair, s * 1.5, .2, 1.06, [.12, .12, .085]); return; }
    shell(B, h, TOP, (a) => .75 - .75 * st(.6, 1.1, a) - .6 * st(1.3, 1.75, a), () => 1.012, 'head', mix(L.skin, hair, .42), { top: true }); return;
  }
  if (haar === 0) {
    cut(F, .02, -.62, 1.09, 0, cap ? 0 : -.16);
    if (!cap && hue !== 4) for (const [a, e, r, s] of [[-.5, .78, .9, .15], [-.18, .82, 1.0, .17], [.16, .84, 1.1, .16], [.45, .82, 1.2, .13]]) on(B.ball(1, 8, 6), 'head', hair, a, e, 1.07, [.085, s, .06], r);
  } else if (haar === 1) {
    cut(F, -.15, -.35, 1.1, cap ? .05 : .22);
    B.add(B.ball(1, 16, 11), 'hair', hc, 0, HY - .15, .13, { sx: h[0] * 1.13, sy: .54, sz: .35 });
    B.both(B.taper([[.33, HY + .24, -.17], [.4, HY + .02, -.13], [.385, HY - .24, -.1], [.31, HY - .47, -.13]], (t) => .125 * Math.sin(Math.PI * (.22 + t * .72)) + .012, 9, 8), EAR, hair, 0, 0, 0);
    B.info.hairY = .1; B.info.hairZ = .15;
  } else if (haar === 2) {
    cut(F, .0, -.65, 1.12);
    const N = 34; for (let i = 0; i < N; i++) { // jævnt fordelte krøller
      const y = 1 - (i + .5) / N * 1.62, el = Math.asin(y), az = ((i * 2.39996) % TAU) - Math.PI, a = Math.abs(az);
      if (el < (a < .75 ? .55 : a < 1.25 ? .1 : -.6) || (cap && el > .1) || (hue === 5 && el > 1.1)) continue;
      on(B.ball(1, 8, 6), 'head', i % 3 ? hair : dk, az, el, 1.16, [.155, .15, .13]);
    }
    if (cap) for (const a of [-.55, -.2, .15, .5]) on(B.ball(1, 7, 6), 'head', hair, a, .46, 1.05, [.085, .075, .06]);
  } else if (haar === 3) {
    cut(F, .0, -.72, 1.08, cap ? .05 : .2);
    for (const s of [-1, 1]) {
      const b = s < 0 ? 'earL' : 'earR', P = [[.44, -.1, .1], [.5, -.23, .08], [.52, -.36, .04], [.51, -.48, 0]];
      P.forEach(([x, y, z], i) => B.add(B.ball(1, 8, 6), b, i % 2 ? dk : hair, s * x, HY + y, z, { sx: .128 - i * .009, sy: .1, sz: .12 - i * .009, rz: s * .25 }));
      B.add(B.torus(.05, .03, 5, 9), b, band, s * .505, HY - .555, -.01, { rx: Math.PI / 2 }); B.add(B.cone(.065, .15, 7), b, hair, s * .5, HY - .635, -.015, {});
    }
  } else if (haar === 4) {
    cut(F, .06, -.55, 1.06, 0, .1);
    const [y, z, r] = cap ? [-.02, .5, .165] : [.42, .25, .2];
    B.add(B.ball(1, 13, 10), 'head', hc, 0, HY + y, z, { sx: r * 1.08, sy: r, sz: r }); B.add(B.torus(r * .66, .035, 5, 14), 'head', band, 0, HY + y - (cap ? 0 : .13), z - (cap ? .12 : .085), { rx: cap ? 0 : 1.05 });
  } else if (haar === 5) {
    cut(F + .04, .0, -.6, 1.1);
    const T = [[-.6, .62, .2], [-.2, .66, .23], [.2, .62, .2], [.58, .66, .2], [-1.2, .5, .2], [1.2, .5, .2], [-.5, 1.1, .24], [.5, 1.1, .24], [2.9, 1.2, .24], [-1.8, .75, .22], [1.8, .75, .22], [-2.6, .55, .22], [2.6, .55, .22], [-1.9, .15, .2], [1.9, .15, .2], [3.1, .15, .22], [-2.5, -.2, .19], [2.5, -.2, .19], [3.1, -.45, .18]];
    for (const [a, e, l] of T) {
      if (hue === 5 && e > 1) continue;
      if (cap && e > .3) continue; if (hue > 3 && Math.abs(a) < .7 && e < .7 && hue === 4) continue;
      const p = onHead(h, a, e, 1.04), o = new THREE.Vector3(p.x, (p.y - HY) + .12, p.z).normalize(), front = Math.abs(a) < .7 && e < .7;
      if (front) o.set(a * .6 + .35, .1, -.9).normalize();
      B.add(B.cone(.115, l * 1.5, 7), 'head', hc, p.x + o.x * l * .45, p.y + o.y * l * .45, p.z + o.z * l * .45, { q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), o) });
    }
    if (cap) for (const a of [-.45, -.1, .28]) on(B.cone(.075, .2, 6), 'head', hair, a, .4, 1.04, [1, 1, .6], Math.PI - .4);
  } else if (haar === 6) {
    cut(F, .06, -.55, 1.07, 0, -.12);
    const y = cap ? -.08 : .26, z = cap ? .4 : .38; B.info.hairY = y; B.info.hairZ = z;
    B.add(B.torus(.075, .04, 5, 11), 'hair', band, 0, HY + y, z + .03, { rx: -.35 });
    B.add(B.taper([[0, HY + y, z - .02], [0, HY + y + .05, z + .16], [0, HY + y - .1, z + .3], [0, HY + y - .34, z + .3], [0, HY + y - .54, z + .4]], (t) => .05 + .1 * Math.sin(Math.PI * Math.min(1, .1 + t * .92)) - .04 * t, 12, 10), 'hair', hc);
  }
  if (!cap && hue !== 4 && (haar === 4 || haar === 6)) on(B.ball(1, 8, 6), 'head', hair, .12, .74, 1.05, [.2, .07, .05], -.25);
}

function buildHat(B, h, L) {
  const c = L.hat, l = mix(c, '#ffffff', .72), big = L.haar === 2 ? 1.25 : L.haar === 1 && L.hue === 4 ? 1.09 : L.haar === 5 ? 1.1 : 1.0, hc = [h[0] * 1.12, h[2] * 1.13];
  if (L.hue === 1 || L.hue === 2) {
    const rim = L.hue === 1 ? '#ffffff' : l, y = L.alder ? .2 : .235;
    B.add(B.torus(1, .155, 7, 22), 'hat', rim, 0, HY + y, -.02, { rx: Math.PI / 2 + .13, sx: hc[0] * .955, sy: hc[1] * .955, sz: .52 });
    if (L.hue === 1) {
      B.add(B.taper([[0, HY + y - .03, -.02], [0, HY + .38, .0], [.02, HY + .62, .08], [.08, HY + .78, .25], [.15, HY + .74, .43], [.19, HY + .56, .53]], (t) => .425 * Math.pow(1 - t, .8) + .045, 16, 16), (x, yy, z) => ['hat', 'hatTip', Math.min(1, Math.max(0, (yy - HY - .4 + z * .6) / .4))], c);
      B.add(B.ball(.125, 10, 8), 'hatTip', '#ffffff', .19, HY + .5, .54);
    } else {
      B.add(B.dome(20, 8), 'hat', (x, yy, z) => (Math.sin(Math.atan2(x, z) * 10) > .2 ? c : mix(c, '#000000', .1)), 0, HY + y, -.02, { sx: hc[0], sy: .43, sz: hc[1], rx: .13 });
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; B.add(B.box(.075, .075, .03, .01), 'hat', l, Math.sin(a) * hc[0] * .955, HY + y + .15 - Math.cos(a) * .055, -.02 + Math.cos(a) * hc[1] * .955, { ry: a, rz: Math.PI / 4 }); }
      B.add(B.ball(.14, 11, 9), 'hat', l, 0, HY + y + .5, 0);
    }
  } else if (L.hue === 3) {
    B.add(B.torus(1, .07, 6, 18, Math.PI), 'hat', L.rim, 0, HY - .02, 0, { sx: h[0] * 1.13 * big, sy: h[1] * 1.2 * big, sz: .7, gloss: .5 });
    B.both(B.ball(1, 13, 10), 'hat', c, h[0] * (L.haar === 2 ? 1.2 : 1.08), HY - .04, 0, { sx: .115, sy: .175, sz: .17 }); B.both(B.ball(1, 9, 7), 'hat', l, h[0] * (L.haar === 2 ? 1.2 : 1.08) + .085, HY - .04, 0, { sx: .05, sy: .09, sz: .09 });
  } else if (L.hue === 4) {
    const k = 1.1 * big; B.add(B.torus(1, .1, 6, 24), 'hat', c, 0, HY + .15, -.02, { rx: Math.PI / 2 + .2, sx: h[0] * k * .93, sy: h[2] * k * .96, sz: 1.0 });
    B.add(B.torus(1, .03, 4, 24), 'hat', l, 0, HY + .15, -.02, { rx: Math.PI / 2 + .2, sx: h[0] * k * 1.015, sy: h[2] * k * 1.045, sz: .7 });
  } else if (L.hue === 5) {
    const y = HY + .4 + (big - 1) * .35, g = '#ffc93a'; B.add(new THREE.CylinderGeometry(.265, .235, .14, B.seg(18), 1, true), 'hat', g, 0, y, -.02, { gloss: 1 }); B.add(new THREE.CylinderGeometry(.235, .265, .14, B.seg(18), 1, true), 'hat', mix(g, '#8a5a00', .35), 0, y, -.02, { rx: Math.PI });
    B.add(B.torus(.24, .032, 5, 18), 'hat', g, 0, y - .07, -.02, { rx: Math.PI / 2, gloss: 1 });
    for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * TAU + Math.PI / 7 * (1); B.add(B.cone(.095, .18, 9), 'hat', g, Math.sin(a) * .255, y + .13, -.02 + Math.cos(a) * .255, { ry: a, sz: .35, gloss: 1 }); B.add(B.ball(.034, 6, 5), 'hat', i % 2 ? '#ff4b5e' : '#4db8ff', Math.sin(a) * .265, y + .225, -.02 + Math.cos(a) * .265, { gloss: 1 }); }
  }
}
