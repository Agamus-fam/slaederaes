// Banerne. Alt ligger i banekoordinater (s, x, y). Samme seed og niveau => præcis samme bane på alle telefoner.
// Vejen deles i vejgafler; mellem dem lægges scenerne automatisk ud med god luft (GAP meter pr. niveau).
import { rng, smooth, OB } from './defs.js';

const seg = (rows) => rows.map(([len, turn, slope, width = 9.5]) => ({ len, turn, slope, width }));
/** Halv vejbredde for et løb med n slæder i alt, som faktor af de 9,5 m banerne er tegnet med. Få slæder: smal og hyggelig. Mange: god plads. */
export const bredde = (n) => (6.5 + 0.485 * Math.max(1, Math.min(8, n))) / 9.5;
const RUTE_MIN = 8.8; // en rute i en vejgaffel bliver aldrig smallere end det
const KANT = new Set(['stamme', 'boder', 'plov', 'bold', 'gaes', 'blade', 'vaeg']); // scener der selv regner i vejbredder
/** meter mellem forhindringerne: 0 rolig, 1 frisk, 2 vild */
export const GAP = [78, 58, 38];
/** Åens strøm: midten af det hurtige bånd ved s, og steder hvor vejen selv har noget for */
export const stromX = (s, W) => Math.sin(s / 21) * W * .5 + Math.sin(s / 47 + 1) * W * .12;
export const stille = (c, s, m = 0) => c.forks.some((f) => s > f.s0 - 34 - m && s < f.s1 + 16 + m) || s < 60 || luft(c).some(([a, b]) => s > a + 4 - m && s < b - 4 + m) || (c.huse || []).some((h) => s > h.s0 - 30 - m && s < h.s1 + 10 + m);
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
  function top_(p) { const W = base(p.s), f = flip(); for (const m of [-1, 1]) for (let i = 0; i < 7; i++) { const u = i / 6 * 2 - 1; add('kage', p.s + 20 + u * 14, m * W * .42, 3.5 * (1 - u * u)); } add('gave', p.s + 20, f * W * .42 + (f > 0 ? -2.4 : 2.4), 2.7); kager(p.s - 26, 0, 4); }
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
    for (const h of c.huse || []) no.push([h.s0 - 36, h.s1 + 16]); for (const p of c.toppe || []) no.push([p.s - 26, p.s + 62]);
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
  return { hus, loop, spring, bakketop: top_, add, kager, gaver, top, fill, gaffel, spans, level, done: () => out.filter(fri).filter((e) => e.type !== 'kage' || !out.some((o) => o !== e && GODT[o.type] && (o.type !== 'kage' || o.id < e.id) && Math.abs(o.s - e.s) < GODT[o.type] && Math.abs(o.x - e.x) < (o.type === 'fartpil' ? 2.6 : 1.8) && Math.abs(o.y - e.y) < 1.8)).sort((a, b) => a.s - b.s || a.id - b.id) };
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
  c.entities = (seed, level = 1) => { const b = builder(c, seed, level); b.kager(28, 0, 6); for (const f of c.forks) b.gaffel(f); for (const h of c.huse || []) b.hus(h); for (const p of c.toppe || []) b.bakketop(p); for (const l of c.loops || []) b.loop(l); for (const k of c.knuder || []) if (k.spring) b.spring(k); c.ekstra(b, c); b.fill(b.spans()); return b.done(); };
  return c;
}
function bane(raw) { const c = tilpas(raw, 4); c.til = (n) => tilpas(raw, n); return c; }
const LESSONS = [['udenom', 'hegn', 'udenom'], ['udenom', 'hegn', 'snor'], ['udenom', 'stamme', 'snor']];
const ROLIG = ['udenom', 'par', 'hegn', 'bunke', 'gaes', 'rampe', 'trampolin'];

