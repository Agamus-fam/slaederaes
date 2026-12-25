// Huse, træer, folk og pynt. Lokalt system: facaden vender mod +Z, y=0 er fortovet.
import { mix, mul, SHOPS } from './world-kit.js';
import * as A from './world-aar.js';
export const SNOW = '#f3f8ff', SNOWB = '#c3d6f7', STONE = '#8d87a3', WOOD = '#6b4030', GOLD = '#ffc545';
export const BULBS = ['#ffd257', '#ff5a4a', '#59d98a', '#5ab8ff', '#ff8ad0'];
export const HOUSE = ['#c8412f', '#e0a02f', '#2f8f8a', '#e58a9b', '#f0d9b0', '#4f7fb5', '#d9713a', '#8a4a7d', '#7fa65a', '#eebf4a'];
export const NYHAVN = ['#d9382e', '#f2b72e', '#2f7fc2', '#f07f3a', '#f3e3c0', '#1f9a8c', '#e86f8f', '#5a9e4f'];
const ROOF = ['#a5432f', '#5b4a6e', '#8a3b30', '#3f5670'];
const pick = (r, a) => a[Math.floor(r() * a.length)];

/** Saddeltag. axis 'z' = gavl mod gaden, 'x' = langs gaden */
export function roof(k, w, d, H, rh, col, axis = 'z', snow = SNOW) {
  const W = axis === 'z' ? w : d, D = axis === 'z' ? d : w, L = Math.hypot(W / 2 + .35, rh), a = Math.atan2(rh, W / 2);
  k.at(0, H, 0, axis === 'z' ? 0 : Math.PI / 2, () => {
    for (const s of [-1, 1]) {
      k.box(s * (W / 4 + .15), rh / 2 - .18, 0, L, .24, D + .5, col, { rz: -s * a });
      k.soft(s * (W / 4 + .02), rh / 2 + .06, 0, L * .94, .5, D + .3, SNOW, { rz: -s * a, top: snow });
    }
    if (k.bar) k.box(0, rh - .2, 0, .5, .3, D + .5, mul(col, .8)); k.soft(0, rh - .12, 0, .9, .55, D + .45, SNOW);
  });
}
function chimney(k, x, y, z, smoke) { k.box(x, y, z, .8, 1.7, .8, '#8d4334'); k.soft(x, y + 1.6, z, 1.05, .4, 1.05, SNOW); if (smoke) k.smoke(x, y + 2, z); }
export function awning(k, x, y, z, w, c1, c2 = '#fff3e0') { const n = Math.max(4, Math.round(w / .6)); for (let i = 0; i < n; i++) { const a = x - w / 2 + i * w / n, b = a + w / n, c = i % 2 ? c1 : c2; k.poly([[a, y, z], [b, y, z], [b, y - .55, z + 1.2], [a, y - .55, z + 1.2]], c); k.poly([[a, y - .55, z + 1.2], [b, y - .55, z + 1.2], [b, y - .85, z + 1.22], [a, y - .85, z + 1.22]], c); } k.soft(x, y - .16, z + .35, w * .98, .28, .8, SNOW, { rx: .43 }); }

