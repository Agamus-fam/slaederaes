// Modeller til alle ting på banen. +Z vender op mod spillerne. Rødt/orange = pas på, cyan = fart.
import { sne, C, ball, box, rbox, cyl, cone, torus, prism, merge } from './entities-geo.js';
const PI = Math.PI;
const stribe = (w, h, d, n, a, b, o = {}) => { const out = [], [px, py, pz] = o.p || [0, 0, 0]; for (let i = 0; i < n; i++) out.push(box(w / n, h, d, i % 2 ? b : a, { ...o, p: [px - w / 2 + (i + .5) * w / n, py, pz] })); return out; };

export const MODELS = {
  snemand: () => merge([
    ball(.88, C.snow, { p: [0, .72, 0], s: [1, .9, 1], seg: 16, rows: 10 }), ball(.64, C.snow, { p: [0, 1.62, 0], seg: 14 }), ball(.47, C.snow, { p: [0, 2.3, 0], seg: 14 }),
    torus(.47, .15, C.red, { p: [0, 1.97, 0], r: [PI / 2, 0, 0], glow: .15 }), rbox(.26, .75, .14, C.red, { p: [.3, 1.62, .55], r: [.2, 0, -.15], glow: .15 }),
    cone(.12, .55, C.carrot, { p: [0, 2.28, .66], r: [PI / 2, 0, 0], glow: .3 }), ball(.075, C.black, { p: [-.17, 2.43, .42], seg: 7, rows: 5 }), ball(.075, C.black, { p: [.17, 2.43, .42], seg: 7, rows: 5 }),
    ...[1.42, 1.72].map((y) => ball(.075, C.black, { p: [0, y, .63], seg: 7, rows: 5 })), ball(.075, C.black, { p: [0, .9, .87], seg: 7, rows: 5 }),
    cyl(.52, .52, .08, C.black, { p: [0, 2.66, 0], r: [0, 0, .1] }), cyl(.33, .36, .5, C.black, { p: [-.03, 2.9, 0], r: [0, 0, .1] }), cyl(.375, .375, .13, C.red, { p: [-.01, 2.76, 0], r: [0, 0, .1], glow: .2 }),
    cyl(.05, .05, .9, C.woodDark, { p: [-.85, 1.9, 0], r: [0, 0, .9], seg: 5 }), cyl(.05, .05, .9, C.woodDark, { p: [.85, 1.9, 0], r: [0, 0, -.9], seg: 5 }),
  ]),
  snebunke: () => merge([
    ball(1, '#d3e6fb', { p: [0, 0, 0], s: [1.36, .8, 1.02], seg: 14 }), ball(.9, C.snow, { p: [0, .17, -.05], s: [1.2, .76, .9], seg: 14 }), ball(.62, '#b9d6f5', { p: [-.85, .1, .3], s: [1, .75, 1] }), ball(.6, C.snow, { p: [.8, .12, .35], s: [1, .8, 1] }),
    cyl(.05, .05, 1.1, C.woodDark, { p: [.25, .95, 0], r: [0, 0, -.12], seg: 6 }), prism([[0, 0], [.75, .24], [0, .48]], .06, C.orange, { p: [.3, 1.02, 0], r: [0, 0, -.12], glow: .45 }),
    ball(.1, C.red, { p: [.32, 1.54, 0], seg: 8, rows: 6, glow: .4 }),
  ]),
  tonde: () => merge([
    cyl(.55, .5, .5, C.red, { p: [0, .3, 0], seg: 14, glow: .1 }), cyl(.63, .55, .22, C.red, { p: [0, .62, 0], seg: 14, glow: .1 }), cyl(.55, .63, .22, C.red, { p: [0, .86, 0], seg: 14, glow: .1 }), cyl(.5, .55, .36, C.red, { p: [0, 1.15, 0], seg: 14, glow: .1 }),
    cyl(.6, .58, .12, C.yellow, { p: [0, .42, 0], seg: 14, glow: .25 }), cyl(.59, .61, .12, C.yellow, { p: [0, 1.05, 0], seg: 14, glow: .25 }), ball(.6, C.snow, { p: [0, 1.32, 0], s: [1, .42, 1] }),
  ]),
  kasser: () => { const k = (x, y, z, s, c, ry) => [rbox(s, s, s, c, { p: [x, y + s / 2, z], r: [0, ry, 0], rad: .07, top: C.snow }), ...[-1, 1].map((q) => box(s * 1.03, s * .13, s * 1.03, C.woodDark, { p: [x, y + s / 2 + q * s * .32, z], r: [0, ry, 0] })), box(s * .2, s * 1.02, s * 1.05, C.orange, { p: [x, y + s / 2, z], r: [0, ry, 0], glow: .3 })];
    return merge([...k(-.58, 0, 0, 1.12, C.wood, .06), ...k(.6, 0, .1, 1.1, C.woodLight, -.1), ...k(0, 1.12, 0, 1.12, C.wood, .2), ball(.5, C.snow, { p: [0, 2.24, 0], s: [1.05, .3, 1.05] })]); },
  bil: () => { const p = [];
    p.push(rbox(2.3, .85, 4.5, C.red, { p: [0, .75, 0], rad: .3, glow: .08 }), rbox(1.95, .85, 2.4, C.deep, { p: [0, 1.4, .1], rad: .3 }), rbox(1.72, .5, .1, '#a9dcf5', { p: [0, 1.43, 1.29], rad: .05, glow: .35 }), rbox(1.72, .5, .1, '#a9dcf5', { p: [0, 1.43, -1.1], rad: .05 }));
    for (const x of [-1, 1]) p.push(rbox(.08, .45, 1.8, '#a9dcf5', { p: [x * .97, 1.43, .1], rad: .03, glow: .2 }), rbox(.42, .26, .12, C.orange, { p: [x * .82, .85, 2.24], rad: .05, glow: 1 }), ball(.2, C.glass, { p: [x * .75, .8, -2.2], glow: .9, seg: 8, rows: 6 }));
    for (const x of [-1, 1]) for (const z of [-1.4, 1.4]) p.push(cyl(.42, .42, .32, C.black, { p: [x * 1, .42, z], r: [0, 0, PI / 2], seg: 12 }), cyl(.2, .2, .34, C.white, { p: [x * 1.01, .42, z], r: [0, 0, PI / 2], seg: 8 }));
    p.push(rbox(2.2, .2, .16, C.white, { p: [0, .52, 2.24], rad: .06 }), rbox(1.9, .34, 2.3, C.snow, { p: [0, 1.92, .1], rad: .17 }), rbox(2, .24, .85, C.snow, { p: [0, 1.22, -1.65], rad: .12 }), rbox(1.7, .2, .5, C.snow, { p: [.1, 1.2, 1.75], rad: .1 }));
    return merge(p); },
  bod: () => { const p = [rbox(3.8, 1.15, 2.6, C.woodDark, { p: [0, .58, -.1], rad: .06 }), rbox(4, .16, 3, C.woodLight, { p: [0, 1.2, 0], rad: .06 }), box(3.6, 1.9, .12, '#7a3a22', { p: [0, 2.2, -1.2] })];
    p.push(...stribe(3.8, .85, .06, 8, C.red, C.white, { p: [0, .62, 1.24], glow: .12 }));
    for (const x of [-1.85, 1.85]) for (const z of [-1.25, 1.3]) p.push(cyl(.08, .08, 3, C.white, { p: [x, 1.5, z], seg: 6 }));
    for (let i = 0; i < 8; i++) { const x = -2 + .25 + i * .5; p.push(box(.5, .1, 1.9, i % 2 ? C.white : C.red, { p: [x, 3.1, .85], r: [.42, 0, 0], glow: .15 }), cyl(.25, .25, .1, i % 2 ? C.white : C.red, { p: [x, 2.68, 1.72], r: [PI / 2, 0, 0], seg: 10, glow: .15 })); }
    p.push(rbox(4.1, .42, 1.7, C.snow, { p: [0, 3.52, -.55], rad: .2 }), rbox(3.9, .25, 1.1, C.snow, { p: [0, 3.35, .55], r: [.42, 0, 0], rad: .12 }));
    [C.yellow, C.pink, C.cyan, C.yellow, C.pink].forEach((c, i) => p.push(ball(.13, c, { p: [-1.6 + i * .8, 2.5 - (i % 2) * .08, 1.78], glow: 1, seg: 8, rows: 6 })));
    [[-1.3, '#b5652b'], [-.65, C.red], [0, C.green], [.65, '#b5652b'], [1.3, C.yellow]].forEach(([x, c], i) => p.push(ball(.24, c, { p: [x, 1.45, .9], s: [1, .85, 1], glow: .2, seg: 9, rows: 6 })));
    p.push(rbox(2.6, .8, .08, C.glass, { p: [0, 2.15, -1.1], glow: .8, rad: .04 }));
    return merge(p); },
  stamme: () => { const p = [cyl(.42, .42, 5.9, C.wood, { p: [0, .42, 0], r: [0, 0, PI / 2], seg: 12 })];
    for (const x of [-1, 1]) p.push(cyl(.4, .4, .06, C.woodLight, { p: [x * 2.97, .42, 0], r: [0, 0, PI / 2], seg: 12 }), cyl(.24, .24, .08, C.wood, { p: [x * 2.98, .42, 0], r: [0, 0, PI / 2], seg: 10 }), rbox(1.7, .16, .56, C.snow, { p: [x * 1.75, .85, 0], rad: .08 }));
    for (const x of [-2.2, -.75, .75, 2.2]) p.push(cyl(.45, .45, .42, C.red, { p: [x, .42, 0], r: [0, 0, PI / 2], seg: 12, glow: .3 }), cyl(.455, .455, .13, C.white, { p: [x, .42, 0], r: [0, 0, PI / 2], seg: 12, glow: .3 }));
    p.push(cyl(.09, .13, .5, C.woodDark, { p: [.1, .5, .45], r: [1.1, 0, .2], seg: 6 }), ball(.16, C.green, { p: [.15, .62, .68], seg: 7, rows: 5 }));
    return merge(p); },
  hegn: () => { const p = [...stribe(4.9, .36, .14, 9, C.red, C.white, { p: [0, .74, 0], glow: .28 }), ...stribe(4.9, .24, .12, 9, C.white, C.red, { p: [0, .3, 0], glow: .2 })];
    for (const x of [-2.2, 0, 2.2]) p.push(rbox(.2, 1, .26, C.wood, { p: [x, .5, 0], rad: .05 }), ball(.17, C.orange, { p: [x, 1.05, 0], glow: .9, seg: 8, rows: 6 }));
    for (const x of [-1.1, 1.1]) p.push(rbox(1.9, .13, .3, C.snow, { p: [x, .97, 0], rad: .06 })); return merge(p); },
  snor: () => { const p = [], sag = (x) => 3.25 - .28 * (1 - (x / 9.6) ** 2); // bygget til halv vejbredde 9.6
    for (const x of [-9.75, 9.75]) p.push(cyl(.13, .17, 4, C.red, { p: [x, 2, 0], seg: 8, glow: .15 }), ball(.24, C.yellow, { p: [x, 4.1, 0], glow: .9, seg: 9, rows: 6 }), ...[.7, 1.7, 2.7].map((y) => cyl(.165, .165, .4, C.white, { p: [x, y, 0], seg: 8 })), ball(.5, C.snow, { p: [x, 0, 0], s: [1, .6, 1], seg: 9, rows: 6 }));
    for (let i = 0; i < 16; i++) { const x = -9.075 + i * 1.21; p.push(cyl(.035, .035, 1.22, C.black, { p: [x, (sag(x - .6) + sag(x + .6)) / 2, 0], r: [0, 0, PI / 2 + Math.atan(sag(x + .6) - sag(x - .6)) / 1.2], seg: 4 })); }
    const cs = [C.red, C.green, C.orange, C.red, C.blue, C.red, C.yellow, C.green, C.red, C.orange];
    for (let i = 0; i < 13; i++) { const x = -8.8 + i * 1.45, y = sag(x), c = cs[i % 10], w = { sway: 1 }; // julesokker helt ned til 1,2 m
      p.push(rbox(.52, 1.3, .3, c, { p: [x, y - .85, 0], rad: .13, glow: .25, ...w }), rbox(.95, .46, .32, c, { p: [x + .2, y - 1.6, 0], rad: .2, glow: .25, ...w }), rbox(.64, .34, .38, C.white, { p: [x, y - .2, 0], rad: .13, glow: .2, ...w }), rbox(.3, .47, .335, C.white, { p: [x + .58, y - 1.6, 0], rad: .14, glow: .15, ...w }), box(.53, .14, .31, C.white, { p: [x, y - .85, 0], glow: .15, ...w })); }
    return merge(p); },
  port: () => { const p = [];
    for (const x of [-2.9, 2.9]) p.push(rbox(.34, 4, .34, C.woodDark, { p: [x, 2, 0], rad: .08 }), ball(.45, C.snow, { p: [x, 0, 0], s: [1, .6, 1], seg: 9, rows: 6 }));
    p.push(rbox(6, 1.95, .34, C.wood, { p: [0, 2.72, 0], rad: .12 }), ...stribe(5.6, .5, .42, 8, C.red, C.yellow, { p: [0, 1.5, 0], glow: .5 }), rbox(6.4, .4, .9, C.snow, { p: [0, 3.95, 0], rad: .2 }));
    for (const x of [-1.7, 0, 1.7]) p.push(prism([[-.5, .25], [0, -.35], [.5, .25], [.5, .62], [0, .02], [-.5, .62]], .1, C.yellow, { p: [x, 2.62, .2], glow: .85 })); // pile nedad = duk
    for (const x of [-2.4, 2.4]) p.push(ball(.2, C.orange, { p: [x, 3.55, .3], glow: 1, seg: 8, rows: 6 })); return merge(p); },
  plov: () => { const p = [rbox(2.3, 1.3, 3.2, C.orange, { p: [0, 1.15, -.7], rad: .2, glow: .15 }), rbox(2.1, 1.35, 1.5, C.orange, { p: [0, 2.05, .3], rad: .25, glow: .15 }), rbox(1.8, .68, .1, '#a9dcf5', { p: [0, 2.2, 1.06], rad: .05, glow: .35 }), rbox(1.9, .75, 1.7, C.snow, { p: [0, 1.95, -1.5], rad: .3 }), rbox(2.1, .22, 1.5, C.snow, { p: [0, 2.78, .3], rad: .1 })];
    for (const x of [-1, 1]) { for (const z of [-1.7, .7]) p.push(cyl(.52, .52, .4, C.black, { p: [x * 1.12, .52, z], r: [0, 0, PI / 2], seg: 12 }), cyl(.25, .25, .43, C.yellow, { p: [x * 1.12, .52, z], r: [0, 0, PI / 2], seg: 8 })); p.push(ball(.2, C.glass, { p: [x * .8, 1.5, 1.08], glow: 1, seg: 8, rows: 6 }), ball(.19, C.yellow, { p: [x * .7, 3, .3], glow: 1, seg: 8, rows: 6 })); }
    for (let i = 0; i < 6; i++) { const x = -1.35 + i * .54; p.push(rbox(.56, 1.15, .22, i % 2 ? C.yellow : C.red, { p: [x, .68, 2.1], r: [-.22, 0, 0], rad: .06, glow: .3 }), ball(.42, C.snow, { p: [x, .15, 2.35], seg: 8, rows: 6 })); }
    p.push(rbox(.7, .35, .9, C.black, { p: [0, .7, 1.5], rad: .08 })); return merge(p); },
  kaempebold: () => { const p = [ball(1.72, C.snow, { seg: 18, rows: 12 })]; // centrum i (0,0,0), ruller
    const on = (th, ph, r) => [Math.sin(ph) * Math.cos(th) * r, Math.cos(ph) * r, Math.sin(ph) * Math.sin(th) * r];
    for (let i = 0; i < 12; i++) p.push(ball(.55, i % 3 ? C.snow : C.snowBlue, { p: on(i * 2.4, .4 + i * .2, 1.38), seg: 8, rows: 6 }));
    p.push(rbox(.24, 3.9, .1, C.red, { p: [.5, .2, 1.3], r: [0, .3, .5], rad: .04, glow: .3 }), rbox(.24, 3.9, .1, C.orange, { p: [-.4, 0, -1.4], r: [0, .2, -.7], rad: .04, glow: .3 }), torus(1.74, .13, C.red, { r: [.5, .4, 0], seg: 26, glow: .25 }), cone(.2, .8, C.carrot, { p: on(1.2, 1.2, 1.95), r: [PI / 2 - .3, .4, 0], glow: .3 }));
    return merge(p); },
  gaes: () => { const p = []; [[-1.15, .18, .92], [0, -.12, 1.08], [1.15, .15, .92]].forEach(([x, z, k], i) => { const q = (v) => [x + v[0] * k, v[1] * k, z + v[2] * k];
      p.push(ball(.42, C.white, { p: q([0, .46, 0]), s: [1.25 * k, .9 * k, .9 * k], seg: 10 }), cone(.22 * k, .5 * k, C.white, { p: q([-.55, .6, 0]), r: [0, 0, 1.1], seg: 7 }), cyl(.11 * k, .16 * k, .55 * k, C.white, { p: q([.36, .82, 0]), r: [0, 0, -.12], seg: 8 }), ball(.2 * k, C.white, { p: q([.42, 1.12, 0]), seg: 9, rows: 6 }),
        cone(.1 * k, .34 * k, C.orange, { p: q([.7, 1.09, 0]), r: [0, 0, -PI / 2], seg: 7, glow: .5 }), torus(.17 * k, .075 * k, i === 1 ? C.orange : C.red, { p: q([.37, .8, 0]), r: [PI / 2, 0, 0], seg: 10, glow: .4 }), ball(.04, C.black, { p: q([.5, 1.18, .17]), seg: 5, rows: 4 }), ball(.04, C.black, { p: q([.5, 1.18, -.17]), seg: 5, rows: 4 }), box(.2 * k, .12, .5 * k, C.orange, { p: q([.05, .06, 0]), glow: .4 })); }); return merge(p); },
  rampe: () => { const pts = [], n = 8; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([2.5 - 5 * t, .06 + 1.34 * t * t * (1.6 - .6 * t)]); } pts.push([-2.5, 0], [2.5, 0]); // buet kile, højest nede ad banen (-Z)
    const p = [prism(pts, 4.1, sne.med ? C.snow : C.woodLight, { r: [0, -PI / 2, 0] })]; for (const x of [-1, 1]) for (let i = 0; i < n; i += 1) { const [z0, y0] = pts[i], [z1, y1] = pts[i + 1]; p.push(rbox(.26, .3, Math.hypot(z1 - z0, y1 - y0) + .06, i % 2 ? C.white : C.blue, { p: [x * 2.15, (y0 + y1) / 2 + .06, (z0 + z1) / 2], r: [Math.atan2(y1 - y0, z0 - z1), 0, 0], rad: .07, glow: .2 })); }
    return merge(p); },
  trampolin: () => { const p = [cyl(1.95, 2, .5, C.blue, { p: [0, .25, 0], s: [1, 1, .78], seg: 20 }), cyl(1.6, 1.6, .1, C.yellow, { p: [0, .56, 0], s: [1, 1, .78], seg: 20, glow: .5 }), cyl(1.05, 1.05, .12, C.pink, { p: [0, .57, 0], s: [1, 1, .78], seg: 18, glow: .5 }), cyl(.5, .5, .14, C.yellow, { p: [0, .58, 0], s: [1, 1, .78], seg: 14, glow: .7 })];
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; p.push(rbox(.98, .32, .5, i % 2 ? C.white : C.blue, { p: [Math.cos(a) * 1.78, .54, Math.sin(a) * 1.38], r: [0, PI / 2 - a, 0], rad: .15, glow: .2 })); } return merge(p); },
  gave: () => { const p = [rbox(1.2, 1, 1.2, C.pink, { p: [0, 0, 0], rad: .12, glow: .32 }), rbox(1.34, .3, 1.34, C.red, { p: [0, .5, 0], rad: .1, glow: .32 }), box(.28, 1.02, 1.24, C.yellow, { p: [0, 0, 0], glow: .5 }), box(1.24, 1.02, .28, C.yellow, { p: [0, 0, 0], glow: .5 }), box(.3, .32, 1.37, C.yellow, { p: [0, .5, 0], glow: .5 }), box(1.37, .32, .3, C.yellow, { p: [0, .5, 0], glow: .5 })];
    for (const x of [-1, 1]) p.push(torus(.24, .09, C.yellow, { p: [x * .27, .83, 0], r: [0, 0, x * .5], s: [1.2, .85, 1.3], seg: 12, glow: .5 })); p.push(ball(.14, C.yellow, { p: [0, .74, 0], seg: 8, rows: 6, glow: .5 })); return merge(p); },
  kage: () => merge([ball(.45, '#dd8730', { s: [1, 1, .6], seg: 14, rows: 9, glow: .36 }), torus(.3, .13, '#f7a94c', { s: [1, 1, 1.25], seg: 16, rows: 6, glow: .42 }),
    ...[[.3, .5], [1.6, 1], [2.9, .45], [4.1, 1], [5.2, .8]].flatMap(([a, k]) => [-1, 1].map((z) => box(.13, .09, .07, k === 1 ? '#ffd9e6' : C.white, { p: [Math.cos(a) * .27, Math.sin(a) * .27, z * .27], r: [0, 0, a * 2], rad: .03, glow: .8 })))]),
};
/** Den flyvende gås (krop og én vinge) samt snebolden */
export const goose = () => merge([ball(.5, C.white, { s: [.85, .75, 1.35], seg: 12 }), cone(.26, .6, C.white, { p: [0, .12, .8], r: [PI / 2 - .3, 0, 0], seg: 8 }), cyl(.13, .2, .85, C.white, { p: [0, .3, -.85], r: [-1, 0, 0], seg: 8 }), ball(.25, C.white, { p: [0, .56, -1.25], seg: 10, rows: 7 }), cone(.13, .45, C.orange, { p: [0, .52, -1.6], r: [-PI / 2, 0, 0], seg: 8, glow: .5 }), torus(.2, .09, C.red, { p: [0, .34, -.98], r: [.6, 0, 0], seg: 12, glow: .3 }), ball(.05, C.black, { p: [.17, .64, -1.4], seg: 6, rows: 4 }), ball(.05, C.black, { p: [-.17, .64, -1.4], seg: 6, rows: 4 }), rbox(.16, .1, .4, C.orange, { p: [.18, -.4, .3], rad: .04, glow: .3 }), rbox(.16, .1, .4, C.orange, { p: [-.18, -.4, .3], rad: .04, glow: .3 })]);
export const wing = () => merge([rbox(1.2, .1, .75, C.white, { p: [.6, 0, 0], rad: .05 }), rbox(.55, .08, .55, '#c9d3df', { p: [1.35, 0, .08], rad: .04 })]);
export const snowball = () => merge([ball(.42, C.snow, { seg: 12, glow: .25 }), ball(.2, C.snowBlue, { p: [.22, .2, .15], seg: 7, rows: 5, glow: .2 }), ball(.2, C.snowBlue, { p: [-.2, -.15, -.2], seg: 7, rows: 5, glow: .2 })]);

