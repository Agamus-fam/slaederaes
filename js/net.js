// Netspil. Kører kun på "presence" (seneste tilstand); hændelser ligger i en rullende log med numre.
import { pak, udpak } from './stilling.js';
import { relayChannel } from './relay.js';
import { okChar, CHARACTERS, SLEDS, ITEMS, PLAYER_COLORS } from './defs.js';

/**
 * UNITS: race time is SECONDS everywhere (sendState/remote/finish); startAt is performance.now() MILLISECONDS.
 * Nothing here throws into your frame loop; create/join are the only calls that reject.
 *
 * @typedef {{name:string,char:string,sled:string,color:string,helper?:boolean,ready?:boolean}} Player
 * @typedef {Player & {id:string,me:boolean,host:boolean,away:boolean,racing:boolean}} RoomPlayer
 *   players() is in stable join order and has unique colours (a clash gives the later player a free colour).
 * @typedef {{t?:number,s:number,x:number,y:number,vy?:number,speed?:number,steer?:number,trick?:number,stun?:number,
 *   grounded?:boolean,duck?:boolean,frozen?:boolean,boost?:boolean,shield?:boolean,star?:boolean,goose?:boolean,
 *   finished?:boolean,cookies?:number,item?:string|null}} RacerState     t = race time in s (default: now)
 * @typedef {{seed:number,course:string,raceIndex:number,players:RoomPlayer[],bots:Bot[],startAt:number,n:number}} StartInfo
 *   players and bots are identical and in the same order on every device: use the index as grid slot.
 * @typedef {{id:string,name:string,char:string,sled:string,color:string}} Bot   ids are always 'bot0'..'bot6'
 *
 * @typedef {Object} Net
 * @property {'connecting'|'ready'|'unavailable'|'offline'} status
 * @property {()=>Promise<string>} init   Call once at page load. Resolves with status within ~12 s, never rejects.
 *   The status can still become 'ready' later: listen with onStatus.
 * @property {(fn:(status:string)=>void)=>()=>void} onStatus      fires at once, then on change; returns unsubscribe
 * @property {(fn:(rooms:{id,name,count,max,racing}[])=>void)=>()=>void} onRooms   same; open rooms of others
 * @property {(o:{name?:string,player:Player})=>Promise<Room>} create
 * @property {(id:string,player:Player)=>Promise<Room>} join   Both reject with Error having .code:
 *   'unavailable' | 'gone' (nobody there any more) | 'full' | 'failed'
 * @property {()=>void} dispose
 *
 * @typedef {Object} Room
 * @property {string} id  @property {string} name  @property {string} me   my peer id
 * @property {boolean} isHost      LIVE getter. The host simulates the bots. Also true when we have lost the connection
 *   for 8 s (then we play on alone).
 * @property {(fn:(isHost:boolean)=>void)=>()=>void} onHost   Fires on change only. Mid-race: read remote('botN', t) for
 *   every bot, continue simulating from there, and pass them to sendState.
 * @property {boolean} connected
 * @property {()=>RoomPlayer[]} players     @property {(fn:()=>void)=>()=>void} onChange  players/lobby/host/racing/finishes
 * @property {(p:Partial<Player>)=>void} setPlayer     merges
 * @property {{course:string|null,cup:boolean,bots:number,level:number}} lobby   @property {(l:object)=>void} setLobby  host only, merges
 * @property {boolean} racing     a race is running in the room
 * @property {boolean} waiting    a race is running that I am not part of (I joined late): stay in the lobby screen
 * @property {(o:{seed,course,raceIndex,bots:Bot[]})=>boolean} start   host only; the race starts 4.5 s later. onStart fires for
 *   the host too (synchronously). Everyone present, late joiners included, is in the next start.
 * @property {(fn:(i:StartInfo)=>void)=>()=>void} onStart
 * @property {number} startAt     LIVE getter, performance.now() ms of race time 0. Prefer this over the value given to
 *   onStart: it is refined during the countdown and corrected after the phone slept.
 * @property {()=>number} raceTime   (performance.now()-startAt)/1000; negative during the countdown
 * @property {(r:RacerState,bots?:(RacerState|null)[])=>void} sendState   Call every frame, throttled to 15 Hz inside.
 *   bots: same order as StartInfo.bots, ignored unless host.
 * @property {(id:string,t:number)=>(RacerState&{away:boolean})|null} remote   Interpolated state at race time t (120 ms behind).
 *   Returns the SAME object for an id each time: read, do not keep. null until the first state has arrived.
 * @property {(ev:object)=>void} event   Flat object (numbers, strings <= 40, booleans, small arrays), <= 220 bytes JSON.
 *   Sent to all others, not to yourself. At most ~4 a second in the long run.
 * @property {(fn:(ev:object,from:string)=>void)=>()=>void} onEvent   each event once. Content is untrusted: check the fields.
 * @property {(time:number,botId?:string)=>void} finish    my finish, or a bot's (host only)
 * @property {()=>{finished:{id:string,time:number}[],waitingFor:string[]}} results   finished is sorted by time and includes bots;
 *   waitingFor = human ids still racing (whoever left or was silent for 15 s is not waited for)
 * @property {()=>void} endRace   host only: open the room again (happens by itself when all humans are finished)
 * @property {()=>void} leave
 */