/** Et helt gadehus. o:{w,h,d,style:'trin'|'gavl'|'langs'|'bindv',col,shop,up(-1|1: siden opad bakken),lights,dim} */
export function house(k, r, o) {
  const { w, h, d } = o, col = o.col || pick(r, HOUSE), rc = pick(r, ROOF), z = d / 2, st = o.style || 'gavl', T = o.dim ?? 1, wall = st === 'bindv' ? '#f7ead0' : col, up = o.up || 1;
  k.box(0, -4, 0, w + .25, 4.5, d + .25, STONE, { top: '#a9a3bb' });
  k.box(0, .5, 0, w, h - .5, d, mul(wall, .72), { top: wall });
  const rh = st === 'langs' ? d * .42 : w * .62, axis = st === 'langs' ? 'x' : 'z';
  roof(k, w, d, h, rh, rc, axis);
  if (axis === 'z') k.poly([[-w / 2, h, z], [w / 2, h, z], [0, h + rh, z]], wall).poly([[w / 2, h, -z], [-w / 2, h, -z], [0, h + rh, -z]], wall);
  else for (const s of [-1, 1]) k.poly([[s * w / 2, h, z], [s * w / 2, h, -z], [s * w / 2, h + rh, 0]], wall);
  if (st === 'trin') { const n = 4, sw = w / 2 / n; for (let i = 0; i < n; i++) { const ww = w - i * 2 * sw + .3, y = h - .4 + i * (rh + .8) / n; k.box(0, y, z + .02, ww, (rh + .8) / n + .5, .55, mix(wall, '#ffffff', .12)); for (const s of [-1, 1]) k.soft(s * (ww / 2 - sw * .5), y + (rh + .8) / n + .4, z + .02, sw + .1, .36, .8, SNOW); } k.soft(0, h + rh + .85, z + .02, sw * 2 + .4, .4, .85, SNOW); }
  if (st === 'bindv') { const B = '#7a3527', q = z + .06; for (const x of [-w / 2 + .15, -w / 6, w / 6, w / 2 - .15]) k.box(x, .5, q, .26, h - .5, .12, B); for (let y = 3.2; y <= h; y += 2.7) k.box(0, y - .1, q, w, .26, .14, B); k.beam([-w / 2, h, q], [0, h + rh, q], .15, B).beam([w / 2, h, q], [0, h + rh, q], .15, B).beam([0, h, q], [0, h + rh, q], .12, B); for (const s of [-1, 1]) k.beam([s * w / 2, 3.3, q], [s * w / 6, 5.8, q], .11, B); }
  else { k.box(0, h - .25, z + .05, w + .2, .3, .3, '#fff3df'); }
  // stueetage
  const F = 3.1, lit = () => r() < .8 ? Math.floor(r() * 6) : 6 + Math.floor(r() * 2);
  if (o.shop != null) {
    k.tex('butik' + (o.shop % 5), -w * .12, 1.75, z + .09, w * .66, 2.3, 0, T); k.tex('dor' + Math.floor(r() * 4), w * .36, 1.75, z + .09, 1.35, 2.35, 0, T);
    k.box(0, 3.1, z + .12, Math.min(w * .84, 5.6), 1.0, .16, WOOD); k.tex('skilt' + (o.shop % SHOPS.length), 0, 3.6, z + .23, Math.min(w * .8, 5.4), .98, 0, T);
    awning(k, 0, 3.12, z + .1, w * .9, pick(r, ['#d9382e', '#2b8f6b', '#e79a2c', '#3f74c9']));
    k.flat(0, .56, z + 2.2, w * .55, 2.6, '#ff9c3a', .5);
  } else {
    k.tex('dor' + Math.floor(r() * 4), 0, 1.75, z + .09, 1.5, 2.5, 0, T); k.soft(0, 3.05, z + .4, 2.1, .35, 1.1, SNOW); k.box(0, .3, z + .5, 1.9, .28, 1, STONE);
    for (const s of [-1, 1]) if (w > 5.5) k.tex('win' + lit(), s * w * .33, 2, z + .09, 1.3, 1.8, 0, T);
  }
  const cols = w > 7.5 ? 4 : w > 5.2 ? 3 : 2, ww = Math.min(1.35, w / cols * .62);
  for (let y = F + 2.5; y + 1 < h; y += 2.7) for (let i = 0; i < cols; i++) { const x = (i - (cols - 1) / 2) * w / cols; k.tex('win' + lit(), x, y, z + .13, ww, 1.75, 0, T); k.poly([[x - ww / 2 - .15, y - 1.02, z + .5], [x + ww / 2 + .15, y - 1.02, z + .5], [x + ww / 2 + .1, y - .8, z + .1], [x - ww / 2 - .1, y - .8, z + .1]], '#ffffff').poly([[x - ww / 2 - .15, y - 1.2, z + .4], [x + ww / 2 + .15, y - 1.2, z + .4], [x + ww / 2 + .15, y - 1.02, z + .5], [x - ww / 2 - .15, y - 1.02, z + .5]], '#c9d9f6'); }
  if (axis === 'z' && rh > 3) k.tex('win' + lit(), 0, h + rh * .3, z + (st === 'trin' ? .34 : .13), 1.1, 1.4, 0, T);
  if (axis === 'x') for (const x of w > 7 ? [-w / 4, w / 4] : [0]) k.at(x, h + .1, z - d * .2, 0, () => { k.box(0, 0, 0, 1.7, 1.9, 1.8, wall); k.tex('win' + lit(), 0, .95, .93, 1.1, 1.4, 0, T); roof(k, 1.7, 1.8, 1.9, .9, rc, 'z'); });
  for (let y = F + 2.5; y + 1 < h; y += 2.7) k.tex('win' + lit(), up * (w / 2 + .06), y, z - 1.8, 1.2, 1.7, up * Math.PI / 2, T);
  k.tex('win' + lit(), up * (w / 2 + .06), 2, z - 1.8, 1.2, 1.7, up * Math.PI / 2, T);
  if (o.nat) k.flat(0, .56, z + 2, w * .5, 2.4, '#ffa03c', .42);
  chimney(k, w * .22, h + rh * (axis === 'z' ? .45 : .75), -d * .18, r() < .4);
  if (o.lights) { const n = Math.round(w / .75); for (let i = 0; i <= n; i++) { const x = -w / 2 + i * w / n, y = axis === 'z' && st !== 'trin' ? h + rh * (1 - Math.abs(x) / (w / 2)) - .1 : h - .45; const c = BULBS[i % (o.multi ? 5 : 1)]; k.sph(x, y, z + .38, .13, c, { lit: 1 }, 4); if (i % 2 === 0) k.halo(x, y, z + .45, .75, c, .5, .5); } }
}
/** Billigt hus til baggrunden */
export function farHouse(k, r, pal, T = 1) {
  const w = 5.5 + r() * 3, d = 6 + r() * 3, h = 5 + r() * 5, c = pick(r, pal), rh = w * .6;
  k.box(0, -6, 0, w, h + 6, d, mul(c, .75), { top: c }); k.poly([[-w / 2, h, d / 2], [w / 2, h, d / 2], [0, h + rh, d / 2]], c).poly([[-w / 2, h, -d / 2], [w / 2, h, -d / 2], [0, h + rh, -d / 2]], c);
  for (const s of [-1, 1]) k.poly([[s * (w / 2 + .5), h - .5, d / 2 + .4], [s * (w / 2 + .5), h - .5, -d / 2 - .4], [0, h + rh + .35, -d / 2 - .4], [0, h + rh + .35, d / 2 + .4]], k.bar ? '#a5503a' : SNOW, { top: k.bar ? '#c8654a' : '#ffffff' });
  for (let y = 2; y < h; y += 2.8) for (const x of [-w / 4, w / 4]) k.tex('win' + Math.floor(r() * 7), x, y, d / 2 + .08, 1.3, 1.7, 0, T);
  for (const s of [-1, 1]) k.tex('win' + Math.floor(r() * 6), s * (w / 2 + .08), h - 2, 0, 1.3, 1.7, s * Math.PI / 2, T);
  if (r() < .25) k.smoke(w * .2, h + rh, 0);
}
export function spruce(k, x, y, z, s, r, lights, seg = 7) { if (k.bar) return A.trae(k, x, y, z, s, r, lights, seg);
  const g = mix('#1f6a52', '#2f8a5a', r()), a = r() * 6; if (seg > 5) k.beam([x, y - .5, z], [x, y + .7 * s, z], .2 * s, '#5b3a2c');
  for (let i = 0; i < 3; i++) { const R = (1.55 - i * .42) * s, H = (1.75 - i * .15) * s, Y = y + (.55 + i * 1.05) * s; k.cone(x, Y, z, R, H, mul(g, .55), seg, { ry: a + i, top: g }); k.cone(x, Y + H * .36, z, R * .74, H * .68, '#cfe0fa', seg, { ry: a + i + .3, top: '#ffffff' }); }
  if (lights) for (let i = 0; i < 9; i++) { const f = i / 9, b = i * 2.4, R = (1.45 - f * 1.2) * s, Y = y + (.8 + f * 2.9) * s, c = BULBS[i % 5]; k.sph(x + Math.cos(b) * R, Y, z + Math.sin(b) * R, .1, c, { lit: 1 }, 4); k.halo(x + Math.cos(b) * R, Y, z + Math.sin(b) * R, .55, c, .55, .6); }
}
export function lamp(k, x, y, z, side, glow = 1) {
  k.cyl(x, y - .5, z, .09, .16, 5, '#2f3a55', 6); k.cyl(x, y - .2, z, .24, .32, .7, '#2f3a55', 6); k.box(x - side * .45, y + 4.4, z, 1.1, .12, .12, '#2f3a55');
  const lx = x - side * .95; k.cyl(lx, y + 3.55, z, .34, .22, .7, '#ffe39a', 6, { lit: 1 }); k.cone(lx, y + 4.22, z, .5, .4, '#2f3a55', 6); k.sph(lx, y + 4.55, z, .3, SNOW, { sy: .5 }, 6);
  k.halo(lx, y + 3.9, z, 2.5, '#ffb84d', .62 * glow); k.flat(lx, y + .12, z, 3.6, 3.6, '#ff9d3c', .42 * glow);
}
/** Lyskæde mellem to punkter */
export function garland(k, a, b, sag, n, kind = 0) {
  let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; k.beam(p, q, .035, '#2a3350'); p = q; if (i === n) break;
    const c = kind === 1 ? '#ffd873' : BULBS[i % 5];
    if (kind === 2) { k.sph(q[0], q[1] - .45, q[2], .42, c, { lit: 1, sy: .85, top: '#fff2c0' }, 7); k.halo(q[0], q[1] - .45, q[2], 1.5, c, .5, .15); }
    else { k.sph(q[0], q[1] - .16, q[2], .17, c, { lit: 1, sy: 1.3 }, 5); k.halo(q[0], q[1] - .18, q[2], .95, c, .6, .45); } }
}
const COATS = ['#e8483f', '#2f8cff', '#ffc21a', '#2fbf7b', '#b45cff', '#ff7ac0', '#19b8b8', '#ff8a1f'];
export function person(k, r, x, y, z, ry, sc = 1, flag = false) {
  const c = pick(r, COATS), h = pick(r, COATS), sk = pick(r, ['#ffd9b8', '#f0bd92', '#b97c50', '#7d5036']), ph = r() * 6.28;
  k.at(x, y, z, ry, () => { k.bobv = [ph, 1]; k.cyl(0, 0, 0, .2, .42, 1.0, mul(c, .75), 6, { top: c }); k.sph(0, 1.2, 0, .34, sk, {}, 6); if (k.bar) { k.sph(0, 1.32, -.04, .36, ph > 3 ? h : pick(r, ['#5a3a24', '#e0b050', '#2a2030']), { sy: .85 }, 6); if (ph > 3) k.box(0, 1.36, .34, .42, .06, .34, h); } else { k.cone(0, 1.34, 0, .35, .55, h, 6); k.sph(0, 1.9, 0, .13, '#fff', {}, 4); k.cyl(0, .86, 0, .27, .33, .2, h, 6); }
    for (const s of [-1, 1]) k.sph(s * .12, 1.25, .31, .055, '#2a2040', {}, 4);
    k.bobv = [ph, 1.6]; for (const s of [-1, 1]) k.beam([s * .25, .85, 0], [s * .6, 1.5, .1], .1, c);
    if (flag) { k.beam([.6, 1.4, .1], [.6, 2.5, .1], .035, '#fff'); k.box(.98, 2, .1, .74, .5, .03, '#d2202f'); k.box(.87, 2, .1, .11, .5, .06, '#fff'); k.box(.98, 2.2, .1, .74, .11, .06, '#fff'); }
    k.bobv = null; }, sc);
}
export function stall(k, r, y = 0) { const c = pick(r, ['#d9382e', '#2b8f6b', '#e79a2c', '#3f74c9']);
  k.box(0, y - 1, 0, 3.6, 2.1, 2, WOOD); k.box(0, y + 1.05, .1, 3.9, .14, 2.3, '#c98b52'); for (const s of [-1, 1]) k.box(s * 1.7, y, 0, .16, 3.1, 1.8, WOOD); k.box(0, y + 1.2, -.9, 3.4, 1.8, .1, '#ffc66b', { lit: 1, top: '#ff9f3f' });
  for (let i = 0; i < 6; i++) k.sph(-1.3 + i * .52, y + 1.4, .4, .22, pick(r, ['#ff6a55', '#ffd257', '#c9803c', '#fff', '#ff8ad0']), {}, 6);
  k.prism(0, y + 3, 0, 4.4, 1.2, 2.8, c); k.at(0, y + 3.05, 0, 0, () => roof(k, 4.2, 2.6, 0, 1.2, c, 'z')); k.flat(0, y + .1, 2.2, 3, 2.2, '#ff9c3a', .5); k.halo(0, y + 2.5, .8, 2, '#ffb84d', .5); }