/** Risengrød med smørklat og kanel */
export const groed = (K = ['#fff0cf', '#fbe3b0', '#ffc533']) => merge([ball(.44, K[0], { s: [1.15, .8, 1.15], seg: 12, glow: .2 }), ...[[.42, .1, .2], [-.4, -.05, .28], [.1, -.12, -.45], [-.25, .1, -.35], [.3, -.15, .42]].map(([x, y, z]) => ball(.2, K[1], { p: [x, y, z], seg: 8, rows: 6, glow: .2 })), rbox(.3, .14, .3, K[2], { p: [0, .36, 0], r: [0, .5, .1], rad: .05, glow: .6 }), ...[[.22, .28, .2], [-.24, .28, .14], [.05, .27, -.27]].map(([x, y, z]) => ball(.06, '#a8602c', { p: [x, y, z], seg: 6, rows: 4 }))]);
/** Byttegaven: lilla med gult bånd */
export const byttegave = () => merge([rbox(1, .85, 1, '#9b4dff', { rad: .12, glow: .4 }), rbox(1.12, .26, 1.12, '#b97aff', { p: [0, .42, 0], rad: .1, glow: .4 }), box(.24, .9, 1.04, C.yellow, { glow: .6 }), box(1.04, .9, .24, C.yellow, { glow: .6 }), torus(.2, .08, C.yellow, { p: [.22, .7, 0], r: [0, 0, .5], seg: 10, glow: .6 }), torus(.2, .08, C.yellow, { p: [-.22, .7, 0], r: [0, 0, -.5], seg: 10, glow: .6 })]);

