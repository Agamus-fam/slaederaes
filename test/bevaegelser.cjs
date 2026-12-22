// Filmstrimler af alle bevægelser set med løbets eget kamera på en telefon. node test/bevaegelser.cjs PORT UDMAPPE [navne] -> UD/navn_0..5.png
const { chromium } = require('playwright'); const [,, port = 8100, out = '/tmp/bev', only = '', char = 'raev'] = process.argv; require('fs').mkdirSync(out, { recursive: true });
const SCENER = { // [handling ved start, styring, billeder i sekunder]
  koer: ['', 0, [0, .1, .2, .3, .4, .5]], sving: ['', 'zig', [.1, .3, .5, .7, .95, 1.2]], hop: ['jump', 0, [.03, .12, .3, .5, .7, .8]], duk: ['duck', 0, [.03, .1, .2, .35, .5, .7]],
  trick: ['trick', 0, [.1, .25, .4, .55, .7, .9]], styrt: ['crash', 0, [.05, .2, .4, .6, .85, 1.1]], fart: ['boost', 0, [.05, .15, .3, .6, 1, 1.3]], forbi: ['forbi', 0, [.1, .3, .6, .9, 1.2, 1.5]], frys: ['fryse', 0, [.05, .2, .5, 1, 1.4, 1.6]] };
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  p.on('pageerror', (e) => console.log('FEJL', e.stack.slice(0, 300)));
  await p.addInitScript(() => { let q = [], t = 1000; performance.now = () => t; window.requestAnimationFrame = (f) => q.push(f); window.__tick = () => { t += 1000 / 60; const l = q; q = []; for (const f of l) f(t); }; window.__auto = setInterval(() => window.__tick(), 30); });
  await p.goto(`http://localhost:${port}/?auto=1&fixed=1`); await p.waitForTimeout(6000);
  await p.evaluate((c) => { __start('by', 1, { bots: 1, level: 0 }); }, char); await p.waitForTimeout(3000);
  await p.evaluate(() => { clearInterval(__auto); const r = __R.render.bind(__R); window.__draw = false;  window.__run = (s) => { for (let i = 0; i < Math.round(s * 60); i++) __tick(); }; window.__vis = () => { __draw = true; __tick(); __draw = false; };
    window.__ov = {}; const S = __G.race.sim, st = S.step.bind(S); S.step = (inp, own) => { const me = S.racers[0]; Object.assign(inp.get(me.id), typeof __ov === 'function' ? __ov() : __ov); __ov = typeof __ov === 'function' ? __ov : { steer: 0 }; st(inp, own); }; S.racers[0].auto = false; __run(5); S.ents.length = 0; });
  for (const [n, [act, steer, ts]] of Object.entries(SCENER)) { if (only && !only.split(',').includes(n)) continue;
    await p.evaluate(([act, steer]) => { const S = __G.race.sim, me = S.racers[0], o = S.racers[1], u = o.x; me.stunT = me.frozenT = me.boostT = me.invulnT = me.shieldT = 0; me.x = me.px = 0; me.s = me.ps = 330; me.y = me.py = 0; me.speed = 19; o.s = o.ps = act === 'forbi' ? 334 : 470; o.x = 2.6; if (act === 'forbi') o.speed = 13; __ov = {}; __run(.8);
      if (act === 'jump') __ov = { jump: true, steer: 0 }; if (act === 'duck') { let k = 0; __ov = () => ({ duck: k++ < 22, steer: 0 }); } if (act === 'crash') S.crash(me, 'crash'); if (act === 'boost') { me.boostT = 1.15; S.emit('fart', me); } if (act === 'fryse') S.freeze?.(me);
      if (act === 'trick') { S.launch(me, 12, 'rampe'); let k = 0; __ov = () => ({ jump: k++ === 6, steer: 0 }); } if (steer === 'zig') { let k = 0; __ov = () => ({ steer: k++ < 40 ? 1 : -1 }); } }, [act, steer]);
    let t = 0; for (let i = 0; i < ts.length; i++) { await p.evaluate((d) => { __run(d); __vis(); }, ts[i] - t); t = ts[i]; await p.screenshot({ path: `${out}/${n}_${i}.png`, clip: { x: 45, y: 330, width: 300, height: 380 } }); } }
  await b.close(); })();
