// Øvebakkens trin, genfærdet af ens bedste løb, og regnskabet for familiens snemand.
import { clamp } from './defs.js';

/** Fire trin. Tiden går næsten i stå, til man selv har prøvet bevægelsen, så ingen kan fejle. */
export function makeLesson(O, track, ui) {
  const K = ['styr', 'hop', 'duk', 'gave'], from = [0, O.hop - 32, O.duk - 32, O.gave - 26], stop = [O.styr, O.hop - 5.6, O.duk - 5.5, O.gave + 20];
  let i = 0, lo = 0, hi = 0, shown = -1, hold = 1, wait = 0;
  const ok = [(r) => hi - lo > 3.2, (r) => !r.grounded && r.s > O.hop - 14, (r) => r.duck && r.s > O.duk - 14, (r) => r.boostT > 0 && !r.item && r.s > O.gave];
  return {
    get step() { return i; },
    speed(r, t, dt) {
      if (t < 0 || r.finished) return 1; if (wait > 0) wait -= dt; lo = Math.min(lo, r.x); hi = Math.max(hi, r.x);
      if (r.s > O.gave && r.rollT > 0) r.next = 'kakao'; // gaven på øvebakken er altid fart
      if (i < 4 && r.s >= from[i] && shown < i && wait <= 0) { shown = i; ui.lesson?.(0, { kind: K[i], step: i + 1, of: 4, done: false }); }
      if (i < 4 && ok[i](r)) { ui.lesson?.(0, { kind: K[i], step: i + 1, of: 4, done: true }); i++; wait = 0.9; }
      const w = i < 4 && r.s >= stop[i] && r.grounded && r.stunT <= 0 ? 0.03 : i < 4 && r.s > stop[i] - 9 && r.grounded ? 0.5 : 1;
      hold += (w - hold) * Math.min(1, dt * (w < hold ? 14 : 9)); return hold;
    },
  };
}

// ---- kør mod dig selv
export const ghostKey = (course, level) => `spor.${course}.${level}`;
export function loadGhost(store, key) {
  try { const g = JSON.parse(store(key) || 'null'); return g && g.time > 0 && Array.isArray(g.p) && g.p.length > 50 && g.p.every((q) => q.length === 3 && q.every(Number.isFinite)) ? g : null; } catch { return null; }
}
/** Gemmer sporet, hvis det er det bedste. True hvis man slog en tidligere tid. */
export function saveGhost(store, key, time, p, r) {
  const old = loadGhost(store, key); if (old && old.time <= time) return false; store(key, JSON.stringify({ time, char: r.char, sled: r.sled, p })); return !!old;
}
export function makeGhost(scene, track, g, createView, idle, quality) {
  const v = createView({ char: g.char, sled: g.sled, color: '#ffffff', name: 'Dit bedste', quality, label: true }), st = idle(); v.group.scale.setScalar(1.28); scene.add(v.group);
  v.group.traverse((o) => { if (o.isSkinnedMesh) { o.material.transparent = true; o.material.opacity = 0.42; o.renderOrder = 4; } });
  const out = { s: 0, dispose() { scene.remove(v.group); v.dispose(); },
    update(dt, t, me) {
      const f = clamp(t * 10, 0, g.p.length - 1.001), i = Math.floor(f), k = f - i, a = g.p[i], b = g.p[i + 1], W = track.halfWidth(a[0]) - 1, m = (j) => a[j] + (b[j] - a[j]) * k;
      out.s = m(0); const x = clamp(m(1), -W, W), y = Math.max(m(2), track.groundY(out.s, x, m(2))); track.place(v.group, out.s, x, y);
      st.speed = t > 0 ? (b[0] - a[0]) * 10 : 0; st.steer = clamp((b[1] - a[1]) * 0.8, -1, 1); st.y = y; st.air = Math.max(0, y - track.groundY(out.s, x, y)); st.grounded = st.air < 0.15; st.idle = t < 0; v.update(dt, st);
      v.group.visible = t * 10 < g.p.length + 25 && (Math.abs(out.s - me.s) > 1.6 || Math.abs(x - me.x) > 1.3); // aldrig oven i en selv
    } };
  return out;
}

// ---- familiens snemand
export const TRIN = [20, 90, 180, 300, 450, 640, 880, 1150, 1450, 1800];
export const snemandLevel = (n) => TRIN.filter((v) => n >= v).length;
export const cookieTotal = (store) => Math.max(0, +store('kager') || 0);
export function addCookies(store, n, DELE) {
  const before = cookieTotal(store), after = before + Math.max(0, n | 0); store('kager', after); const a = snemandLevel(before), b = snemandLevel(after);
  return { before, after, goal: TRIN[b] ?? null, name: DELE[b]?.name || '', nyt: b > a ? DELE[b - 1]?.name || null : null };
}