/** Vejviser i gaflen: to store pile på en rødhvid pæl. Billederne lægges på bagefter (se entities.js). */
export const vejviser = () => { const p = [ball(1, C.snow, { s: [1.25, .6, 1.25] })];
  for (let i = 0; i < 9; i++) p.push(cyl(.24, .24, .72, i % 2 ? C.white : C.red, { p: [0, .36 + i * .7, 0], seg: 10, glow: .2 }));
  for (const m of [-1, 1]) { const y = m < 0 ? 5.05 : 4.45, sh = (k, l) => [[.25 - l, -1.15 - k], [3.3, -1.15 - k], [4.75 + k * 1.5, 0], [3.3, 1.15 + k], [.25 - l, 1.15 + k]].map(([x, v]) => [x * m, v]);
    const a = sh(.16, .1), b = sh(0, 0); if (m < 0) { a.reverse(); b.reverse(); }
    p.push(prism(a, .24, C.white, { p: [0, y, .28], glow: .3 }), prism(b, .3, m < 0 ? C.blue : '#f0508c', { p: [0, y, .3], glow: .35 }), rbox(3.4, .28, .7, C.snow, { p: [m * 1.85, y + 1.4, .28], rad: .13 })); }
  p.push(ball(.34, C.yellow, { p: [0, 6.5, 0], glow: 1, seg: 10, rows: 7 })); return merge(p); };