/* ---------------------------------------------------------------- Julebyen */
const by = bane({
  id: 'by', name: 'Julebyen', tagline: 'Gennem bageriet og en tur i det store loop', theme: 'by', aar: 'vinter', loops: [{ s0: 938, s1: 1038, side: 1 }],
  soft: ['snemand', 'snemand', 'tonde'], hard: ['kasser', 'tonde'], lessons: LESSONS,
  segments: seg([[70, 0, .11], [90, 24, .13], [100, -48, .15], [80, 0, .22], [90, 48, .12], [200, -8, .14],
    [100, -66, .13], [70, 0, .21], [110, 74, .12], [60, 0, .09, 10], [110, -70, .14], [80, 0, .22], [80, -4, .09, 9.2], [100, 58, .13],
    [210, 14, .15], [110, -62, .13], [90, 0, .18], [80, 30, .13], [130, 10, .08, 10.3]]),
  forks: [{ s0: 440, s1: 622, half: 6, left: { navn: 'Gaden', stil: 'gade' }, right: { navn: 'Tagene', stil: 'tag' } },
    { s0: 1348, s1: 1532, half: 6, left: { navn: 'Skoven', stil: 'skov' }, right: { navn: 'Markedet', stil: 'marked' } }],
  huse: [{ s0: 812, s1: 850, side: -1 }, { s0: 1085, s1: 1123, side: 1 }],
  platforms: [
    { s0: 490, s1: 528, x0: 10.7, x1: 15.2, y: 3.0, rampIn: 14, solid: true, kind: 'tag' },
    { s0: 533, s1: 574, x0: 10.7, x1: 15.2, y: 2.0, rampIn: 0, solid: true, kind: 'tag' },
    { s0: 1186, s1: 1214, x0: -8.2, x1: -4, y: 1.1, rampIn: 6, solid: true, kind: 'disk' }],
  landmarks: [{ type: 'kirke', s: 330, side: -1 }, { type: 'togbro', s: 735 }, { type: 'molle', s: 884, side: 1 },
    { type: 'bageri', s0: 1168, s1: 1222 }, { type: 'tunnel', s0: 1662, s1: 1710 }, { type: 'karrusel', s: 1790, side: -1 }],
  scener: [ROLIG, ['udenom', 'par', 'hegn', 'stamme', 'snor', 'bil', 'gaes', 'boder', 'rampe', 'trampolin', 'port'],
    ['par', 'biler', 'stamme', 'snor', 'plov', 'gaes', 'port', 'port2', 'boder', 'rampe', 'trampolin', 'bold', 'hegn', 'is']],
  ekstra(b, c) { b.top(c.platforms[2], 'gave'); b.kager(1184, 2, 8, 3); b.add('fartpil', 1228, 0); },
});

/* ---------------------------------------------------------------- Isfjorden */
const havn = bane({
  id: 'havn', name: 'Isfjorden', tagline: 'Isgrotte, isloop og en bro over din egen vej', theme: 'havn', aar: 'vinter', loops: [{ s0: 788, s1: 888, side: 1 }], knuder: [{ s0: 1584, s1: 1826, dir: 1 }],
  soft: ['snemand', 'tonde', 'tonde'], hard: ['kasser', 'tonde'], lessons: LESSONS,
  segments: seg([[80, 0, .12], [100, -40, .14], [80, 20, .13], [90, 50, .20], [210, -6, .13], [110, -74, .15],
    [110, 0, .18, 9.2], [110, 70, .12], [130, 0, .12, 10], [100, -64, .16], [80, 0, .22], [200, 10, .13], [100, 60, .12],
    [120, 0, .18], [110, -56, .14], [90, 20, .12], [140, 0, .08, 10.3]]),
  forks: [{ s0: 362, s1: 546, half: 6.5, left: { navn: 'Fjorden', stil: 'is' }, right: { navn: 'Markedet', stil: 'marked' } },
    { s0: 1204, s1: 1386, half: 6, left: { navn: 'Tagene', stil: 'tag' }, right: { navn: 'Skoven', stil: 'skov' } }],
  huse: [{ s0: 600, s1: 638, side: 1 }, { s0: 1036, s1: 1074, side: -1 }],
  platforms: [
    { s0: 936, s1: 980, x0: -8.6, x1: -4, y: 3.0, rampIn: 15, solid: false, kind: 'bro' },
    { s0: 1254, s1: 1292, x0: -15.2, x1: -10.7, y: 3.0, rampIn: 14, solid: true, kind: 'tag' },
    { s0: 1297, s1: 1338, x0: -15.2, x1: -10.7, y: 2.0, rampIn: 0, solid: false, kind: 'bro' }],
  landmarks: [{ type: 'fyrtaarn', s: 300, side: 1 }, { type: 'iscave', s0: 680, s1: 760 }, { type: 'skib', s: 940, side: -1 },
    { type: 'togbro', s: 1130 }, { type: 'tunnel', s0: 1486, s1: 1532 }],
  scener: [ROLIG, ['udenom', 'par', 'hegn', 'stamme', 'snor', 'is', 'gaes', 'bold', 'rampe', 'trampolin', 'port'],
    ['par', 'biler', 'stamme', 'snor', 'plov', 'gaes', 'port', 'port2', 'is', 'rampe', 'trampolin', 'bold', 'hegn', 'is']],
  ekstra(b, c) { const p = c.platforms[0], x = (p.x0 + p.x1) / 2; b.kager(908, x + 1, 4, x); b.top(p, 'gave'); b.kager(940, 2.6, 5); },
});

