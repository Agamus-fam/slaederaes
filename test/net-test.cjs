// node test/net-test.cjs [port]
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const { spawn } = require('child_process'), path = require('path');
const port = +process.argv[2] || 8471, base = `http://localhost:${port}/test/net.html`;
const srv = spawn('node', [path.join(__dirname, 'serve.mjs'), port]); let bad = 0;
const ok = (c, n, x = '') => { console.log(c ? 'ok  ' : 'FAIL', n, x); if (!c) bad++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const P = (name, char = 'kat') => ({ name, char, sled: 'sofa', color: '#ff4b3e' });
(async () => {
  await sleep(400); const b = await chromium.launch();
  const group = async (n, q) => { const ctx = await b.newContext(), ps = []; for (let i = 0; i < n; i++) { const p = await ctx.newPage(); p.on('pageerror', (e) => ok(false, 'pageerror', e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) ok(false, 'console', m.text()); });
    await p.goto(`${base}?${typeof q === 'function' ? q(i) : q}`); ps.push(p); } await Promise.all(ps.map((p) => p.evaluate(() => initP))); return ps; };
  const ev = (p, f, a) => p.evaluate(f, a);
  const until = async (p, f, ms = 8000, a) => { try { await p.waitForFunction(f, a, { timeout: ms, polling: 50 }); return true; } catch { return false; } };
  async function full(label, q, n = 4) {
    console.log('--', label); const ps = await group(n, q);
    ok((await Promise.all(ps.map((p) => ev(p, () => net.status)))).every((s) => s === 'ready'), 'status ready');
    const id = await ev(ps[0], (p) => mk(p), P('Mor <b>æøå lang tekst'));
    ok(await until(ps[1], () => rooms.length === 1), 'room is listed', JSON.stringify(await ev(ps[1], () => rooms)));
    ok((await Promise.all(ps.slice(1).map((p, i) => ev(p, ([id, q]) => jn(id, q), [id, P('Barn' + i)])))).every((r) => r === 'ok'), 'joins at the same time');
    for (const p of ps) ok(await until(p, (n) => room.players().length === n, 5000, n), 'sees all');
    const lists = await Promise.all(ps.map((p) => ev(p, () => JSON.stringify(room.players().map(({ me, ...r }) => r)))));
    ok(new Set(lists).size === 1, 'same player list everywhere', lists[0].slice(0, 160)); ok(new Set(JSON.parse(lists[0]).map((p) => p.color)).size === n, 'unique colours');
    await ev(ps[0], () => room.setLobby({ course: 'by', cup: true })); ok(await until(ps[1], () => room.lobby.course === 'by' && room.lobby.cup), 'lobby follows');
    await sleep(1500); await ev(ps[0], () => room.start({ seed: 4000000000, course: 'by', raceIndex: -1, bots: Array.from({ length: 7 }, () => ({ name: 'Bot æøå', char: 'elg', sled: 'ring', color: '#2f8cff' })) }));
    for (const p of ps) ok(await until(p, () => starts.length === 1), 'start');
    await until(ps[0], () => room.raceTime() > 0, 9000);
    const at = await Promise.all(ps.map((p) => ev(p, () => performance.timeOrigin + room.startAt))); const spread = Math.max(...at) - Math.min(...at);
    ok(spread < 60, 'start agrees', spread.toFixed(1) + ' ms');
    ok(new Set(await Promise.all(ps.map((p) => ev(p, () => JSON.stringify([starts[0].raceIndex === -1 && starts[0].seed, starts[0].players.map((q) => [q.id, q.color]), starts[0].bots]))))).size === 1 && await ev(ps[1], () => starts[0].raceIndex === -1 && starts[0].seed === 4000000000), 'same grid');
    for (let k = 0; k < 12; k++) { await ev(ps[k % n], (k) => room.event({ k, a: 'x' }), k); await sleep(180); } await sleep(1000);
    const got = await Promise.all(ps.map((p) => ev(p, () => evs.map((e) => e[0].k)))); ok(got.every((g, i) => g.length === 12 - Math.ceil((12 - i) / n) && new Set(g).size === g.length), 'events exactly once', JSON.stringify(got.map((g) => g.length)));
    const st = await ev(ps[1], () => { const e = { s: 0, x: 0, n: samples.length, step: 0, ids: new Set() }, last = {}, info = starts[0];
      for (const [id, t, s, x] of samples) { e.ids.add(id); const k = id.startsWith('bot') ? +id.slice(3) + 1 : 0; if (t > 2) { e.s = Math.max(e.s, Math.abs(s - trueS(t - 0.12, k))); e.x = Math.max(e.x, Math.abs(x - trueX(t - 0.12))); const l = last[id]; if (l && t > l[0]) e.step = Math.max(e.step, Math.abs((s - l[1]) - 22 * (t - l[0]))); } last[id] = [t, s]; }
      return { ...e, ids: e.ids.size, last: samples.at(-1).slice(4) }; });
    ok(st.ids === n - 1 + 7 && st.s < 4 && st.x < 1.5 && st.step < 1.2, 'interpolation', JSON.stringify(st));
    const ids = await ev(ps[0], () => room.players().map((p) => p.id)), mine = await Promise.all(ps.map((p) => ev(p, () => room.me)));
    return ids.map((k) => ps[mine.indexOf(k)]); // i arvefølge
  }
  if (!process.env.ONLY || process.env.ONLY === '1') {
    let ps = await full('bc 80±40, skew', (i) => `net=bc&lag=80&jit=40&loss=0.03&skew=${[0, 5000, -900000, 77777][i]}`);
    // vært forsvinder uden at sige farvel
    await ev(ps[0], () => { net._sim.mute = true; }); const t0 = Date.now(); ok(await until(ps[1], () => room.isHost, 9000), 'silent host replaced', Date.now() - t0 + ' ms');
    await sleep(1500); const c = await ev(ps[2], () => { const t = room.raceTime(); return [room.remote('bot3', t).s - trueS(t - 0.12, 4), hosts.length, room.racing, starts.length]; }); ok(Math.abs(c[0]) < 4 && c[2] && c[3] === 1, 'new host drives bots', JSON.stringify(c));
    await sleep(2500); ok(await ev(ps[2], () => room.players()[0].away), 'old host is away');
    await ev(ps[0], () => { net._sim.mute = false; }); await sleep(1500); ok(!(await ev(ps[0], () => room.isHost)) && (await ev(ps[1], () => room.isHost)), 'old host yields');
    // sen spiller venter; mål; næste løb
    const late = await ps[0].context().newPage(); await late.goto(base + '?net=bc'); await ev(late, () => initP); await until(late, () => rooms.length); const L = await ev(late, () => rooms);
    ok(L.length === 1 && L[0].racing && L[0].count === 4, 'list after migration', JSON.stringify(L)); ok(await ev(late, (p) => jn(rooms[0].id, p), P('Sen')) === 'ok' && await ev(late, () => room.waiting && room.racing && !starts.length), 'late joiner waits');
    await ev(ps[1], () => { room.finish(50.5); room.finish(49, 'bot2'); }); await ev(ps[2], () => room.finish(51)); await ev(ps[3], () => { running = false; });
    await ev(ps[0], () => room.finish(60)); await sleep(800); let r = await ev(ps[2], () => room.results()); ok(r.finished.map((f) => f.time).join() === '49,50.5,51,60' && r.waitingFor.length === 1, 'results', JSON.stringify(r));
    ok(await until(ps[2], () => !room.results().waitingFor.length && !room.racing, 17000), 'still racer dropped after 15 s, race over'); ok(await until(late, () => !room.waiting), 'late joiner free');
    await ev(ps[1], () => room.start({ seed: 1, course: 'havn', raceIndex: 1, bots: [] })); ok(await until(late, () => starts.length === 1 && starts[0].players.length === 5, 4000), 'late joiner in the next race');
    // vært går pænt
    await ev(ps[1], () => room.leave()); ok(await until(ps[2], () => room.isHost || room.players().some((p) => p.host), 2000), 'leave migrates at once');
    await ev(ps[2], () => { net._sim.down = true; }); ok(await until(ps[2], () => room.isHost && net.status === 'offline', 11000), 'offline plays on alone');
    await ps[0].context().close();
  }
  if (!process.env.ONLY || process.env.ONLY === '2') { const ps = await full('fake claude.use', 'fake=1', 3); const s = await ev(ps[0], () => ({ ...fakeRoom.stats, sec: performance.now() / 1000 })); ok(s.sent / s.sec < 30 && s.maxBytes < 4096, 'budget', JSON.stringify(s)); await ps[0].context().close(); }
  if (!process.env.ONLY || process.env.ONLY === '3') {
    console.log('-- edges'); let ps = await group(10, 'net=bc&lag=20'); const id = await ev(ps[0], (p) => mk(p), P('A')); const rs = await Promise.all(ps.slice(1).map((p, i) => ev(p, ([id, q]) => jn(id, q), [id, P('S' + i)])));
    ok(rs.filter((x) => x === 'ok').length === 7 && rs.filter((x) => x === 'full').length === 2, 'max 8', rs.join()); await sleep(1000);
    await ev(ps[0], () => room.start({ seed: 1, course: 'by', raceIndex: 0, bots: Array(7).fill({ name: 'ÆØÅÆØÅÆØÅÆØÅÆØ', char: 'pingvin', sled: 'klassisk', color: '#2f8cff' }) })); await sleep(5500); await ev(ps[0], () => { for (let i = 0; i < 12; i++) room.event({ k: i, s: 'x'.repeat(40), b: 'y'.repeat(40), c: 'z'.repeat(40) }); }); await sleep(300);
    const by = await ev(ps[0], () => room._debug().bytes); ok(by < 4000, 'worst-case size', by);
    ok(await ev(ps[9], (p) => jn('sl-findesikke', p), P('X')) === 'gone', 'gone room'); await ps[0].context().close();
    ps = await group(2, 'fake=1'); const id2 = await ev(ps[0], (p) => mk(p), P('Offer')); // ondsindet deltager
    await ev(ps[1], async (id) => { fakeRoom.presence({ rm: { id: '../x', name: 5 } }); const r = await fakeRoom.join(id); await r.presence({ j: 1, p: [{}, 'hest', 7, 'rød'], t: 'x', m: 5, r: [1, ['a', null]], l: [[1, 0, { a: { b: 1 }, s: 'q'.repeat(500) }], 5, null], g: { n: 'x' }, L: 4 }); }, id2); await sleep(1000);
    const v = await ev(ps[0], () => [room.players(), evs, rooms, room.isHost]); ok(v[0].length === 2 && v[0][1].char === 'nisse' && v[1].length === 1 && v[1][0][0].s.length === 40 && !v[2].length && v[3], 'garbage tolerated', JSON.stringify(v[1])); await ps[0].context().close();
    ps = await group(1, 'fake=none'); ok((await ev(ps[0], () => net.status)) === 'unavailable', 'no claude', JSON.stringify(await ev(ps[0], () => statuses))); ok(await ev(ps[0], (p) => net.create({ player: p }).catch((e) => e.code), P('A')) === 'unavailable', 'create rejects');
    ps = await group(1, 'fake=null'); ok((await ev(ps[0], () => net.status)) === 'unavailable', 'null');
    ps = await group(1, 'fake=1&delay=14000'); const s0 = await ev(ps[0], () => net.status); ok(s0 === 'unavailable' && await until(ps[0], () => net.status === 'ready', 6000), 'late capability lights up', JSON.stringify(await ev(ps[0], () => statuses)));
  }
  await b.close(); srv.kill(); console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); srv.kill(); process.exit(1); });
