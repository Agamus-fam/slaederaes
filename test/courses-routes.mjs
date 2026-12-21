// Er de to ruter i hver gaffel lige hurtige? Måler computerspillernes snittid gennem gaflen pr. side.
import { Track } from '../js/track.js'; import { Sim } from '../js/sim.js'; import { COURSES } from '../js/courses.js';
for (const c of COURSES) for (const level of [0, 1, 2]) { const tr = new Track(c), st = tr.forks.map(() => [[], []]);
  for (let seed = 1; seed <= 16; seed++) { const sim = new Sim(tr, c.entities(seed, level), seed, () => {}, level), mem = new Map();
    for (let i = 0; i < 6; i++) sim.add({ id: 'b' + i, kind: 'local', auto: true, x: i * 2.4 - 6, s: 6, speed: 9 });
    for (let i = 0; i < 60 * 140 && !sim.racers.every((r) => r.finished); i++) { sim.step(new Map(), () => true);
      for (const r of sim.racers) tr.forks.forEach((f, k) => { const key = r.id + k, m = mem.get(key); if (!m && r.s > f.s0 - 20) mem.set(key, { t: sim.t }); else if (m && !m.side && r.s > (f.s0 + f.s1) / 2) m.side = r.x < 0 ? 1 : 2; else if (m?.side && !m.done && r.s > f.s1 + 10) { m.done = 1; st[k][m.side - 1].push(sim.t - m.t); } }); } }
  console.log(c.id, level, st.map((x, k) => ['left', 'right'].map((n, i) => `${tr.forks[k][n].stil} ${x[i].length}x ${(x[i].reduce((a, b) => a + b, 0) / (x[i].length || 1)).toFixed(2)}s`).join(' / ')).join('  |  ')); }