export function snowman(k, x, y, z, s = 1) { if (k.bar) return (k.m.aar === 'foraar' ? A.nisse : k.m.aar === 'sommer' ? A.sandslot : A.fugleskr)(k, x, y, z, s * 1.1); k.at(x, y, z, 0, () => { k.sph(0, .7, 0, .85, SNOW, {}, 9).sph(0, 1.85, 0, .6, '#fff', {}, 9).sph(0, 2.7, 0, .42, '#fff', {}, 9); k.cone(0, 2.55, .55, .1, .6, '#ff8a1f', 5, { rx: 1.57 }); for (const q of [-1, 1]) k.sph(q * .15, 2.8, .38, .06, '#222', {}, 5); k.cyl(0, 3, 0, .33, .33, .5, '#38304e', 8); k.cyl(0, 2.98, 0, .55, .55, .08, '#38304e', 8); k.torus(0, 2.35, 0, .45, .13, '#d9382e', { rx: 1.57 }, 10); }, s); }

export function kirke(k, r, T = 1) { // hvid dansk landsbykirke med trappegavl
  const W = '#f6efe2', R = '#b04a33'; k.box(0, -8, 0, 9.5, 16, 17, '#d8cfd8', { top: W }); roof(k, 9.5, 17, 8, 6, R); k.poly([[-4.75, 8, 8.5], [4.75, 8, 8.5], [0, 14, 8.5]], W);
  k.box(0, -8, 9.5, 6.5, 27, 6.5, '#d8cfd8', { top: W }); for (let i = 0; i < 4; i++) for (const q of [1, -1]) { k.box(0, 18.5 + i * 1.3, 9.5 + q * 3, 6.7 - i * 1.6, 1.6, .7, W); k.soft(0, 20 + i * 1.3, 9.5 + q * 3, 6.9 - i * 1.6, .35, .9, SNOW); }
  k.at(0, 0, 9.5, 0, () => roof(k, 6.5, 6.2, 19, 5, R)); k.cone(0, 24, 9.5, .8, 6, '#3f8f86', 6); k.sph(0, 30.3, 9.5, .5, GOLD, { lit: 1 }, 6); k.halo(0, 30.3, 9.5, 2.5, '#ffd257', .5);
  k.tex('ur', 0, 14.8, 12.82, 3.4, 3.4, 0, T); for (const s of [-1, 1]) k.tex('ur', s * 3.32, 14.8, 9.5, 3.4, 3.4, s * Math.PI / 2, T); k.tex('dor0', 0, 1.9, 12.82, 2.6, 3.8, 0, T); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.tex('win1', s * 4.82, 4.3, -5.5 + i * 3.4, 1.7, 4, s * Math.PI / 2, T); k.tex('win2', 0, 9.3, 12.82, 1.6, 2.6, 0, T); }
