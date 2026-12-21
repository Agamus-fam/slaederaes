// Slipper man styringen, skal slæden blive i sit spor. Alt andet træk mod midten er en fejl.
import { COURSES } from '../js/courses.js'; import { Track } from '../js/track.js'; import { Sim } from '../js/sim.js';
let bad = 0;
for (const c of COURSES) for (const level of [0, 1, 2]) for (const x0 of [-5.5, -3, 0, 3, 5.5]) for (const helper of [false, true]) {
  const tr = new Track(c), ev = []; let sim; sim = new Sim(tr, [], 5, (n, r) => ev.push(n), level);
  const r = sim.add({ id: 'a', name: 'a', kind: 'local', helper, x: x0, s: 7 }); const inp = new Map([['a', { steer: 0, goal: null, jump: false, duck: false, item: false }]]);
  let px = r.x, vmax = 0, at = 0; for (let i = 0; i < 60 * 130 && !r.finished; i++) { sim.step(inp, () => true); const isl = tr.island(r.s) > 0 || tr.island(r.s + 5) > 0; const v = Math.abs(r.x - px) * 60; if (!isl && v > vmax) { vmax = v; at = r.s; } px = r.x; }
  if (vmax > 1.2) { bad++; console.log(c.id, level, 'start x', x0, helper ? 'hjælper' : '', 'træk', vmax.toFixed(1), 'm/s ved', at | 0, [...new Set(ev)].join(',')); }
}
console.log(bad ? bad + ' ture trækkes af sporet' : 'Slæden bliver i sit spor');
