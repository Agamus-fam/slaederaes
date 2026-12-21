// 2D-portræt af familiens egne figurer, 256x256. Samme udseende som i 3D (famLook).
import { famLook } from './racers-family.js';
import { mix } from './racers-build.js';
const TAU = Math.PI * 2;
export const FAM_BG = [['#fff0c9', '#ffc56e'], ['#dcf3ff', '#8accf5'], ['#ffe2ea', '#f7a3bb'], ['#e2f7d6', '#93d592'], ['#ebe2ff', '#b7a0f2'], ['#fff0c9', '#ffc56e'], ['#ffe6d2', '#f9b083'], ['#d9f0ff', '#84c0f0']]; // efter trøje, så trøjen altid træder frem

export function paintFamily(g, v) {
  const L = famLook(v), { alder, haar, hue, skin, hair, knit } = L, kid = alder === 0, old = alder === 2, cap = hue === 1 || hue === 2;
  const E = (x, y, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
  const P = (c, f) => { g.fillStyle = c; g.beginPath(); f(g); g.closePath(); g.fill(); };
  const S = (c, w, f) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); f(g); g.stroke(); };
  const mir = (f) => { f(-1); g.save(); g.translate(256, 0); g.scale(-1, 1); f(1); g.restore(); };
  const grad = (x, y, r, a, b) => { const q = g.createRadialGradient(x - r * .35, y - r * .45, r * .1, x, y, r * 1.15); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  const hl = mix(hair, '#ffffff', .2), hd = mix(hair, '#000000', .2), H = grad(128, 100, 100, hl, mix(hair, '#000000', .1));
  const cy = 132, rx = kid ? 74 : old ? 72 : 69, ry = kid ? 68 : 70, bw = kid ? 66 : old ? 92 : 80, band = L.pat2 === '#ffd24a' ? '#ff5a6e' : L.pat2;

  g.translate(128, 256); g.scale(1.08, 1.08); g.translate(-128, -250);
  // bagved hovedet
  if (haar === 1) { P(hd, q => { q.moveTo(52, 110); q.bezierCurveTo(30, 190, 38, 226, 62, 240); q.lineTo(194, 240); q.bezierCurveTo(218, 226, 226, 190, 204, 110); }); }
  if (haar === 2) for (let i = 0; i < 13; i++) { const a = Math.PI * (.86 + i / 12 * 1.28); if (cap && i > 2 && i < 10) continue; E(128 + Math.cos(a) * 76, cy - 10 + Math.sin(a) * 72, 25, 25, i % 2 ? hair : hd); }
  if (haar === 4 && hue === 5) E(186, 66, 25, 23, grad(186, 66, 25, hl, hd));
  else if (haar === 4 && !cap) { E(128, 38, 31, 28, grad(128, 38, 30, hl, hd)); S(band, 9, q => { q.moveTo(108, 60); q.quadraticCurveTo(128, 68, 148, 60); }); }
  if (haar === 6) { P(H, q => { q.moveTo(178, 74); q.bezierCurveTo(230, 40, 256, 110, 228, 178); q.bezierCurveTo(222, 192, 214, 180, 214, 168); q.bezierCurveTo(214, 130, 206, 116, 184, 108); }); E(192, 80, 10, 14, band, .7); }
  if (haar === 5) for (let i = 0; i < 11; i++) { const a = Math.PI * (.93 + i / 10 * 1.14), c = Math.cos(a), s = Math.sin(a); if ((cap && i > 1 && i < 9) || (hue === 5 && i > 3 && i < 7)) continue; P(i % 2 ? hair : hd, q => { q.moveTo(128 + c * 60 - s * 21, cy + s * 58 + c * 21); q.lineTo(128 + c * 104, cy - 4 + s * 100); q.lineTo(128 + c * 60 + s * 21, cy + s * 58 - c * 21); }); }

  // trøje med nordisk bort
  P(grad(128, 226, 90, mix(knit, '#ffffff', .16), mix(knit, '#000000', .12)), q => { q.moveTo(128 - bw, 262); q.bezierCurveTo(128 - bw, 212, 128 - bw * .62, 194, 128, 194); q.bezierCurveTo(128 + bw * .62, 194, 128 + bw, 212, 128 + bw, 262); });
  S(L.pat, 4, q => { q.moveTo(128 - bw * .84, 222); q.quadraticCurveTo(128, 232, 128 + bw * .84, 222); });
  for (let i = -3; i <= 3; i++) { const x = 128 + i * bw * .29, y = 243 - Math.abs(i) * 1.4; P(L.pat, q => { q.moveTo(x, y - 11); q.lineTo(x + 10, y); q.lineTo(x, y + 11); q.lineTo(x - 10, y); }); P(L.pat2, q => { q.moveTo(x, y - 5); q.lineTo(x + 4.5, y); q.lineTo(x, y + 5); q.lineTo(x - 4.5, y); }); }
  S(mix(knit, '#000000', .1), 24, q => { q.moveTo(94, 203); q.quadraticCurveTo(128, 218, 162, 203); }); S(mix(knit, '#ffffff', .22), 3, q => { for (let i = 0; i < 6; i++) { const x = 98 + i * 12; q.moveTo(x, 200 + 4 * Math.sin((i + .5) / 6 * Math.PI)); q.lineTo(x, 212 + 4 * Math.sin((i + .5) / 6 * Math.PI)); } });

  // hoved og ører
  if (haar !== 1 || cap) mir(() => { E(128 - rx, cy + 8, 13, 17, skin); E(128 - rx, cy + 9, 6, 9, L.cheek); });
  E(128, cy, rx, ry, grad(128, cy, 74, mix(skin, '#ffffff', .22), mix(skin, '#a03a18', .1)));
  if (old) P(mix(skin, '#a03a18', .05), q => q.ellipse(128, cy + 36, rx * .86, 33, 0, .15, Math.PI - .15));

  // skæg
  if (L.beard) { P(grad(128, 180, 70, hl, hd), q => { q.moveTo(128 - rx + 1, cy + 4); q.bezierCurveTo(128 - rx - 4, cy + 52, 92, cy + (old ? 98 : 84), 128, cy + (old ? 98 : 84)); q.bezierCurveTo(164, cy + (old ? 98 : 84), 128 + rx + 4, cy + 52, 128 + rx - 1, cy + 4); q.bezierCurveTo(128 + rx - 14, cy + 34, 164, cy + 30, 128, cy + 30); q.bezierCurveTo(92, cy + 30, 128 - rx + 14, cy + 34, 128 - rx + 1, cy + 4); }); }
  const ey = cy + (kid ? 8 : 2), dx = kid ? 31 : 28, s = kid ? 1.12 : old ? .88 : .96;
  mir(() => E(128 - dx - 19, ey + 31, 14, 9.5, L.cheek));
  if (old) mir(() => { S(L.line, 2.6, q => { for (const [y, k] of [[-6, -5], [1, 0], [8, 5]]) { q.moveTo(128 - dx - 25, ey + y); q.lineTo(128 - dx - 34, ey + y + k); } if (!L.beard) { q.moveTo(103, ey + 28); q.quadraticCurveTo(94, ey + 38, 95, ey + 49); } }); });
  if (L.freckles) for (const [x, y] of [[98, 25], [107, 31], [90, 32], [158, 25], [149, 31], [166, 32]]) E(x, ey + y, 2.7, 2.5, mix(skin, '#8a3d1a', .6));

  // øjne
  mir(() => { const x = 128 - dx; E(x, ey, 19 * s, 24 * s, '#fff'); });
  for (const d of [-1, 1]) { const x = 128 + d * dx - d * 2; E(x, ey + 1, 14.5 * s, 19 * s, L.iris); E(x, ey + 1, 9.5 * s, 13.5 * s, '#211c2c'); E(x - 5, ey - 7, 5 * s, 6 * s, '#fff'); E(x + 4, ey + 9, 2.6, 3, 'rgba(255,255,255,.85)'); }
  mir(() => { const x = 128 - dx, W = 20 * s, T = 25 * s;
    if (!kid) { g.save(); g.beginPath(); g.ellipse(x, ey, W, T, 0, 0, TAU); g.clip(); P(mix(skin, L.line, .2), q => { q.rect(x - 30, ey - 40, 60, 40 - T * (old ? .6 : .74)); }); g.restore(); const yl = ey - T * (old ? .6 : .74), hw = W * (old ? .82 : .7); S('#3a2730', 4, q => { q.moveTo(x - hw - 3, yl + 2); q.quadraticCurveTo(x, yl - 3, x + hw, yl); }); }
    else S('#33222a', 4.5, q => q.ellipse(x, ey, W, T, 0, Math.PI * 1.1, Math.PI * 1.85));
    S(L.brow, old ? 9 : 7, q => { const y = ey - 24 * s - (kid ? 13 : 10); q.moveTo(x - 15, y + 5); q.quadraticCurveTo(x - 2, y - 6, x + 12, y + 1); });
  });
  // mund, næse, overskæg
  const my = ey + (kid ? 39 : 44), mw = kid ? 21 : 22;
  P('#7a2433', q => { q.moveTo(128 - mw, my); q.quadraticCurveTo(128, my + 7, 128 + mw, my); q.quadraticCurveTo(128 + mw * .7, my + 21, 128, my + 21); q.quadraticCurveTo(128 - mw * .7, my + 21, 128 - mw, my); });
  E(128, my + 17, 10, 4.5, '#ff8793'); P('#fff', q => { q.moveTo(128 - mw * .72, my + 3); q.quadraticCurveTo(128, my + 7, 128 + mw * .72, my + 3); q.lineTo(128 + mw * .6, my + 8); q.quadraticCurveTo(128, my + 11, 128 - mw * .6, my + 8); });
  if (kid) P('#7a2433', q => q.rect(130, my + 4, 5, 7));
  if (L.stache) mir(() => { P(L.beard ? hl : H, q => { q.moveTo(129, my - 15); q.bezierCurveTo(110, my - 18, 104, my - 2, 84, my - 8); q.bezierCurveTo(88, my + 10, 114, my + 10, 129, my + 1); }); S(hd, 1.6, q => { q.moveTo(120, my - 8); q.quadraticCurveTo(108, my + 1, 96, my - 1); }); });
  const nr = kid ? 9.5 : old ? 15 : 12; E(128, ey + 23, nr * 1.1, nr, grad(128, ey + 23, nr, mix(L.nose, '#ffffff', .25), mix(L.nose, '#c03a20', .16)));

  // hår foran
  const x0 = 128 - rx - 3, x1 = 128 + rx + 3, top = cy - ry - 9;
  const dome = (inner, d = 10) => P(H, q => { q.moveTo(x0, cy + d); q.bezierCurveTo(x0 - 6, top + 14, 88, top, 128, top); q.bezierCurveTo(168, top, x1 + 6, top + 14, x1, cy + d); inner(q); });
  const parted = q => { q.bezierCurveTo(x1 - 12, cy - 22, 160, cy - 40, 128, cy - 52); q.bezierCurveTo(96, cy - 40, x0 + 12, cy - 22, x0, cy + 10); };
  const swept = q => { q.quadraticCurveTo(x1 - 9, cy - 22, 184, cy - 33); q.bezierCurveTo(160, cy - 24, 104, cy - 26, 84, cy - 46); q.quadraticCurveTo(x0 + 12, cy - 26, x0, cy + 10); };
  const back = q => { q.bezierCurveTo(x1 - 8, cy - 38, 160, cy - 48, 128, cy - 48); q.bezierCurveTo(96, cy - 48, x0 + 8, cy - 38, x0, cy + 10); };
  const lines = (a) => S(hd, 2.2, q => a.forEach(([x, y, u, w, X, Y]) => { q.moveTo(x, y); q.quadraticCurveTo(u, w, X, Y); }));
  if (haar === 0) { dome(swept); lines([[92, 78, 126, 98, 168, 92], [100, 68, 136, 86, 176, 80]]); }
  if (haar === 1) { dome(parted); mir(() => { P(H, q => { q.moveTo(x0, cy - 20); q.bezierCurveTo(x0 - 12, 180, 40, 210, 58, 238); q.bezierCurveTo(80, 222, 78, 178, x0 + 12, cy - 22); }); lines([[x0 + 4, cy + 4, x0 - 2, 180, 62, 218]]); }); }
  if (haar === 2) { dome(back); if (!cap) for (const [x, y, r] of [[62, 96, 20], [82, 74, 22], [108, 63, 22], [136, 60, 22], [163, 68, 22], [187, 86, 21], [97, 87, 16], [126, 80, 17], [155, 86, 16]]) { E(x, y, r, r, grad(x, y, r, hl, hair)); S(hd, 2, q => q.arc(x, y, r * .5, .2, 3.6)); } else for (const x of [84, 106, 128, 150, 172]) E(x, cy - 42, 13, 12, hair); }
  if (haar === 3) { dome(parted); mir(() => { for (let i = 0; i < 4; i++) E(48 - i * 3 + (i > 1 ? 2 : 0), cy + 26 + i * 20, 17 - i, 14, i % 2 ? hd : hair, -.3); S(band, 9, q => { q.moveTo(32, 236); q.lineTo(50, 238); }); }); }
  if (haar === 4 || haar === 6) { dome(back, 4); lines([[80, 82, 104, 62, 128, 60], [104, 82, 116, 66, 130, 60], [176, 82, 152, 62, 128, 60]]); }
  if (haar === 5) { dome(q => { q.lineTo(x1 - 8, cy - 22); for (const [x, y] of [[176, -16], [168, -36], [146, -20], [138, -42], [112, -22], [104, -40], [82, -16], [78, -30]]) q.lineTo(x, cy + y); q.lineTo(x0, cy + 10); }); if (!cap && hue !== 5) for (const [x, h] of [[92, 36], [128, 22], [164, 34]]) P(hair, q => { q.moveTo(x - 18, 72); q.lineTo(x + 6, h); q.lineTo(x + 20, 72); }); }
  if (haar === 7) {
    if (old) mir(() => { E(x0 + 3, cy - 12, 17, 21, H); E(x0 + 2, cy + 8, 13, 15, hair); });
    else if (kid) { if (!cap) S(hair, 7, q => { q.moveTo(128, 68); q.quadraticCurveTo(130, 46, 146, 48); q.moveTo(124, 67); q.quadraticCurveTo(118, 52, 108, 54); }); }
    else { g.globalAlpha = .38; dome(back, 0); g.globalAlpha = 1; }
    if (!cap) E(100, cy - 46, 18, 8, 'rgba(255,255,255,.4)', -.5);
  }

  // hue
  const c = L.hat, l = mix(c, '#ffffff', .72), C = grad(128, 60, 90, mix(c, '#ffffff', .22), mix(c, '#000000', .12));
  if (hue === 1) {
    P(C, q => { q.moveTo(48, 96); q.bezierCurveTo(60, 4, 120, 2, 160, 8); q.bezierCurveTo(214, 16, 236, 50, 234, 86); q.quadraticCurveTo(206, 52, 186, 56); q.quadraticCurveTo(204, 78, 208, 96); });
    E(232, 92, 19, 19, grad(232, 92, 19, '#fff', '#dfe6f2')); S('#fff', 30, q => { q.moveTo(56, 98); q.quadraticCurveTo(128, 74, 200, 98); }); S('#e3eaf5', 4, q => { q.moveTo(54, 110); q.quadraticCurveTo(128, 87, 202, 110); });
  } else if (hue === 2) {
    P(C, q => { q.moveTo(50, 96); q.bezierCurveTo(54, 10, 202, 10, 206, 96); }); for (let i = -2; i <= 2; i++) { const x = 128 + i * 29, y = 62 + i * i * 2.6; P(l, q => { q.moveTo(x, y - 10); q.lineTo(x + 9, y); q.lineTo(x, y + 10); q.lineTo(x - 9, y); }); }
    S(l, 27, q => { q.moveTo(58, 96); q.quadraticCurveTo(128, 74, 198, 96); }); S(mix(c, '#ffffff', .45), 2.5, q => { for (let i = 0; i < 12; i++) { const x = 60 + i * 12.4, y = 85 + 11 * ((x - 128) / 70) ** 2; q.moveTo(x, y - 9); q.lineTo(x, y + 9); } }); E(128, 24, 22, 21, grad(128, 24, 22, '#fff', l));
  } else if (hue === 3) {
    const k = haar === 2 ? 12 : 4; S(L.rim, 12, q => q.ellipse(128, cy - 2, rx + 9 + k * .4, ry + 14 + k, 0, Math.PI * 1.02, Math.PI * 1.98)); mir(() => { E(128 - rx - 9, cy + 6, 21, 31, grad(128 - rx - 9, cy + 6, 30, mix(c, '#ffffff', .3), c)); E(128 - rx - 13, cy + 6, 8, 14, l); });
  } else if (hue === 4) {
    S(c, 25, q => { q.moveTo(63, cy - 36); q.quadraticCurveTo(128, cy - 63, 193, cy - 36); }); S(l, 5, q => { q.moveTo(61, cy - 36); q.quadraticCurveTo(128, cy - 63, 195, cy - 36); });
  } else if (hue === 5) {
    const y = haar === 2 ? 50 : 62; P(grad(128, y - 14, 60, '#ffe68a', '#f2a915'), q => { q.moveTo(82, y); q.lineTo(74, y - 40); q.lineTo(100, y - 22); q.lineTo(128, y - 50); q.lineTo(156, y - 22); q.lineTo(182, y - 40); q.lineTo(174, y); q.quadraticCurveTo(128, y + 14, 82, y); });
    E(74, y - 41, 6, 6, '#4db8ff'); E(182, y - 41, 6, 6, '#4db8ff'); E(128, y - 51, 7, 7, '#ff4b5e'); E(128, y - 8, 7, 7, '#ff4b5e'); E(101, y - 9, 5, 5, '#4db8ff'); E(155, y - 9, 5, 5, '#4db8ff');
  }
  if (L.glasses) { const R = kid ? 28 : 26; for (const d of [-1, 1]) { E(128 + d * dx * 1.03, ey, R, R + 1, 'rgba(255,255,255,.14)'); S(L.rim, 5.5, q => { q.arc(128 + d * dx * 1.03, ey, R, 0, TAU); }); } S(L.rim, 5, q => { q.moveTo(128 - dx * 1.03 + R, ey - 3); q.quadraticCurveTo(128, ey - 7, 128 + dx * 1.03 - R, ey - 3); q.moveTo(128 - dx * 1.03 - R, ey - 4); q.lineTo(128 - rx, ey - 6); q.moveTo(128 + dx * 1.03 + R, ey - 4); q.lineTo(128 + rx, ey - 6); }); }
}
