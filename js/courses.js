// Banerne. Alt ligger i banekoordinater (s, x, y). Samme seed og niveau => præcis samme bane på alle telefoner.
// Vejen deles i vejgafler; mellem dem lægges scenerne automatisk ud med god luft (GAP meter pr. niveau).
import { rng, smooth, OB } from './defs.js';
import { forloeb } from './forloeb.js';

const seg = (rows) => rows.map(([len, turn, slope, width = 9.5]) => ({ len, turn, slope, width }));
/** Halv vejbredde for et løb med n slæder i alt, som faktor af de 9,5 m banerne er tegnet med. Få slæder: smal og hyggelig. Mange: god plads. */
export const bredde = (n) => (6.5 + 0.485 * Math.max(1, Math.min(8, n))) / 9.5;
const RUTE_MIN = 8.8; // en rute i en vejgaffel bliver aldrig smallere end det
const KANT = new Set(['stamme', 'boder', 'plov', 'bold', 'gaes', 'blade', 'vaeg']); // scener der selv regner i vejbredder
/** meter mellem forhindringerne: 0 rolig, 1 frisk, 2 vild */
export const GAP = [78, 58, 38];
/** Åens strøm: midten af det hurtige bånd ved s, og steder hvor vejen selv har noget for */
export const stromX = (s, W) => Math.sin(s / 21) * W * .5 + Math.sin(s / 47 + 1) * W * .12;
export const stille = (c, s, m = 0) => c.forks.some((f) => s > f.s0 - 34 - m && s < f.s1 + 16 + m) || s < 60 || luft(c).some(([a, b]) => s > a + 4 - m && s < b - 4 + m) || (c.huse || []).some((h) => s > h.s0 - 30 - m && s < h.s1 + 10 + m) || (c.toppe || []).some((p) => s > p.s - 24 - m && s < p.s + 66 + m) || (c.bump || []).some((p) => s > p.s - p.L / 2 - 8 - m && s < p.s + p.L + m);
/** Loops og kløfter: her er der kun kager og fart */
const luft = (c) => [...(c.loops || []).map((l) => [l.s0 - 34, l.s1 + 18]), ...(c.knuder || []).filter((k) => k.spring).map((k) => [k.s0 - 46, k.s0 + 46])];
const GODT = { kage: 1.5, gave: 2, fartpil: 3.4 }; // pebernødder viger for hinanden, gaver og fartfelter
const TAPER = 34, COVER = new Set(['tunnel', 'bageri', 'iscave', 'snekugle', 'lade', 'roer', 'sandslot', 'graeskar']);

