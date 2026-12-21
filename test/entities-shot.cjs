// node test/entities-shot.cjs PORT UD kurs s x y [s x y ...]
const { chromium } = require('playwright'), [, , port, out, c, ...a] = process.argv;
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 390, height: 600 } });
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text()) && console.log(m.text().slice(0, 600))); p.on('pageerror', (e) => console.log('FEJL', e.stack));
  await p.goto(`http://localhost:${port}/test/entities.html?c=${c}&l=${process.env.L || 1}`); await p.waitForFunction('window.ready', null, { timeout: 20000 });
  for (let i = 0; i < a.length; i += 3) { console.log(a[i], JSON.stringify(await p.evaluate(([s, x, y]) => window.shot(s, x, y, 3, s < 40 ? [{ id: 1, kind: 'gaas', s: s + 4, x: -2, y: 2.4 }, { id: 2, kind: 'snebold', s: s + 3, x: 2, y: 0 }, { id: 3, kind: 'is', s: s + 5, x: 0, y: 0 }] : []), [+a[i], +a[i + 1], +a[i + 2]]))); await p.screenshot({ path: `${out}/c${c}-${i / 3}.png` }); }
  await b.close(); })();
