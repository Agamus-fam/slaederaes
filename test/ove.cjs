// Øvebakken med rigtige fingerbevægelser, som en ny spiller: node test/ove.cjs PORT WxH
const { chromium } = require('playwright'); const [,, port = 8100, size = '390x844'] = process.argv, [w, h] = size.split('x').map(Number);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), p = await c.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push((e.stack || '' + e).slice(0, 300))); await p.goto(`http://localhost:${port}/?q=low&fixed=1`); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/shots/o0.png' });
  await p.evaluate(() => [...document.querySelectorAll('#ui button')].find((x) => x.textContent.includes('Kør nu')).click());
  const cd = await c.newCDPSession(p), T = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const st = () => p.evaluate(() => { const R = __G.race; if (!R) return null; const r = R.sim.racers[0]; return { step: R.lesson?.step, s: r.s | 0, x: +r.x.toFixed(1), y: +r.y.toFixed(1), t: +R.t.toFixed(1), item: r.item, stun: r.stunT > 0, fin: r.finished }; });
  let shot = 1, seen = -1; const t0 = Date.now();
  while (Date.now() - t0 < 75000) { await p.waitForTimeout(250); const q = await st(); if (!q || q.t < 0) continue; if (q.fin) { console.log('i mål', JSON.stringify(q)); break; }
    const stop = [46, 176, 256, 328][q.step]; if (q.step > 3 || q.s < stop - 3) continue;
    if (seen !== q.step) { seen = q.step; await p.waitForTimeout(1200); await p.screenshot({ path: `/tmp/shots/o${shot++}.png` }); console.log('venter', JSON.stringify(await st())); }
    const y = h * .6; if (q.step === 0) { await T('touchStart', w / 2, y); for (let i = 1; i < 9; i++) { await T('touchMove', w / 2 + i * w * .04, y); await p.waitForTimeout(40); } await p.waitForTimeout(400); for (let i = 8; i > -3; i--) { await T('touchMove', w / 2 + i * w * .04, y); await p.waitForTimeout(40); } await p.waitForTimeout(400); await T('touchEnd'); }
    if (q.step === 1) { await T('touchStart', w / 2, y); await p.waitForTimeout(40); await T('touchEnd'); } if (q.step === 2) { await T('touchStart', w / 2, y); for (let i = 1; i < 6; i++) { await T('touchMove', w / 2, y + i * 16); await p.waitForTimeout(12); } await T('touchEnd'); }
    if (q.step === 3 && q.item) { const e = await p.evaluate(() => { const r = document.querySelector('[data-item]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await T('touchStart', ...e); await T('touchEnd'); } }
  await p.waitForTimeout(3500); await p.screenshot({ path: `/tmp/shots/o${shot++}.png` }); console.log('skærm:', await p.evaluate(() => document.querySelector('#ui').innerText.replace(/\s+/g, ' ')), errs.join('\n')); await b.close(); })();