function builder(c, seed, level) {
  const B = c.B, K = B > 1 ? 1 + (B - 1) * .76 : B; // K spreder scenerne ud, så de passer til bredden
  const R = rng((seed ^ Math.imul(level + 1, 0x9e3779b1)) >>> 0), out = [], G = GAP[level]; let id = 1;
  const ends = []; let acc = 0; for (const g of c.segments) { acc += g.len; ends.push([acc, g.width]); }
  const total = acc - 1, base = (s) => { let w = 99; for (const q of [s - 12, s, s + 12]) w = Math.min(w, (ends.find((e) => q < e[0]) || ends[ends.length - 1])[1]); return w; };
  const r2 = (v) => Math.round(v * 100) / 100, flip = () => (R() < .5 ? -1 : 1), pick = (a) => a[Math.floor(R() * a.length)];
  const add = (type, s, x = 0, y = 0, o) => { const e = { id: id++, type, s: r2(s), x: r2(x), y: r2(y), ...o }; out.push(e); return e; };
  const kager = (s, x, n = 5, x2 = x, y = 0, step = 3.6) => { for (let i = 0; i < n; i++) add('kage', s + i * step, x + (x2 - x) * (n > 1 ? i / (n - 1) : 0) + (x === x2 && !y && n > 4 ? Math.sin(i / (n - 1) * 6.283) * 0.7 : 0), y); }; // lige rækker bugter sig blødt, så man glider og ikke hopper mellem spor
  const bue = (s, x, len, top, n = 5) => { for (let i = 0; i < n; i++) { const p = i / (n - 1) * 2 - 1; add('kage', s + p * len / 2, x, top * (1 - p * p)); } };
  const gaver = (s, n = 4, mid = (R() - .5) * 1.8, gap = 3.6 * K) => { // ikke samme fire spor hver gang
    for (let i = 0; i < n; i++) add('gave', s, mid + (i - (n - 1) / 2) * gap); };
  const top = (p, what) => { const x = (p.x0 + p.x1) / 2, n = Math.max(2, Math.floor((p.s1 - p.s0 - 14) / 3.6)); kager(p.s0 + 3, x, n, x, p.y); if (what) add(what, p.s1 - 6, x, p.y); };
  const soft = () => pick(c.soft), hard = () => pick(c.hard);

  // Scener på den samlede vej. Hver har én idé. W = halv vejbredde.
  const P = {
    udenom(s, W) { const f = flip(); add(soft(), s, f * 1.4); kager(s - 12, -f * 1.2, 7, -f * 4.6); },
    par(s, W) { const f = flip(); add(soft(), s, f * 1.2); add(hard(), s, f * 5.2); kager(s - 11, -f * 2.4, 6, -f * 4.8); },
    hegn(s, W) { add('hegn', s, 0, 0, { w: 9 }); bue(s, 0, 14, 1.4); },
    bunke(s, W) { const f = flip(); add('snebunke', s, f * 1.6, 0, { w: 4.6 }); add('snebunke', s, -f * 3.1, 0, { w: 4.6 }); bue(s, f * 1.6, 14, 1.4); },
    stamme(s, W) { for (const f of [-1, 1]) add('stamme', s, f * W / 2, 0, { w: W - .3 }); bue(s, flip() * 2.5, 14, 1.4); },
    gaes(s, W) { const f = flip(); add('gaes', s, 0, 0, { motion: { kind: 'cross', from: -f * (W + 4), to: f * (W + 4), period: 10, phase: R() } }); },
    snor(s) { add('snor', s); kager(s - 7.2, flip() * 2, 5); },
    port(s, W) { const f = flip(); add('port', s, f * 2.6); kager(s - 7.2, f * 2.6, 5); },
    bil(s, W) { const f = flip(); add('bil', s, f * 1.8); kager(s - 9, -f * 2.4, 6, -f * 4.2); },
    biler(s, W) { const f = flip(); add('bil', s, f * 2); add('bil', s + 2, f * 6.2); kager(s - 9, -f * 3, 6, -f * 4.4); },
    boder(s, W) { add('bod', s, -W + 2.2); add('bod', s, W - 2.2); kager(s - 7, 0, 5); },
    is(s, W) { const f = flip(); add('is', s, f * 3.6, 0, { w: 7 }); kager(s - 7, -f * 4, 5); },
    plov(s, W) { add('plov', s, 0, 0, { motion: { kind: 'sway', amp: W - 4.6, period: 8.5, phase: R() } }); },
    bold(s, W) { add('kaempebold', s, 0, 0, { motion: { kind: 'sway', amp: W - 4.4, period: 7, phase: R() } }); },
    port2(s, W) { const f = flip(); add('snemand', s, f * 4.6); add(hard(), s, f * 7.4); add('snemand', s, -f * 5.8); kager(s - 7, -f * .6, 5); },
    rampe(s, W) { const x = flip() * 2.4; add('rampe', s, x); if (level) add(level > 1 ? 'bil' : 'snemand', s + 15, x); bue(s + 15, x, 22, 3.4, 6); },
    trampolin(s, W) { const x = flip() * 2.4; add('trampolin', s, x); bue(s + 17, x, 28, 5.6, 7); },
    // årstidernes egne scener
    blade(s, W) { const n = 3, g = (W * 2 - 1) / n, skat = Math.floor(R() * n), fart = (skat + 1 + Math.floor(R() * (n - 1))) % n; for (let i = 0; i < n; i++) add('bladbunke', s, (i - 1) * g, 0, { w: r2(Math.min(4.6, g - .5)), skjul: i === skat ? 'gave' : i === fart ? 'fart' : 'kage' }); kager(s - 12, 0, 3); }, // tre bunker: i den ene ligger en gave, i den anden fart
    hvirvel(s, W) { add('hvirvel', s, 0, 0, { motion: { kind: 'sway', amp: W - 3, period: 9, phase: R() } }); bue(s + 16, 0, 24, 4.6, 6); },
    slalom(s, W) { const f = flip(); for (let i = 0; i < 3; i++) add(i % 2 ? 'snemand' : 'tonde', s + i * 7, f * (i % 2 ? -2.6 : 2.6)); kager(s - 6, -f * 3, 4, -f * 3); kager(s + 9, f * 3, 3); },
    vaeg(s, W) { const f = flip(); add('fartpil', s, f * (W - 2.2)); kager(s - 18, f * 1.5, 5, f * (W - 2)); kager(s + 6, f * (W - 2), 5, 0); }, // højt oppe på væggen ligger der fart
  };
  const air = { rampe: 40, trampolin: 48, hvirvel: 48, slalom: 30 };
  const covered = (a, b) => c.landmarks.some((l) => (COVER.has(l.type) ? l.s0 - 6 < b && l.s1 + 6 > a : l.type === 'togbro' && l.s - 8 < b && l.s + 8 > a));

  /** Læg scener ud på de frie stræk */
  function fill(spans) {
    const first = c.lessons[level].slice(); let bag = [], last = '', n = 0;
    const next = (ok) => { for (let i = 0; i < first.length; i++) if (ok(first[i])) return first.splice(i, 1)[0];
      if (bag.length < 4) { const a = c.scener[level].slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } bag.push(...a); }
      for (let i = 0; i < bag.length; i++) if (bag[i] !== last && ok(bag[i])) return bag.splice(i, 1)[0]; return null; };
    for (const [a, b] of spans) {
      const slack = (b - a) % G; let s = a + Math.min(6, slack) * R();
      while (s <= b) {
        const kind = next((k) => { const L = air[k]; return !L || (s + L <= b + 14 && !covered(s - 4, s + L)); }); if (!kind) break;
        const n0 = out.length; P[kind](s, base(s)); if (!KANT.has(kind)) for (const e of out.slice(n0)) { e.x = r2(e.x * K); if (e.type === 'hegn') e.w = r2(9 * K); if (e.type === 'snebunke' && K < 1) e.w = r2(e.w * K - .05); } last = kind; n++; const step = Math.max(G + (kind === 'rampe' && level ? 15 : 0), air[kind] || 0);
        if (n % 3 === 0 && s + step <= b + 30) gaver(s + step - Math.min(26, G / 2 - 2), 4);
        else if (n % 3 === 1 && level < 2 && s + step <= b) add('fartpil', s + step / 2 + 4, flip() * 2.6);
        s += step;
      }
    }
  }
  /** De to ruter i en vejgaffel. m = -1 venstre, 1 højre */
  const isl = (f, s) => (s <= f.s0 || s >= f.s1 ? 0 : f.half * smooth(Math.min((s - f.s0) / TAPER, (f.s1 - s) / TAPER)));
  const RUTE = {
    gade(f, m, C, O) { for (const [i, d] of rows(f, 46)) { add(i % 2 ? 'snemand' : 'bil', d, m * (O - 1.7)); kager(d - 9, m * (C - 1.7), 6); } add('gave', f.s1 - 34, m * C); },
    tag(f, m, C) { const ps = c.platforms.filter((p) => p.s0 > f.s0 && p.s1 < f.s1 && Math.sign(p.x0) === m); ps.forEach((p, i) => top(p, i ? 'gave' : 'fartpil')); },
    is(f, m, C) { add('fartpil', f.s0 + 44, m * C); if (level) for (const [i, d] of rows(f, 68)) add('is', d, m * (C + (i % 2 ? 1 : -.6)), 0, { w: 6 }); else add('fartpil', f.s0 + 76, m * C); kager(f.s0 + 100, m * (C - 1), 5, m * (C + 1)); add('gave', f.s1 - 34, m * C); },
    skov(f, m, C, O) { for (const [i, d] of rows(f, 50)) { if (level) add('stamme', d, m * C, 0, { w: r2((O - f.half * .98) * .86) }); else add('snebunke', d, m * C, 0, { w: 4.4 }); bue(d, m * C, 14, 1.4); } add('fartpil', f.s0 + 72, m * C); add('gave', f.s1 - 34, m * C); },
    marked(f, m, C, O) { for (const [i, d] of rows(f, 48)) { add('bod', d, m * (O - 2.2)); kager(d - 7, m * (C - 2.2), 5); } add('gave', f.s0 + 74, m * (C - 1.9)); add('gave', f.s0 + 74, m * (C + 1.9)); },
    bolger(f, m, C) { for (const d of [40, 80]) { add('rampe', f.s0 + d, m * C); bue(f.s0 + d + 14, m * C, 20, 3.4, 5); } add('trampolin', f.s0 + 118, m * C); bue(f.s0 + 134, m * C, 22, 5.8, 5); },
    lys(f, m, C) { for (const d of [44, 76, 108]) { add('fartpil', f.s0 + d, m * (C + (d === 76 ? -1.4 : 1.4))); kager(f.s0 + d + 7, m * (C + (d === 76 ? -1.4 : 1.4)), 5, m * (C + (d === 76 ? 1.4 : -1.4))); } if (level) for (const [i, d] of rows(f, 60)) add('tonde', d, m * (C + (i % 2 ? -3 : 3.4))); },
    // korte ruter til labyrinten: hver har én ting, og skiltet viser hvilken
    kfart(f, m, C) { for (const [i, d] of [44, 68, 92].entries()) add('fartpil', f.s0 + d, m * (C + (i % 2 ? 1.6 : -1.6))); kager(f.s0 + 50, m * C, 4); },
    kgave(f, m, C) { for (const x of [-1.9, 1.9]) add('gave', f.s0 + 52, m * (C + x)); if (level) add('tonde', f.s0 + 76, m * (C - .4)); add('gave', f.s1 - 34, m * (C + 1.4)); kager(f.s0 + 62, m * (C + 2.6), 5); },
    khop(f, m, C) { add('rampe', f.s0 + 42, m * C); bue(f.s0 + 57, m * C, 22, 3.6, 6); add('kage', f.s1 - 36, m * C); },
    kblad(f, m, C) { for (const [i, d] of [48, 78].entries()) for (const x of [-2.1, 2.1]) add('bladbunke', f.s0 + d, m * (C + x), 0, { w: 3.7, skjul: (x > 0) === (i % 2 > 0) ? 'gave' : 'kage' }); },
  };
  function rows(f, from) { const a = []; for (let d = f.s0 + from, i = 0; d <= f.s1 - 36; d += G, i++) a.push([i, d]); return a; }
  function gaffel(f) {
    const W = Math.max(RUTE_MIN, base((f.s0 + f.s1) / 2)), C = f.half + W / 2, O = W + f.half * .98;
    for (const m of [-1, 1]) {
      const tp = (m < 0 ? f.left : f.right).stil === 'tag' && c.platforms.find((p) => p.s0 > f.s0 && p.s1 < f.s1 && Math.sign(p.x0) === m), tag = tp ? Math.abs(tp.x0 + tp.x1) / 2 - C : 0;
      for (let i = 0; i < 10; i++) { const s = f.s0 - 30 + i * 6.6, t = smooth(Math.min(1, i / 5)); add('kage', s, m * (1.6 + (W / 2 - 1.6) * t + isl(f, s) + tag * i / 9)); }
      RUTE[(m < 0 ? f.left : f.right).stil](f, m, C, O);
    }
  }
  /** Bakketop: slæden letter af sig selv. I luften ligger to buer af kager og en gave, og man vælger selv side */
  function top_(p) { const W = base(p.s), f = flip(); if (!c.svaev) { for (const m of [-1, 1]) for (let i = 0; i < 7; i++) { const u = i / 6 * 2 - 1; add('kage', p.s + 20 + u * 15, m * W * .4, 5 * (1 - u * u) + .3); } add('gave', p.s + 20, f * W * .4 + (f > 0 ? -2.4 : 2.4), 4.6); return kager(p.s - 26, 0, 4); } for (const m of [-1, 1]) for (let i = 0; i < 7; i++) { const u = i / 6 * 2 - 1; add('kage', p.s + 20 + u * 14, m * W * .42, 3.5 * (1 - u * u)); } add('gave', p.s + 20, f * W * .42 + (f > 0 ? -2.4 : 2.4), 2.7); kager(p.s - 26, 0, 4); }
  /** Bump: kagerne ligger i små buer lige der, hvor slæden er i luften, skiftevis til hver side */
  function bumpe(L) { let f = flip(); for (const p of L) { const x = f * base(p.s) * .34; for (let i = 0; i < 4; i++) { const u = i / 3 * 2 - 1; const l = p.L * .3; add('kage', p.s + l + u * l * .75, x, p.L * .055 * (1 - u * u) + .3); } if (p.i === p.n - 1 && p.n > 2) add('gave', p.s + p.L * .3, -x, p.L * .045); f = -f; } }
  /** Loopet: fart på vej ind, og en stribe kager, der snor sig hele vejen rundt */
  function loop(l) { const f = flip(), N = l.s1 - l.s0; for (const x of [-1, 0, 1]) add('fartpil', l.s0 - 15, x * 4.6 * B); for (let i = 0; i < 15; i++) { const u = i / 14; add('kage', l.s0 + 7 + u * (N - 14), f * Math.sin(u * 6.283) * 2.9); } for (const x of [-1, 1]) add('gave', l.s0 + N / 2, x * f * 2.6 + (x > 0 ? -1.2 : 1.2) * 0); }
  /** Kløften i broen: man flyver over sin egen vej. Kagerne ligger i luften */
  function spring(k) { for (const x of [-1, 0, 1]) add('fartpil', k.s0 - 27, x * 4.6 * B); for (const m of [-1, 0, 1]) for (let i = 0; i < 6; i++) { const u = i / 5 * 2 - 1; add('kage', k.s0 + 2 + u * 9, m * 4.4 * B, 2.9 - 1.5 * u * u); } }
  /** Genvejshuset: en smal port med fart og en gave indenfor. Udenfor er der god plads og flere pebernødder */
  function hus(h) { const s = h.s0, W = base(s), m = h.side, ind = m * (W - 2.25), ud = -m * W * .3; for (let i = 0; i < 6; i++) add('kage', s - 27 + i * 4.4, ind * Math.min(1, .35 + i * .15)); add('fartpil', s + 9, ind); kager(s + 16, ind, 4); add('gave', h.s1 - 5, ind); kager(s + 4, ud, 6); add('gave', h.s1 - 5, ud); }
  /** Frie stræk = samlet vej uden platforme, start, mål og luft omkring vejgaflerne */
  function spans() {
    const no = c.forks.map((f) => [f.s0 - 38, f.s1 + 18]); // hårdt: intet farligt her
    for (const p of c.platforms) if (!c.forks.some((f) => p.s0 > f.s0 && p.s1 < f.s1)) no.push([p.s0 - (p.rampIn || 0) - 20, p.s1 + 22]);
    for (const h of c.huse || []) no.push([h.s0 - 36, h.s1 + 16]); for (const p of c.toppe || []) no.push([p.s - (c.svaev ? 26 : 34), p.s + 74]); for (const p of c.bump || []) no.push([p.s - p.L / 2 - 12, p.s + p.L + 6]);
    no.push(...luft(c));
    no.sort((a, b) => a[0] - b[0]); const res = []; let s = 76; const keep = (x) => Math.max(x, s);
    for (const [a, b] of no) { if (a - s > 2) res.push([s, a]); s = keep(b); }
    const e = total - 104; if (e > s) res.push([s, e]);
    // hold afstanden hen over gaflen: sidste ting i ruten ligger højst ved s1 - 36
    return res.map(([a, b]) => { const f = c.forks.find((q) => Math.abs(q.s1 + 18 - a) < .1); return [f ? Math.max(a, f.s1 - 36 + G) : a, b]; })
      .map(([a, b]) => { const f = c.forks.find((q) => Math.abs(q.s0 - 38 - b) < .1); return [a, f ? Math.min(b, f.s0 + 46 - G) : b]; }).filter(([a, b]) => b >= a);
  }
  /** På årstidernes baner viger pebernødder, gaver og fartfelter for alt, der står i vejen */
  const fri = (e) => { if (!c.aar || c.aar === 'vinter' || !GODT[e.type]) return true; const a = OB[e.type]; for (const o of out) { if (o === e || (GODT[o.type] && o.id > e.id)) continue; const q = OB[o.type]; if (q.avoid === 'duck' && e.type === 'kage') continue; if (Math.abs(e.s - o.s) > (a.d + q.d) / 2 + .3 || (e.y || 0) + a.y0 > (o.y || 0) + q.y1 || (o.y || 0) + q.y0 > (e.y || 0) + a.y1) continue; const m = o.motion, w = (o.type === 'snor' ? 40 : o.w || q.w) / 2 + a.w / 2 + .1, x0 = !m ? o.x : m.kind === 'sway' ? o.x - m.amp : Math.min(m.from, m.to), x1 = !m ? o.x : m.kind === 'sway' ? o.x + m.amp : Math.max(m.from, m.to); if (e.x > x0 - w && e.x < x1 + w) return false; } return true; };
  return { hus, loop, spring, bumpe, bakketop: top_, add, kager, gaver, top, fill, gaffel, spans, level, done: () => out.filter(fri).filter((e) => e.type !== 'kage' || !out.some((o) => o !== e && GODT[o.type] && (o.type !== 'kage' || o.id < e.id) && Math.abs(o.s - e.s) < GODT[o.type] && Math.abs(o.x - e.x) < (o.type === 'fartpil' ? 2.6 : 1.8) && Math.abs(o.y - e.y) < 1.8)).sort((a, b) => a.s - b.s || a.id - b.id) };
}
/** Banen tilpasset n slæder: segmenter, platforme og ting følger samme bredde. Alle i et løb bruger samme n. */
function tilpas(raw, n) {
  const B = bredde(n), c = { ...raw, B, n, segments: raw.segments.map((g) => ({ ...g, width: g.width * B })) }, W = Math.max(RUTE_MIN, 9.5 * B);
  c.landmarks = [...raw.landmarks, ...(raw.loops || []).map((l) => ({ type: 'loop', s0: l.s0 - 6, s1: l.s1 + 6, l })), ...(raw.knuder || []).flatMap((k) => [{ type: 'overbro', s0: k.s0 - 42, s1: k.s0 + 42, k }, { type: 'underbro', s0: k.s1 - 42, s1: k.s1 + 42, k }])];
  c.forks = raw.forks.map((f) => ({ ...f, ekstra: W - 9.5 * B }));
  c.platforms = raw.platforms.map((p) => {
    const f = raw.forks.find((q) => p.s0 > q.s0 && p.s1 < q.s1), m = Math.sign(p.x0 + p.x1); let w = Math.abs(p.x1 - p.x0) * Math.min(1.3, Math.max(.95, B));
    let ud = f ? W + f.half * .98 - .2 : Math.max(Math.abs(p.x0), Math.abs(p.x1)) * B; const luft = 9.2 * B - ud; if (!f && luft > 0 && luft < 2.8) { ud += luft; w += luft; } const a = m * ud, b = m * (ud - w); return { ...p, x0: Math.min(a, b), x1: Math.max(a, b) };
  });
  c.entities = (seed, level = 1) => { const b = builder(c, seed, level); b.kager(28, 0, 6); for (const f of c.forks) b.gaffel(f); for (const h of c.huse || []) b.hus(h); for (const p of c.toppe || []) b.bakketop(p); b.bumpe(c.bump || []); for (const l of c.loops || []) b.loop(l); for (const k of c.knuder || []) if (k.spring) b.spring(k); c.ekstra(b, c); b.fill(b.spans()); return b.done(); };
  return c;
}
function bane(raw) { const c = tilpas(raw, 4); c.til = (n) => tilpas(raw, n); return c; }
const LESSONS = [['udenom', 'hegn', 'udenom'], ['udenom', 'hegn', 'snor'], ['udenom', 'stamme', 'snor']];
const ROLIG = ['udenom', 'par', 'hegn', 'bunke', 'gaes', 'rampe', 'trampolin'];