export function molle(k) { k.cyl(0, -6, 0, 4.4, 5.4, 9, '#9a4334', 8); k.torus(0, 3.1, 0, 5.4, .3, '#fff3df', { rx: 1.57 }, 16); k.cyl(0, 3, 0, 2.7, 4.2, 10, '#77506b', 8, { top: '#a86a6a' }); k.sph(0, 13, 0, 3, '#3f8f86', { sy: .9 }, 10); k.sph(0, 13.9, 0, 2.7, SNOW, { sy: .8 }, 10); for (let i = 0; i < 3; i++) k.tex('win' + i, 0, 1.6 + i * 3.6, 5.05 - i * .62, 1.5, 2, 0); k.beam([0, 13, 0], [0, 13.2, 4.2], .4, WOOD); }
export function molleSejl(k) { for (let i = 0; i < 4; i++) k.at(0, 0, 0, 0, () => { k.beam([0, 0, 0], [0, 9, 0], .2, WOOD); for (let j = 0; j < 7; j++) k.box(.95, 1.9 + j, .0, 1.8, .16, .1, '#e9d6b5'); k.poly([[.1, 1.8, -.06], [1.85, 1.8, -.06], [1.85, 8.7, -.06], [.1, 8.7, -.06]], '#fff3df'); }, 1, 0, i * Math.PI / 2); k.sph(0, 0, .2, .6, GOLD, {}, 8); }
export function skib(k, r, T = 1) { // skib frosset fast i isen, stævn mod +X
  const c = pick(r, ['#b8322b', '#1f6b8a', '#2c7a55', '#e0982c']), L = 9;
  const ring = (y, w, l) => [[-l, y, -w * .7], [-l * 1.05, y, 0], [-l, y, w * .7], [0, y, w], [l * .6, y, w * .75], [l * 1.1, y, 0], [l * .6, y, -w * .75], [0, y, -w]];
  const a = ring(-.6, 1.6, L * .82), b = ring(2.4, 2.8, L), t = ring(3.2, 2.9, L * 1.03); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; k.poly([a[i], a[j], b[j], b[i]], mul(c, .6), { top: c }); k.poly([b[i], b[j], t[j], t[i]], '#fff3df'); }
  k.poly(ring(2.7, 2.7, L), k.bar ? '#d9a86a' : SNOW); k.box(-4.5, 2.7, 0, 4.2, 2.3, 3.4, '#f7ead0'); k.soft(-4.5, 4.9, 0, 4.8, .5, 4, SNOW); for (const s of [-1, 1]) for (const x of [-5.6, -3.6]) k.tex('win0', x, 3.9, s * 1.74, 1, 1.2, s > 0 ? 0 : Math.PI, T);
  for (const [x, H] of [[-1, 15], [4.5, 13]]) { k.cyl(x, 2.6, 0, .13, .26, H, WOOD, 6); for (const y of [.5, .75]) { k.beam([x, 2.6 + H * y, -3], [x, 2.6 + H * y, 3], .13, WOOD); k.box(x, 2.65 + H * y, 0, .7, .55, 5.4, '#fffdf6'); } garland(k, [x, 2.4 + H, 0], [x > 0 ? 9.5 : -9, 3.6, 0], .5, 9, 0); k.box(x + .7, 1.9 + H, 0, 1.4, .8, .05, '#d2202f'); k.box(x + .55, 1.9 + H, 0, .2, .8, .08, '#fff'); k.box(x + .7, 2.2 + H, 0, 1.4, .18, .08, '#fff'); }
  garland(k, [-1, 17.4, 0], [4.5, 15.4, 0], .8, 7, 0); k.beam([9, 3, 0], [13, 5, 0], .18, WOOD); }
