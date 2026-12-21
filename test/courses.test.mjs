// Retfærdigheds-test: node test/courses.test.mjs
import { register } from 'node:module';
import { existsSync } from 'node:fs';
const V = new URL('../vendor/', import.meta.url), f = ['three.module.js', 'three.module.min.js'].map((n) => new URL(n, V)).find((u) => existsSync(u));
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:${JSON.stringify(f.href)},shortCircuit:true}:n(s,c)}`));
const { COURSES } = await import('../js/courses.js'); const { Track } = await import('../js/track.js'); const { OB, entityX } = await import('../js/defs.js');
let bad = 0; const seen = new Set();
const fail = (...a) => { const k = a.join(' '); if (seen.has(k)) return; seen.add(k); if (++bad < 60) console.log('FEJL', k); };
const GOOD = new Set(['gave', 'kage', 'fartpil', 'rampe', 'trampolin']);
const R = 0.75; // racerens halve bredde + luft
for (const c of COURSES) {
  const tr = new Track(c), L = tr.length;
  // --- form ---
  let hmax = 0, rmin = 1e9; for (let s = 0; s < L; s++) { hmax = Math.max(hmax, Math.abs(tr.heading(s))); rmin = Math.min(rmin, 1 / Math.abs(tr.curvature(s) || 1e-9)); }
  if (hmax > 75.5 * Math.PI / 180) fail(c.id, 'retning', (hmax * 57.3).toFixed(0)); if (rmin < 54) fail(c.id, 'for skarpt', rmin.toFixed(0));
  if (L < 1690 || L > 2110) fail(c.id, 'længde', L);
  for (let i = 0; i < L; i += 4) for (let j = i + 120; j < L; j += 4) if (Math.hypot(tr.px[i] - tr.px[j], tr.pz[i] - tr.pz[j]) < 45) fail(c.id, 'krydser sig selv', i, j);
  for (const p of c.platforms) if (p.solid && !p.rampIn) { const prev = c.platforms.find((q) => q.s1 <= p.s0 && p.s0 - q.s1 < 10 && q.x0 === p.x0); if (!prev) fail(c.id, 'væg uden rampe', p.s0); }
  let kager = 0, gaver = 0, N = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const es = c.entities(seed * 7919); N = es.length;
    if (JSON.stringify(es) !== JSON.stringify(c.entities(seed * 7919))) fail(c.id, 'ikke deterministisk');
    const ids = new Set(es.map((e) => e.id)); if (ids.size !== es.length || es.some((e) => !Number.isInteger(e.id))) fail(c.id, 'id');
    kager = es.filter((e) => e.type === 'kage').length; gaver = es.filter((e) => e.type === 'gave').length;
    const hz = es.filter((e) => !GOOD.has(e.type));
    const span = (e) => { const m = e.motion, w = OB[e.type].w / 2; return !m ? [e.x - w, e.x + w] : m.kind === 'sway' ? [e.x - m.amp - w, e.x + m.amp + w] : [Math.min(m.from, m.to) - w, Math.max(m.from, m.to) + w]; };
    for (const e of es) {
      const o = OB[e.type]; if (!o) { fail(c.id, 'type', e.type); continue; }
      const hw = tr.halfWidth(e.s), [a, b] = span(e);
      if (e.type !== 'snor' && e.motion?.kind !== 'cross' && (a < -hw - .35 || b > hw + .35)) fail(c.id, e.type, 'uden for vejen s=', e.s, a.toFixed(1), b.toFixed(1), hw.toFixed(1));
      if (e.type === 'snor' && hw > 7.55) fail(c.id, 'snor for kort', e.s, hw);
      if ((e.s > L - 100 || e.s < 60) && !GOOD.has(e.type)) fail(c.id, 'start/mål ikke frit', e.type, e.s);
      if (e.y > 0 && e.type !== 'kage' && !c.platforms.some((p) => tr.platformY(p, e.s, e.x) === e.y)) fail(c.id, 'svæver', e.type, e.s);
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
    for (const e of es) if (e.type === 'rampe' || e.type === 'trampolin') { const far = e.type === 'rampe' ? 36 : 46;
      for (const h of hz) if (h.s > e.s && h.s < e.s + far && (OB[h.type].avoid !== 'side' || h.motion) && h.type !== 'is') fail(c.id, 'handling i luften', e.type, e.s, h.type, h.s); }
    // --- fri bane + kan nås: gitter-søgning på vejen for mange faser og farter ---
    for (const v of [13, 22, 32]) for (let ph = 0; ph < 5; ph++) {
      const lat = v === 32 ? 7.5 : 6.5, NX = 73, X = (i) => (i - 36) * .25; let ok = new Uint8Array(NX).fill(1); let k = 0;
      const byS = hz.filter((e) => OB[e.type].avoid === 'side');
      for (let s = 1; s < L; s++) {
        const t = ph * 3.7 + s / v, hw = tr.halfWidth(s), nx = new Uint8Array(NX), reach = Math.max(1, Math.round(lat / v / .25)); let run = 0, best = 0;
        while (k < byS.length && byS[k].s < s - 6) k++;
        for (let i = 0; i < NX; i++) { const x = X(i); let free = Math.abs(x) <= hw - .5;
          for (let q = k; free && q < byS.length && byS[q].s < s + 6; q++) { const e = byS[q], o = OB[e.type]; if (e.y === 0 && Math.abs(e.s - s) < o.d / 2 + .8 && Math.abs(entityX(e, t) - x) < o.w / 2 + R) free = false; }
          if (free) for (const p of c.platforms) if (p.solid && s > p.s0 - (p.rampIn || 0) - 1 && s < p.s1 + 1 && x > p.x0 - R && x < p.x1 + R) free = false;
          if (free) { run += .25; if (run > best) best = run; } else run = 0;
          if (free) for (let j = Math.max(0, i - reach); j <= Math.min(NX - 1, i + reach); j++) if (ok[j]) { nx[i] = 1; break; } }
        if (best + 2 * R - .25 < 2.6) fail(c.id, 'ingen fri bane', s);
        if (!nx.some(Boolean)) { fail(c.id, 'kan ikke nås s=', s, 'v=', v); nx.fill(1); } ok = nx;
      } }
  }
  console.log(c.id, L + ' m', 'fald', (-tr.baseY(L)).toFixed(0) + ' m', 'min radius', rmin.toFixed(0), 'ting', N, 'pebernødder', kager, 'gaver', gaver);
}
console.log(bad ? bad + ' fejl' : 'Alt er retfærdigt'); process.exit(bad ? 1 : 0);
