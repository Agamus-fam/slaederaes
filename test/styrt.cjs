// Styrt og målgang billede for billede: node test/styrt.cjs PORT
const { chromium } = require('playwright'); const [,, port = 8100] = process.argv;
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = []; p.on('pageerror', (e) => errs.push('' + e.stack));
  await p.goto(`http://localhost:${port}/?auto=1&fixed=1&q=low`); await p.waitForTimeout(3500); await p.evaluate(() => __start('by', 1, { bots: 3, level: 2 })); await p.waitForTimeout(6500);
  // styr selv tiden: ét billede pr. 0,15 s
  const adv = (s) => p.evaluate((s) => { const R = __G.race; if (!R) return 0; R.startAt -= 0; __G.paused = false; for (let i = 0; i < s * 60; i++) R.sim.step(R.inputs, R.own); R.startAt = performance.now() - R.sim.t * 1000; return R.sim.racers[0].s; }, s);
  await p.evaluate(() => { const R = __G.race, r = R.sim.racers[0]; r.auto = false; const e = R.sim.ents.find((e) => e.type === 'bil' && e.s > 300); r.s = e.s - 24; r.x = e.x + 0.3; r.speed = 24; for (const q of R.sim.racers) if (q !== r) q.s = r.s - 6; R.sim.t = R.sim.t; window.__e = e; });
  for (let i = 0; i < 8; i++) { await p.waitForTimeout(120); await p.screenshot({ path: `/tmp/kr/a${i}.png` }); console.log(await p.evaluate(() => { const r = __G.race.sim.racers[0]; return [(r.s - __e.s).toFixed(1), (r.x - __e.x).toFixed(1), r.stunT.toFixed(2), r.speed.toFixed(0), !!r.hit].join(' '); })); }
  await p.evaluate(() => { const R = __G.race, r = R.sim.racers[0]; r.auto = true; R.sim.racers.forEach((q, i) => { q.s = R.track.finish - 30 - i * 5; q.x = (i - 1.5) * 2; q.stunT = 0; q.hit = null; q.speed = 24; }); });
  for (let i = 0; i < 12; i++) { await p.waitForTimeout(450); await p.screenshot({ path: `/tmp/kr/b${i}.png` }); } console.log(await p.evaluate(() => [__G.race.over, __G.race.results])); console.log(errs.join('\n')); await b.close(); })();