const MAX = 8, DELAY = 0.12, EXTRA = 0.4, LEAD_MS = 4500, AWAY = 6000, DROP = 15000;
const HOST_AWAY_RACE = 3500, HOST_AWAY_LOBBY = 12000, SEND_MS = 64, BEAT_MS = 250;
const ID_RE = /^[a-z0-9][a-z0-9_.-]{0,47}$/, ITEM_IDS = Object.keys(ITEMS);
const FLAGS = ['grounded', 'duck', 'frozen', 'boost', 'shield', 'star', 'goose', 'finished', 'nitro', 'groed'];
const perf = () => performance.now();
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const num = (v, a, b, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const r2 = (v) => Math.round(v * 100) / 100;
const text = (v, n) => (typeof v === 'string' ? Array.from(v.slice(0, 200).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '')).slice(0, n).join('').trim() : '');
const pick = (list, v) => (list.some((c) => c.id === v) ? v : list[0].id);
const slug = (v) => (typeof v === 'string' && /^[\w-]{1,32}$/.test(v) ? v : null);
const bytes = (o) => new TextEncoder().encode(JSON.stringify(o)).length;
const fail = (code, msg) => Object.assign(new Error(msg || code), { code });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const quiet = (p) => { if (p && p.catch) p.catch(() => {}); };
function hub() {
  const set = new Set();
  return { add(fn) { const h = { fn }; set.add(h); return () => set.delete(h); },
    fire(...a) { for (const h of [...set]) try { h.fn(...a); } catch (e) { console.error(e); } }, clear() { set.clear(); } };
}

function cleanPlayer(p) {
  p = isObj(p) ? p : {};
  const c = CHARACTERS.find((q) => q.id === p.char) || CHARACTERS[0], char = okChar(p.char) ? p.char : c.id;
  return { name: text(p.name, 14) || c.name, char, sled: pick(SLEDS, p.sled),
    color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color.toLowerCase() : PLAYER_COLORS[0], helper: !!p.helper, ready: !!p.ready };
}
const packP = (p) => [p.name, p.char, p.sled, p.color, p.helper ? 1 : 0, p.ready ? 1 : 0];
const unpackP = (a) => cleanPlayer(Array.isArray(a) ? { name: a[0], char: a[1], sled: a[2], color: a[3], helper: a[4], ready: a[5] } : null);
const cleanBots = (list) => (Array.isArray(list) ? list.slice(0, 7).map((b, i) => {
  const { name, char, sled, color } = cleanPlayer(b); return { id: 'bot' + i, name, char, sled, color }; }) : []);
function cleanLobby(l) {
  l = isObj(l) ? l : {};
  return { course: slug(l.course), cup: !!l.cup, bots: Math.floor(num(l.bots, 0, 7, 3)), level: Math.floor(num(l.level, 0, 2, 0)), stil: pak(udpak(l.stil)) };
}
function cleanEvent(ev) {
  if (!isObj(ev)) return null;
  const out = {}; let n = 0;
  const prim = (v) => (typeof v === 'number' ? (Number.isFinite(v) ? v : 0) : typeof v === 'string' ? text(v, 40) : typeof v === 'boolean' || v === null ? v : undefined);
  for (const k of Object.keys(ev)) {
    if (++n > 16 || k.length > 20 || k === '__proto__') continue;
    const v = Array.isArray(ev[k]) ? ev[k].slice(0, 8).map((q) => prim(q) ?? null) : prim(ev[k]);
    if (v !== undefined) out[k] = v;
  }
  return out;
}