/* Hver bane har sin egen form, så man kan kende den på, hvordan den kører. Forløbet står i F, se js/forloeb.js */
const SCENER = (frisk, vild) => [ROLIG, frisk, vild];
const lav = (f, o) => bane({ ...f, huse: f.huse, ...o, landmarks: f.landmarks });

/* ---------------------------------------------------------------- Julebyen: gader med skarpe hjørner, op og ned mellem husene */
const byF = forloeb([['lige', 84, .13], ['sving', 90, 44, .15], ['lige', 40, .24], ['lm', 'kirke', -1], ['lige', 44, .24], ['sving', -90, 44, .15], ['hus', -1], ['bump', 3], ['gaffel', ['Gaden', 'gade'], ['Tagene', 'tag']],
  ['sving', -90, 46, .16], ['top', .5, 60], ['lige', 50, .2], ['sving', 90, 44, .16], ['igennem', 'bageri', 54, .1], ['loop', 1], ['hus', 1], ['sving', 90, 44, .18], ['lige', 70, .4], ['lige', 30, .16], ['gaffel', ['Skoven', 'skov'], ['Markedet', 'marked']],
  ['sving', -90, 44, .16], ['bump', 3, { slope: .22 }], ['top', .45, 56], ['igennem', 'tunnel', 48, .16], ['lm', 'karrusel', -1, 40], ['maal', 150]]);