export function fyr(k) { k.cyl(0, -8, 0, 6, 8, 8.6, '#7b7f98', 9); k.soft(0, .3, 0, 11, .9, 11, SNOW); for (let i = 0; i < 6; i++) { const a = 3.2 - i * .28; k.cyl(0, 1 + i * 3, 0, a - .28, a, 3, i % 2 ? '#fff6ea' : '#d9352d', 14); } k.cyl(0, 19, 0, 2.4, 2.4, .5, '#2f3a55', 12); k.cyl(0, 19.5, 0, 1.3, 1.3, 2.2, '#ffe9a0', 10, { lit: 1 }); k.cone(0, 21.7, 0, 2.1, 2, '#d9352d', 12); k.sph(0, 22.5, 0, 1.3, SNOW, { sy: .7 }, 8); k.halo(0, 20.6, 0, 9, '#ffd888', .7, .5); k.tex('dor1', 0, 2.2, 3.22, 1.5, 2.4); for (let i = 0; i < 3; i++) k.tex('win0', 0, 6 + i * 4.6, 2.86 - i * .42, 1, 1.4); }
export function kran(k) { const c = '#e8a02a'; for (const x of [-2, 2]) for (const z of [-2, 2]) k.beam([x, -4, z], [x * .5, 11, z * .5], .25, c); k.box(0, 5, 0, 3, .3, 3, c); k.box(0, 11, 0, 3.4, 2.6, 3.4, '#d9382e'); k.soft(0, 13.4, 0, 3.8, .6, 3.8, SNOW); k.tex('win0', 0, 12.3, 1.73, 1.8, 1.5); k.beam([0, 12, 1], [0, 22, 11], .3, c).beam([0, 13.5, -1.5], [0, 22, 11], .1, '#444').beam([0, 22, 11], [0, 8, 11], .05, '#444'); k.box(0, 6.4, 11, 1.8, 1.7, 1.8, '#2f8cff'); k.box(0, 6.38, 11, .35, 1.75, 1.85, '#ffd257'); k.halo(0, 22, 11, 1.6, '#ff5a4a', .7, .8); }
export function isbjerg(k, r, s = 1) { for (let i = 0; i < 4; i++) k.cone((r() - .5) * 5 * s, -1, (r() - .5) * 4 * s, (2 + r() * 2.4) * s, (3 + r() * 6) * s, '#7cc4ea', 5, { top: '#f4fcff', ry: r() * 6 }); }
export function telt(k, r, R = 6, y = 0) { const c = pick(r, ['#d9352d', '#7a3fb0', '#1f8f9a', '#e2842a']), n = 16, h = 4; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, q = i % 2 ? '#fff0d8' : c, p = (t, R, y) => [Math.cos(t) * R, y, Math.sin(t) * R]; k.poly([p(a, R, y - 3), p(b, R, y - 3), p(b, R, y + h), p(a, R, y + h)], mul(q, .7), { top: q }); k.poly([p(a, R * 1.1, y + h - .3), p(b, R * 1.1, y + h - .3), p(b, .3, y + h + R * .8), p(a, .3, y + h + R * .8)], mul(q, .85), { top: q }); k.poly([p(a, R * 1.1, y + h - .3), p(b, R * 1.1, y + h - .3), p((a + b) / 2, R * 1.12, y + h - 1.2)], i % 2 ? c : '#fff0d8'); if (i % 2) { k.sph(...p(a, R * 1.12, y + h - .2), .15, '#ffd873', { lit: 1 }, 4); k.halo(...p(a, R * 1.14, y + h - .2), 1, '#ffc55a', .5, .5); } }
  k.beam([0, y + h + R * .8, 0], [0, y + h + R * .8 + 2, 0], .1, '#fff'); k.poly([[0, y + h + R * .8 + 2, 0], [0, y + h + R * .8 + 1.1, 0], [1.6, y + h + R * .8 + 1.5, 0]], GOLD); k.tex('dor3', 0, y + 1.6, R + .02, 2.6, 3); k.flat(0, y + .15, R + 2, 4, 3, '#ff9c3a', .5); }