// ---- racertilstand: [t,s,x,y,vy,speed,steer,trick,stun,flag,kager,genstand]
const N = 12;
function encode(r, t) {
  let f = 0; for (let i = 0; i < FLAGS.length; i++) if (r[FLAGS[i]]) f |= 1 << i;
  return [Math.round(num(r.t, -60, 3600, t) * 1000) / 1000, r2(num(r.s, -500, 1e4)), r2(num(r.x, -50, 50)), r2(num(r.y, -50, 100)),
    r2(num(r.vy, -99, 99)), r2(num(r.speed, -20, 120)), r2(num(r.steer, -1, 1)), r2(num(r.trick, 0, 1)), r2(num(r.stun, 0, 1)),
    f, Math.round(num(r.cookies, 0, 999)), ITEM_IDS.indexOf(r.item)];
}
const LO = [-60, -500, -50, -50, -99, -20, -1, 0, 0, 0, 0, -1], HI = [3600, 1e4, 50, 100, 99, 120, 1, 1, 1, 1023, 999, ITEM_IDS.length - 1];
class Track1 { // buffer og interpolation for én fjern racer
  constructor() {
    this.buf = Array.from({ length: 10 }, () => new Float64Array(N)); this.n = 0; this.at = 0; // n = antal modtaget i alt
    this.lastQ = null; this.p = [0, 0, 0]; this.q = [0, 0, 0]; this.err = [0, 0, 0];
    this.out = { t: 0, s: 0, x: 0, y: 0, vy: 0, speed: 0, steer: 0, trick: 0, stun: 0, cookies: 0, item: null, away: false };
    for (const f of FLAGS) this.out[f] = false;
  }
  row(back) { return this.buf[(this.n - 1 - back) % this.buf.length]; }
  push(a, maxT) {
    if (!Array.isArray(a) || typeof a[0] !== 'number' || !(a[0] <= maxT)) return;
    if (this.n && a[0] <= this.row(0)[0]) return;
    const had = this.lastQ !== null && this.n > 0; if (had) this.pos(this.lastQ, this.p);
    const w = this.buf[this.n % this.buf.length]; for (let i = 0; i < N; i++) w[i] = num(a[i], LO[i], HI[i]);
    this.n++; this.at = perf();
    if (had) { this.pos(this.lastQ, this.q); // skjul rettelsen: start hvor vi var, og glid på plads
      for (let i = 0; i < 3; i++) this.err[i] += this.p[i] - this.q[i];
      if (Math.abs(this.err[0]) > 8 || Math.abs(this.err[1]) > 5) this.err.fill(0); }
  }
  find(t) { // indeks på nyeste række med tid <= t
    const m = Math.min(this.n, this.buf.length); let i = 0; while (i < m - 1 && this.row(i)[0] > t) i++; return i;
  }
  pos(t, o) {
    const i = this.find(t), a = this.row(i);
    if (t <= a[0]) { o[0] = a[1]; o[1] = a[2]; o[2] = a[3]; return; }
    if (i > 0) { const b = this.row(i - 1), f = (t - a[0]) / (b[0] - a[0]); for (let k = 0; k < 3; k++) o[k] = a[k + 1] + (b[k + 1] - a[k + 1]) * f; return; }
    let e = Math.min(t - a[0], EXTRA); e -= e * e * 0.5; // blødt videre
    let vx = 0; if (this.n > 1) { const b = this.row(1), d = a[0] - b[0]; if (d > 0.02) vx = num((a[2] - b[2]) / d, -12, 12); }
    o[0] = a[1] + a[5] * e; o[1] = a[2] + vx * e * 0.6; o[2] = a[9] & 1 ? a[3] : Math.max(Math.min(a[3], 0), a[3] + a[4] * e - 10 * e * e);
  }
  sample(raceT) {
    if (!this.n) return null;
    const t = raceT - DELAY, o = this.out;
    if (this.lastQ !== null) { const k = Math.exp(-9 * Math.max(0, Math.min(1, t - this.lastQ))); for (let i = 0; i < 3; i++) this.err[i] *= k; }
    this.lastQ = t; this.pos(t, this.p);
    const i = this.find(t), a = this.row(i), b = i > 0 ? this.row(i - 1) : a, f = b === a ? 0 : Math.max(0, (t - a[0]) / (b[0] - a[0]));
    o.t = t; o.s = this.p[0] + this.err[0]; o.x = this.p[1] + this.err[1]; o.y = this.p[2] + this.err[2];
    o.vy = a[4] + (b[4] - a[4]) * f; o.speed = a[5] + (b[5] - a[5]) * f; o.steer = a[6] + (b[6] - a[6]) * f;
    o.trick = b[7] >= a[7] ? a[7] + (b[7] - a[7]) * f : a[7]; o.stun = b[8] <= a[8] ? a[8] + (b[8] - a[8]) * f : a[8];
    for (let k = 0; k < FLAGS.length; k++) o[FLAGS[k]] = !!(a[9] & (1 << k));
    o.cookies = a[10]; o.item = a[11] >= 0 ? ITEM_IDS[a[11]] : null; return o;
  }
}

// ---- ur: performance.now, men uden huller når telefonen har sovet
function makeClock(skew) {
  let adj = 0, d0 = Date.now(), p0 = perf(), last = p0;
  return { now: () => perf() + skew + adj, toPerf: (w) => w - skew - adj,
    /** kaldes jævnligt; sand hvis siden har været stoppet */
    check() {
      const d = Date.now(), p = perf(), gap = (d - d0) - (p - p0), slept = gap > 400 || p - last > 2500;
      if (gap > 400) adj += gap;
      d0 = d; p0 = p; last = p; return slept;
    } };
}