const by = lav(byF, {
  id: 'by', name: 'Julebyen', tagline: 'Skarpe gadehjørner, bageriet og det store loop', theme: 'by', aar: 'vinter',
  soft: ['snemand', 'snemand', 'tonde'], hard: ['kasser', 'tonde'], lessons: LESSONS,
  platforms: [...byF.platforms, { s0: byF.sted.bageri + 18, s1: byF.sted.bageri + 46, x0: -8.2, x1: -4, y: 1.1, rampIn: 6, solid: true, kind: 'disk' }],
  scener: SCENER(['udenom', 'par', 'hegn', 'stamme', 'snor', 'bil', 'gaes', 'boder', 'rampe', 'trampolin', 'port'], ['par', 'biler', 'stamme', 'snor', 'plov', 'gaes', 'port', 'port2', 'boder', 'rampe', 'trampolin', 'bold', 'hegn', 'is']),
  ekstra(b, c) { const p = c.platforms[c.platforms.length - 1]; b.top(p, 'gave'); b.kager(p.s0 - 2, 2, 8, 3); },
});

/* ---------------------------------------------------------------- Isfjorden: hårnålesving ned ad fjeldsiden */
const havnF = forloeb([['lige', 80, .14], ['lige', 70, .4], ['lige', 24, .16], ['sving', 172, 48, .13], ['lm', 'fyrtaarn', -1, 40], ['bump', 3, { slope: .22 }], ['lige', 30, .22], ['sving', -172, 48, .13], ['igennem', 'iscave', 84, .24],
  ['sving', 172, 48, .13], ['gaffel', ['Fjorden', 'is'], ['Markedet', 'marked'], { slope: .2, half: 6.5 }], ['sving', -172, 48, .13], ['hus', 1], ['top', .42, 60], ['lige', 20, .2], ['sving', 172, 48, .13], ['lige', 50, .24], ['igennem', 'tunnel', 46, .24], ['lige', 20, .2],
  ['sving', -172, 48, .13], ['bump', 3, { slope: .24 }], ['lm', 'skib', -1, 40], ['maal', 160]]);
