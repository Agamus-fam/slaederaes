// De tre baner. Alt ligger i banekoordinater (s, x, y). Samme seed => præcis samme bane på alle telefoner.
import { rng } from './defs.js';

const seg = (rows) => rows.map(([len, turn, slope, width]) => ({ len, turn, slope, width }));

/** Byggesæt: hver "scene" er et lille, retfærdigt stykke bane. f = -1|1 spejler scenen. */
function builder(seed, soft, hard) {
  const R = rng(seed), out = [];
  let id = 1;
  const add = (type, s, x = 0, y = 0, motion) => {
    const e = { id: id++, type, s: Math.round(s * 100) / 100, x: Math.round(x * 100) / 100, y };
    if (motion) e.motion = motion;
    out.push(e); return e;
  };
  const flip = () => (R() < 0.5 ? -1 : 1);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const b = {
    add, flip, pick, R, out,
    // -- det gode --
    kager(s, x, n = 5, x2 = x, y = 0, step = 3.4) { for (let i = 0; i < n; i++) add('kage', s + i * step, x + (x2 - x) * (n > 1 ? i / (n - 1) : 0), y); },
    /** bue af kager der viser et hop: top = højde midt i buen */
    bue(s, x, len, top, n = 5) { for (let i = 0; i < n; i++) { const p = i / (n - 1) * 2 - 1; add('kage', s + p * len / 2, x, Math.round(top * (1 - p * p) * 100) / 100); } },
    gaver(s, n = 4, mid = 0, gap = 3) { for (let i = 0; i < n; i++) add('gave', s, mid + (i - (n - 1) / 2) * gap); },
    fart(s, x = 0, y = 0) { add('fartpil', s, x, y); },
    // -- en handling ad gangen --
    udenom(s, f = flip()) { add(pick(soft), s, f * 0.6); b.kager(s - 13, -f * 0.4, 4, -f * 3.4); b.kager(s + 1, -f * 3.4, 3); },
    zigzag(s, n = 3, gap = 20, f = flip()) {
      for (let i = 0; i < n; i++) {
        const side = f * (i % 2 ? -1 : 1), a = s + i * gap;
        add(pick(hard), a, side * 4.6); add(pick(soft), a + 1, side * 1.9);
        b.kager(a - 3.4, -side * 2.9, 3);
      }
    },
    hop(s, type = 'stamme') {
      if (type === 'snebunke') for (let i = -2; i <= 2; i++) add('snebunke', s, i * 2.65);
      else if (type === 'hegn') { add('hegn', s, -4.1); add('hegn', s, 1.05); add('snebunke', s, 5); }
      else { add('stamme', s, -3.1); add('stamme', s, 3.1); }
      b.bue(s, flip() * 1.6, 14, 1.4);
    },
    hopSide(s, f = flip(), type = 'hegn') { // hop, eller tag den lange vej udenom
      add(type, s, f * 1.2); add(pick(soft), s, f * 5.2); b.bue(s, f * 1.2, 14, 1.4); },
    duk(s) { add('snor', s, 0); b.kager(s - 6.8, flip() * 1.5, 5); },
    dukPort(s, f = flip()) { add('port', s, f * 1.6); add(pick(hard), s, f * 5.9); b.kager(s - 6.8, f * 1.6, 5); },
    // -- større scener --
    biler(s, f = flip()) { add('bil', s, f * 3.6); add('bil', s + 24, -f * 3.6); add(pick(soft), s + 24, -f * 1); b.kager(s - 4, -f * 2.4, 4); b.kager(s + 20, f * 3, 4); },
    marked(s, gap = 24) { add('bod', s, -4.9); add('bod', s, 4.9); b.kager(s - 5, 0, 4);
      add('bod', s + gap, -4.9); add('bod', s + gap, 4.9); add('gave', s + gap - 8, 0); },
    plov(s, period = 7) { add('plov', s, 0, 0, { kind: 'sway', amp: 3.6, period, phase: R() }); },
    bold(s, period = 5.5) { add('kaempebold', s, 0, 0, { kind: 'sway', amp: 4, period, phase: R() }); },
    gaes(s, f = flip()) { add('gaes', s, 0, 0, { kind: 'cross', from: -f * 11, to: f * 11, period: 9, phase: R() }); },
    is(s, f = flip()) { add('is', s, f * 3); b.kager(s - 5, -f * 3, 4); },
    rampe(s, x = 0, under = 'bil') { add('rampe', s, x); if (under) add(under, s + 15, x); b.bue(s + 15, x, 22, 3.4, 6); },
    trampolin(s, x = 0) { add('trampolin', s, x); b.bue(s + 17, x, 28, 5.6, 7); },
    /** ting oven på en platform */
    top(p, what = 'gave') { const x = (p.x0 + p.x1) / 2, L = p.s1 - p.s0;
      const n = Math.max(2, Math.floor((L - 14) / 3.4)); b.kager(p.s0 + 3, x, n, x, p.y);
      if (what) add(what, p.s1 - 6, x, p.y); },
  };
  return b;
}
const done = (b) => b.out.sort((a, c) => a.s - c.s || a.id - c.id);