/* ---------------------------------------------------------------- Tivolinatten */
const tivoli = bane({
  id: 'tivoli', name: 'Tivolinatten', tagline: 'Rutsjebanen med tre store loops', theme: 'tivoli', aar: 'vinter', loops: [{ s0: 594, s1: 694, side: -1 }, { s0: 1736, s1: 1826, side: 1 }, { s0: 1862, s1: 1952, side: 1 }],
  soft: ['snemand', 'tonde', 'snemand'], hard: ['kasser', 'tonde'], lessons: LESSONS,
  segments: seg([[80, 0, .12], [90, 30, .14], [100, -56, .14], [70, 0, .23], [200, 8, .13], [110, 70, .13],
    [90, -20, .19], [110, -70, .12], [100, 0, .12, 10], [80, 40, .15], [200, -8, .15], [100, -58, .13], [80, 0, .22],
    [100, 66, .13], [80, 0, .16], [190, -8, .14], [90, -40, .14], [190, 16, .09, 10.3]]),
  forks: [{ s0: 342, s1: 524, half: 6, left: { navn: 'Bølgerne', stil: 'bolger' }, right: { navn: 'Lysene', stil: 'lys' } },
    { s0: 934, s1: 1116, half: 6, left: { navn: 'Markedet', stil: 'marked' }, right: { navn: 'Tagene', stil: 'tag' } },
    { s0: 1508, s1: 1688, half: 6, left: { navn: 'Lysene', stil: 'lys' }, right: { navn: 'Bølgerne', stil: 'bolger' } }],
  huse: [{ s0: 222, s1: 260, side: 1 }, { s0: 1262, s1: 1300, side: -1 }],
  platforms: [
    { s0: 984, s1: 1022, x0: 10.7, x1: 15.2, y: 3.0, rampIn: 14, solid: true, kind: 'tag' },
    { s0: 1027, s1: 1068, x0: 10.7, x1: 15.2, y: 2.0, rampIn: 0, solid: true, kind: 'tag' }],
  landmarks: [{ type: 'pariserhjul', s: 590, side: 1 }, { type: 'karrusel', s: 736, side: 1 }, { type: 'snekugle', s0: 770, s1: 840 },
    { type: 'molle', s: 1180, side: -1 }, { type: 'tunnel', s0: 1400, s1: 1450 }, { type: 'pariserhjul', s: 1712, side: -1 }],
  scener: [ROLIG, ['udenom', 'par', 'hegn', 'stamme', 'snor', 'is', 'gaes', 'bold', 'rampe', 'trampolin', 'port', 'boder'],
    ['par', 'biler', 'stamme', 'snor', 'plov', 'gaes', 'port', 'port2', 'boder', 'rampe', 'trampolin', 'bold', 'hegn', 'is']],
  ekstra() {},
});
/* ---------------------------------------------------------------- Nordlysskoven */
const skov = bane({
  id: 'skov', name: 'Nordlyset', tagline: 'Flyv over kløften, og kør under den bagefter', theme: 'skov', aar: 'vinter', loops: [{ s0: 846, s1: 946, side: 1 }], knuder: [{ s0: 1540, s1: 1782, dir: -1, spring: true }],
  soft: ['snemand', 'snemand', 'tonde'], hard: ['tonde', 'kasser'], lessons: LESSONS,
  segments: seg([[80, 0, .12], [100, 40, .14], [90, -46, .16], [80, 0, .23], [200, 8, .13], [110, 64, .14], [100, 0, .2],
    [110, -72, .13], [90, 20, .16], [90, 0, .12, 10], [110, 50, .15], [210, -6, .14], [100, -58, .13], [80, 0, .23],
    [110, 66, .13], [90, -30, .17], [90, 0, .19], [130, -12, .08, 10.3]]),
  forks: [{ s0: 358, s1: 540, half: 6, left: { navn: 'Skoven', stil: 'skov' }, right: { navn: 'Søen', stil: 'is' } },
    { s0: 1174, s1: 1356, half: 6, left: { navn: 'Tagene', stil: 'tag' }, right: { navn: 'Lysene', stil: 'lys' } }],
  huse: [{ s0: 596, s1: 634, side: -1 }, { s0: 1406, s1: 1444, side: 1 }],
  platforms: [
    { s0: 1224, s1: 1262, x0: -15.2, x1: -10.7, y: 3.0, rampIn: 14, solid: true, kind: 'tag' },
    { s0: 1267, s1: 1308, x0: -15.2, x1: -10.7, y: 2.0, rampIn: 0, solid: false, kind: 'bro' }],
  landmarks: [{ type: 'gran', s: 290, side: 1 }, { type: 'tunnel', s0: 690, s1: 742 }, { type: 'gran', s: 800, side: -1 }, { type: 'iscave', s0: 966, s1: 1040 },
    { type: 'gran', s: 1862, side: -1 }],
  scener: [[...ROLIG, 'rampe'], ['udenom', 'par', 'hegn', 'stamme', 'snor', 'bold', 'gaes', 'stamme', 'rampe', 'trampolin', 'port', 'bunke'],
    ['par', 'bold', 'stamme', 'snor', 'plov', 'gaes', 'port', 'port2', 'is', 'rampe', 'trampolin', 'bold', 'hegn', 'stamme']],
  ekstra() {},
});