const havn = lav(havnF, {
  id: 'havn', name: 'Isfjorden', tagline: 'Hårnålesving hele vejen ned ad fjeldet', theme: 'havn', aar: 'vinter',
  soft: ['snemand', 'tonde', 'tonde'], hard: ['kasser', 'tonde'], lessons: LESSONS,
  scener: SCENER(['udenom', 'par', 'hegn', 'stamme', 'snor', 'is', 'gaes', 'bold', 'rampe', 'trampolin', 'port'], ['par', 'biler', 'stamme', 'snor', 'plov', 'gaes', 'port', 'port2', 'is', 'rampe', 'trampolin', 'bold', 'hegn', 'is']),
  ekstra() {},
});

/* ---------------------------------------------------------------- Tivolinatten: en rutsjebane med styrt, bølger og tre loops */
const tivoliF = forloeb([['lige', 90, .12], ['top', .56, 70], ['lige', 20, .2], ['loop', -1], ['bump', 3, { h: 5, L: 48, slope: .18 }], ['lm', 'karrusel', 1, 10], ['sving', 38, 90, .16], ['gaffel', ['Bølgerne', 'bolger'], ['Lysene', 'lys']], ['lm', 'pariserhjul', -1, 20], ['sving', -46, 80, .16], ['top', .56, 70], ['igennem', 'snekugle', 70, .14],
  ['bump', 4, { h: 5, L: 48, slope: .19 }], ['sving', 40, 90, .16], ['top', .5, 64], ['hus', -1], ['gaffel', ['Lysene', 'lys'], ['Bølgerne', 'bolger']], ['sving', -36, 90, .3], ['lm', 'pariserhjul', -1, 10], ['loop', 1, 90], ['loop', 1, 90], ['bump', 2, { slope: .17 }], ['maal', 150]]);
