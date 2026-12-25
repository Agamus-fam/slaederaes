// Samværet i løbet: slæderne kigger på hinanden, vinker, driller og siger små ting. Rent pynt, rører aldrig kørslen.
import { clamp, damp } from './defs.js';
import { aar } from './aarstid.js';

const FORBI = ['Hej hej!', 'Kan du fange mig?', 'Jeg vinker!', 'Nu er jeg foran!', 'Kom så, følg med!', 'Tut tut!'];
const OVERHALET = ['Vent på mig!', 'Hov, hvad nu?', 'Jeg kommer igen!', 'Flot kørt!', 'Ej, du er hurtig!'];
const snart = () => ['Jeg kan se huset!', 'Vi er snart hjemme!', aar.N.drik[0] + ' er min!', 'Nu gælder det!'];
const startord = () => ['Vi ses hjemme!', `Den sidste hjem henter ${aar.N.drik[1]}!`, 'Er du klar?'];

/** racers: sim.racers, views: Map(id -> {st}), locals: dem på denne skærm, ui: til taleboblerne */
export function makeSamvaer(racers, views, locals, ui, finish, sidst) { // sidst: {navn, mig} vinderen af forrige løb
  const M = new Map(racers.map((r, i) => [r.id, { wave: 0, cheer: 0, worry: 0, look: 0, off: i * 0.9 }])), side = new Map();
  let say = 0, next = 3.2, last = '', near = false; const passes = new Map();
  const pick = (l) => { let t; do t = l[(Math.random() * l.length) | 0]; while (t === last && l.length > 1); return (last = t); };
  function speak(me, r, list, t) { // kun computerens figurer taler, så ingen får lagt ord i munden
    if (r.kind !== 'bot' || me.finished || (me.s > finish - 45) || t < next || racers.length < 2) return; if (ui.bubble?.(me.view, { name: r.name, char: r.char, text: pick(list) })) { next = t + 13; say++; M.get(r.id).wave = 1.5; }
  }
  /** Figurerne husker forrige løb */
  const hilsen = () => { if (!sidst) return null; const v = racers.find((q) => q.kind === 'bot' && q.name === sidst.navn); if (v) return [v, ['Jeg vandt sidst!', 'Kan du slå mig nu?', 'Jeg vinder igen!']]; return sidst.mig ? [racers.find((q) => q.kind === 'bot'), ['Nu vil jeg have revanche!', 'Du vandt sidst, nu er det min tur!']] : null; };
  return {
    passes,
    update(dt, t) {
      for (const me of locals) for (const o of racers) if (o !== me && !me.finished && !o.finished && t > 1) {
        const k = me.id + '|' + o.id, d = o.s - me.s, was = side.get(k); if (Math.abs(d) < 1.6) continue; const now = d > 0 ? 1 : -1; if (was === now) continue; side.set(k, now); if (was === undefined) continue;
        passes.set(k, (passes.get(k) || 0) + 1); if (Math.abs(d) > 9) continue; const f = now > 0 ? o : me, b = now > 0 ? me : o, F = M.get(f.id), B = M.get(b.id);
        F.cheer = 1.6; F.wave = Math.max(F.wave, 1.2); B.worry = 1.1; speak(me, o, now > 0 ? FORBI : OVERHALET, t);
      }
      const me = locals[0]; if (t > 2 && t < 9 && !say) { const h = hilsen(), o = h?.[0] || racers.find((q) => q.kind === 'bot' && Math.abs(q.s - me.s) < 14); if (o) { next = 0; speak(me, o, h ? h[1] : startord(), t); } }
      if (!near && !me.finished && me.s > finish * 0.82) { near = true; const o = racers.filter((q) => q.kind === 'bot' && !q.finished).sort((a, b) => Math.abs(a.s - me.s) - Math.abs(b.s - me.s))[0]; if (o && Math.abs(o.s - me.s) < 26) { next = Math.min(next, t); speak(me, o, snart(), t); } }
      for (const r of racers) {
        const m = M.get(r.id), st = views.get(r.id).st; let b = null, bd = 9;
        for (const o of racers) if (o !== r) { const d = Math.hypot(o.s - r.s, o.x - r.x); if (d < bd) { bd = d; b = o; } }
        // et blik på et par sekunder ad gangen, så ser det levende ud
        const on = b && !r.finished && r.stunT <= 0 && ((t < 0 ? -t : t) + m.off) % 4.2 < 2.1, a = on ? clamp(Math.atan2(b.x - r.x, Math.max(0.2, b.s - r.s + 2)) / 1.2, -1, 1) : 0;
        m.look = damp(m.look, a, 7, dt); st.lookAt = Math.abs(m.look) < 0.03 ? null : m.look;
        for (const k of ['wave', 'cheer', 'worry']) { m[k] = Math.max(0, m[k] - dt); st[k] = r.finished ? (k === 'worry' ? 0 : Math.max(k === 'cheer' ? 0.5 : 0, clamp(m[k] * 3, 0, 1))) : clamp(m[k] * 3, 0, 1); }
        if (r.finished && (t + m.off) % 5 < 1.4) st.wave = 1;
        st.lean = r.finished ? 0 : clamp((r.s / finish - 0.84) * 14, 0, 1) * (bd < 9 ? 1 : 0.6);
      }
    },
    /** Den der ramte, jubler. Den anden ryster på hovedet */
    ramte(a, b) { const A = M.get(a), B = M.get(b); if (A) A.cheer = 1.4; if (B) B.worry = 2; },
    /** Nogen kom hjem: alle ved bålet jubler */
    jubel() { for (const r of racers) if (r.finished) { const m = M.get(r.id); m.wave = 1.6; m.cheer = 1.6; } },
    /** Én lille historie om opløbet til resultatet */
    duel(rows) {
      const i = rows.findIndex((w) => w.me); if (i < 0 || rows.length < 2 || rows.filter((w) => w.me).length > 1) return ''; const w = rows[i], o = [rows[i - 1], rows[i + 1]].filter((q) => q && q.live).sort((a, b) => Math.abs(a.time - w.time) - Math.abs(b.time - w.time))[0];
      if (!o) return ''; const d = Math.abs(o.time - w.time), n = passes.get(w.id + '|' + o.id) || 0;
      if (d < 0.1) return `Side om side med ${o.name}!`; if (d < 1.6) { const s = d.toFixed(1).replace('.', ','); return w.time < o.time ? `Kun ${s} sekunder før ${o.name}!` : `Kun ${s} sekunder efter ${o.name}!`; }
      return n > 2 ? `Du og ${o.name} byttede plads ${n} gange` : '';
    },
  };
}
