// Kan man køre fra de andre, og kan man hive den forreste ned? Hele løb med en øvet, en almindelig og en uøvet spiller. node test/foering.mjs [løb]
import { Track } from '../js/track.js'; import { Sim } from '../js/sim.js'; import { COURSES } from '../js/courses.js';
const N = +(process.argv[2] || 12), avg = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, q = (a, p) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length * p)] || 0; };
// styrt = sekunder mellem styrt, vent = sekunder fra nitro er klar til den bruges
const SLAGS = { oevet: { styrt: 50, vent: 0.5, gave: true }, almindelig: { styrt: 17, vent: 4, gave: true }, uoevet: { styrt: 8, vent: 1e9, gave: false, helper: true } };
for (const bots of [1, 3, 7]) for (const level of [0, 1, 2]) for (const [navn, S] of Object.entries(SLAGS)) {
  const foran = [], bagud = [], plads = [], maal = [], stoerst = []; let tid = 0, foerer = 0, selskab = 0, alene = 0, skift = 0, kast = 0, traf = 0, efter = [];
  for (let seed = 1; seed <= N; seed++) {
    let z = seed * 7919; const rnd = () => ((z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); Math.random = rnd;
    const c = COURSES[seed % 3].til(bots + 1), tr = new Track(c), sim = new Sim(tr, c.entities(seed, level), seed, (k, r, d) => { if (k === 'ramt' && d.by === 'h' && r.id !== 'h') traf++; if (k === 'brug' && r.id === 'h') kast++; }, level);
    const me = sim.add({ id: 'h', kind: 'local', auto: S.gave, helper: !!S.helper, skill: 0.5, x: 0, s: 7, speed: 9 }), SK = [0.45, 0.8, 0.15, 0.95, 0.3, 0.65, 0.05];
    for (let i = 0; i < bots; i++) sim.add({ id: 'b' + i, kind: 'bot', skill: SK[i], seed: i * 77 + seed * 991, x: (i % 2 ? -1 : 1) * (1 + (i >> 1)) * 1.7, s: 7 - (i % 2) * 1.6, speed: 9 });
    let naeste = S.styrt * (0.5 + rnd()), klar = 0, foer = 0, top = 0; const inp = new Map([['h', { steer: 0, jump: false, duck: false, item: false, nitro: false }]]), andre = sim.racers.filter((o) => o !== me);
    while (!me.finished && sim.t < 220) {
      const i = inp.get('h'); i.nitro = false; if (me.tank >= 1) { klar += 1 / 60; if (klar > S.vent) { i.nitro = true; klar = 0; } }
      if (sim.t > naeste) { sim.crash(me, 'crash'); naeste = sim.t + S.styrt * (0.5 + rnd()); }
      sim.step(inp, () => true); if (sim.t < 6 || me.finished) continue;
      const d = me.s - Math.max(...andre.map((o) => o.s)); tid++; if (d > 0) { foerer++; foran.push(d); top = Math.max(top, d); } else bagud.push(-d);
      const f = d > 0; if (foer !== 0 && f !== (foer > 0)) skift++; foer = f ? 1 : -1;
      const naer = Math.min(...andre.map((o) => { const e = o.s - me.s; return e >= 0 ? e / 45 : -e / 14; })); if (naer < 1) selskab++; if (Math.min(...andre.map((o) => Math.abs(o.s - me.s))) > 60) alene++;
    }
    plads.push(me.place); stoerst.push(top); maal.push(me.s - Math.max(...andre.map((o) => o.finished ? tr.finish + (me.time - o.time) * 26 : o.s)));
  }
  console.log(`${bots} modst. fart ${level} ${navn.padEnd(10)} fører ${String(Math.round(foerer / tid * 100)).padStart(3)}%  føring midt ${q(foran, .5).toFixed(0)} høj ${q(foran, .9).toFixed(0)} størst ${avg(stoerst).toFixed(0)} m | bagud midt ${q(bagud, .5).toFixed(0)} høj ${q(bagud, .9).toFixed(0)} m | ser nogen ${Math.round(selskab / tid * 100)}% helt alene ${Math.round(alene / tid * 100)}% | skift ${(skift / N).toFixed(1)} | ramt ${traf}/${kast} | snit plads ${avg(plads).toFixed(1)} vundet ${plads.filter((p) => p === 1).length}/${N} | i mål ${q(maal, .5).toFixed(0)} m`);
}
