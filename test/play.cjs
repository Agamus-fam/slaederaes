// node test/play.cjs PORT WxH [course] [sekunder] [ud] : spiller et hurtigt løb med autopilot og tager billeder
const { chromium } = require('playwright'); const [,, port, wh, course = 'by', secs = '20', out = '/tmp/shots', n = '1'] = process.argv; const [w, h] = wh.split('x').map(Number);
require('fs').mkdirSync(out, { recursive: true });
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: true }); const errs = [];
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text().slice(0, 300)); }); p.on('pageerror', (e) => errs.push('PAGE ' + (e.stack || e).toString().slice(0, 500)));
  await p.goto(`http://localhost:${port}/?auto=1&fixed=1`); await p.waitForTimeout(5000); await p.screenshot({ path: `${out}/title.png` });
  await p.evaluate(([c, n, l]) => window.__start(c, n, { bots: 3, level: l }), [course, +n, +(process.env.L || 0)]); await p.waitForTimeout(6000);
  for (let i = 0; i < +secs; i++) { await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/r${i}.png` });
    const s = await p.evaluate(() => { const R = __G.race; if (!R) return 'intet løb'; const r = R.locals[0]; return `t=${R.t.toFixed(1)} s=${r.s.toFixed(0)} plads=${r.place} calls=${__R.info.render.calls} tri=${__R.info.render.triangles}`; }); console.log(i, s);
    await p.evaluate((k) => { if (__G.race && !__G.race.results) __skip(k); }, 6); }
  console.log([...new Set(errs)].slice(0, 12).join('\n')); await b.close(); })();