/* ---------------------------------------------------------------- Julebyen */
const BY_P = [
  { s0: 452, s1: 498, x0: 2.2, x1: 7, y: 3.0, rampIn: 14, solid: true, kind: 'tag' },
  { s0: 503, s1: 540, x0: 2.2, x1: 7, y: 2.0, rampIn: 0, solid: false, kind: 'bro' },
  { s0: 1094, s1: 1120, x0: -6, x1: -2.6, y: 1.1, rampIn: 6, solid: true, kind: 'disk' },
  { s0: 1352, s1: 1402, x0: -7, x1: -2.2, y: 3.2, rampIn: 15, solid: true, kind: 'tag' },
];
const by = {
  id: 'by', name: 'Julebyen', tagline: 'Ned gennem byen og lige igennem bageriet', theme: 'by',
  segments: seg([[70, 0, .11, 7.5], [80, 24, .13, 7], [90, -48, .15, 7], [70, 0, .23, 7], [90, 60, .12, 7], [140, 0, .10, 7.5],
    [90, -72, .13, 7.5], [70, 0, .21, 7], [110, 78, .12, 7.5], [60, 0, .08, 8], [100, -80, .14, 7], [90, 0, .23, 7], [110, 72, .11, 7],
    [70, -20, .08, 6.5], [100, -50, .14, 7], [130, 0, .18, 7.5], [110, 74, .12, 7], [90, -30, .17, 7], [80, -28, .12, 7], [80, 20, .10, 8], [70, 0, .07, 8.5]]),
  platforms: BY_P,
  landmarks: [{ type: 'kirke', s: 300, side: -1 }, { type: 'togbro', s: 610 }, { type: 'molle', s: 870, side: 1 },
    { type: 'bageri', s0: 1076, s1: 1128 }, { type: 'tunnel', s0: 1520, s1: 1570 }, { type: 'karrusel', s: 1730, side: -1 }],
  entities(seed) {
    const b = builder(seed, ['snemand', 'snemand', 'tonde'], ['kasser', 'tonde']);
    b.kager(28, 0, 6); b.udenom(74); b.hop(112, 'snebunke'); b.duk(150); b.gaver(184, 4);
    b.fart(214, b.flip() * 2); b.zigzag(246, 2, 24); b.rampe(300, b.flip() * 2.2); b.gaes(362); b.hopSide(396, -1);
    b.gaver(424, 3, 3); b.kager(429, 4.6, 3);
    b.top(BY_P[0], 'fartpil'); b.top(BY_P[1], 'gave'); b.add('snemand', 470, -4.6); b.kager(466, -1, 4); b.add('bil', 508, -4.6); b.kager(504, -0.9, 4);
    b.hop(578); b.biler(618); b.gaver(674, 4); b.duk(706); b.plov(748); b.fart(784, b.flip() * 2.4);
    b.marked(822); b.hop(884, 'hegn'); b.duk(918); b.gaver(946, 4); b.bold(982); b.trampolin(1020, b.flip() * 2);
    b.top(BY_P[2], 'gave'); b.kager(1084, 1.6, 9, 2.4); b.fart(1140, 0);
    b.zigzag(1176, 3, 22); b.gaver(1252, 4); b.gaes(1284); b.hop(1312, 'snebunke'); b.kager(1325, -4.6, 4);
    b.top(BY_P[3], 'gave'); b.fart(1360, 2.6); b.add('snemand', 1388, 4.8); b.kager(1382, 1, 5);
    b.duk(1438); b.biler(1470); b.gaver(1534, 3); b.dukPort(1560); b.plov(1602, 6); b.rampe(1640, b.flip() * 2, 'snemand');
    b.fart(1700, 0); b.hop(1730); b.kager(1750, -3, 8, 3);
    return done(b);
  },
};