// ---- et spilrum
function makeRoom(net, id, clock, onGone) {
  const change = hub(), startH = hub(), evH = hub(), hostH = hub();
  const peers = new Map(); // id -> egen bogføring om en fjern spiller
  let raw = null, off = [], me = '', mine = {}, dirty = {}, lastPub = -1e9, lastBeat = -1e9, timer = 0, later = 0, left = false;
  let hostId = null, term = 0, wasHost = false, solo = false, downAt = 0, lost = false;
  let player = cleanPlayer(null), lobby = cleanLobby(null), title = '', sig = '', log = [], seq = net.seq;
  let race = null; // {n,seed,course,raceIndex,players,bots,at(eget ur),done,mine}
  let res = new Map(), tracks = new Map(), beat = 0, lastRm = '', rmAt = 0, late = null;

  const send = (patch) => { Object.assign(dirty, patch); };
  function flush() {
    if (left || !raw) return;
    clearTimeout(later); later = 0;
    dirty.t = Math.round(clock.now() * 10) / 10;
    for (const k in dirty) if (dirty[k] === null) delete mine[k]; else mine[k] = dirty[k];
    while (log.length && bytes(mine) > 3900) { log.shift(); mine.l = dirty.l = log.slice(); }
    const p = dirty; dirty = {}; lastPub = perf(); quiet(raw.presence(p));
  }
  const soon = () => { if (perf() - lastPub > 30) flush(); else if (!later) later = setTimeout(flush, 32); };

  const order = (a, b) => a.j - b.j || (a.id < b.id ? -1 : 1);
  const self = () => ({ id: me, j: mine.j ?? 1e9, h: mine.h || 0, me: true });
  function measure(q, t) {
    const now = clock.now(), d = now - t, w = perf();
    if (w - q.binAt > 5000) { q.prevMin = q.min; q.min = Infinity; q.binAt = w; }
    if (d < q.min) q.min = d;
  }
  const dmin = (q) => Math.min(q.min, q.prevMin);
  /** mit ur minus deres */
  function offset(q) { const d1 = dmin(q); return q.back === null ? d1 - 35 : (d1 - q.back) / 2; }

  function ingest() {
    if (left || !raw) return;
    const list = raw.peers(), seen = new Set(); let moved = false;
    for (const p of list) {
      if (p.sameTab) { me = p.peer; continue; }
      if (p.kind !== 'viewer') continue;
      seen.add(p.peer); let q = peers.get(p.peer);
      if (!q) { q = { id: p.peer, obj: null, t: null, seenAt: perf(), min: Infinity, prevMin: Infinity, binAt: perf(), back: null, j: 1e9, h: 0, p: null, seq: -1, hidden: false, g: null, bots: null };
        peers.set(p.peer, q); moved = true; }
      if (p.presence === q.obj) continue;
      const s = q.obj = p.presence; if (!isObj(s)) continue;
      if (typeof s.t === 'number' && Number.isFinite(s.t) && s.t !== q.t) { q.t = s.t; q.seenAt = perf(); measure(q, s.t); }
      const back = isObj(s.m) && Object.hasOwn(s.m, me) ? s.m[me] : null; if (typeof back === 'number' && Number.isFinite(back)) q.back = back;
      q.j = Math.floor(num(s.j, 0, 1e9, 1e9)); q.h = Math.floor(num(s.h, 0, 1e6, 0)); q.p = s.p ? unpackP(s.p) : null; q.hidden = !!s.z;
      if (q.h > term) term = q.h;
      q.s = s;
    }
    for (const k of [...peers.keys()]) if (!seen.has(k)) { peers.delete(k); moved = true; }
    pickHost();
    const hq = peers.get(hostId);
    if (hq && hq.s) {
      if (isObj(hq.s.L)) { lobby = cleanLobby(hq.s.L); title = text(hq.s.L.n, 24) || title; }
      if (isObj(hq.s.g)) takeRace(hq, hq.s.g);
      if (isObj(hq.s.b) && race && hq.s.b.n === race.n && Array.isArray(hq.s.b.a)) hq.s.b.a.forEach((a, i) => { if (i < race.bots.length) track('bot' + i).push(a, maxT()); });
      if (Array.isArray(hq.s.F) && race && hq.s.F[0] === race.n) race.bots.forEach((b, i) => { const v = hq.s.F[i + 1]; if (typeof v === 'number' && v > 0) result(b.id, v); });
    }
    for (const q of peers.values()) {
      const s = q.s; if (!s) continue;
      if (race && Array.isArray(s.r) && s.r[0] === race.n && inRace(q.id)) track(q.id).push(s.r[1], maxT());
      if (race && Array.isArray(s.f) && s.f[0] === race.n && inRace(q.id)) result(q.id, s.f[1]);
      if (Array.isArray(s.l)) for (const e of s.l.slice(-MAX)) {
        if (!Array.isArray(e) || !Number.isInteger(e[0]) || e[0] <= q.seq) continue;
        q.seq = e[0]; const ev = (e[1] && race && e[1] !== race.n) ? null : cleanEvent(e[2]); if (ev) evH.fire(ev, q.id);
        if (left) return;
      }
      q.s = null;
    }
    if (moved) check();
  }
  const maxT = () => raceTime() + 3;
  const track = (k) => { let t = tracks.get(k); if (!t) tracks.set(k, t = new Track1()); return t; };
  const inRace = (k) => race.players.some((p) => p.id === k);
  const result = (k, v) => { if (!res.has(k) && typeof v === 'number' && v > 0 && v < 3600) { res.set(k, v); } };
  const raceTime = () => (race ? (clock.now() - race.at) / 1000 : 0);

  const fresh = (q, ms) => perf() - q.seenAt < ms;
  const running = () => !!race && !race.done;
  function pickHost() {
    if (mine.j === undefined && !peers.size) return;
    const lim = running() ? HOST_AWAY_RACE : HOST_AWAY_LOBBY;
    const ok = (q) => q.me ? !(running() && document.hidden) : q.p && fresh(q, lim) && !(running() && q.hidden);
    const all = [...peers.values()]; if (mine.j !== undefined) all.push(self());
    let best = null; for (const q of all) if (q.h > 0 && (!best || q.h > best.h || (q.h === best.h && order(q, best) < 0))) best = q;
    if (best && best.h >= term && ok(best)) hostId = best.id;
    else if (!best || !ok(best) || best.h < term) {
      const c = all.filter((q) => ok(q) && q.j < 1e9).sort(order)[0];
      if (c && c.me && connected()) { term++; hostId = me; send({ h: term, L: { ...lobby, n: title }, ...(race ? { g: packRace() } : {}), ...(race && race.bots.length ? { F: packF() } : {}) }); soon(); }
      else if (best) hostId = best.id;
    }
    if (hostId !== me && mine.L) { send({ L: null, g: null, b: null, F: null }); }
  }
  const connected = () => !!raw && !lost && raw.connected();
  const isHost = () => solo || (!!me && hostId === me);

  function packRace() {
    return { n: race.n, sd: race.seed, c: race.course, i: race.raceIndex, at: Math.round(race.at * 10) / 10, d: race.done ? 1 : 0,
      P: race.players.map((p) => [p.id, ...packP(p)]), B: race.bots.map(packP) };
  }
  const packF = () => [race.n, ...race.bots.map((b) => (res.has(b.id) ? r2(res.get(b.id)) : 0))];
  function takeRace(q, g) {
    const n = Math.floor(num(g.n, 0, 1e9)), at = num(g.at, -1e15, 1e15, NaN);
    if (!n || !Number.isFinite(at)) return;
    if (race && n === race.n) { // finjuster starten mens der tælles ned
      const a = at + offset(q); if (race.from === q.id && race.at - clock.now() > 700) race.at = a;
      if (g.d) race.done = true; return;
    }
    if (race && n < race.n) return;
    const players = (Array.isArray(g.P) ? g.P : []).slice(0, MAX).filter((a) => Array.isArray(a) && typeof a[0] === 'string')
      .map((a) => ({ ...unpackP(a.slice(1)), id: a[0] }));
    beginRace({ n, seed: Math.floor(num(g.sd, 0, 4294967295)), course: slug(g.c), raceIndex: Math.floor(num(g.i, -1, 99)), players, bots: cleanBots((Array.isArray(g.B) ? g.B : []).map(unpackP)),
      at: at + offset(q), done: !!g.d, from: q.id });
  }
  function beginRace(r) {
    race = r; res = new Map(); tracks = new Map(); beat = 0;
    send({ r: null, f: null, b: null, F: null });
    r.mine = r.players.some((p) => p.id === me);
    if (!r.mine || r.done || !r.course || clock.now() - r.at > 3000) { if (r.mine && !r.done) r.mine = false; check(); return; }
    check();
    startH.fire({ seed: r.seed, course: r.course, raceIndex: r.raceIndex, n: r.n, bots: r.bots.map((b) => ({ ...b })), startAt: clock.toPerf(r.at),
      players: r.players.map((p) => ({ ...p, me: p.id === me, host: p.id === hostId, away: false, racing: true })) });
  }

  function stale(k) { // ms siden en racer sidst gav livstegn i løbet
    if (k === me) return 0; const q = peers.get(k); if (!q) return Infinity;
    const quietMs = perf() - q.seenAt; if (!running() || raceTime() < 0 || res.has(k) || !inRace(k)) return quietMs;
    const t = tracks.get(k); return Math.max(quietMs, Math.min(raceTime() * 1000, perf() - (t ? t.at : -1e9)));
  }
  function players() {
    const all = [...peers.values()].filter((q) => q.p && q.j < 1e9); if (mine.j !== undefined) all.push({ ...self(), p: player });
    const used = new Set(), out = [];
    for (const q of all.sort(order).slice(0, MAX)) {
      let c = q.p.color; if (used.has(c)) c = PLAYER_COLORS.find((k) => !used.has(k)) || c; used.add(c);
      out.push({ id: q.id, ...q.p, color: c, me: q.id === me, host: q.id === hostId, away: stale(q.id) > AWAY, racing: running() && inRace(q.id) });
    }
    return out;
  }
  function results() {
    const finished = [...res].map(([k, time]) => ({ id: k, time })).sort((a, b) => a.time - b.time);
    return { finished, waitingFor: running() ? race.players.filter((p) => !res.has(p.id) && (p.id === me ? race.mine : !solo && stale(p.id) < DROP)).map((p) => p.id) : [] };
  }
  function check() { // fortæl om ændringer
    if (left) return;
    const h = isHost(); if (h !== wasHost) { wasHost = h; hostH.fire(h); if (left) return; }
    const s = JSON.stringify([players(), lobby, running(), h, hostId, res.size, title, connected()]);
    if (s !== sig) { sig = s; change.fire(); }
  }
  function tick() {
    if (left) return;
    if (clock.check()) for (const q of peers.values()) { q.seenAt = perf(); }
    const now = perf(), up = connected();
    if (up) { downAt = 0; solo = false; } else { if (!downAt) downAt = now; solo = now - downAt > 8000; if (!solo) for (const q of peers.values()) q.seenAt = Math.max(q.seenAt, now - 1000); }
    ingest(); if (left) return;
    pickHost();
    if (log.length && now - log[0].at > 2000) { log = log.filter((e) => now - e.at <= 2000); send({ l: log.length ? log.slice() : null }); }
    if (running() && raceTime() > 0 && isHost() && !results().waitingFor.length) endRace();
    if (now - lastBeat >= BEAT_MS) {
      lastBeat = now; const m = {}; for (const q of peers.values()) { const d = dmin(q); if (Number.isFinite(d) && peers.size <= 24) m[q.id] = Math.round(d * 10) / 10; }
      send({ m, z: document.hidden ? 1 : null }); flush();
    }
    // opslag i det store rum
    if (hostId === me && up) {
      const n = players().filter((p) => p.me || stale(p.id) < DROP).length, key = n + title + running();
      if (key !== lastRm || now - rmAt > 2000) { lastRm = key; rmAt = now; net.advertise({ id, name: title, count: n, max: MAX, racing: running(), b: Math.floor(now) }); }
    } else if (lastRm) { lastRm = ''; net.advertise(null); }
    check();
  }
  function endRace() { if (!isHost() || !running()) return; race.done = true; if (hostId === me) { send({ g: packRace() }); soon(); } check(); }

  function attach(r) {
    raw = r; lost = false; for (const f of off) f(); off = [];
    const bad = (e) => { if (left || lost || raw !== r) return; lost = true; downAt = perf(); if (!['not_permitted', 'revoked', 'not_granted', 'capability_disabled', 'capability_removed'].includes(e && e.code)) rejoin(0); };
    off.push(r.onPeers(ingest, bad));
    const m = r.peers().find((p) => p.sameTab); if (m) me = m.peer;
  }
  async function rejoin(k) {
    await wait(1000 + 2000 * k); if (left) return;
    try { const r = await net.main.join(id); if (left) return quiet(r.leave()); attach(r); dirty = { ...mine, ...dirty }; flush(); } catch { if (k < 5) rejoin(k + 1); }
  }
  const usable = (q) => q.p && q.j < 1e9 && fresh(q, HOST_AWAY_LOBBY);

  async function open(p, create, name) {
    player = cleanPlayer(p); attach(await net.main.join(id));
    timer = -1;
    for (const t0 = perf(); !me && perf() - t0 < 5000;) { ingest(); if (!me) await wait(30); }
    if (!me) throw fail('failed');
    if (create) { title = text(name, 24) || text(player.name, 14) + 's spil'; term = 1; hostId = me; wasHost = true; send({ j: 0, h: 1, L: { ...lobby, n: title } }); } else {
      const t0 = perf(); let host = false;
      while (!host && perf() - t0 < 5000) { ingest(); host = [...peers.values()].some((q) => usable(q) && q.h > 0); if (!host) await wait(40); }
      if (!host) throw fail('gone');
      await wait(150); ingest(); const o = [...peers.values()].filter(usable);
      if (o.length >= MAX) throw fail('full');
      send({ j: Math.max(0, ...o.map((q) => q.j)) + 1 });
    }
    send({ p: packP(player) }); flush();
    if (!create) { await wait(350); ingest(); if ([...peers.values()].filter((q) => usable(q) && order(q, self()) < 0).length >= MAX) throw fail('full'); }
    timer = setInterval(tick, 100); tick(); return api;
  }
  function leave() {
    if (left) return; left = true; clearInterval(timer); clearTimeout(later); net.seq = seq;
    for (const f of off) f(); off = []; if (raw) quiet(raw.leave()); if (lastRm || hostId === me) net.advertise(null);
    for (const h of [change, startH, evH, hostH]) h.clear(); onGone(api);
  }
  const api = {
    id, get name() { return title; }, get me() { return me; }, get isHost() { return isHost(); }, get connected() { return connected(); },
    players, onChange: change.add, onHost: hostH.add, onStart: startH.add, onEvent: evH.add,
    setPlayer(p) { player = cleanPlayer({ ...player, ...p }); send({ p: packP(player) }); soon(); check(); },
    get lobby() { return { ...lobby }; },
    setLobby(l) { if (!isHost()) return; lobby = cleanLobby({ ...lobby, ...l }); if (hostId === me) { send({ L: { ...lobby, n: title } }); soon(); } check(); },
    get racing() { return running(); }, get waiting() { return running() && !race.mine; },
    start(o) {
      if (!isHost() || !slug(o && o.course)) return false;
      const ps = players().filter((p) => p.me || !p.away);
      beginRace({ n: (race ? race.n : 0) + 1, seed: Math.floor(num(o.seed, 0, 4294967295)), course: o.course, raceIndex: Math.floor(num(o.raceIndex, -1, 99, -1)),
        players: ps, bots: cleanBots(o.bots), at: clock.now() + LEAD_MS, done: false, from: me });
      if (left) return true;
      if (hostId === me) { send({ g: packRace() }); flush(); } return true;
    },
    get startAt() { return race ? clock.toPerf(race.at) : 0; }, raceTime,
    sendState(r, bots) {
      if (left || !running() || !race.mine || !isObj(r) || perf() - lastPub < SEND_MS) return;
      const t = raceTime(); send({ r: [race.n, encode(r, t)] });
      if (Array.isArray(bots) && hostId === me && race.bots.length) send({ b: { n: race.n, a: race.bots.map((_, i) => (bots[i] ? encode(bots[i], t) : 0)) } });
      flush();
    },
    remote(k, t) { const q = tracks.get(k); if (!q || k === me) return null; const o = q.sample(num(t, -60, 3600)); if (o) o.away = k.startsWith('bot') && !peers.has(k) ? false : stale(k) > AWAY; return o; },
    event(ev) {
      const e = cleanEvent(ev); if (left || !e) return; if (bytes(e) > 220) { console.warn('net: hændelse for stor', ev); return; }
      const row = [++seq, race && !race.done ? race.n : 0, e]; row.at = perf(); log.push(row); if (log.length > 8) log.shift(); send({ l: log.slice() }); soon();
    },
    finish(time, botId) {
      if (!race || !(time > 0)) return;
      if (botId) { if (!isHost() || !race.bots.some((b) => b.id === botId)) return; result(botId, time); if (hostId === me) send({ F: packF() }); }
      else { if (!race.mine) return; result(me, time); send({ f: [race.n, Math.round(time * 1000) / 1000] }); }
      soon(); check();
    },
    results, endRace, leave, open,
    _debug: () => ({ hostId, term, offsets: Object.fromEntries([...peers].map(([k, q]) => [k, offset(q)])), mine, bytes: bytes(mine) }),
  };
  return api;
}

