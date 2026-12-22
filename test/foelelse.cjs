// Måler hvordan kørslen FØLES, på et kunstigt ur: rykker verden, og hvor hurtigt følger slæden fingeren? node test/foelelse.cjs PORT
const { chromium } = require('playwright'); const [,, port = 8100] = process.argv;
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [hz, navn] of [[60, 'iPhone 60 Hz'], [120, 'iPhone Pro 120 Hz'], [30, 'strømsparer 30 Hz']]) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true }); p.on('pageerror', (e) => console.log('FEJL', e.stack.slice(0, 300)));
    await p.addInitScript((hz) => { let q = [], t = 1000, id = 0; const P = performance; window.__real = P.now.bind(P); let late = 0; window.__jit = 0;
      P.now = () => Math.round(t + late); window.requestAnimationFrame = (f) => { q.push(f); return ++id; }; // Safari runder uret til hele millisekunder
      window.__tick = () => { t += 1000 / hz; let r = Math.sin(t * 12.9898) * 43758.5453; r -= Math.floor(r); late = r * r * 5; const l = q; q = []; for (const f of l) f(t); }; window.__auto = setInterval(() => window.__tick(), 16); }, hz);
    await p.goto(`http://localhost:${port}/?auto=1&fixed=1&q=low`); await p.waitForTimeout(3500);
    await p.evaluate(() => __start('by', 1, { bots: 3, level: 0 })); await p.waitForTimeout(2500); 
    const r = await p.evaluate((hz) => { clearInterval(__auto); __R.render = () => {}; __R.compile = () => {}; const R = () => __G.race; for (let i = 0; i < hz * 12; i++) __tick();
      const V = R().cams[0].position.constructor, me = R().sim.racers[0], v = R().views.get(me.id).v.group, cam = [], scr = [], q = new V(), old = new V().copy(R().cams[0].position);
      for (let i = 0; i < hz * 20; i++) { __tick(); const c = R().cams[0]; c.updateMatrixWorld(); cam.push(c.position.distanceTo(old)); old.copy(c.position); q.copy(v.position).project(c); scr.push([q.x * 195, q.y * 422]); }
      const ryk = (a) => { let s = 0, m = 0; for (let i = 1; i < a.length; i++) { s += Math.abs(a[i] - a[i - 1]); m += a[i]; } return s / m; };
      let d = 0, mx = 0; for (let i = 2; i < scr.length; i++) { const e = Math.abs(scr[i][1] - 2 * scr[i - 1][1] + scr[i - 2][1]); d += e; mx = Math.max(mx, e); }
      return { 'verden rykker, % af farten': Math.round(ryk(cam) * 100), 'slæden ryster på skærmen px': +(d / scr.length).toFixed(2), 'værst px': +mx.toFixed(1), stillestaaende: cam.filter((x) => x < 0.02).length + ' af ' + cam.length }; }, hz); console.log(navn, JSON.stringify(r)); await p.close(); }
  await b.close(); })();