const tivoli = lav(tivoliF, {
  id: 'tivoli', name: 'Tivolinatten', tagline: 'Rutsjebane med styrt, bølger og tre loops', theme: 'tivoli', aar: 'vinter',
  soft: ['snemand', 'tonde', 'snemand'], hard: ['kasser', 'tonde'], lessons: LESSONS,
  scener: SCENER(['udenom', 'par', 'hegn', 'stamme', 'snor', 'is', 'gaes', 'bold', 'rampe', 'trampolin', 'port', 'boder'], ['par', 'biler', 'stamme', 'snor', 'plov', 'gaes', 'port', 'port2', 'boder', 'rampe', 'trampolin', 'bold', 'hegn', 'is']),
  ekstra() {},
});

/* ---------------------------------------------------------------- Nordlyset: styrtløb. Næsten lige ned, store hop og høj fart */
const skovF = forloeb([['lige', 80, .2], ['lige', 90, .46], ['lige', 60, .24], ['top', .6, 84, 0], ['lm', 'gran', 1, 20], ['sving', 22, 200, .28], ['lige', 90, .28], ['top', .6, 84, 0], ['igennem', 'tunnel', 52, .26], ['gaffel', ['Skoven', 'skov'], ['Søen', 'is'], { slope: .26 }], ['lige', 80, .5], ['sving', -26, 200, .26],
  ['knude', -1, true], ['lige', 40, .26], ['lm', 'gran', -1, 10], ['top', .62, 90, 0], ['lige', 70, .26], ['bump', 3, { slope: .3, L: 52, h: 5 }], ['igennem', 'iscave', 74, .24], ['top', .55, 80, 0], ['maal', 170]]);
const skov = lav(skovF, {
  id: 'skov', name: 'Nordlyset', tagline: 'Styrtløb med store hop og en kløft i broen', theme: 'skov', aar: 'vinter',
  soft: ['snemand', 'snemand', 'tonde'], hard: ['tonde', 'kasser'], lessons: LESSONS,
  scener: [[...ROLIG, 'rampe'], ['udenom', 'par', 'hegn', 'stamme', 'snor', 'bold', 'gaes', 'stamme', 'port', 'bunke'], ['par', 'bold', 'stamme', 'snor', 'plov', 'gaes', 'port', 'port2', 'is', 'bold', 'hegn', 'stamme']],
  ekstra() {},
});

/* ================================================================ Årstidernes baner: hver sin måde at køre på */
const ROLIG2 = ['udenom', 'par', 'hegn', 'gaes', 'rampe', 'trampolin', 'udenom'];
/* Forår: Engen. Man kører rundt om et stort bjerg, altid samme vej, og svæver ned fra bakkerne med paraply */
const engF = forloeb([['lige', 80, .13], ['sving', 42, 110, .15], ['top', .42, 78, -.09], ['lm', 'molle', -1, 20], ['sving', 44, 110, .14], ['top', .42, 78, -.09], ['lm', 'regnbue', 0, 30], ['sving', 40, 110, .14], ['loop', 1], ['sving', 34, 110, .15], ['top', .46, 84, -.1], ['bump', 3, { turn: 14 }], ['sving', 36, 110, .14], ['lm', 'kirke', -1, 30], ['top', .46, 84, -.1], ['sving', 40, 110, .14], ['lm', 'regnbue', 0, 10],
  ['top', .5, 90, -.1], ['bump', 3, { turn: 12 }], ['sving', 24, 110, .14], ['maal', 150]]);
