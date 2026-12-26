// Retfærdigheds-test: node test/courses.test.mjs
import { register } from 'node:module';
import { existsSync } from 'node:fs';
const V = new URL('../vendor/', import.meta.url), f = ['three.module.js', 'three.module.min.js'].map((n) => new URL(n, V)).find((u) => existsSync(u));
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:${JSON.stringify(f.href)},shortCircuit:true}:n(s,c)}`));
const { COURSES } = await import('../js/courses.js'); const { Track } = await import('../js/track.js'); const { OB, entityX } = await import('../js/defs.js');
let bad = 0; const seen = new Set();
const fail = (...a) => { const k = a.join(' '); if (seen.has(k)) return; seen.add(k); if (++bad < 60) console.log('FEJL', k); };
const GOOD = new Set(['gave', 'kage', 'fartpil', 'rampe', 'trampolin', 'bladbunke', 'hvirvel']);
const R = 0.75; // racerens halve bredde + luft
for (const c of COURSES.filter((q) => !process.argv[2] || q.id === process.argv[2]).flatMap((q) => [1, 2, 4, 8].map((n) => q.til(n)))) {
  const tr = new Track(c), L = tr.length;
  // --- form ---
  let hmax = 0, rmin = 1e9; for (let s = 0; s < L; s++) { hmax = Math.max(hmax, Math.abs(tr.heading(s))); rmin = Math.min(rmin, 1 / Math.abs(tr.curvature(s) || 1e-9)); }
  if (!c.knuder && hmax > 100 * Math.PI / 180) fail(c.id, 'retning', (hmax * 57.3).toFixed(0)); if (rmin < (c.knuder ? 30 : 54)) fail(c.id, 'for skarpt', rmin.toFixed(0));
  if (L < 1690 || L > 2640) fail(c.id, 'længde', L);
  for (let i = 0; i < L; i += 4) for (let j = i + 120; j < L; j += 4) if (Math.hypot(tr.gx[i] - tr.gx[j], tr.gz[i] - tr.gz[j]) < 45 && !tr.loops.some((l) => i < l.s1 + 30 && j > l.s0 - 30) && !tr.knuder.some((k) => i > k.s0 - 70 && j < k.s1 + 70)) fail(c.id, 'krydser sig selv', i, j);
  for (const k of tr.knuder) if (k.fald < 17) fail(c.id, 'for lavt under broen', k.fald.toFixed(1));
  for (const l of tr.loops) { let top = 0; for (let s = l.s0; s < l.s1; s++) top = Math.max(top, tr.py[s] - tr.gy[s]); if (top < 22) fail(c.id, 'lavt loop', top.toFixed(1)); if (Math.abs(tr.loopVinkel(l.s1 - .01) - 2 * Math.PI) > .05) fail(c.id, 'loopet lukker ikke'); }
  for (const p of c.platforms) if (p.solid && !p.rampIn) { const prev = c.platforms.find((q) => q.s1 <= p.s0 && p.s0 - q.s1 < 10 && q.x0 === p.x0); if (!prev) fail(c.id, 'væg uden rampe', p.s0); }
  for (const f of tr.forks) { for (let s = f.s0; s < f.s1; s++) if (1 / Math.abs(tr.curvature(s) || 1e-9) < 90) fail(c.id, 'gaffel i sving', f.s0, s);
    for (const l of c.landmarks) if (l.s0 ? l.s0 + (l.k ? 10 : 0) < f.s1 + 5 && l.s1 - (l.k ? 10 : 0) > f.s0 - 5 : l.type === 'togbro' && l.s > f.s0 - 5 && l.s < f.s1 + 5) fail(c.id, 'landemærke i gaffel', l.type); }
  for (let s = 0; s < L; s++) if (!tr.loops.some((l) => s > l.s0 - 24 && s < l.s1 + 24) && tr.halfWidth(s) - tr.island(s) < 9.2 * c.B - .3 - (tr.island(s) ? 1 : 0)) fail(c.id, 'for smal', s);
  for (const p of c.platforms) for (let s = p.s0 - p.rampIn; s <= p.s1; s++) if ((tr.island(s) && Math.min(Math.abs(p.x0), Math.abs(p.x1)) < tr.island(s) + .9) || Math.max(Math.abs(p.x0), Math.abs(p.x1)) > tr.halfWidth(s) + .1) fail(c.id, 'platform forkert', p.s0, s);
  const DIST = [75, 55, 36];
  for (const level of [0, 1, 2]) { let kager = 0, gaver = 0, N = 0, grupper = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const es = c.entities(seed * 7919, level); N = es.length;
    if (JSON.stringify(es) !== JSON.stringify(c.entities(seed * 7919, level))) fail(c.id, 'ikke deterministisk');
    const ids = new Set(es.map((e) => e.id)); if (ids.size !== es.length || es.some((e) => !Number.isInteger(e.id))) fail(c.id, 'id');
    kager = es.filter((e) => e.type === 'kage').length; gaver = es.filter((e) => e.type === 'gave').length;
    const hz = es.filter((e) => !GOOD.has(e.type));
    const wd = (e) => (e.type === 'snor' ? tr.halfWidth(e.s) * 2 : e.w || OB[e.type].w);
    if (level === 0) for (const e of hz) if (OB[e.type].avoid === 'duck' || e.type === 'is' || (e.motion && e.type !== 'gaes')) fail(c.id, 'for svært til rolig', e.type);
    for (const m of [-1, 1]) { const q = hz.filter((e) => !tr.island(e.s) || e.x * m > 0), st = []; for (const e of q) { const g = st[st.length - 1]; if (g && e.s - g[0] < 17) { g[1] = e.s; g[2]++; } else st.push([e.s, e.s, 1]); }
      grupper = st.length; for (let i = 1; i < st.length; i++) if (st[i][0] - st[i - 1][0] < DIST[level]) fail(c.id, 'niveau', level, 'grupper for tæt', st[i - 1][0], st[i][0]); if (level === 0) for (const g of st) if (g[2] > 2) fail(c.id, 'for mange i gruppe', g[0]); }
    for (const e of hz) for (const f of tr.forks) if ((e.s > f.s0 - 25 && e.s < f.s0 + 30) || (e.s > f.s1 - 20 && e.s < f.s1 + 15)) fail(c.id, 'farligt ved gaffel', e.type, e.s);
    const span = (e) => { const m = e.motion, w = wd(e) / 2; return !m ? [e.x - w, e.x + w] : m.kind === 'sway' ? [e.x - m.amp - w, e.x + m.amp + w] : [Math.min(m.from, m.to) - w, Math.max(m.from, m.to) + w]; };
    for (const e of es) {
      const o = OB[e.type]; if (!o) { fail(c.id, 'type', e.type); continue; }
      const hw = tr.halfWidth(e.s), [a, b] = span(e);
      if (e.type !== 'snor' && e.motion?.kind !== 'cross' && (a < -hw - .35 || b > hw + .35)) fail(c.id, e.type, 'uden for vejen s=', e.s, a.toFixed(1), b.toFixed(1), hw.toFixed(1));
      { const v = tr.island(e.s); if (v && (e.x > 0 ? a : -b) < v + .3) fail(c.id, e.type, 'på øen', e.s, e.x, v.toFixed(1)); if (v && !e.x) fail(c.id, 'midt på øen', e.type, e.s); }
      if (e.type === 'rampe' || e.type === 'trampolin') for (const l of c.landmarks) { const q0 = l.s0 ?? l.s - 5, q1 = l.s1 ?? l.s + 5; if (!l.k && (l.s0 || l.type === 'togbro') && q0 < e.s + 36 && q1 > e.s) fail(c.id, 'hop ind i', l.type, e.s); }
      if ((e.s > L - 100 || e.s < 60) && !GOOD.has(e.type)) fail(c.id, 'start/mål ikke frit', e.type, e.s);
      if (e.y > 0 && e.type !== 'kage' && !(c.toppe || []).some((p) => e.s > p.s && e.s < p.s + 40) && !(c.bump || []).some((p) => e.s > p.s && e.s < p.s + p.L * .4) && !c.platforms.some((p) => tr.platformY(p, e.s, e.x) === e.y)) fail(c.id, 'svæver', e.type, e.s);
      for (const p of c.platforms) { // intet inde i huse eller i bro-ramper
        const s0 = p.s0 - (p.rampIn || 0);
        if (e.y < p.y - .1 && e.s + o.d / 2 > s0 && e.s - o.d / 2 < (p.solid ? p.s1 : p.s0) && b > p.x0 && a < p.x1) fail(c.id, e.type, 'inde i platform', p.s0, 's=', e.s);
        if (!p.solid && e.y < .1 && !GOOD.has(e.type) && o.y1 > p.y - .2 && e.s > p.s0 && e.s < p.s1 && b > p.x0 && a < p.x1) fail(c.id, e.type, 'rammer bro', e.s);
        if (!GOOD.has(e.type) && e.s > p.s1 && e.s < p.s1 + 20 && e.y < .1 && o.avoid !== 'jump' && e.type !== 'is' && b > p.x0 && a < p.x1 && !c.platforms.some((q) => q !== p && q.s0 >= p.s1 && q.s0 < p.s1 + 10)) fail(c.id, e.type, 'i landingen', e.s);
      }
      for (const g of es) { if (g.id <= e.id) continue; const q = OB[g.type];
        if (Math.abs(e.s - g.s) < (o.d + q.d) / 2 - .05 && e.y + o.y0 < g.y + q.y1 && g.y + q.y0 < e.y + o.y1) {
          const duckKage = (e.type === 'kage' && q.avoid === 'duck') || (g.type === 'kage' && o.avoid === 'duck'); if (duckKage) continue; // kagen vises lavt under snoren
          const [m, n] = span(g); if (m < b - .06 && a < n - .06) fail(c.id, 'overlap', e.type, g.type, 's=', e.s); } }
    }
    // --- handlinger mindst 14 m fra hinanden (hop/duk der dækker det meste af vejen + bevægelige) ---
    const acts = [...new Set(hz.filter((e) => OB[e.type].avoid !== 'side' || e.motion).map((e) => e.s))].sort((a, b) => a - b);
    for (let i = 1; i < acts.length; i++) if (acts[i] - acts[i - 1] < 14) fail(c.id, 'for tæt', acts[i - 1], acts[i]);
    // --- luft efter hop fra rampe/trampolin: intet krav om handling i svævet ---
    for (const e of es) if (e.type === 'rampe' || e.type === 'trampolin' || e.type === 'hvirvel') { const far = e.type === 'rampe' ? 36 : 46;
      for (const h of hz) if (h.s > e.s && h.s < e.s + far && (OB[h.type].avoid !== 'side' || h.motion) && h.type !== 'is') fail(c.id, 'handling i luften', e.type, e.s, h.type, h.s); }
    for (const p of c.toppe || []) for (const h of hz) if (h.s > p.s - 6 && h.s < p.s + 58) fail(c.id, 'ting i svævet', p.s, h.type, h.s);
    // --- fri bane + kan nås: gitter-søgning på vejen for mange faser og farter ---
    for (const v of [13, 22, 32]) for (let ph = 0; ph < 3; ph++) {
      const lat = v === 32 ? 7.5 : 6.5, NX = 181, X = (i) => (i - 90) * .25; let ok = new Uint8Array(NX).fill(1); let k = 0;
      const byS = hz.filter((e) => OB[e.type].avoid === 'side');
      for (let s = 1; s < L; s++) {
        const t = ph * 3.7 + s / v, hw = tr.halfWidth(s), nx = new Uint8Array(NX), reach = Math.max(1, Math.round(lat / v / .25)); let run = 0, best = 0; const isl = tr.island(s);
        while (k < byS.length && byS[k].s < s - 6) k++;
        for (let i = 0; i < NX; i++) { const x = X(i); let free = Math.abs(x) <= hw - .5 && (!isl || Math.abs(x) >= isl + .5);
          for (let q = k; free && q < byS.length && byS[q].s < s + 6; q++) { const e = byS[q], o = OB[e.type]; if (e.y === 0 && Math.abs(e.s - s) < o.d / 2 + .8 && Math.abs(entityX(e, t) - x) < wd(e) / 2 + R) free = false; }
          if (free) for (const p of c.platforms) if (p.solid && s > p.s0 - (p.rampIn || 0) - 1 && s < p.s1 + 1 && x > p.x0 - R && x < p.x1 + R) free = false;
          { const h = tr.hus(s); if (free && h && Math.abs(x * h.side - tr.husVaeg(h, s)) < R) free = false; }
          if (free) { run += .25; if (run > best) best = run; } else run = 0;
          if (free) for (let j = Math.max(0, i - reach); j <= Math.min(NX - 1, i + reach); j++) if (ok[j]) { nx[i] = 1; break; } }
        if (best + 2 * R - .25 < (level < 2 ? 4 : 2.8)) fail(c.id, 'ingen fri bane', s);
        if (!nx.some(Boolean)) { fail(c.id, 'niveau', level, 'kan ikke nås s=', s, 'v=', v); nx.fill(1); } ok = nx;
      } }
  }
  console.log(c.id, 'niveau', level, 'grupper', grupper, L + ' m', 'fald', (-tr.baseY(L)).toFixed(0) + ' m', 'min radius', rmin.toFixed(0), 'ting', N, 'pebernødder', kager, 'gaver', gaver);
} }
console.log(bad ? bad + ' fejl' : 'Alt er retfærdigt'); process.exit(bad ? 1 : 0);
