// Lader computeren køre hver bane mange gange og måler tid, styrt og om nogen sidder fast.
import { Track } from '../js/track.js'; import { Sim } from '../js/sim.js'; import { COURSES } from '../js/courses.js';
const N = +(process.argv[2] || 8); for (const c of COURSES.map((q) => q.til(N))) for (const level of [0, 1, 2]) { const tr = new Track(c); let all = [], cr = {}, stuck = 0, plats = 0, lazy = [], lz = {};
  let hold = 0; for (let seed = 1; seed <= 6; seed++) {
    const ents = c.entities(seed, level); const sim = new Sim(tr, ents, seed, (k, r, d) => { const key = r.id === 'lazy' ? lz : cr; key[k] = (key[k] || 0) + 1; if (k === 'crash' && r.id !== 'lazy') { const n = 'c:' + (d?.e?.type || 'platform'); cr[n] = (cr[n] || 0) + 1; } }, level);
    for (let i = 0; i < 6; i++) sim.add({ id: 'b' + i, kind: 'bot', skill: i / 5, x: i * 1.7 - 4, s: 6, seed: seed * 31 + i, speed: 9 });
    sim.add({ id: 'h', kind: 'local', auto: true, helper: false, skill: .8, x: 5, s: 6, speed: 9 });
    sim.add({ id: 'lazy', kind: 'local', helper: true, x: 0, s: 6, speed: 9 }); // rører ikke skærmen, kun hjælper
    const inp = new Map([['lazy', { steer: 0, jump: false, duck: false, item: false }]]);
    for (let i = 0; i < 60 * 200 && !sim.racers.every((r) => r.finished); i++) { sim.step(inp, () => true); for (const r of sim.racers) if (r.y > 2 && r.grounded) plats++; }
    for (const r of sim.racers) if (!r.finished) { stuck++; console.log('STUCK', r.id, r.s, r.x, r.y); } else (r.id === 'lazy' ? lazy : all).push(r.time);
  }
  all.sort((a, b) => a - b); console.log(c.id, 'fart', level, 'ting', c.entities(1, level).filter((e) => !['kage', 'gave', 'fartpil'].includes(e.type)).length, 'len', tr.length, 'tid', all[0]?.toFixed(1), all[all.length >> 1]?.toFixed(1), all.at(-1)?.toFixed(1), 'hjælper uden hænder', (lazy.reduce((a, b) => a + b, 0) / lazy.length).toFixed(1), 'fast', stuck, 'platformtid', plats, '\n ', JSON.stringify(cr), '\n  doven', JSON.stringify(lz)); }