/* ================================================================ Årstidernes baner: hver sin måde at køre på */
const ROLIG2 = ['udenom', 'par', 'hegn', 'gaes', 'rampe', 'trampolin', 'udenom'];
const raekkeAf = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat();
/* Forår: Engen. Store bakker, man letter fra, og svæver ned med paraply */
const ENG = [[76, 0, .12], ...raekkeAf(7, (i) => [[78, [34, -58, 52, -60, 58, -50, 40][i], .13], [36, 0, -.05], [66, 0, .31], [i === 3 ? 60 : 62, [-8, 4, -6, 4, -4, 8, 0][i], .1]]), [132, 0, .08, 10.3]];
const eng = bane({
  id: 'eng', name: 'Engen', tagline: 'Store bakker med paraply og et blomsterloop', theme: 'eng', aar: 'foraar', svaev: true, loops: [{ s0: 776, s1: 876, side: 1 }],
  soft: ['snemand', 'tonde', 'snebunke'], hard: ['kasser', 'tonde'], lessons: [['udenom', 'hegn'], ['udenom', 'hegn', 'snor'], ['udenom', 'gaes', 'snor']],
  segments: seg(ENG), toppe: raekkeAf(7, (i) => [{ s: 76 + 78 + 36 + 4 + i * 242 - (i > 3 ? 2 : 0) }]), forks: [], huse: [], platforms: [],
  landmarks: [{ type: 'molle', s: 300, side: 1 }, { type: 'regnbue', s: 560 }, { type: 'kirke', s: 1010, side: -1 }, { type: 'regnbue', s: 1290 }, { type: 'molle', s: 1500, side: -1 }],
  scener: [ROLIG2, ['udenom', 'par', 'hegn', 'snor', 'bil', 'gaes', 'port', 'par'], ['par', 'biler', 'stamme', 'snor', 'plov', 'gaes', 'port', 'bold', 'is']],
  ekstra(b, c) { for (const p of c.toppe) b.add('fartpil', p.s + 58, 0); },
});
/* Forår: Åen. Følg den lyse strøm, der slynger sig fra side til side */
const aa = bane({
  id: 'aa', name: 'Åen', tagline: 'Følg strømmen over broen og ind under den', theme: 'aa', aar: 'foraar', strom: true, knuder: [{ s0: 836, s1: 1078, dir: 1 }],
  soft: ['tonde', 'snemand', 'snebunke'], hard: ['tonde'], lessons: [['udenom', 'gaes'], ['udenom', 'stamme', 'port'], ['udenom', 'stamme', 'port']],
  segments: seg([[70, 0, .13, 9.2], [120, 56, .14, 9.2], [130, -112, .14, 9.2], [130, 112, .13, 9.2], [80, -56, .2, 9.2], [70, 0, .24, 9.2], [210, 10, .13], [120, 58, .14, 9.2], [130, -118, .13, 9.2], [80, 0, .2, 9.2], [130, 114, .14, 9.2], [130, -112, .15, 9.2],
    [90, 48, .24, 9.2], [130, 58, .13, 9.2], [110, -56, .13, 9.2], [160, 0, .08, 10.3]]),
  forks: [{ s0: 616, s1: 796, half: 6, left: { navn: 'Åkanderne', stil: 'bolger' }, right: { navn: 'Strygene', stil: 'lys' } }], huse: [], platforms: [],
  landmarks: [{ type: 'molle', s: 330, side: 1 }, { type: 'bro', s: 560 }, { type: 'bro', s: 1190 }, { type: 'regnbue', s: 1475 }, { type: 'kirke', s: 1640, side: -1 }],
  scener: [['udenom', 'par', 'trampolin', 'gaes', 'udenom'], ['udenom', 'par', 'stamme', 'port', 'trampolin', 'slalom', 'gaes', 'udenom'], ['par', 'slalom', 'stamme', 'port', 'gaes', 'bold', 'trampolin', 'port2']],
  ekstra(b, c) { const W = 9.2 * c.B; for (let s = 96; s < 1700; s += 92) if (!stille(c, s) && !stille(c, s + 26)) for (let i = 0; i < 6; i++) b.add('kage', s + i * 4.4, stromX(s + i * 4.4, W)); },
});
/* Sommer: Vandrutsjen. Et dybt rør, hvor man skal højt op ad ydervæggen i svingene */
const rutsj = bane({
  id: 'rutsj', name: 'Vandrutsjen', tagline: 'Loop, snoede rør og høje sving giver fart', theme: 'rutsj', aar: 'sommer', skaal: 2.7, loops: [{ s0: 1206, s1: 1306, side: 1 }], knuder: [{ s0: 464, s1: 706, dir: 1 }],
  soft: ['tonde', 'snebunke', 'tonde'], hard: ['tonde'], lessons: [['udenom', 'vaeg'], ['udenom', 'vaeg', 'trampolin'], ['par', 'vaeg']],
  segments: seg([[70, 0, .16, 9.3], [130, 70, .16, 9.3], [160, -142, .15, 9.3], [60, 0, .28, 9.3], [160, 142, .15, 9.3], [150, -136, .16, 9.3], [70, 0, .3, 9.3], [150, 132, .15, 9.3], [160, -140, .15, 9.3], [60, 0, .26, 9.3],
    [160, 142, .16, 9.3], [160, -140, .16, 9.3], [80, 10, .3, 9.3], [130, 62, .14, 9.3], [150, 0, .1, 10.3]]),
  forks: [], huse: [], platforms: [],
  landmarks: [{ type: 'roer', s0: 372, s1: 424 }, { type: 'roer', s0: 746, s1: 806 }, { type: 'pariserhjul', s: 905, side: -1 }, { type: 'roer', s0: 1122, s1: 1176 }, { type: 'roer', s0: 1506, s1: 1570 }],
  scener: [['udenom', 'vaeg', 'trampolin', 'bunke', 'vaeg'], ['udenom', 'par', 'vaeg', 'slalom', 'trampolin', 'bunke', 'vaeg', 'bold'], ['par', 'slalom', 'vaeg', 'bold', 'trampolin', 'bunke', 'is', 'slalom']],
  ekstra() {},
});
/* Sommer: Stranden. Bred og åben: surf på bølgerne i venstre side, eller saml gaver på sandet i højre */
const strand = bane({
  id: 'strand', name: 'Stranden', tagline: 'Surf på bølgerne, og tag en tur i loopet', theme: 'strand', aar: 'sommer', boelger: true, loops: [{ s0: 1392, s1: 1492, side: 1 }],
  soft: ['snemand', 'snemand', 'tonde'], hard: ['kasser', 'tonde'], lessons: [['udenom', 'hegn'], ['udenom', 'hegn', 'snor'], ['udenom', 'gaes', 'snor']],
  segments: seg([[90, 0, .11, 11.6], [170, 34, .13, 11.6], [170, -46, .13, 11.6], [130, 0, .17, 11.6], [210, 10, .12, 9.5], [170, 48, .13, 11.6], [180, -52, .14, 11.6], [120, 0, .19, 11.6], [170, 40, .13, 11.6], [180, -44, .12, 11.6], [130, 14, .17, 11.6], [150, 0, .08, 11.6]]),
  forks: [{ s0: 576, s1: 758, half: 6, left: { navn: 'Molen', stil: 'bolger' }, right: { navn: 'Isboderne', stil: 'marked' } }], huse: [{ s0: 1100, s1: 1138, side: 1 }], platforms: [],
  landmarks: [{ type: 'fyrtaarn', s: 330, side: 1 }, { type: 'sandslot', s0: 508, s1: 546 }, { type: 'skib', s: 900, side: -1 }, { type: 'sandslot', s0: 1296, s1: 1336 }, { type: 'skib', s: 1560, side: -1 }],
  scener: [ROLIG2, ['udenom', 'par', 'hegn', 'gaes', 'snor', 'bil', 'boder', 'bold', 'rampe', 'port'], ['par', 'biler', 'snor', 'plov', 'gaes', 'port', 'port2', 'is', 'bold', 'rampe', 'boder']],
  ekstra(b, c) { const W = 11.6 * c.B; for (const s of [250, 420, 860, 1040, 1420, 1640]) if (!stille(c, s, 20)) { b.add('gave', s, W * .72); b.add('gave', s + 1, W * .38); } },
});
/* Efterår: Majsmarken. En labyrint: vejen deler sig hele tiden, og skiltet viser, hvad der venter */
const MR = [['kgave', 'kfart'], ['khop', 'kblad'], ['kfart', 'khop'], null, ['kgave', 'khop'], ['kfart', 'kblad'], ['khop', 'kgave']], MN = { kgave: 'Gaverne', kfart: 'Farten', khop: 'Hoppet', kblad: 'Bladene' };
const majs = bane({
  id: 'majs', name: 'Majsmarken', tagline: 'En labyrint, der krydser sig selv', theme: 'majs', aar: 'efteraar', knuder: [{ s0: 808, s1: 1024, dir: 1 }],
  soft: ['snemand', 'tonde', 'snebunke'], hard: ['kasser', 'tonde'], lessons: [['udenom', 'hegn'], ['udenom', 'hegn', 'snor'], ['par', 'snor']],
  segments: seg([[100, 0, .12], ...raekkeAf(7, (i) => [[150, [20, -24, 26, -24, 24, -26, 10][i], .13], [90, [-46, 50, -52, 48, -50, 46, 0][i], [.15, .22, .14, .2, .15, .22, .14][i]]]), [140, 0, .08, 10.3]]),
  forks: MR.flatMap((m, i) => (m ? [{ s0: 104 + i * 240, s1: 248 + i * 240, half: 5.4, left: { navn: MN[m[0]], stil: m[0] }, right: { navn: MN[m[1]], stil: m[1] } }] : [])), huse: [], platforms: [],
  landmarks: [{ type: 'graeskar', s0: 278, s1: 304 }, { type: 'lade', s0: 508, s1: 544 }, { type: 'molle', s: 740, side: 1 }, { type: 'graeskar', s0: 1238, s1: 1264 }],
  scener: [ROLIG2, ['udenom', 'par', 'hegn', 'gaes', 'snor', 'port'], ['par', 'biler', 'plov', 'snor', 'gaes', 'port', 'bold']],
  ekstra(b, c) { for (let i = 0; i < 7; i++) if (i !== 2) b.gaver(266 + i * 240, 3); },
});
/* Efterår: Bladskoven. Smal og snoet: brag gennem bladbunkerne, og bliv løftet af hvirvelvinden */
const blad = bane({
  id: 'blad', name: 'Bladskoven', tagline: 'Bladbunker, et loop og en gammel træbro', theme: 'blad', aar: 'efteraar', loops: [{ s0: 334, s1: 434, side: -1 }], knuder: [{ s0: 1156, s1: 1398, dir: -1 }],
  soft: ['snemand', 'tonde', 'snebunke'], hard: ['kasser', 'tonde'], lessons: [['blade', 'udenom'], ['blade', 'hvirvel', 'stamme'], ['blade', 'stamme', 'hvirvel']],
  segments: seg([[70, 0, .13, 9.2], [90, 52, .15, 9.2], [120, -106, .15, 9.2], [60, 0, .25, 9.2], [120, 108, .14, 9.2], [110, -94, .15, 9.2], [80, 0, .22, 9.2], [200, 16, .13], [110, 74, .14, 9.2], [120, -110, .15, 9.2], [60, 0, .24, 9.2], [120, 108, .14, 9.2],
    [110, -98, .16, 9.2], [80, 0, .2, 9.2], [120, 90, .14, 9.2], [90, -40, .15, 9.2], [150, 0, .08, 10.3]]),
  forks: [{ s0: 656, s1: 842, half: 6, left: { navn: 'Stammerne', stil: 'skov' }, right: { navn: 'Bladene', stil: 'kblad' } }], huse: [{ s0: 1086, s1: 1120, side: -1 }], platforms: [],
  landmarks: [{ type: 'lade', s0: 578, s1: 616 }, { type: 'molle', s: 960, side: 1 }, { type: 'graeskar', s0: 1500, s1: 1526 }],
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
