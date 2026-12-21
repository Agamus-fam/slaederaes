// Har spilleren selskab? Måler hvor ofte en anden slæde er synlig tæt på, pladsskift og afstand i mål.
import { Track } from '../js/track.js'; import { Sim } from '../js/sim.js'; import { COURSES } from '../js/courses.js';
for (const bots of [1, 3, 7]) for (const level of [0, 1, 2]) { let near = 0, n = 0, skift = 0, gap = [], place = []; for (let seed = 1; seed <= 9; seed++) {
  const c = COURSES[seed % 3].til(bots + 1), tr = new Track(c); let last = 1; const sim = new Sim(tr, c.entities(seed, level), seed, () => {}, level); const me = sim.add({ id: 'h', kind: 'local', auto: true, skill: .1 + (seed % 3) * .4, x: 0, s: 7, speed: 9 });
  const SK = [0.45, 0.8, 0.15, 0.95, 0.3, 0.65, 0.05]; for (let i = 0; i < bots; i++) sim.add({ id: 'b' + i, kind: 'bot', skill: SK[i], seed: i * 77 + seed * 991, x: (i % 2 ? -1 : 1) * (1 + (i >> 1)) * 1.7, s: 7 - (i % 2) * 1.6, speed: 9 });
  while (!me.finished) { sim.step(new Map(), () => true); n++; if (sim.racers.some((o) => o !== me && o.s - me.s > -5 && o.s - me.s < 22)) near++; if (me.place !== last) { skift++; last = me.place; } }
  gap.push(Math.min(...sim.racers.filter((o) => o !== me).map((o) => Math.abs(o.s - me.s)))); place.push(me.place); }
  console.log('modstandere', bots, 'fart', level, 'selskab', Math.round(near / n * 100) + '%', 'pladsskift pr. løb', (skift / 9).toFixed(1), 'nærmeste i mål m', gap.map((v) => v.toFixed(0)).join(' '), 'plads', place.join(' ')); }