const eng = lav(engF, {
  id: 'eng', name: 'Engen', tagline: 'Rundt om bjerget, og svæv ned med paraply', theme: 'eng', aar: 'foraar', svaev: true,
  soft: ['snemand', 'tonde', 'snebunke'], hard: ['kasser', 'tonde'], lessons: [['udenom', 'hegn'], ['udenom', 'hegn', 'snor'], ['udenom', 'gaes', 'snor']],
  scener: [ROLIG2, ['udenom', 'par', 'hegn', 'snor', 'bil', 'gaes', 'port', 'par'], ['par', 'biler', 'stamme', 'snor', 'plov', 'gaes', 'port', 'bold', 'is']],
  ekstra(b, c) { for (const p of c.toppe) b.add('fartpil', p.s + 58, 0); },
});
/* Forår: Åen. Store bugter i roligt vand, og så ud over vandfaldene */
const aaF = forloeb([['lige', 74, .11], ['sving', 60, 66, .11], ['sving', -120, 62, .11], ['sving', 120, 62, .12], ['sving', -60, 66, .12], ['lm', 'bro', 0, -20], ['top', .8, 46, .06], ['lige', 40, .12], ['gaffel', ['Åkanderne', 'bolger'], ['Strygene', 'lys'], { slope: .12 }], ['knude', 1], ['sving', 62, 64, .12], ['lm', 'molle', 1, 20], ['sving', -124, 60, .11],
  ['sving', 62, 64, .12], ['top', .85, 50, .06], ['lige', 30, .12], ['sving', -70, 60, .12], ['lm', 'regnbue', 0, 10], ['sving', 120, 62, .11], ['bump', 3, { h: 3.6, L: 40, slope: .17 }], ['sving', -50, 64, .12], ['maal', 150]], 9.2);
const aa = lav(aaF, {
  id: 'aa', name: 'Åen', tagline: 'Rolige bugter og to store vandfald', theme: 'aa', aar: 'foraar', strom: true,
  soft: ['tonde', 'snemand', 'snebunke'], hard: ['tonde'], lessons: [['udenom', 'gaes'], ['udenom', 'stamme', 'port'], ['udenom', 'stamme', 'port']],
  scener: [['udenom', 'par', 'trampolin', 'gaes', 'udenom'], ['udenom', 'par', 'stamme', 'port', 'trampolin', 'slalom', 'gaes', 'udenom'], ['par', 'slalom', 'stamme', 'port', 'gaes', 'bold', 'trampolin', 'port2']],
  ekstra(b, c) { const W = 9.2 * c.B, L = c.laengde - 180; for (let s = 96; s < L; s += 92) if (!stille(c, s) && !stille(c, s + 26)) for (let i = 0; i < 6; i++) b.add('kage', s + i * 4.4, stromX(s + i * 4.4, W)); },
});
/* Sommer: Vandrutsjen. Snegle, der drejer samme vej rundt og rundt, og stejle rør. Man skal højt op ad ydervæggen */
const rutsjF = forloeb([['lige', 74, .2], ['sving', 130, 62, .2], ['lige', 50, .5], ['sving', -130, 60, .18], ['igennem', 'roer', 52, .22], ['knude', 1], ['lige', 64, .55], ['lige', 24, .16], ['sving', 90, 58, .2], ['lm', 'pariserhjul', -1, 0], ['bump', 3], ['loop', 1], ['igennem', 'roer', 54, .26], ['top', .55, 60], ['sving', 70, 60, .2],
  ['sving', -70, 60, .2], ['knude', -1], ['lige', 60, .5], ['sving', -90, 58, .2], ['lige', 40, .3], ['igennem', 'roer', 60, .2], ['maal', 150]], 9.3);
const rutsj = lav(rutsjF, {
  id: 'rutsj', name: 'Vandrutsjen', tagline: 'Rundt i sneglene, og stejlt ned gennem rørene', theme: 'rutsj', aar: 'sommer', skaal: 2.7,
  soft: ['tonde', 'snebunke', 'tonde'], hard: ['tonde'], lessons: [['udenom', 'vaeg'], ['udenom', 'vaeg', 'trampolin'], ['par', 'vaeg']],
  scener: [['udenom', 'vaeg', 'trampolin', 'bunke', 'vaeg'], ['udenom', 'par', 'vaeg', 'slalom', 'trampolin', 'bunke', 'vaeg', 'bold'], ['par', 'slalom', 'vaeg', 'bold', 'trampolin', 'bunke', 'is', 'slalom']],
  ekstra() {},
});
/* Sommer: Stranden. Én lang bugt langs vandet med rækker af klitter, og et dobbelt loop til sidst */
const strandF = forloeb([['lige', 90, .13], ['sving', 26, 300, .16], ['bump', 4, { turn: 20 }], ['sving', 24, 300, .16], ['lm', 'fyrtaarn', 1, -20], ['igennem', 'sandslot', 38, .15], ['gaffel', ['Molen', 'bolger'], ['Isboderne', 'marked'], { slope: .14 }], ['sving', 26, 300, .17], ['bump', 4, { turn: 22 }], ['lm', 'skib', -1, 0], ['sving', 22, 300, .17], ['hus', 1], ['top', .42, 70],
  ['sving', 20, 300, .17], ['bump', 3, { turn: 14, h: 5, L: 50 }], ['igennem', 'sandslot', 40, .16], ['loop', 1, 90], ['loop', 1, 90], ['maal', 150]], 11.6);