/** @returns {Net} */
export function createNet(opts = {}) {
  const qs = new URLSearchParams(opts.search ?? (typeof location === 'undefined' ? '' : location.search)), bc = qs.get('net') === 'bc';
  const sim = { lag: +qs.get('lag') || 0, jit: +qs.get('jit') || 0, loss: +qs.get('loss') || 0, mute: false };
  const clock = makeClock(bc ? +qs.get('skew') || 0 : 0), stH = hub(), rmH = hub();
  let status = 'connecting', rooms = [], current = null, dead = false, timer = 0, started = null, downAt = 0, everUp = false, off = null;
  const seen = new Map();
  const set = (s) => { if (s !== status && !dead) { status = s; stH.fire(s); } };
  const net = { main: null, seq: 0, advertise(rm) { if (net.main) quiet(net.main.presence({ rm })); } };
  function scan() {
    const now = perf(), by = new Map(), here = new Set();
    for (const p of net.main.peers()) {
      if (p.kind !== 'viewer') continue;
      here.add(p.peer); let q = seen.get(p.peer); if (!q) seen.set(p.peer, q = { obj: null, at: now });
      if (q.obj !== p.presence) { q.obj = p.presence; q.at = now; }
      const r = p.presence && p.presence.rm; if (p.sameTab || !isObj(r) || now - q.at > 7000) continue;
      if (typeof r.id !== 'string' || !ID_RE.test(r.id) || (current && current.id === r.id)) continue;
      const e = { id: r.id, name: text(r.name, 24) || 'Slædespil', count: Math.floor(num(r.count, 1, MAX, 1)), max: MAX, racing: !!r.racing, at: q.at }, o = by.get(r.id);
      if (!o || e.at > o.at) by.set(r.id, e);
    }
    for (const k of [...seen.keys()]) if (!here.has(k)) seen.delete(k);
    const list = [...by.values()].map(({ at, ...e }) => e).sort((a, b) => (a.id < b.id ? -1 : 1)).slice(0, 30);
    if (JSON.stringify(list) !== JSON.stringify(rooms)) { rooms = list; rmH.fire(rooms.map((r) => ({ ...r }))); }
  }
  function watch() {
    if (dead || !net.main || status === 'unavailable') return;
    const now = perf();
    if (net.main.connected()) { downAt = 0; everUp = true; set('ready'); } else { if (!downAt) downAt = now; if (now - downAt > (everUp ? 2500 : 12000)) set('offline'); }
    scan();
  }
  function light(room) {
    if (dead || net.main || !room) return;
    net.main = room; status = 'connecting-'; set('connecting');
    off = room.onPeers(() => { if (!dead) watch(); }, () => { net.main = null; clearInterval(timer); rooms = []; rmH.fire([]); set('unavailable'); });
    timer = setInterval(watch, 500); watch();
  }
  async function find() {
    if (bc) return bcRoom(sim);
    if (opts.code) return bcRoom(sim, await relayChannel(opts.code, opts.brokers), 60);
    for (let i = 0; i < 60 && !dead; i++) { const c = window.claude; if (c && typeof c.use === 'function') return c.use('room'); if (i === 3) set('unavailable'); await wait(500); }
    return null;
  }
  const track = async (id, player, create, name) => {
    if (!net.main || status === 'unavailable') throw fail('unavailable');
    if (typeof id !== 'string' || !ID_RE.test(id)) throw fail('gone');
    if (current) current.leave();
    const room = makeRoom(net, id, clock, (r) => { if (current === r) current = null; }); current = room;
    try { await room.open(player, create, name); } catch (e) { room.leave(); throw e.code === 'full' || e.code === 'gone' ? e : fail('failed', e && e.message); }
    if (current !== room) throw fail('failed'); // brugeren nåede at gå igen
    return room;
  };
  return {
    get status() { return status; },
    init() {
      return started ||= new Promise((done) => {
        const un = stH.add((s) => { if (s !== 'connecting') { un(); done(s); } });
        setTimeout(() => { if (status === 'connecting') set(opts.code ? 'offline' : 'unavailable'); done(status); }, 12000);
        find().then((r) => { if (r) light(r); else set('unavailable'); }, () => set('unavailable'));
      });
    },
    onStatus(fn) { const u = stH.add(fn); fn(status); return u; },
    onRooms(fn) { const u = rmH.add(fn); fn(rooms.map((r) => ({ ...r }))); return u; },
    create({ name, player } = {}) { return track('sl-' + Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => (b % 36).toString(36)).join(''), player, true, name); },
    join(id, player) { return track(id, player, false); },
    dispose() { if (current) current.leave(); dead = true; clearInterval(timer); if (off) off(); if (net.main && net.main.close) net.main.close(); stH.clear(); rmH.clear(); },
    _sim: sim,
  };
}