/* ---------------------------------------------------------------- Isfjorden */
const HAVN_P = [
  { s0: 392, s1: 446, x0: -6.8, x1: -2.4, y: 3.2, rampIn: 15, solid: false, kind: 'bro' },
  { s0: 842, s1: 890, x0: 2.2, x1: 7, y: 3.0, rampIn: 14, solid: true, kind: 'tag' },
  { s0: 895, s1: 930, x0: 2.2, x1: 7, y: 2.0, rampIn: 0, solid: false, kind: 'bro' },
  { s0: 1444, s1: 1496, x0: -2.2, x1: 2.2, y: 3.4, rampIn: 16, solid: false, kind: 'bro' },
];
const havn = {
  id: 'havn', name: 'Isfjorden', tagline: 'Gennem den blå isgrotte og ud på kajen', theme: 'havn',
  segments: seg([[80, 0, .12, 7.5], [100, -40, .14, 7], [80, 20, .13, 7], [90, 60, .20, 7], [130, 0, .12, 7.5], [100, -78, .15, 7],
    [100, 0, .18, 6.8], [100, 72, .12, 7], [150, 0, .11, 7.5], [90, -70, .16, 7], [90, 0, .24, 7], [110, 80, .12, 7.5], [90, -20, .10, 7],
    [90, -56, .18, 7], [130, 0, .13, 7.5], [100, 70, .12, 7], [100, -40, .19, 7], [90, -26, .10, 7.5], [100, 0, .07, 8.5]]),
  platforms: HAVN_P,
  landmarks: [{ type: 'fyrtaarn', s: 330, side: 1 }, { type: 'iscave', s0: 566, s1: 650 }, { type: 'skib', s: 960, side: -1 },
    { type: 'togbro', s: 1110 }, { type: 'tunnel', s0: 1330, s1: 1378 }, { type: 'skib', s: 1640, side: 1 }],
  entities(seed) {
    const b = builder(seed, ['snemand', 'tonde', 'tonde'], ['kasser', 'tonde']);
    b.kager(28, 0, 6); b.udenom(74); b.hop(114, 'snebunke'); b.duk(154); b.gaver(188, 4);
    b.is(222); b.zigzag(256, 2, 24); b.fart(306, b.flip() * 2); b.hop(340, 'hegn');
    b.kager(364, -4.6, 4); b.top(HAVN_P[0], 'gave'); b.add('kasser', 400, 4.8); b.kager(394, 1.4, 5); b.add('is', 428, 3); b.kager(436, -.6, 3);
    b.gaver(482, 4); b.gaes(514); b.hopSide(546);
    b.is(584, -1); b.is(608, 1); b.kager(622, -3, 7, 0); b.dukPort(652); b.trampolin(680, b.flip() * 2);
    b.bold(744); b.gaver(776, 4); b.hop(804, 'snebunke');
    b.kager(818, 4.6, 3); b.top(HAVN_P[1], 'fartpil'); b.top(HAVN_P[2], 'gave'); b.add('tonde', 850, -5); b.kager(846, -1.2, 5); b.add('bil', 884, -4.7); b.add('tonde', 916, -4.9); b.kager(905, -1.2, 5);
    b.duk(966); b.biler(1000); b.gaver(1056, 4); b.fart(1082, 0); b.rampe(1106, b.flip() * 2.2, 'kasser');
    b.plov(1168, 7); b.hop(1202); b.duk(1232); b.zigzag(1262, 3, 22); b.gaver(1340, 3); b.dukPort(1370);
    b.gaes(1402);
    b.top(HAVN_P[3], 'gave'); b.add('is', 1448, -4.9); b.add('is', 1478, 4.9); b.kager(1444, 5.2, 4); b.kager(1472, -5.2, 4);
    b.gaver(1534, 4); b.bold(1564, 5); b.hop(1598, 'hegn'); b.trampolin(1628, b.flip() * 2);
    b.biler(1694); b.duk(1748); b.fart(1778, 0); b.plov(1812, 6); b.kager(1832, 3, 7, -3);
    return done(b);
  },
};

