// måler tegnekald og trekanter for entities.js alene: node test/courses-calls.cjs PORT
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const c of [0, 1, 2]) { const p = await b.newPage({ viewport: { width: 98, height: 150 } }); p.on('pageerror', (e) => console.log('FEJL', e.stack)); await p.goto(`http://localhost:${process.argv[2]}/test/entities.html?c=${c}`); await p.waitForFunction('window.ready');
    console.log(c, await p.evaluate(() => { let calls = 0, tris = 0, sum = 0, n = 0; for (let s = 10; s < 1880; s += 30) { const r = window.shot(s, 0, 0, s / 22); const T = r.tris - window.groundTris; calls = Math.max(calls, r.calls - 1); tris = Math.max(tris, T); sum += r.calls - 1; n++; } return { maxKald: calls, snitKald: +(sum / n).toFixed(1), maxTrekanter: tris }; })); await p.close(); }
  await b.close(); })();