/* Testtransport over BroadcastChannel med samme regler som artefaktens `room`: frosne øjebliksbilleder,
   samling til ~30 Hz, 4 KiB, højst én besked pr. billede, seneste tilstand vinder. */
export function bcRoom(sim = {}, ch = new BroadcastChannel('slaederaes'), gapMs = 33) {
  const myId = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
  const deep = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(deep); Object.freeze(o); } return o; };
  const arms = new Map(), stats = { sent: 0, maxBytes: 0 }; let up = false;
  const post = (m) => { if (sim.mute || sim.down || Math.random() < (sim.loss || 0)) return; const s = JSON.stringify(m), d = (sim.lag || 0) + Math.random() * (sim.jit || 0); if (d) setTimeout(() => ch.postMessage(s), d); else ch.postMessage(s); };
  function arm(name) {
    let mine = {}, seq = 0, last = -1e9, tm = 0, closed = false, snap = Object.freeze([]), dirty = false; const others = new Map(), subs = new Set();
    const mk = (peer, pres, sameTab) => Object.freeze({ peer, by: null, isMe: sameTab, sameTab, kind: 'viewer', guest: false, presence: deep(JSON.parse(JSON.stringify(pres))), updatedAt: Date.now() });
    let meP = mk(myId, {}, true);
    const mark = () => { snap = Object.freeze([meP, ...[...others.values()].map((o) => o.p)]); if (!dirty) { dirty = true; const run = () => { if (!dirty) return; dirty = false; if (!closed) for (const s of [...subs]) deliver(s); }; if (document.hidden) setTimeout(run, 50); else requestAnimationFrame(run); } };
    const deliver = (s) => { const now = new Map(snap.map((p) => [p.peer, p])), joined = [], updated = [], gone = [];
      for (const [k, p] of now) { const o = s.had.get(k); if (!o) joined.push(p); else if (o !== p) updated.push(p); } for (const [k, p] of s.had) if (!now.has(k)) gone.push(p);
      s.had = now; if (joined.length || updated.length || gone.length) s.fn(Object.freeze({ peers: snap, joined, updated, left: gone })); };
    const out = () => { tm = 0; if (closed) return; last = perf(); stats.sent++; post({ r: name, k: 'p', from: myId, q: ++seq, d: mine }); };
    const push = () => { if (!tm) tm = setTimeout(out, Math.max(0, gapMs - (perf() - last))); };
    const beat = setInterval(() => { if (perf() - last > 900) push(); for (const [k, o] of others) if (perf() - o.at > 45000) { others.delete(k); mark(); } }, 1000);
    const a = { name,
      hear(m) { if (closed) return; const o = others.get(m.from);
        if (m.k === 'bye') { if (others.delete(m.from)) mark(); return; }
        if (m.k === 'hi') return push();
        if (o) o.at = perf(); if (o && m.q <= o.q) return; const js = JSON.stringify(m.d);
        if (o && o.js === js) { o.q = m.q; return; } others.set(m.from, { q: m.q, js, at: perf(), p: mk(m.from, m.d, false) }); mark(); },
      async presence(patch) { if (closed) throw fail('invalid_argument'); const n = { ...mine }; for (const k in patch) if (patch[k] === null) delete n[k]; else n[k] = patch[k];
        const b = bytes(n); if (b > 4096) { console.error('presence for stor', b); throw fail('invalid_argument', 'over 4 KiB'); } stats.maxBytes = Math.max(stats.maxBytes, b); mine = JSON.parse(JSON.stringify(n)); meP = mk(myId, mine, true); mark(); push(); },
      peers: () => snap, onPeers(fn) { const s = { fn, had: new Map() }; subs.add(s); queueMicrotask(() => { if (subs.has(s)) deliver(s); }); return () => subs.delete(s); },
      connected: () => (ch.up ? ch.up() : up) && !sim.down && !closed, onConnection(fn) { queueMicrotask(() => fn(up)); return () => {}; },
      async leave() { if (closed) return; closed = true; clearInterval(beat); clearTimeout(tm); arms.delete(name); post({ r: name, k: 'bye', from: myId }); } };
    arms.set(name, a); mark(); post({ r: name, k: 'hi', from: myId }); push(); return a;
  }
  ch.onmessage = (e) => { if (sim.down) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (!isObj(m) || m.from === myId || typeof m.from !== 'string') return; const a = arms.get(m.r); if (a && (m.k === 'hi' || m.k === 'bye' || (isObj(m.d) && Number.isFinite(m.q)))) a.hear(m); };
  ch.onup = () => { for (const [n, a] of arms) { post({ r: n, k: 'hi', from: myId }); a.presence({}); } };
  setTimeout(() => { up = true; }, 200);
  addEventListener('pagehide', () => { for (const n of arms.keys()) post({ r: n, k: 'bye', from: myId }); });
  const lobby = arm('');
  return Object.freeze({ ...lobby, stats, async join(n) { if (!ID_RE.test(n)) throw fail('invalid_argument'); await wait(60 + (sim.lag || 0)); return arms.get(n) || Object.freeze(arm(n)); }, close() { for (const a of [...arms.values()]) a.leave(); setTimeout(() => ch.close(), 1000); } });
}
