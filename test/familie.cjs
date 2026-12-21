// Første gang: øvebakke -> lav dig selv -> løb. Derefter en hel familie i samme løb, helt hjem til bålet: node test/familie.cjs PORT
const { chromium } = require('playwright'); const [,, port = 8100] = process.argv;
const run = async (b, w, h, tag) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push((e.stack || '' + e).slice(0, 400)));
  let n = 0; const shot = () => p.screenshot({ path: `/tmp/fam/${tag}${n++}.png` }), wait = (ms) => p.waitForTimeout(ms);
  await p.goto(`http://localhost:${port}/?fixed=1&auto=1`); await wait(3500); await shot(); await p.locator('text=Kør nu').tap(); await wait(5000);
  console.log(tag, 'øver', await p.evaluate(() => !!__G.race?.lesson)); await p.evaluate(() => { for (let i = 0; i < 100 && !__G.race.sim.racers[0].finished; i++) { __G.race.startAt = performance.now() - 1; __skip(2); } }); await wait(6000); await shot();
  await p.locator('text=/Lav dig selv|Videre/').first().tap(); await wait(1500); await shot(); console.log(tag, 'skærm', await p.evaluate(() => document.querySelector('.hvem, .brik') && 'person'));
  await p.locator('.brik >> nth=1').tap(); await wait(600); await shot(); await p.locator('text=Færdig').tap(); await wait(6500); console.log(tag, 'løb', await p.evaluate(() => __G.race && __G.race.sim.racers.map((r) => r.name + ' ' + r.char)));
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('slaederaes') || '{}'); window.__k = Object.keys(localStorage).map((k) => k + '=' + localStorage[k].slice(0, 300)); }); console.log(tag, await p.evaluate(() => __k));
  // hele familien
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) { try { const d = JSON.parse(localStorage[k]); if (d && Array.isArray(d.familie)) { const m = d.familie[0]; d.familie = [m, { id: 'a', name: 'Far', char: 'f1101201', sled: 'sofa' }, { id: 'b', name: 'Mormor', char: 'f2146104', sled: 'gryde' }, { id: 'c', name: 'Lillebror', char: 'f0123412', sled: 'badekar' }]; localStorage[k] = JSON.stringify(d); } } catch {} } });
  await p.reload(); await wait(3500); await shot(); await p.locator('text=Kør nu').tap(); await wait(7500); await shot();
  for (let i = 0; i < 9; i++) { await p.evaluate(() => { if (__G.race.sim.racers[0].s < __G.race.track.finish - 260) __skip(8); }); await wait(1800); await shot(); }
  for (let i = 0; i < 25; i++) { await wait(1000); const s = await p.evaluate(() => { const R = __G.race; return [R.tempo, R.foto ? 1 : 0, R.locals[0].finished, R.results]; }); if (s[0] < 0.6 && !global[tag]) { global[tag] = 1; await shot(); } if (s[3]) break; } await wait(1500); await shot();
  console.log(tag, await p.evaluate(() => __G.race.sim.racers.map((r) => r.name + ' ' + r.place)), errs.join('\n')); await c.close(); };
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); for (const r of await Promise.allSettled([run(b, 390, 844, 'p'), run(b, 844, 390, 'l')])) if (r.reason) console.log('' + r.reason); await b.close(); })();