/* ---------------------------------------------------------------- Tivolinatten */
const TIV_P = [
  { s0: 366, s1: 418, x0: -7, x1: -2.2, y: 3.0, rampIn: 14, solid: true, kind: 'tag' },
  { s0: 800, s1: 860, x0: -2.2, x1: 2.2, y: 3.4, rampIn: 16, solid: false, kind: 'bro' },
  { s0: 1216, s1: 1262, x0: 2.2, x1: 7, y: 3.0, rampIn: 14, solid: true, kind: 'tag' },
  { s0: 1267, s1: 1310, x0: 2.2, x1: 7, y: 2.0, rampIn: 0, solid: true, kind: 'tag' },
  { s0: 1648, s1: 1700, x0: -7, x1: -2.4, y: 3.2, rampIn: 15, solid: false, kind: 'bro' },
];
const tivoli = {
  id: 'tivoli', name: 'Tivolinatten', tagline: 'Lys, karruseller og en kæmpe snekugle', theme: 'tivoli',
  segments: seg([[80, 0, .12, 7.5], [90, 30, .14, 7], [100, -64, .14, 7], [70, 0, .24, 7], [130, 0, .12, 7.5], [110, 86, .13, 7],
    [90, -20, .20, 7], [100, -74, .12, 7], [140, 0, .11, 8], [90, 70, .15, 7], [90, 0, .24, 7], [110, -82, .12, 7], [160, 0, .11, 7.5],
    [90, 66, .17, 7], [100, 0, .22, 7], [90, -62, .12, 7], [130, 0, .13, 7.5], [110, 72, .12, 7], [90, -22, .16, 7.5], [90, 0, .08, 8.5]]),
  platforms: TIV_P,
  landmarks: [{ type: 'pariserhjul', s: 480, side: 1 }, { type: 'karrusel', s: 700, side: -1 }, { type: 'snekugle', s0: 930, s1: 1000 },
    { type: 'molle', s: 1180, side: -1 }, { type: 'tunnel', s0: 1400, s1: 1450 }, { type: 'pariserhjul', s: 1760, side: -1 }, { type: 'karrusel', s: 1900, side: 1 }],
  entities(seed) {
    const b = builder(seed, ['snemand', 'tonde', 'snemand'], ['kasser', 'tonde']);
    b.kager(28, 0, 6); b.udenom(74); b.hop(114, 'snebunke'); b.duk(152); b.gaver(184, 4);
    b.zigzag(218, 2, 22); b.fart(268, b.flip() * 2); b.trampolin(292, b.flip() * 2);
    b.kager(341, -4.6, 4); b.top(TIV_P[0], 'gave'); b.add('snemand', 384, 4.8); b.kager(376, 1.2, 5); b.add('kasser', 412, 4.9); b.fart(402, 1.2);
    b.gaver(452, 4); b.gaes(484); b.hop(514, 'hegn'); b.duk(546); b.bold(582, 5); b.rampe(614, b.flip() * 2.2);
    b.marked(682); b.gaver(730, 4); b.hop(756);
    b.top(TIV_P[1], 'fartpil'); b.add('tonde', 806, -5); b.add('snemand', 830, 5); b.kager(822, -4.8, 4); b.kager(846, 4.8, 4);
    b.plov(894, 6.5); b.is(932, -1); b.is(954, 1); b.kager(966, 0, 6); b.gaver(992, 3); b.fart(1014, 0);
    b.zigzag(1046, 3, 21); b.duk(1118); b.hop(1146); b.gaver(1178, 4);
    b.kager(1190, 4.6, 4); b.top(TIV_P[2], 'fartpil'); b.top(TIV_P[3], 'gave'); b.add('bil', 1226, -4.7); b.kager(1220, -1, 5); b.add('tonde', 1256, -5); b.add('kasser', 1284, -4.8); b.kager(1276, -1, 5);
    b.gaes(1344); b.bold(1376, 5); b.dukPort(1424); b.gaver(1444, 3); b.rampe(1472, b.flip() * 2, 'snemand');
    b.biler(1530); b.duk(1584); b.hop(1614, 'snebunke');
    b.kager(1624, -4.6, 3); b.top(TIV_P[4], 'gave'); b.add('tonde', 1660, 5); b.kager(1652, 1.2, 5); b.add('bil', 1690, 4.7); b.kager(1682, .8, 5);
    b.gaver(1734, 4); b.plov(1766, 5.5); b.zigzag(1800, 2, 22); b.duk(1852); b.trampolin(1882, b.flip() * 2); b.kager(1935, 2, 4, 0);
    return done(b);
  },
};
export const COURSES = [by, havn, tivoli];