for (const f of strandF.segments) if (f.width > 11 && strandF.forks.length) { let a = 0; for (const g of strandF.segments) { if (g === f && a > strandF.forks[0].s0 - 40 && a < strandF.forks[0].s1 + 1) g.width = 9.5; a += g.len; } }
const strand = lav(strandF, {
  id: 'strand', name: 'Stranden', tagline: 'Klitter i lange rækker, bølger og dobbelt loop', theme: 'strand', aar: 'sommer', boelger: true,
  soft: ['snemand', 'snemand', 'tonde'], hard: ['kasser', 'tonde'], lessons: [['udenom', 'hegn'], ['udenom', 'hegn', 'snor'], ['udenom', 'gaes', 'snor']],
  scener: [ROLIG2, ['udenom', 'par', 'hegn', 'gaes', 'snor', 'bil', 'boder', 'bold', 'rampe', 'port'], ['par', 'biler', 'snor', 'plov', 'gaes', 'port', 'port2', 'is', 'bold', 'rampe', 'boder']],
  ekstra(b, c) { const W = 11.6 * c.B; for (let s = 150; s < c.laengde - 220; s += 190) if (!stille(c, s, 20)) { b.add('gave', s, W * .72); b.add('gave', s + 1, W * .38); } },
});
/* Efterår: Majsmarken. En labyrint med rette hjørner: vejen deler sig hele tiden, og skiltet viser, hvad der venter */
const MN = { kgave: 'Gaverne', kfart: 'Farten', khop: 'Hoppet', kblad: 'Bladene' }, MG = (a, b) => ['gaffel', [MN[a], a], [MN[b], b], { half: 5.4, len: 144, slope: .14 }];
const majsF = forloeb([['lige', 86, .13], MG('kgave', 'kfart'), ['sving', 90, 42, .16], MG('khop', 'kblad'), ['sving', -90, 42, .16], ['igennem', 'graeskar', 26, .2], ['bump', 2], ['sving', -90, 42, .16], MG('kfart', 'khop'), ['sving', 90, 42, .16], ['igennem', 'lade', 36, .24], ['knude', 1], ['lm', 'molle', 1, 10], ['top', .42, 56], ['sving', 90, 42, .16], MG('kgave', 'khop'), ['sving', -90, 42, .16],
  MG('kfart', 'kblad'), ['bump', 3], ['igennem', 'graeskar', 26, .2], ['maal', 150]]);
const majs = lav(majsF, {
  id: 'majs', name: 'Majsmarken', tagline: 'En labyrint med rette hjørner. Vælg vej!', theme: 'majs', aar: 'efteraar',
  soft: ['snemand', 'tonde', 'snebunke'], hard: ['kasser', 'tonde'], lessons: [['udenom', 'hegn'], ['udenom', 'hegn', 'snor'], ['par', 'snor']],
  scener: [ROLIG2, ['udenom', 'par', 'hegn', 'gaes', 'snor', 'port'], ['par', 'biler', 'plov', 'snor', 'gaes', 'port', 'bold']],
  ekstra() {},
});
/* Efterår: Bladskoven. En smal skovsti, der vrider sig hele tiden, med rødder at hoppe over og hvirvelvind */
const vrid = (n, g, r, d) => Array.from({ length: n }, (_, i) => ['sving', (i === 0 || i === n - 1 ? g / 2 : g) * d * (i % 2 ? -1 : 1), r, .19]);
const bladF = forloeb([['lige', 70, .15], ...vrid(5, 76, 56, 1), ['bump', 2, { h: 3.2, L: 36 }], ['lige', 50, .42], ...vrid(4, 80, 54, -1), ['igennem', 'lade', 38, .18], ['gaffel', ['Stammerne', 'skov'], ['Bladene', 'kblad'], { slope: .16, len: 186 }], ['bump', 3, { h: 3.2, L: 36 }], ['knude', -1], ['lige', 50, .45], ...vrid(5, 78, 54, 1), ['lm', 'molle', 1, 0], ['hus', -1], ['bump', 3, { h: 3.2, L: 36 }],
  ...vrid(4, 76, 56, -1), ['igennem', 'graeskar', 26, .18], ['maal', 150]], 9.2);
const blad = lav(bladF, {
  id: 'blad', name: 'Bladskoven', tagline: 'Smal sti, der vrider sig mellem blade og rødder', theme: 'blad', aar: 'efteraar',
  soft: ['snemand', 'tonde', 'snebunke'], hard: ['kasser', 'tonde'], lessons: [['blade', 'udenom'], ['blade', 'hvirvel', 'stamme'], ['blade', 'stamme', 'hvirvel']],
  scener: [['blade', 'udenom', 'blade', 'hegn', 'gaes'], ['blade', 'stamme', 'hvirvel', 'blade', 'par', 'gaes', 'port', 'blade', 'slalom'], ['blade', 'stamme', 'hvirvel', 'par', 'gaes', 'port', 'blade', 'slalom', 'plov', 'bold', 'snor']],
  ekstra() {},
});
export const COURSES = [by, havn, tivoli, skov, eng, aa, rutsj, strand, majs, blad];
export const banerI = (a) => COURSES.filter((c) => c.aar === a);
export const pokalen = (a) => { const L = banerI(a); return L.length > 2 ? L : [...L, ...L].slice(0, 2); };

/* ---------------------------------------------------------------- Øvebakken: den første tur, hvor man lærer at køre */
export const OVE = { styr: 46, hop: 182, duk: 262, gave: 326 };
export const ovebakke = (() => {
  const n = 1, B = bredde(n), W = 9.5 * B, segments = seg([[90, 0, .12], [110, 20, .12], [120, -24, .13], [100, 12, .14], [110, 0, .1]]).map((g) => ({ ...g, width: g.width * B }));
  const E = []; let id = 1; const add = (type, s, x, o) => E.push({ id: id++, type, s, x, y: 0, ...o });
  for (let i = 0; i < 26; i++) add('kage', 40 + i * 4.2, Math.sin(i / 25 * Math.PI * 3) * W * .62);
  add('hegn', OVE.hop, 0, { w: W * 2 - .4 }); add('snor', OVE.duk, 0);
  for (const x of [-1.5, -.5, .5, 1.5]) add('gave', OVE.gave, x * W / 2.2);
  for (let i = 0; i < 5; i++) add('kage', 280 + i * 4, 0);
  add('fartpil', 392, 0); for (let i = 0; i < 8; i++) add('kage', 402 + i * 4, 0);
  return { id: 'ove', name: 'Øvebakken', tagline: '', theme: 'by', ovelse: true, B, n, segments, forks: [], platforms: [], landmarks: [], entities: () => E.map((e) => ({ ...e })), til: () => ovebakke };
})();