export function julTrae(k, r, H, y = 0) { if (k.bar) return A.stortTrae(k, r, H, y); const s = H / 10; k.cyl(0, y - 1, 0, .8 * s, 1 * s, 2.4 * s, WOOD, 9);
  for (let i = 0; i < 6; i++) { const R = (4 - i * .62) * s, h = 2.6 * s, Y = y + (1 + i * 1.36) * s; k.cone(0, Y, 0, R, h, '#0f4f3d', 14, { top: '#2f9a62', ry: i }); k.cone(0, Y + h * .45, 0, R * .6, h * .58, '#d5e6fb', 14, { top: '#fff', ry: i }); const n = 14 - i * 2; for (let j = 0; j < n; j++) { const a = j / n * 6.283 + i * .5, c = BULBS[(j + i) % 5], q = [Math.cos(a) * R * .98, Y + .1 * s, Math.sin(a) * R * .98]; k.sph(...q, .26 * s, c, { lit: 1 }, 6); k.halo(...q, 1.25 * s, c, .7, .6); } }
  const Y = y + 10.2 * s; for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 1.5708, p = (t, R, z) => [Math.cos(t) * R * s, Y + Math.sin(t) * R * s, z]; for (const z of [.35 * s, -.35 * s]) { k.poly([[0, Y, z], p(a, 1.35, 0), p(a + .628, .55, 0)], '#ffe27a', { lit: 1 }); k.poly([[0, Y, z], p(a, 1.35, 0), p(a - .628, .55, 0)], '#ffc23a', { lit: 1 }); } } k.halo(0, Y, 0, 5 * s, '#ffcf5a', .55, .2); k.halo(0, y + 5 * s, 0, 8.5 * s, '#ffa040', .1); k.flat(0, y + .15, 0, 10 * s, 10 * s, '#ffab4a', .35); }
