// Alene to gange: andet løb skal have ens eget spor med, og snemanden skal vokse.
const { chromium } = require('playwright'); const [,, port = 8100] = process.argv;
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errs = []; p.on('pageerror', (e) => errs.push((e.stack || '' + e).slice(0, 300)));
  await p.goto(`http://localhost:${port}/?auto=1&q=low&fixed=1`); await p.waitForTimeout(2500);
  for (let k = 0; k < 2; k++) { await p.evaluate(() => __start('by', 1, { bots: 0, level: 0 })); await p.waitForTimeout(6500);
    // spol frem i små bidder, så sporet bliver optaget
    if (k) { await p.screenshot({ path: '/tmp/shots/g1.png' }); }
    for (let i = 0; i < 700; i++) { const f = await p.evaluate(() => { const R = __G.race; if (R.sim.racers[0].finished) return true; for (let i = 0; i < 12; i++) R.sim.step(R.inputs, R.own); const r = R.sim.racers[0]; while (R.rec.length <= R.sim.t * 10) R.rec.push([+r.s.toFixed(1), +r.x.toFixed(1), +r.y.toFixed(1)]); R.startAt = performance.now() - R.sim.t * 1000; return false; }); if (f) break; if (k && i === 200) { await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/shots/g2.png' }); } }
    console.log(k, await p.evaluate(() => ({ ghost: !!__G.race.ghost, gs: __G.race.ghost?.s, half: __G.race.track.halfWidth(100), time: __G.race.sim.racers[0].time })));
    await p.waitForTimeout(6500); await p.screenshot({ path: `/tmp/shots/g${3 + k}.png` }); console.log(await p.evaluate(() => document.querySelector('#ui').innerText.replace(/\s+/g, ' ')), await p.evaluate(() => localStorage.getItem('slaederaes.kager'))); }
  await p.evaluate(() => [...document.querySelectorAll('#ui button')].find((x) => x.getAttribute('aria-label') === 'Til forsiden').click()); await p.waitForTimeout(3000); await p.screenshot({ path: '/tmp/shots/g5.png' });
  console.log(errs.join('\n')); await b.close(); })();
