// Slæderæs: samler alle dele. Tilstande: menu -> løb -> resultater.
import * as THREE from 'three';
import { Track } from './track.js';
import { Sim, DT, STUN } from './sim.js';
import { CHARACTERS, SLEDS, PLAYER_COLORS, ITEMS, clamp, smooth, damp, lerp } from './defs.js';
import { COURSES, pokalen, ovebakke, OVE } from './courses.js';
import { aar } from './aarstid.js';
import { makeParaply } from './paraply.js';
import { SNEMAND } from './snemand.js';
import { createTraef } from './traef.js';
import { makeKlip } from './klip.js';
import { makeLesson, makeGhost, ghostKey, loadGhost, saveGhost, snemandLevel, addCookies, cookieTotal } from './familie.js';
import { makeSamvaer } from './samvaer.js';
import { createEntities, createItemViews } from './entities.js';
import { createWorld, createMenuStage } from './world.js';
import { createRacerView } from './racers.js';
import { createFx } from './fx.js';
import { audio } from './audio.js';
import { createUI } from './ui.js';
import { createInput } from './input.js';
import { createNet } from './net.js';
import { newCode, okCode } from './relay.js';
import { showShort, findShort } from './kode.js';

const Q = new URLSearchParams(location.search);
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
let pr = Math.min(window.devicePixelRatio || 1, 2);
const quality = Q.get('q') || ((navigator.deviceMemory || 8) < 4 ? 'low' : 'high');
const isMulti = () => G.views.length > 2;
const BOTNAMES = ['Tante Vante', 'Onkel Uld', 'Fru Frost', 'Lille Lakrids', 'Kaptajn Kagle', 'Bedste Boost', 'Snusfornuft'];
import { POINTS, tael, vis, pak, udpak } from './stilling.js';

const G = { mode: 'menu', kind: 'solo', players: [], setupN: 1, face: false, course: null, cup: null, race: null, stage: null, views: [], paused: false,
  net: null, rooms: [], screen: '', lobbySet: null, room: null, tutorial: true, opts: { bots: 3, level: 0 } };
try { G.tutorial = !(+localStorage.getItem('slaederaes.runs') >= 2); } catch {}

const mem = {}, store = (k, v) => { if (v !== undefined) mem[k] = String(v); try { if (v === undefined) return mem[k] ?? localStorage.getItem('slaederaes.' + k); localStorage.setItem('slaederaes.' + k, String(v)); } catch {} return mem[k] ?? null; };

const input = createInput(document.getElementById('ui'));
const ui = createUI(document.getElementById('ui'), {
  onTitle() { glemGaest(); toTitle(); }, onMenu() { glemGaest(); if (G.race?.lesson) store('ovet', 1); toTitle(); }, // stopper man øvebakken, bliver man ikke sendt tilbage på den
  onQuick() { fuld(); G.kind = 'solo'; G.face = false; G.players = ui.savedPlayers(1); if (!store('ovet')) return practice(); start(); },
  onFigure() { G.kind = 'solo'; G.figur = true; setup(1); }, onPersonDone() { G.kind = 'solo'; G.players = ui.savedPlayers(1); start(); }, onStart() { start(); },
  onPractice() { practice(); }, onPracticeSkip() { practiceDone(true); }, onPracticeDone() { practiceDone(); },
  onLocal(n, face) { G.kind = 'local'; G.face = !!face; setup(n); },
  onOnline() { G.vaert = true; G.kind = 'online'; G.face = false; G.players = ui.savedPlayers(1); online(); }, // figuren skiftes med blyanten på holdet
  onInviter() { G.vaert = true; lobbyScreen(); }, // kom via et link, men vil selv invitere
  onKoerMed() { fuld(); G.choosing = false; if (G.room) { G.room.setPlayer(netPlayer()); lobbyScreen(); } else online(); },
  onSound(n) { audio.sfx(n); },
  onSetupDone(ps) {
    G.players = ps.map((p, i) => ({ ...p, color: p.color || PLAYER_COLORS[i] }));
    G.choosing = false; if (G.room) { G.room.setPlayer(netPlayer()); lobbyScreen(); } else if (G.kind === 'online') online(); else if (G.figur) { G.figur = false; toTitle(); } else start(); // alle har valgt figur, så går det løs
  },
  async onCreateRoom() { try { joined(await G.net.create({ name: G.players[0].name, player: netPlayer() })); } catch (e) { console.warn('net', e); online(); } },
  async onJoinRoom(id) { try { joined(await G.net.join(id, netPlayer())); } catch (e) { console.warn('net', e); online(); } },
  onLobbyStart() { fuld(); startOnline(G.lobbySet.cup ? 0 : -1); },
  onLobbyCourse(id) { G.lobbySet = { ...G.lobbySet, course: id === 'cup' ? pokalen(ui.aarstid())[0].id : id, cup: id === 'cup' }; G.room?.setLobby(G.lobbySet); lobbyScreen(); },
  onLobbyEdit() { G.screen = 'setup'; G.choosing = true; G.room?.setPlayer({ ready: false }); setup(1); },
  onLeave() { glemGaest(); leaveRoom(); if (!WEB && G.kind === 'online' && G.players.length && G.mode === 'menu') online(); else toTitle(); },
  onAar() { G.cup = null; nyStage(); if (G.mode === 'menu') audio.music(menuSang()); },
  onOpts(o) { G.opts = { bots: clamp(o.bots | 0, 0, 7), level: clamp(o.level | 0, 0, 2) }; if (G.room?.isHost) { G.lobbySet = { ...G.lobbySet, ...G.opts }; G.room.setLobby(G.lobbySet); lobbyScreen(); } },
  onNext: next, onAgain: again, onNulstil: nulstil,
  onKlip() { const R = G.race; if (R?.klip?.on && performance.now() - R.klipT > 450) klipSlut(R); }, onSeIgen() { const R = G.race; if (R?.klip?.start()) { R.klipT = performance.now(); ui.show('klip', { tekst: R.klip.tekst }); } }, onFoto: () => G.race?.foto2 || null,
  onShort: () => showShort(G.code, brokers()), // kort kode til den der sidder ved siden af
  async onCode(c) { const f = await findShort(c, brokers()); if (!f) return false; if (f === G.code) return true; try { sessionStorage.setItem('slaederaes.direkte', '1'); } catch {} leaveRoom(); try { sessionStorage.setItem('slaederaes.gaest', f); location.reload(); } catch { location.hash = f; } return true; }, // siden henter selv det nye hold
  onPause(b) { if (G.kind === 'online') return; G.paused = b; if (G.race && !b) G.race.startAt = performance.now() - G.race.t * 1000; audio.slide(0, 0, false); },
  onMute(b) { audio.unlock(); audio.setMuted(b); },
  onPreview(p) { if (p) preview(p); },
});
addEventListener('pointerdown', () => { audio.unlock(); if (G.race?.over > 2.2 && !G.race.results && !G.race.locals.some((r) => G.race.sim.baalMaal(r))) G.race.over = 99; // tryk for at gå videre fra bålet
  if (G.mode === 'menu') audio.music(menuSang()); }, { capture: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'race' && !G.room && !G.paused && !G.race?.locals.every((r) => r.finished)) ui.pauseNow?.(); });
addEventListener('keydown', () => audio.unlock(), { capture: true });

// ---------------------------------------------------------------- menu
const menuCam = new THREE.PerspectiveCamera(45, 1, 0.1, 900);
const menuSang = () => (aar.vinter ? 'menu' : 'menu-' + aar.nu);
/** Forhaven og slæderne følger den valgte årstid */
function nyStage(a = ui.aarstid()) { aar.saet(a); if (G.stage && G.stage.aar !== aar.nu) killStage(); if (G.mode === 'menu' && !G.race) ensureStage(); }
function ensureStage() {
  if (G.stage) return; const scene = new THREE.Scene(); const names = homeNames(), st = createMenuStage(scene, renderer, { names });
  const fx = createFx(scene, quality); fx.setTheme?.(aar.vinter ? 'by' : 'menu-' + aar.nu);
  st.snowman?.set(snemandLevel(cookieTotal(store)), false);
  G.stage = { aar: aar.nu, scene, st, fx, views: [], look: new THREE.Vector3(), at: new THREE.Vector3(), face: new THREE.Vector3(0, 1.15, 1.6), key: familyKey() };
  const me = ui.savedPlayers(1)[0], n = Math.min(5, st.slots.length), cast = [me, ...selskab([me], n - 1)]; // familien venter i forhaven, dyrene fylder op
  cast.slice(0, n).forEach((c, i) => stageRacer(i, { char: c.char, sled: c.sled, color: PLAYER_COLORS[i] }));
}
function stageRacer(i, p) {
  const S = G.stage, old = S.views[i]; if (old) { S.st.slots[i].remove(old.v.group); old.v.dispose(); }
  const v = createRacerView({ char: p.char, sled: p.sled, color: p.color || PLAYER_COLORS[i], name: '', quality, label: false });
  S.st.slots[i].add(v.group); S.views[i] = { v, key: p.char + p.sled, hop: 0.5, r: idleState() };
}
const familyKey = () => JSON.stringify(ui.family().map((m) => [m.name, m.char, m.sled]));
const homeNames = (extra = []) => [...new Set([...ui.family().map((m) => m.name), ...extra])].filter(Boolean).slice(0, 6);
/** Hvem kører med ud over spillerne: først resten af familien, så dyrene */
function selskab(list, n) {
  const out = [], used = new Set(list.map((p) => p.char)), ids = new Set(list.map((p) => p.fid)), names = new Set(list.filter((p) => !p.fid).map((p) => p.name));
  for (const m of ui.family()) if (out.length < n && !ids.has(m.id) && !names.has(m.name)) { out.push({ name: m.name, char: m.char, sled: m.sled }); used.add(m.char); }
  let k = 0; for (const c of CHARACTERS) if (out.length < n && !used.has(c.id)) out.push({ name: BOTNAMES[k], char: c.id, sled: SLEDS[(k++ * 5 + 2) % SLEDS.length].id });
  return out;
}
const idleState = () => ({ speed: 0, steer: 0, y: 0, vy: 0, air: 0, grounded: true, duck: false, trick: 0, stun: 0, frozen: false, boost: false, shield: false, star: false, goose: false, happy: 0, idle: true });
let pvT = 0;
function preview(p) { if (!G.stage) return; clearTimeout(pvT); pvT = setTimeout(() => { const o = G.stage?.views[0]; if (o && o.key === p.char + p.sled && o.color === p.color) return; if (!G.stage) return; stageRacer(0, p); G.stage.views[0].color = p.color; }, 40); }
function killStage() {
  const S = G.stage; if (!S) return; for (const o of S.views) if (o) o.v.dispose(); S.fx.dispose(); S.st.dispose(); G.stage = null;
}
const glemGaest = () => { try { sessionStorage.removeItem('slaederaes.gaest'); } catch {} }; // gået hjem med vilje: næste genindlæsning åbner forsiden
/** Android: væk med adresselinjen, når løbet går i gang. På iPhone og iPad kræver det hjemmeskærmen */
function fuld() { if (/Android/.test(navigator.userAgent) && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); }
function toTitle() { G.figur = false; leaveRoom(); endRace(); G.cup = null; G.paused = false; G.mode = 'menu'; aar.saet(ui.aarstid()); if (G.stage && (G.stage.key !== familyKey() || G.stage.aar !== aar.nu)) killStage(); ensureStage(); input.setViews([]); audio.music(menuSang()); audio.slide(0, 0, false); ui.show('title', { muted: audio.muted, courses: COURSES, kendt: !!store('ovet'), kode: WEB }); setTimeout(() => nyUdgave(), 300); }
function setup(n) { G.setupN = n; const old = G.players;
  const ps = []; for (let i = 0; i < n; i++) ps.push(old[i] || { name: '', char: CHARACTERS[i].id, sled: SLEDS[i].id, helper: false, color: PLAYER_COLORS[i] });
  ui.show('setup', { players: ps, index: 0, max: n }); }

// ---------------------------------------------------------------- løb
const loading = document.createElement('div'); loading.id = 'load'; loading.setAttribute('role', 'status');
loading.innerHTML = '<div>Sneen bliver gjort klar</div>'; loading.style.cssText = 'position:fixed;inset:0;display:none;place-items:center;background:#16305c;color:#fff;font:700 26px/1.2 ui-rounded,"Arial Rounded MT Bold",system-ui,sans-serif;z-index:50;text-align:center';
document.body.append(loading);

const SKILL = (i) => [0.45, 0.8, 0.15, 0.95, 0.3, 0.65, 0.05][i]; // de første modstandere er blandede
function startLocal(courseId) {
  G.course = COURSES.find((c) => c.id === courseId) || COURSES[0];
  const seed = (Math.random() * 1e9) | 0;
  const list = G.players.map((p, i) => ({ id: 'p' + i, kind: 'local', ...p, view: i }));
  const cols = PLAYER_COLORS.filter((c) => !list.some((p) => p.color === c));
  selskab(list, Math.min(8 - list.length, G.opts.bots)).forEach((p, i) => list.push({ id: 'b' + i, kind: 'bot', ...p, color: cols[i % cols.length], skill: SKILL(i), seed: i * 77 + seed % 9999 }));
  beginRace(list, seed, null, G.opts.level);
}
/** Øvebakken: første tur, alene, uden menuer. Se familie.js for trinene. */
function practice() {
  G.kind = 'solo'; G.face = false; G.cup = null; G.course = ovebakke; const p = G.players[0] || { name: '', char: CHARACTERS[0].id, sled: SLEDS[0].id, color: PLAYER_COLORS[0] };
  if (!G.players.length) G.players = [p]; beginRace([{ ...p, id: 'p0', kind: 'local', helper: false, view: 0 }], 1, null, 0);
}
/** Kør med det, der er valgt på fliserne */
function start() { const id = ui.savedCourse(), L = pokalen(ui.aarstid()); G.cup = id === 'cup' ? { i: 0, L, pts: new Map() } : null; startLocal(id === 'cup' ? L[0].id : id); }
function practiceDone(videre) { store('ovet', 1); endRace(); G.mode = 'menu'; G.kind = 'solo'; aar.saet(ui.aarstid()); ensureStage(); input.setViews([]); audio.music(menuSang()); audio.slide(0, 0, false); if (videre || ui.family().length) { G.players = ui.savedPlayers(1); start(); } else ui.show('person', { first: true }); }
function beginRace(list, seed, startAt, level) {
  aar.saet(G.course.aar || 'vinter'); loading.firstChild.textContent = aar.N.klar; loading.style.display = 'grid'; ui.show('none');
  setTimeout(() => {
    try { buildRace(list, seed, startAt, level); } catch (e) { console.error(e); loading.style.display = 'none'; toTitle(); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => { loading.style.display = 'none'; }));
  }, 40);
}
const STOR = 1.28; // slæderne tegnes lidt større, fordi kameraet er langt ude
function buildRace(list, seed, startAt, level = 0) {
  killStage(); endRace(); aar.saet(G.course.aar || 'vinter');
  const course = G.course.til(list.length), track = new Track(course), ents = course.entities(seed, level), scene = new THREE.Scene();
  const q = list.filter((p) => p.kind === 'local').length > 2 ? 'low' : quality;
  const world = createWorld(scene, renderer, track, course, q, { names: homeNames(list.filter((p) => p.kind !== 'bot').map((p) => p.name)) }), ev = createEntities(scene, track, ents, course.theme, q), iv = createItemViews(scene, track), fx = createFx(scene, q);
  fx.setTheme?.(course.theme);
  const R = { ents, track, scene, world, ev, iv, fx, sim: null, t: -4.2, startAt: startAt ?? performance.now() + 4700, cams: [], focus: [], cd: 9, over: 0, results: false, seed, views: new Map(), sent: 0, intense: false };
  const sim = R.sim = new Sim(track, ents, seed, onSim, level); G.race = R;
  // startopstilling: menneskerne spredt midt i to rækker
  const n = list.length, order = list.slice().sort((a, b) => (a.kind === 'bot') - (b.kind === 'bot') || (a.id < b.id ? -1 : 1));
  const lanes = [0, 1, -1, 2, -2, 3, -3, 4].slice(0, n);
  order.forEach((p, i) => {
    const w = track.halfWidth(8) - 1.4, x = n > 1 ? clamp(lanes[i] * 2.1 - (n % 2 ? 0 : 0.85), -w, w) : 0;
    const r = sim.add({ ...p, x, s: 7 - (Math.abs(lanes[i]) % 2) * 1.6 }); if (Q.has('auto')) r.auto = true;
    r.hints = !course.ovelse && r.kind === 'local' && (r.helper || G.tutorial);
    const v = createRacerView({ char: p.char, sled: p.sled, color: p.color, name: p.name || '', quality: q, label: p.kind !== 'local' || G.players.length > 1 });
    v.group.scale.setScalar(STOR); scene.add(v.group); const skaerm = course.svaev ? makeParaply(p.color) : null; if (skaerm) v.group.add(skaerm.group); R.views.set(r.id, { v, skaerm, st: idleState(), pos: new THREE.Vector3(), dir: new THREE.Vector3(), rs: 0, rx: 0 });
  });
  R.locals = sim.racers.filter((r) => r.kind === 'local').sort((a, b) => a.view - b.view);
  R.level = level; R.world.snowman?.set(snemandLevel(cookieTotal(store)), false);
  if (course.ovelse) R.lesson = makeLesson(OVE, track, ui);
  else if (!G.room && list.length === 1) { // helt alene: kør mod sit eget bedste løb
    R.rec = []; const g = loadGhost(store, ghostKey(course.id, level)); if (g) R.ghost = makeGhost(scene, track, g, createRacerView, idleState, q);
  }
  R.sam = makeSamvaer(sim.racers, R.views, R.locals, ui, track.finish, G.sidst); R.tempo = 1; R.seatN = 0; R.bag = R.locals.map(() => ({}));
  for (const r of sim.racers) { r.ds = r.s; r.dx = r.x; r.dy = r.y; }
  R.tm = createTraef(scene, R.locals.length); layout();
  if (!course.ovelse) { const K = R.klip = makeKlip(R, { sidst: G.klipSidst ||= {}, audio, renderer, tegnIgen: skarp }); K.klar = (b) => { R.foto2 = b; R.fotoUrl = URL.createObjectURL(b); if (G.race === R && R.results) showResults(R); }; }
  for (const r of R.locals) { const c = new THREE.PerspectiveCamera(74, 1, 0.3, 900); c.userData = { s: r.s, x: r.x, y: r.y, sh: 0, fov: 74, orbit: 0 }; R.cams.push(c); R.focus.push(new THREE.Vector3()); }
  R.focusS = R.locals.map(() => 0); R.camPos = R.cams.map((c) => c.position); R.inputs = new Map(R.locals.map((r) => [r.id, { steer: 0, jump: false, duck: false, item: false }]));
  R.hud = R.locals.map((l) => ({ len: track.length, char: l.char, others: sim.racers.map((r) => ({ p: 0, color: r.color, char: r.char, me: r === l })).concat(R.ghost ? [{ p: 0, color: '#ffffff', char: l.char, ghost: true }] : []) }));
  R.own = (r) => r.kind === 'local' || (r.kind === 'bot' && (!G.room || G.room.isHost));
  resize(); G.mode = 'race'; vaagen(); ui.show('race'); ui.hudInit(G.views.map((v, i) => ({ ...v, index: i, color: R.locals[i].color, name: R.locals[i].name })), course.ovelse ? 'ove' : G.kind);
  input.setViews(G.views); input.clear(); audio.music(null);
  for (let i = 0; i < R.cams.length; i++) camera(R, i, 1);
  renderer.compile(scene, R.cams[0]); if (startAt == null) R.startAt = performance.now() + (course.ovelse ? 1300 : 4200);
}
function endRace() {
  const R = G.race; if (!R) return; G.race = null; if (R.fotoUrl) URL.revokeObjectURL(R.fotoUrl); if (R.klip) R.klip.klar = null; if (R.lesson) ui.lesson?.(0, null); R.ghost?.dispose(); for (const o of R.views.values()) { o.skaerm?.dispose(); o.v.dispose(); }
  R.iv.dispose(); R.tm.dispose(); R.ev.dispose(); R.fx.dispose(); R.world.dispose(); audio.intensity(0);
}
function layout() {
  const n = G.race ? G.race.locals.length : 1, port = innerHeight > innerWidth; G.views = [];
  const v = (x, y, w, h, rotated = false) => G.views.push({ index: G.views.length, rect: { x, y, w, h }, rotated });
  if (n === 1) v(0, 0, 1, 1); else if (n === 2) { if (G.face) { v(0, .5, 1, .5); v(0, 0, 1, .5, true); } else if (port) { v(0, 0, 1, .5); v(0, .5, 1, .5); } else { v(0, 0, .5, 1); v(.5, 0, .5, 1); } }
  else if (n === 3 && G.face) { v(0, .5, .5, .5); v(.5, .5, .5, .5); v(0, 0, 1, .5, true); }
  else if (n === 4 && G.face) { v(0, .5, .5, .5); v(.5, .5, .5, .5); v(0, 0, .5, .5, true); v(.5, 0, .5, .5, true); }
  else if (n === 3) for (let i = 0; i < 3; i++) port ? v(0, i / 3, 1, 1 / 3) : v(i / 3, 0, 1 / 3, 1);
  else for (let i = 0; i < 4; i++) v((i % 2) * .5, (i >> 1) * .5, .5, .5);
}

// lyde og effekter ud fra spillets hændelser
const tmp = new THREE.Vector3();
function onSim(kind, r, d) {
  const R = G.race; if (!R) return; const loc = r.kind === 'local', v = R.views.get(r.id); if (!v) return;
  if (R.klip) { const K = R.klip; if (kind === 'skub') K.sket('skub', r, d.o); else if (kind === 'crash') K.sket('crash', r, r, d?.e?.type); else if (kind === 'ramt') K.sket(d.hv, R.sim.racers.find((q) => q.id === d.by), r); else if (kind === 'trick') K.sket('trick', r, r); else if (kind === 'maal') K.maal(r); }
  const near = !R.klip?.on && (loc || R.locals.some((l) => Math.abs(l.s - r.s) < 28)), vol = loc ? 1 : 0.35, p = R.track.toWorld(r.s, r.x, r.y + 0.6, tmp);
  const S = (n) => near && audio.sfx(n, { vol, pan: 0 }), B = (k, c) => near && R.fx.burst(k, p, c);
  switch (kind) {
    case 'hop': S('hop'); B('hop'); if (loc) navigator.vibrate?.(18); break;
    case 'husind': S('hus'); B('sne'); break;
    case 'husud': S('hop'); B('sne'); if (loc) B('stjerner'); break;
    case 'skub': { const o = R.views.get(d.o.id), q = d.o; if (!o) break; v.skub = -d.d * 0.6; o.skub = d.d * 2; if (near || q.kind === 'local') { audio.sfx('skub', { vol: loc || q.kind === 'local' ? 1 : 0.35 }); R.tm.vis('skub', o.v.group); R.fx.burst('stoed', R.track.toWorld((r.s + q.s) / 2 + 1, (r.x + q.x) / 2, q.y + 0.5, tmp)); } if (loc) { shake(r, 0.15); ui.message(r.view, 'Du skubbede ' + q.name + '!', 'godt', { char: q.char }); } if (q.kind === 'local') { shake(q, 0.35); if (!loc) ui.message(q.view, r.name + ' skubbede dig!', 'av', { char: r.char }); }
      if (G.room && d.fjern && R.own(r)) G.room.event({ k: 'skub', by: r.id, to: q.id, d: d.d }); break; }
    case 'stoed': { const o = R.views.get(d.o.id), me = [r, d.o].find((q) => q.kind === 'local'); if (!o || !me) break; v.skub = -d.d; o.skub = d.d; audio.sfx('stoed'); R.fx.burst('stoed', R.track.toWorld((r.s + d.o.s) / 2 + 2, (r.x + d.o.x) / 2, Math.max(r.y, d.o.y) + 0.4, tmp)); for (const q of [r, d.o]) if (q.kind === 'local') shake(q, 0.14); break; }
    case 'land': S('land'); if (d.hard) { B('land'); if (loc) shake(r, 0.22); } break;
    case 'duk': S('duk'); B('duk'); if (loc) navigator.vibrate?.(12); break;
    case 'trick': S('trick'); B('stjerner'); if (loc) ui.message(r.view, 'Trick!', 'godt'); break;
    case 'boost': S('boost'); B('boost'); break;
    case 'fart': S('boost'); B('boost'); break;
    case 'rampe': S('rampe'); B('sne'); break;
    case 'loop': if (loc) { audio.sfx('boost', { vol: 0.7 }); if ((R.loopN = (R.loopN || 0) + 1) < 3) ui.message(r.view, 'Hele vejen rundt!', 'godt'); } break;
    case 'loopud': if (loc) B('konfetti'); break;
    case 'kloeft': S('trampolin'); B('sne'); if (loc) ui.message(r.view, 'Over kløften!', 'godt'); break;
    case 'bakketop': S('trampolin'); B('hop'); if (loc) navigator.vibrate?.(18); break;
    case 'bump': S('trampolin'); B('hop'); if (loc) navigator.vibrate?.(18); break;
    case 'blade': S('hus'); B('blade'); R.ev.hit(d.e.id, 'smash'); break;
    case 'medvind': if (loc) { audio.sfx('boost', { vol: 0.55 }); if (((R.sagt ||= {})[d.slags] = (R.sagt[d.slags] || 0) + 1) < 3) ui.message(r.view, ['', 'Med strømmen!', 'Højt i svinget!', 'Du surfer!'][d.slags], 'godt'); } break;
    case 'trampolin': S('trampolin'); B('stjerner'); break;
    case 'kage': if (loc) { S('kage'); B('kage'); R.ev.hit(d.e.id, 'kage'); } break;
    case 'gave': if (loc) { S('gave'); B('gave'); R.ev.hit(d.e.id, 'gave'); } break;
    case 'smash': S('smash'); B('sne'); R.ev.hit(d.e.id, 'smash'); break;
    case 'crash': S('crash'); B('crash'); if (loc) { shake(r, 0.75); audio.dyk(); } break;
    case 'tabt': if (near) for (let i = 0; i < d.n; i++) R.fx.burst('tabt', p); break;
    case 'op': if (loc) S('hop'); B('sne'); break;
    case 'fryse': S('fryse'); B('fryse'); if (loc) { shake(r, 0.45); ui.kold(r.view, 'is'); } break;
    case 'glid': S('is'); if (loc && r.stunT > 0) shake(r, 0.3); break;
    case 'skjold': S('skjold'); B('stjerner', '#2fbf5b'); if (loc) ui.message(r.view, aar.N.troje, 'godt', { k: 'troje' }); break;
    case 'skjoldvaek': S('skjold'); B('fryse'); break;
    case 'nitro': S('nitro'); B('nitro'); if (loc) { shake(r, 0.35); ui.message(r.view, 'NITRO!', 'nitro'); } break;
    case 'nitroklar': if (loc && !R.lesson) audio.sfx('nitroklar'); break;
    case 'kakao': S('kakao'); B('boost'); if (loc) ui.message(r.view, aar.N.kakao, 'godt', { k: 'kakao' }); break;
    case 'nordlys': S('nordlys'); B('stjerner'); if (loc) ui.message(r.view, aar.N.nordlys, 'godt', { k: 'nordlys' }); break;
    case 'gaasland': S('gaas'); B('fjerbold'); if (loc) shake(r, 0.3); break;
    case 'greb': S('greb'); v.kast = 0.6; B('stjerner'); if (loc) ui.message(r.view, 'Grebet!', 'godt', { k: 'snebold' }); break;
    case 'drys': S('fryse'); if (loc) shake(r, 0.25); break;
    case 'groed': S('klask'); if (loc) shake(r, 0.35); break;
    case 'klistret': S('klask'); B('klask'); break;
    case 'byt': audio.sfx('byt', { vol: near ? 1 : 0 }); B('stjerner'); break;
    case 'puf': B('stjerner'); break;
    case 'traf': if (near || R.locals.some((l) => l.id === d.by)) R.fx.burst(KLAT[d.it] || 'splat', R.track.toWorld(d.s, d.x, d.it === 'is' ? r.y + 0.3 : d.y + 0.7, tmp)); break;
    case 'undveg': if (loc) { audio.sfx('trick'); ui.message(r.view, 'Flot dukket!', 'godt', { k: 'snebold' }); } break;
    case 'ramt': ramt(R, r, d); break;
    case 'brug': S(d.k); brugt(R, r, d); break;
    case 'overhal': break; // lyden følger det viste tal, se raceFrame
    case 'maal':
      for (const [d, x] of [[9, -2.2], [13, 2.2]]) if (near) R.fx.burst('konfetti', R.track.toWorld(r.s + d, r.x + x, 0.4, tmp)); // foran slæden, så man selv kører gennem den
      if (loc) { audio.sfx('maal'); ui.message(r.view, r.place + '. plads!', 'maal'); if (G.room) G.room.finish(r.time); } break;
  }
  if (G.room && R.own(r)) { if (kind === 'brug') G.room.event(d); else if (kind === 'ramt') G.room.event({ ...d, k: 'ramt', to: r.id }); }
}
/** En gave bliver brugt mod andre: armen svinger, og er det mig gåsen skal til, bliver jeg advaret */
function brugt(R, r, d) {
  const o = R.views.get(r.id); if (d.k !== 'is') o.kast = 1; else R.fx.burst('sne', R.track.toWorld(r.s - 2.5, r.x, r.y + 0.3, tmp));
  if (d.k === 'gaas') { const m = R.locals.find((l) => l.id === d.to); if (m) { audio.sfx('gaas', { vol: 0.6 }); ui.message(m.view, aar.N.gaver.gaas + ' er på vej!', 'av', { char: r.char, k: 'gaas' }); } }
}
const KLAT = { gaas: 'fjerbold', groed: 'klask', bytte: 'stjerner' };
/** Nogen blev ramt: et lille mærke over den ramte, slæden slår et vrid, ansigtet ryster på banelinjen, og begge får at vide, hvem og hvad. Virker ens på hver sin telefon */
const RAMTE = { drys: ['Du ramte ', ' drillede dig fra bålet!'], groed: ['Du klistrede ', ''], byttet: ['Du byttede med ', ' byttede med dig!'], kuglet: ['Kuglen væltede ', ' rullede kuglen!'], fryse: ['Du ramte ', ' ramte dig!'], get glid() { return aar.N.is; }, get gaasland() { const g = aar.N.gaver.gaas; return [g + ' fandt ', ' sendte ' + g.toLowerCase() + '!']; }, bump: ['Du væltede ', ' væltede dig!'] };
function ramt(R, r, d) {
  const o = R.views.get(r.id), by = R.sim.racers.find((q) => q.id === d.by), kaster = by?.kind === 'local' && by !== r ? by : null, offer = r.kind === 'local'; if (!o) return;
  const set = offer || kaster || R.locals.some((l) => Math.abs(l.s - r.s) < 45); if (set) { R.tm.vis(d.hv, o.v.group); o.skub = d.x > r.x ? -1.6 : 1.6; if (d.it !== 'nordlys') R.fx.burst(KLAT[d.it] || 'splat', R.track.toWorld(d.s, d.x, d.it === 'is' ? r.y + 0.3 : d.y + 0.7, tmp)); }
  if (RAMTE[d.hv]) for (const l of R.locals) ui.ramt(l.view, R.sim.racers.indexOf(r));
  const T = RAMTE[d.hv], ikon = d.it === 'nordlys' ? 'nordlys' : d.it;
  if (kaster) { audio.sfx('traf'); if (T) R.sam.ramte(by.id, r.id); if (T && r.s < kaster.s) ui.bagRamt(kaster.view); ui.message(kaster.view, T ? T[0] + r.name + '!' : d.hv === 'skjoldvaek' ? r.name + aar.N.havde : d.hv === 'grebet' ? r.name + ' greb den!' : r.name + ' slap fri!', T ? 'godt' : 'info', { char: r.char, k: ikon }); }
  if (offer) { if (!kaster) audio.sfx('traf'); if (d.hv === 'glid') ui.kold(r.view, 'is'); if (d.hv === 'groed') ui.message(r.view, aar.N.groed, 'av', { char: by?.char, k: 'groed' }); else if (T) ui.message(r.view, by === r ? aar.N.eget : by ? by.name + T[1] : 'Du blev ramt!', 'av', { char: by && by !== r ? by.char : '', k: ikon }); else if (d.hv === 'skjoldvaek') ui.message(r.view, aar.N.reddet, 'godt', { k: 'troje' }); }
}
// hold skærmen tændt, mens man venter på hinanden eller kører
let laas = null; async function vaagen() { try { if (!document.hidden && !laas && (G.race || G.room)) { laas = await navigator.wakeLock?.request('screen'); laas?.addEventListener('release', () => { laas = null; }); } } catch {} }
document.addEventListener('visibilitychange', () => vaagen());
const shake = (r, a) => { const c = G.race.cams[r.view]; if (c) c.userData.sh = a; };

// ---------------------------------------------------------------- hver frame
const TOUCH = matchMedia('(pointer: coarse)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOFT = new Set(['tunnel', 'bageri', 'iscave', 'snekugle', 'togbro', 'lade', 'roer', 'sandslot', 'graeskar']);
/** Hvor meget skal kameraet ned for at gå under lofter, broer og skiltene ved start og mål? s: kameraets plads på banen */
const loft = (R, s) => (s > R.track.finish - 30 || (s > -4 && s < 26) ? 3 : R.track.course.landmarks.some((l) => LOFT.has(l.type) && s > (l.s0 ?? l.s) - 16 && s < (l.s1 ?? l.s) + 7) ? 1.7 : 0);
/** Hvor meget er man i et loop? 0 ude på vejen, 1 inde i ringen. Kameraet kører med hele vejen rundt lige bag slæden, og verden drejer rundt om en */
const LK = { B: 14.5, U: 5.8, F: 16, S: 6.5 }, lkUp = new THREE.Vector3();
const loopGrad = (T, s) => { let m = 0; for (const l of T.loops) m = Math.max(m, Math.min(smooth(clamp((s - l.s0 + 16) / 26, 0, 1)), 1 - smooth(clamp((s - l.s1 - 2) / 24, 0, 1)))); return m; };
function camera(R, i, dt) {
  const r = R.locals[i], c = R.cams[i], u = c.userData, v = G.views[i].rect, asp = (innerWidth * v.w) / (innerHeight * v.h), tall = clamp((1.1 - asp) / 0.65, 0, 1), wide = clamp((asp - 1.6) / 2, 0, 1);
  const T = R.track; u.x = damp(u.x, r.dx * (u.f ?? 0.6), 20, dt); { const y = r.grounded ? r.dy : r.flying ? (r.dy + T.bumpAt(r.ds)) * 0.55 : r.dy - r.air * 0.85; u.y = damp(u.y, y, y < u.y ? 7 : 5, dt); } u.duk = damp(u.duk || 0, r.duck && r.grounded && !reduced ? 1 : 0, 9, dt); // et hop ses mod vejen, så kameraet bliver nede. Dukker man sig, går det lidt med ned
  u.boost = damp(u.boost || 0, r.boostT > 0 || r.starT > 0 || r.nitroT > 0 ? 1 : 0, 4, dt); u.nitro = damp(u.nitro || 0, r.nitroT > 0 ? 1 : 0, r.nitroT > 0 ? 7 : 2.5, dt);
  const intro = R.t < 0 ? clamp(-R.t / 3.6, 0, 1) : 0, maal = 1 - (R.tempo ?? 1), back = 14.2 + tall * 2.3 - wide * 0.4 + u.boost * 0.9 - u.nitro * 2.6 + intro * 4 - maal * 4, up = 8.4 + tall * 1.9 - wide * 0.3 + intro * 2 - maal * 2.6 - (u.loft = R.t < 0 ? 0 : damp(u.loft || 0, loft(R, r.ds - back), 4, dt)); // langt nok ude til, at dem lige bag en også er med i billedet
  if (r.finished) { // hjemme: følg slæden ind, og kreds så roligt om bålet, hvor alle samles
    const F = R.world.home.fire, g = R.views.get(r.id).v.group.position; u.orbit = Math.min(u.orbit + dt, 40); const dril = !!R.sim.baalMaal(r); if (u.orbit > (dril ? 0.7 : 1.1)) u.hj = Math.min(1, (u.hj || 0) + dt / (dril ? 1.7 : 2.8)); const e = u.hj || 0, k = e * e * (3 - 2 * e), a = (0.34 - tall * 0.3) * k + Math.sin(u.orbit * 0.25) * 0.1 * k + Math.PI * (u.vend = damp(u.vend || 0, e > 0.93 && dril ? 1 : 0, 2.6, dt)), h = T.heading(F.s), d = 11.5 + tall * 4.5;
    if (!u.off) { u.off = c.position.clone().sub(g); u.at0 = T.toWorld(r.ds + 10, r.dx, r.dy + 1.5, new THREE.Vector3()).sub(g); u.to = new THREE.Vector3(); u.see = new THREE.Vector3(); }
    const mig = R.world.home.seats[R.views.get(r.id).seat % R.world.home.seats.length], mx = mig ? lerp(F.x, mig.x, 0.35 + tall * 0.25) : F.x; T.toWorld(F.s, mx, 0, tmp); u.to.set(tmp.x - Math.sin(h - a) * d, tmp.y + 5 + tall * 1.4, tmp.z + Math.cos(h - a) * d); tmp.y += 1.1; u.see.copy(g).add(u.at0); tmp.lerpVectors(u.see, tmp.clone(), k); u.see.copy(g).add(u.off); c.position.lerpVectors(u.see, u.to, k); }
  else { // hvor vejen deler sig, bliver kameraet på ens egen side, også til det selv er forbi øen
    const oe = Math.max(T.island(r.ds - back), T.island(r.ds - back + 5), T.island(r.ds)); if (T.island(r.ds) > 0 || !oe) u.side = r.dx < 0 ? -1 : 1; u.kx = damp(u.kx || 0, r.husInd ? r.dx * 0.8 - u.x : oe > 0 ? u.side * Math.max(u.side * u.x, oe + 0.8) - u.x : 0, 4.5, dt); const cx = u.x + u.kx;
    const g = u.lp = loopGrad(T, r.ds), cs = r.ds - lerp(back, LK.B + tall * 1.5, g), h = lerp(up - u.duk * 1.3, LK.U + tall, g);
    const sp = r.ds + lerp(7, LK.S, g); T.toWorld(cs, cx, u.y + h - T.bumpAt(cs), c.position); T.toWorld(sp, cx, u.y * 0.8 + 0.4 + tall * 0.3 - T.bumpAt(sp), tmp); // kameraet glider jævnt hen over bump, så det er slæden, man ser hoppe
   
    const v = T.loopVinkel(lerp(cs, r.ds, 0.6)), th = T.heading(r.ds); lkUp.set(-Math.sin(th) * Math.sin(v), Math.cos(v), Math.cos(th) * Math.sin(v));
    // hvor meget af vejen ses ved slæden? Kameraet følger kun så meget med, at yderkanten kan være der. Resten af flytningen ses på skærmen, lige under fingeren
    u.vis = Math.tan(c.fov * Math.PI / 360) * Math.hypot(back, up) * asp; u.f = damp(u.f ?? 0.6, clamp(1 - (u.vis - 1.35) / Math.max(2, T.halfWidth(r.ds) - 0.95), 0.3, 0.86), 3, dt); }
  if (u.sh > 0 && !reduced) { u.sh = Math.max(0, u.sh - dt); c.position.x += Math.sin(R.t * 71) * u.sh * 0.5; c.position.y += Math.sin(R.t * 93) * u.sh * 0.4; }
  if (r.finished) lkUp.set(0, 1, 0); c.up.copy(lkUp); c.lookAt(tmp); if (!reduced) c.rotateZ(-r.steer * 0.018); if (G.views[i].rotated) c.rotateZ(Math.PI);
  const f = 64 + tall * 11 - wide * 8 + (u.lp || 0) * LK.F + (reduced ? 0 : u.boost * 9 + u.nitro * 9 + (u.fart = damp(u.fart || 0, clamp((r.speed - 16) / 12, 0, 1), 2.5, dt)) * 7 + (u.styrt = damp(u.styrt || 0, clamp((r.speed - 28) / 12, 0, 1), 2.5, dt)) * 7); if (Math.abs(f - c.fov) > 0.05 || c.aspect !== asp) { c.fov = f; c.aspect = asp; c.updateProjectionMatrix(); }
  T.toWorld(r.ds + 6, r.dx, r.dy, R.focus[i]); R.focusS[i] = r.ds;
}
/** Efter målstregen glider alle hen på hver sin plads omkring bålet */
const seatPos = new THREE.Vector3();
function hjem(R, r, o, dt) {
  const T = R.track, g = o.v.group, home = R.world.home.seats;
  if (o.seat === undefined) { o.seat = R.seatN++; o.k = 0; o.s0 = r.ds; o.x0 = r.dx; o.y0 = r.dy; const D = Math.max(4, home[o.seat % home.length].s - r.ds), v = Math.max(9, r.speed); o.T = clamp(1.9 * D / v, 2.4, 4.6); o.m = Math.min(v * o.T, 2.6 * D); }
  const S = home[o.seat % home.length], was = o.k; o.k = Math.min(1, o.k + dt / o.T); const k = o.k, q = 1 - k, h1 = k * k * (3 - 2 * k), s = lerp(o.s0, S.s, h1) + o.m * k * q * q; // samme fart som over stregen, blødt ned til pladsen
  const x = lerp(o.x0, S.x, h1); o.hs = s; o.hx = x; T.place(g, s, x, Math.max(T.groundY(s, x, 0), o.y0 * q * q)); const e = k * k * k; let d = Math.atan2(Math.sin(S.yaw), Math.cos(S.yaw)); g.rotation.y += d * e; g.rotation.x *= 1 - e;
  if (was < 0.96 && k >= 0.96) { R.fx.burst('konfetti', seatPos.copy(g.position).setY(g.position.y + 1.4)); R.sam.jubel(); }
}
const sim_byt = (R, r) => r.byttet !== undefined && R.sim.t - r.byttet < 0.25;
/** Slæden følger fingeren: et kort strøg er et lille ryk (ca. 0,04 m pr. punkt på en telefon), aldrig et helt spor. Slipper man, glider den færdig og bliver der. */
function finger(R, i, a) {
  const r = R.locals[i], u = R.cams[i].userData, W = R.track.halfWidth(r.s) - 0.95; if (a.drag === null || a.drag === undefined) { // sluppet: glid færdig til det sted, fingeren viste, uanset hvor kort strøget var
    if (u.dragId) { u.dragId = 0; u.rest = true; }
    if (!u.rest) return null; if (a.steer || r.stunT > 0 || r.frozenT > 0 || r.hit || sim_byt(R, r) || Math.abs(u.goal - r.x) < 0.06 || (Math.abs(r.vx) < 0.4 && Math.abs(u.goal - r.x) > 0.8)) { u.rest = false; return null; } return (u.goal = clamp(u.goal, -W, W)); }
  if (u.dragId !== a.dragId) { u.dragId = a.dragId; u.goal = r.x; u.drag = 0; }
  u.goal += (a.drag - u.drag) * Math.min(1.75 * (u.vis || 4) / (1 - (u.f ?? 0.6)), TOUCH ? 0.042 * innerWidth * G.views[i].rect.w : 99) + a.edge * 0.14; u.drag = a.drag; // ved skærmkanten bliver slæden ved helt ud
  if (r.stunT > 0 || r.frozenT > 0 || r.hit || r.skubT > 0 || sim_byt(R, r)) u.goal = r.x; // væltet: begynd forfra, hvor slæden er, så den ikke rykkes tilbage bagefter
  else if (Math.abs(r.vx) < 0.4 && Math.abs(u.goal - r.x) > 0.8) u.goal += (r.x - u.goal) * 0.2; // noget står i vejen: spænd ikke op til et ryk
  return (u.goal = clamp(u.goal, -W, W));
}
function raceFrame(dt, now) {
  const R = G.race, sim = R.sim, gaaet = clamp(now - (R.nu ?? now), 0, 1000); R.nu = now; /* den rigtige tid, også når skærmen hakker */ if (R.lesson && !G.paused) R.startAt += gaaet * (1 - R.lesson.speed(sim.racers[0], R.t, dt)); // tiden venter på den der lærer
  if (!G.room && !R.lesson && R.locals.length === 1 && sim.racers.length > 1) { // tæt opløb: de sidste meter i langsom gengivelse
    const m = sim.racers.find((r) => r.kind === 'local'), left = R.track.finish - m.s; if (left < 15 && !m.finished && !R.foto && sim.racers.some((r) => r !== m && Math.abs(r.s - m.s) < 5 && R.track.finish - r.s < 18)) R.foto = now;
    R.tempo = damp(R.tempo, R.foto && !m.finished ? 0.28 : m.finished && R.foto && now - R.foto < 2600 ? 0.5 : 1, 9, dt); if (!G.paused && R.t > 0) R.startAt += gaaet * (1 - R.tempo);
  }
  if (!G.paused) R.t = (now - R.startAt) / 1000; const t = R.t;
  if (t < 0) { const n = Math.ceil(-t); if (!R.lesson && n <= 3 && n < R.cd) { R.cd = n; ui.countdown(n); audio.sfx('taelle'); } }
  else if (R.cd > 0) { R.cd = 0; ui.countdown(0); audio.sfx('start'); audio.music(G.course.theme); for (const r of sim.racers) r.speed = 9; // tryk lige før START: et godt afsæt
    R.locals.forEach((r, i) => { if (R.cams[i].userData.tap > -0.55) { r.boostT = 1; ui.message(i, 'Flot start!', 'godt'); audio.sfx('boost'); } }); }
  for (let i = 0; i < R.locals.length; i++) { const a = input.read(i), q = R.inputs.get(R.locals[i].id); q.steer = a.steer; q.goal = finger(R, i, a); q.duck = a.duck; q.jump = q.jump || a.jump; q.item = q.item || a.item; q.nitro = q.nitro || a.nitro; if (t < 0) { if (q.jump && !R.lesson) R.cams[i].userData.tap = t; q.jump = q.item = q.nitro = false; } }
  if (!G.paused && t > 0) {
    if (t - sim.t > 0.35) { if (!G.room) { R.startAt += (t - sim.t - DT) * 1000; R.t = sim.t + DT; } else sim.t = t - DT * 4; }
    let n = 0; while (sim.t + DT <= R.t && n++ < 24) { sim.step(R.inputs, R.own); for (const q of R.inputs.values()) q.jump = q.item = q.nitro = false; }
    if (G.room) netFrame(R, now);
  }
  if (R.klip?.on) { if (!R.klip.frame(dt)) klipSlut(R); return; } // løbets sjoveste øjeblik fylder skærmen
  // tegn racere: glid mellem de to seneste regnetrin, så billedet er jævnt på alle skærme
  const al = t > 0 ? clamp((R.t - sim.t) / DT, 0, 1) : 1; for (const r of sim.racers) { const g = R.own(r) && r.ps !== undefined && Math.abs(r.s - r.ps) < 3; r.ds = g ? lerp(r.ps, r.s, al) : r.s; r.dx = g ? lerp(r.px, r.x, al) : r.x; r.dy = g ? lerp(r.py, r.y, al) : r.y; }
  const sd = G.paused ? 0 : dt; if (sd) R.sam.update(sd, t);
  for (const r of sim.racers) {
    const o = R.views.get(r.id), s = o.st, rs = r.ds;
    R.track.place(o.v.group, rs, r.dx, r.dy); if (r.finished) hjem(R, r, o, sd);
    { const gx = o.v.group.rotation.x, fl = !r.grounded && r.air > 0.2 && !R.track.loop(rs), k = o.luft = damp(o.luft || 0, fl ? 1 : 0, fl ? 9 : 16, dt); if (fl) o.nx = damp(o.nx ?? gx, r.flying ? Math.atan(r.vy / Math.max(12, r.speed) - R.track.faldAt(rs)) * 0.8 : gx * 0.5, 7, dt); else if (k < 0.02) o.nx = gx; o.v.group.rotation.x = R.track.loop(rs) ? gx : lerp(gx, o.nx ?? gx, k); s.hael = gx - o.v.group.rotation.x; } // næsen følger buen: op ved afsættet, vandret i toppen og ned mod landingen o.v.group.rotateY(-r.steer * 0.16);
    s.speed = r.speed; s.steer = r.steer; s.y = r.y; s.air = r.air; s.vy = r.vy; s.grounded = r.grounded; s.hopper = !r.grounded && !r.flying && r.stunT <= 0; s.duck = r.duck; s.trick = r.trickT > 0 ? 1 - r.trickT / 0.62 : 0; s.stun = clamp(r.stunT / STUN, 0, 1);
    o.kast = Math.max(0, (o.kast || 0) - sd / 0.6); s.kast = o.kast; o.skub = damp(o.skub || 0, 0, 5, sd); s.skub = o.skub; s.frozen = r.frozenT > 0; s.nitro = r.nitroT > 0; s.boost = r.boostT > 0 || s.nitro; s.shield = r.shieldT > 0; s.star = r.starT > 0; s.goose = r.gooseT > 0; s.idle = t < 0; s.happy = r.finished && o.k > 0.7 ? (r.place <= 3 ? 1 : 0) : 0; if (r.finished) { s.speed = r.speed * (1 - (o.k || 0)) ** 2; s.steer = 0; }
    if (o.is && !s.frozen) { const p = tmp.copy(o.v.group.position); p.y += 0.7; R.fx.burst('fri', p); } o.is = s.frozen; // sneen ryger af, når man er fri igen
    o.skaerm?.update(sd, !r.grounded && R.track.toppe.some((p) => r.s > p.s && r.s < p.s + 70) && r.air > 0.6, t);
    o.v.update(sd, s);
    o.pos.copy(o.v.group.position); R.track.retning(rs, o.dir); if (r.duck && r.grounded && sd && (o.tryk = (o.tryk || 0) + sd) > 0.045) { o.tryk = 0; R.fx.burst('tryk', o.pos, o.dir); } s.grounded = r.grounded; R.fx.trail(r.id, o.pos, o.dir, s);
  }
  if (R.klip && sd && t > 0 && !R.results) R.klip.optag(sim.t);
  for (let i = 0; i < R.cams.length; i++) camera(R, i, Math.max(sd, 0.0001));
  R.world.update(sd, Math.max(0, t), R.cams, Math.max(0, sim.t - DT * (1 - al)), Math.min(...R.focusS)); R.ev.update(Math.max(0, sim.t - DT * (1 - al)), sd, R.focusS); R.iv.sync(sim.items, sim.t, sd, sd ? R.fx : null); R.iv.klatter(sim.racers, R.views, sim.t); R.fx.update(sd, R.focus);
  R.locals.forEach((r, i) => { const m = t > 0 && !r.finished && r.stunT <= 0 ? sim.target(r) : null; R.tm.sigt(i, r.item, m ? R.views.get(m.id).v.group : null); }); R.tm.update(sd); if (Math.random() < 0.3) for (const r of sim.racers) if (r.groedT > 0) R.fx.burst('dryp', R.track.toWorld(r.s, r.x, r.y + 0.7, tmp));
  // HUD
  const L = R.track.finish; let last = false;
  for (let i = 0; i < R.locals.length; i++) {
    const r = R.locals[i], h = R.hud[i]; for (let k = 0; k < sim.racers.length; k++) h.others[k].p = clamp(sim.racers[k].s / L, 0, 1);
    h.place = r.place; h.total = sim.racers.length; h.progress = clamp(r.s / L, 0, 1); h.cookies = r.cookies; h.item = r.item; h.itemRolling = r.rollT > 0; h.speed = r.speed; h.boost = r.boostT > 0; h.tank = R.lesson ? -1 : r.tank; h.nitro = r.nitroT / 2.2; h.wrongWay = false; h.time = r.finished ? r.time : Math.max(0, t); h.finished = r.finished; h.baal = false; if (r.finished) { const m = !R.results && !R.lesson && sim.baalMaal(r), u = R.cams[i].userData, vendt = (u.vend || 0) > 0.5; if (!vendt) r.baalT = Math.max(r.baalT, 0.1); h.baal = !!m && vendt; h.item = m && r.baalT <= 0 ? 'snebold' : null; if (m && !u.baalSagt && r.baalT <= 0) { u.baalSagt = true; ui.message(i, 'Dril dem, der mangler!', 'info', { k: 'snebold' }); } } h.helper = r.helper;
    ui.behind?.(i, behind(R, i)); { const u = R.cams[i].userData, nr = ui.hud(i, h); if (nr < u.vist && t > 4 && !r.finished && sim.racers.length > 1) audio.sfx('overhal'); u.vist = nr; if (nr === 1 && !r.finished && !R.lesson && t > 8 && sim.racers.length > 1) { const nu = r.s - Math.max(...sim.racers.map((o) => (o === r ? -1e9 : o.s))); if (nu < 8) u.fri = 0; else if (nu > 18 && !u.fri && t > (u.friT || 0)) { u.fri = 1; u.friT = t + 20; ui.message(i, 'Du kører fra dem!', 'godt'); } } else u.fri = 0; } ui.hint(i, sim.t - r.gribS < 0.12 && r.gribT <= 0 && !r.finished ? 'grib' : sim.t - r.fare < 0.12 && !r.finished ? (sim.items.some((q) => q.kind === 'kugle' && q.by !== r.id && q.s < r.s && r.s - q.s < 27) && r.vaek ? r.vaek : 'snebold') : r.hints && !r.finished && t > 0 && (r.helper || r.s < 650) ? (r.hintKind === 'jump' && TOUCH ? 'tap' : r.hintKind) : null); if (r.s > L * 0.8 && !r.finished) last = true;
  }
  if (last !== R.intense) { R.intense = last; audio.intensity(last ? 1 : 0); }
  if (R.rec) { const r = R.locals[0], n = R.rec.length; if (t > 0 && !r.finished && t * 10 >= n) R.rec.push([+r.s.toFixed(1), +r.x.toFixed(1), +r.y.toFixed(1)]); }
  if (R.ghost) { R.ghost.update(sd, t, R.locals[0]); if (R.hud[0].others[sim.racers.length]) R.hud[0].others[sim.racers.length].p = clamp(R.ghost.s / L, 0, 1); }
  const m = R.locals[0]; audio.slide(m.grounded && !m.finished && !G.paused && t > 0 ? 0.35 + Math.abs(m.steer) * 0.5 : 0, clamp(m.speed / 34, 0, 1), m.slipT > 0);
  if (!R.results && R.locals.every((r) => r.finished)) { R.over += dt; if (R.lesson) { if (R.over > 3.6 && !R.results) { R.results = true; store('ovet', 1); ui.lesson?.(0, null); ui.show('klar'); } } else if (R.over > 5.4 && (R.over > 14 || !R.locals.some((r) => sim.baalMaal(r)))) { if (R.klip?.start()) { R.klipT = now; ui.hint(0, null); audio.music('sejr'); ui.show('klip', { tekst: R.klip.tekst }); } else showResults(R); } } else if (R.results && G.room && !R.final && now - R.lastRes > 900) showResults(R);
  render(R.scene, R.cams, G.views);
}
/** Klippet er slut eller sprunget over */
function klipSlut(R) { R.klip.slut(); showResults(R); }
// Alle slæder ses altid, men navneskilte helt tæt på kameraet dækker for vejen. Kun hvis en flyver lige ind i kameraet, springes den over i netop det billede.
function clearView(R, i) {
  { const m = R.locals[i]; for (const o of R.world.huse || []) { const h = o.hus; o.tag.visible = !(m.husInd && m.husH === h) && !(m.s >= h.s1 && m.s < h.s1 + 22 && m.x * h.side > R.track.husVaeg(h, h.s1) - 1); } } // taget er af, mens man er i huset, og til kameraet også er ude
  const me = R.locals[i], c = R.cams[i].position; for (const r of R.sim.racers) { const g = R.views.get(r.id).v.group; const d2 = g.position.distanceToSquared(c); g.visible = r === me || me.finished || d2 > 3.5; const tag = R.views.get(r.id).v.labelSprite; if (tag) tag.visible = r !== me && (me.finished || d2 > 100); }
}
/** Hvem er lige bag mig, men uden for billedet? Vises som et lille ansigt i bunden */
const hak = new THREE.Vector3();
function behind(R, i) {
  const me = R.locals[i]; if (me.finished || R.t < 1) return null; let b = null, bd = 14; /* længere væk ses de på banelinjen */
  for (const r of R.sim.racers) { const d = me.s - r.s; if (r === me || r.finished || r.away || d < 1 || d > bd) continue; const o = R.views.get(r.id); hak.copy(o.v.group.position); hak.y += 1.3; hak.project(R.cams[i]); if (d < 16 && hak.z < 1 && hak.y > -1.02 && Math.abs(hak.x) < 1) continue; bd = d; b = r; }
  if (!b) return null; const o = R.bag[i]; o.char = b.char; o.color = b.color; o.name = b.name; o.d = bd; o.x = clamp(0.5 + (b.x - me.x) * 0.03, 0.28, 0.42); return o;
}
function render(scene, cams, views) {
  const W = innerWidth, H = innerHeight; renderer.setScissorTest(views.length > 1);
  for (let i = 0; i < cams.length; i++) { if (G.race && scene === G.race.scene) { clearView(G.race, i); G.race.tm.kamera(i, cams[i]); } const r = views[i].rect, y = 1 - r.y - r.h; renderer.setViewport(r.x * W, y * H, r.w * W, r.h * H); renderer.setScissor(r.x * W, y * H, r.w * W, r.h * H); renderer.render(scene, cams[i]); }
}
function menuFrame(dt, now) {
  ensureStage(); const S = G.stage; S.st.update(dt, now / 1000); const cs = S.st, a = innerWidth / innerHeight;
  menuCam.position.copy(cs.camPos); menuCam.position.x += Math.sin(now / 5200) * 0.35; menuCam.fov = cs.camFov || (a < 1 ? 52 : 40); menuCam.aspect = a; { // løft billedet, så figurerne står fri af fliser og bakker
    const up = a < 1 ? { title: 0.1, setup: 0.17, familie: 0.17, person: 0.2, lobby: 0.12 }[ui.screen] || 0 : { title: 0.13 }[ui.screen] || 0; S.up = S.up === undefined ? up : damp(S.up, up, 7, dt); S.n = damp(S.n || 0, ui.screen === 'person' ? 1 : 0, 5, dt); menuCam.position.lerp(S.close ||= new THREE.Vector3(0, 2.4, 8.8), S.n); menuCam.setViewOffset(innerWidth, innerHeight, a < 1 ? 0 : innerWidth * 0.2 * S.n, innerHeight * S.up, innerWidth, innerHeight);
  }
  menuCam.updateProjectionMatrix(); menuCam.lookAt(S.at.copy(cs.camLook).lerp(S.face, S.n));
  S.views.forEach((o, i) => { if (!o) return; const q = now / 1000 + i * 1.7; o.r.steer = Math.sin(q * 0.7) * 0.25; o.r.happy = Math.sin(q * 0.45) > 0.55 ? 1 : 0; o.v.update(dt, o.r); });
  S.look.copy(cs.camLook); S.f = S.f || [menuCam.position]; S.fx.update(dt, S.f); renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.render(S.scene, menuCam);
}

// ---------------------------------------------------------------- resultater
function showResults(R) {
  const sim = R.sim, now = performance.now(); if (!R.results) { ui.hint(0, null); if (!R.klipT) audio.music('sejr'); }
  R.results = true; R.lastRes = now;
  const wait = G.room ? sim.racers.some((r) => !r.finished && (r.kind === 'bot' ? sim.t < 200 : r.kind === 'remote' && !r.away)) && now - R.startAt < 240000 : false; R.final = !wait;
  const rows = sim.racers.map((r) => ({ r, id: r.id, name: r.name || 'Spiller', char: r.char, color: r.color, me: r.kind === 'local', time: r.finished ? r.time : sim.t + (R.track.finish - r.s) / 22, live: r.finished })).sort((a, b) => a.time - b.time);
  rows.forEach((w, i) => { w.place = i + 1; w.points = G.cup ? POINTS[i] || 1 : 0; });
  if (G.cup && R.final && !R.scored) { R.scored = true; for (const w of rows) G.cup.pts.set(w.id, (G.cup.pts.get(w.id) || 0) + w.points); }
  if (G.cup) for (const w of rows) w.total = G.cup.pts.get(w.id) || 0;
  if (!R.counted && R.final) { // familiens snemand: alle menneskers pebernødder lægges sammen
    R.snow = addCookies(store, sim.racers.reduce((a, q) => a + (q.kind === 'bot' ? 0 : q.cookies), 0), SNEMAND); if (R.snow.nyt) { R.world.snowman?.set(snemandLevel(R.snow.after), true); G.stage?.st.snowman?.set(snemandLevel(R.snow.after), false); }
    if (R.rec && sim.racers[0].finished) R.record = saveGhost(store, ghostKey(R.track.course.id, R.level), sim.racers[0].time, R.rec, sim.racers[0]);
  }
  if (!R.counted && R.final) { R.counted = true; try { localStorage.setItem('slaederaes.runs', String((+localStorage.getItem('slaederaes.runs') || 0) + 1)); } catch {} G.tutorial = false; }
  if (R.final) G.sidst = { navn: rows[0].name, mig: rows[0].me };
  const folk = rows.filter((w) => w.r.kind !== 'bot'); if (R.final && !R.talt && !R.nul && folk.length > 1) { R.talt = true; const h = holdStil(); if (G.room && !G.room.isHost && h && h.n > (G.stil?.n || 0)) G.stil = h; else { const noegle = G.room ? 'net' : folk.map((w) => w.id + w.name + w.char).sort().join('|'); if (G.stilNoegle !== noegle) { G.stilNoegle = noegle; if (!G.room) G.stil = null; } G.stil = tael(G.stil, folk); } if (G.room?.isHost) G.room.setLobby({ stil: pak(G.stil) }); } // stillingen over flere runder
  const final = !G.cup || G.cup.i >= G.cup.L.length - 1; if (G.cup && final && R.final) rows.sort((a, b) => b.total - a.total || a.time - b.time).forEach((w, i) => { w.place = i + 1; });
  ui.show('results', { stil: R.talt ? vis(G.stil, (q) => folk.some((w) => w.me && w.id === q.id)) : null, rows: rows.map(({ r, ...w }) => w), cup: G.cup ? { race: G.cup.i + 1, of: G.cup.L.length } : null, final, canContinue: !G.room || G.room.isHost, waiting: wait, snemand: R.snow, hold: !!G.room, duel: R.sam.duel(rows), rekord: !!R.record, foto: R.fotoUrl || '', klip: R.klip?.tekst || '' });
}
/** Værtens stilling, som den ligger på holdet */
const holdStil = () => udpak(G.room?.lobby?.stil);
/** Den nyeste stilling på et hold. Værten ejer den */
function hentStil() { const h = holdStil(), r = G.room; if (r && h && (!r.isHost || h.n > (G.stil?.n || 0))) G.stil = h; else if (r && !h && !r.isHost && !G.race) G.stil = null; return G.stil; }
function nulstil() { G.stil = null; if (G.room?.isHost) G.room.setLobby({ stil: null }); if (G.race) G.race.talt = false, G.race.nul = true; }
function next() {
  if (G.cup && G.cup.i < G.cup.L.length - 1) { if (G.room) return startOnline(G.cup.i + 1); G.cup.i++; return startLocal(G.cup.L[G.cup.i].id); }
  if (G.room) { endRace(); if (G.room.isHost) G.room.endRace(); lobbyScreen(); return audio.music(menuSang()); }
  G.cup = null; toTitle();
}
function again() { if (G.race?.lesson) return practiceDone(); if (G.room) return next(); if (G.cup) { G.cup = { i: 0, L: G.cup.L, pts: new Map() }; return startLocal(G.cup.L[0].id); } startLocal(G.course.id); }

// ---------------------------------------------------------------- online (udfyldes af net-delen)
//NET-START
const brokers = () => Q.get('relay')?.split(',');
function ensureNet() {
  if (G.net) return; G.net = createNet(WEB ? { code: G.code, brokers: brokers() } : {}); G.rooms = [];
  G.net.onRooms((r) => { G.rooms = r; if (G.screen === 'online') online(); else if (G.choosing && !G.room) webJoin(); else if (WEB && G.room && !G.race) mergeRooms(); }); G.net.onStatus(() => { if (G.screen === 'online') online(); else if (G.choosing) webJoin(); }); G.net.init();
}
// Netversionen: linket er holdet. Koden står efter # og huskes, så familien altid har det samme link.
const WEB = location.hostname.endsWith('.github.io') || Q.has('relay'), KODE = okCode(location.hash.slice(1)) || (() => { try { return okCode(sessionStorage.getItem('slaederaes.gaest')); } catch { return null; } })(), GUEST = WEB && !!KODE;
if (WEB) { try { G.code = KODE || okCode(localStorage.getItem('slaederaes.hold')); if (GUEST) { sessionStorage.setItem('slaederaes.gaest', KODE); if (location.hash) history.replaceState(null, '', location.pathname + location.search); } /* koden huskes her, så adressen er kort, og en genindlæsning stadig finder holdet */ } catch {} G.code ||= newCode(); try { localStorage.setItem('slaederaes.hold', G.code); } catch {} addEventListener('hashchange', () => { if (okCode(location.hash.slice(1))) location.reload(); }); }
const inviteUrl = () => location.origin + location.pathname + location.search + '#' + G.code;
if (!WEB || GUEST) ensureNet();
let webT = 0;
/** Ingen liste at vælge fra: er der et hold på linket, kommer man med, ellers laver man det */
function webJoin() {
  if (!WEB) return; const open = () => G.screen === 'online' || G.choosing;
  if (G.net.status !== 'ready' || G.room || G.joining) return; clearTimeout(webT); const go = async (f) => { G.joining = true; try { const r = await f(); if (open()) joined(r); else r.leave(); } catch (e) { console.warn('net', e.code); webT = setTimeout(() => (G.screen === 'online' ? online() : open() && webJoin()), 1200); } G.joining = false; };
  const r = G.rooms.find((q) => q.count < q.max); if (r) return go(() => G.net.join(r.id, netPlayer()));
  webT = setTimeout(() => { if (open() && !G.room && !G.joining) { const q = G.rooms[0]; go(() => (q ? G.net.join(q.id, netPlayer()) : G.net.create({ name: G.players[0].name, player: netPlayer() }))); } }, 2600);
}
/** To startede samtidig: den der har det største id flytter over */
function mergeRooms() { const o = G.rooms[0], r = G.room; if (!o || G.choosing || r.racing || r.players().length > 1 || !(o.id < r.id)) return; G.room = null; r.leave(); G.screen = 'online'; online(); }
const netPlayer = () => { const p = G.players[0]; return { name: p.name, char: p.char, sled: p.sled, color: p.color, helper: !!p.helper, ready: !G.choosing }; };
function online() { ensureNet(); G.screen = 'online'; const st = G.net.status; if (WEB && (!GUEST || G.vaert) && st !== 'unavailable' && !(G.rooms.length && G.rooms.every((r) => r.count >= r.max))) { const p = G.players[0]; ui.show('lobby', { players: [{ name: p.name, char: p.char, color: p.color, me: true, host: true, ready: true }], isHost: true, courses: COURSES, off: st === 'offline', invite: inviteUrl() }); return webJoin(); } /* invitationen vises straks, mens holdet samles */ ui.show('online', { rooms: WEB ? [] : G.rooms, status: WEB && st === 'ready' ? (G.rooms.length && G.rooms.every((r) => r.count >= r.max) ? 'fuldt' : 'connecting') : st, web: WEB }); if (WEB) webJoin(); }
function joined(room) {
  G.room = room; G.stil = null; G.stilNoegle = 'net'; G.lobbySet = { course: room.lobby?.course || (ui.savedCourse() === 'cup' ? pokalen(ui.aarstid())[0].id : ui.savedCourse()), cup: room.lobby?.cup ?? ui.savedCourse() === 'cup', bots: room.isHost ? G.opts.bots : room.lobby?.bots ?? 3, level: room.isHost ? G.opts.level : room.lobby?.level ?? 0 };
  if (room.isHost) room.setLobby(G.lobbySet); andenFigur();
  room.onChange(() => { if (G.room !== room) return; andenFigur(); if (G.screen === 'lobby') lobbyScreen(); else if (ui.screen === 'inviteret') inviteret(); }); room.onHost(() => { if (G.room === room) { if (G.screen === 'lobby') lobbyScreen(); takeBots(); if (G.race?.results) showResults(G.race); } });
  room.onStart((i) => { if (G.room === room) netStart(i); });
  room.onEvent((e) => { const R = G.race; if (R && e.k === 'ramt') return netRamt(R, e); if (R && e.k === 'skub') { const p = R.sim.racers.find((r) => r.id === e.by), q = R.sim.racers.find((r) => r.id === e.to), d = e.d < 0 ? -1 : 1; if (p && q && p !== q && !R.own(p) && Math.abs(p.s - q.s) < 40 && (!R.own(q) || R.sim.skubbet(q, d))) onSim('skub', p, { o: q, d }); return; } if (R && ITEMS[e.k] && typeof e.id === 'string' && ['s', 'x', 'y'].every((k) => Number.isFinite(e[k])) && R.sim.racers.some((r) => r.id === e.by)) { if (e.v < 0 && !e.b) for (const r of R.sim.racers) if (R.own(r) && r.id !== e.by && r.s > e.s - 4 && r.s < e.s + 9) e.s = r.s + 4; if (e.k === 'is') { const af = R.sim.racers.find((r) => r.id === e.by); for (const r of R.sim.racers) if (R.own(r) && r !== af && r.s < af.s && r.s > e.s - 2.5 && r.s < e.s + 11 && Math.abs(r.x - e.x) < 2.2) e.s = r.s + 3; } /* kastet bagud: nettet er lidt forsinket, og bolden skal ikke dukke op bag ved en */ R.sim.spawn({ ...e, v: clamp(+e.v || 0, e.b ? -260 : -40, 60), s: clamp(e.s, 0, R.track.length) }); onSim('brug', R.sim.racers.find((r) => r.id === e.by), e); } });
  if (!G.choosing) lobbyScreen(); else if (ui.screen === 'inviteret') inviteret(); vaagen();
}
/** Har gæsten ikke lavet sig selv endnu, må de to ikke ligne hinanden */
function andenFigur() { const r = G.room, p = G.players[0], ps = r.players().filter((q) => !q.me); if (r.isHost || ui.family().length || !ps.some((q) => q.host && q.char === p.char)) return; const c = CHARACTERS.find((x) => !ps.some((q) => q.char === x.id)); if (!c) return; Object.assign(p, { name: c.name, char: c.id }); r.setPlayer(netPlayer()); }
/** Linket er åbnet: hvem inviterer, og ét tryk for at være med */
function inviteret() { G.screen = 'setup'; const p = G.players[0], h = G.room?.players().find((q) => q.host && !q.me); ui.show('inviteret', { mig: { char: p.char, sled: p.sled, color: p.color }, vaert: h ? { name: h.name, char: h.char } : null }); }
const lobbyData = () => { const r = G.room, l = r.isHost ? G.lobbySet : { ...G.lobbySet, ...r.lobby }; return { players: r.players(), isHost: r.isHost, course: l.course, cup: l.cup, opts: { bots: l.bots, level: l.level }, stil: vis(hentStil(), (q) => r.players().some((p) => p.me && p.id === q.id)), aar: COURSES.find((c) => c.id === l.course)?.aar, courses: COURSES, waiting: r.waiting, off: !r.connected, name: r.name, invite: WEB ? inviteUrl() : '', gaest: GUEST && !G.vaert }; };
function lobbyScreen() { if (G.race) return; G.screen = 'lobby'; G.mode = 'menu'; const d = lobbyData(), for_ = aar.nu; nyStage(COURSES.find((c) => c.id === d.course)?.aar); if (for_ !== aar.nu) audio.music(menuSang()); ui.show('lobby', d); }
function startOnline(i) {
  const room = G.room; if (!room?.isHost) return; const idx = Math.max(0, i), cup = G.lobbySet.cup, ps = room.players(), seed = ((Math.random() * 1e9) | 0) * 4 + G.lobbySet.level; // farten ligger i de to nederste bit, så alle får den samme
  const cols = PLAYER_COLORS.filter((c) => !ps.some((p) => p.color === c)), bots = selskab(ps.map((p) => (p.me ? { ...p, fid: G.players[0].fid } : p)), Math.min(G.lobbySet.bots, 8 - ps.length)).map((p, k) => ({ ...p, color: cols[k % cols.length] || '#ffffff' }));
  const L = pokalen(COURSES.find((c) => c.id === G.lobbySet.course)?.aar);
  room.start({ seed, course: cup ? L[idx].id : G.lobbySet.course, raceIndex: cup ? idx : -1, bots });
}
function netStart(info) {
  hentStil();  G.screen = 'race'; G.course = COURSES.find((c) => c.id === info.course) || COURSES[0]; G.kind = 'online'; G.info = info;
  if (info.raceIndex >= 0) { if (info.raceIndex === 0 || !G.cup) G.cup = { i: 0, L: pokalen(G.course.aar), pts: new Map() }; G.cup.i = info.raceIndex; } else G.cup = null;
  const list = info.players.map((p) => ({ id: p.id, name: p.name, char: p.char, sled: p.sled, color: p.color, kind: p.me ? 'local' : 'remote', helper: p.me && !!G.players[0].helper, view: 0 }));
  info.bots.forEach((b, i) => list.push({ ...b, kind: 'bot', skill: SKILL(i), seed: i * 77 + (info.seed % 9999) }));
  beginRace(list, info.seed, info.startAt, info.seed % 4);
}
/** Den ramte skærm afgør træfferen og fortæller den til de andre */
function netRamt(R, e) { const r = R.sim.racers.find((q) => q.id === e.to); if (!r || R.own(r) || !['s', 'x', 'y'].every((k) => Number.isFinite(e[k])) || (e.it !== 'nordlys' && !ITEMS[e.it])) return; if (e.id) R.sim.remove(e.id); if (e.hv === 'byttet') { const c = R.sim.racers.find((q) => q.id === e.by); if (c && R.own(c)) { R.sim.flyt(c, { s: clamp(e.s, 0, R.track.length), x: clamp(e.x, -30, 30), y: clamp(e.y, -20, 80) }); onSim('byt', c); } } ramt(R, r, { hv: String(e.hv), it: e.it, by: e.by, s: clamp(e.s, 0, R.track.length), x: clamp(e.x, -30, 30), y: clamp(e.y, -20, 80) }); }
/** De andres kørsel kommer som tilstande. Her bliver de igen til hop, styrt og effekter, man kan se og høre */
const SKIFT = [['frozen', 'frozenT', 'fryse'], ['shield', 'shieldT', 'skjold'], ['star', 'starT', 'nordlys'], ['goose', 'gooseT', 'gaasland'], ['groed', 'groedT', 'klistret'], ['nitro', 'nitroT', 'nitro'], ['boost', 'boostT', 'fart']];
function skift(r, q) {
  if (r.set) { for (const [a, b, k] of SKIFT) if (q[a] && r[b] <= 0) onSim(k, r); if (q.stun > 0.6 && r.stunT <= 0) onSim('crash', r); if (r.grounded && !q.grounded && q.vy > 3) onSim(q.vy > 11 ? 'rampe' : 'hop', r); else if (!r.grounded && q.grounded) onSim('land', r, { hard: false }); }
  r.set = true;
}
function takeBots() { const R = G.race; if (R && G.room?.isHost) for (const r of R.sim.racers) if (r.kind === 'bot') { r.ai.next = 0; r.vx = 0; r.done.clear(); } }
const pack = (r, o = {}) => { o.t = G.race.sim.t; o.s = r.s; o.x = r.x; o.y = r.y; o.vy = r.vy; o.speed = r.speed; o.steer = r.steer; o.trick = r.trickT > 0 ? 1 - r.trickT / 0.62 : 0; o.stun = clamp(r.stunT / STUN, 0, 1); o.grounded = r.grounded; o.duck = r.duck; o.frozen = r.frozenT > 0; o.boost = r.boostT > 0; o.nitro = r.nitroT > 0; o.shield = r.shieldT > 0; o.star = r.starT > 0; o.goose = r.gooseT > 0; o.groed = r.groedT > 0; o.finished = r.finished; o.cookies = r.cookies; o.item = r.item; return o; };
// De andres tilstand er 0,12 s gammel (DELAY i net.js). r.led flytter dem så langt frem, som de har kørt imens, så begge skærme er enige om, hvem der fører
function netFrame(R, now) {
  const dt = clamp(R.t - (R.netT ?? R.t), 0, 0.1);
  const room = G.room, sim = R.sim; R.startAt = room.startAt || R.startAt; R.pk = R.pk || {}; R.pb = R.pb || []; let k = 0; const res = room.results();
  for (const r of sim.racers) {
    if (R.own(r)) { if (r.kind === 'bot') { R.pb[+r.id.slice(3)] = pack(r, R.pb[+r.id.slice(3)]); if (r.finished && !r.sentFin) { r.sentFin = true; room.finish(r.time, r.id); } } else pack(r, R.pk); continue; }
    const q = room.remote(r.id, R.t); const f = res.finished.find((e) => e.id === r.id); r.away = !res.waitingFor.includes(r.id);
    if (q) { skift(r, q); const v = q.finished ? 0 : q.speed * 0.12; r.led = r.led === undefined ? v : damp(r.led, v, 3, dt); r.s = q.s + r.led; r.x = q.x; r.y = q.grounded ? Math.max(q.y, R.track.groundY(r.s, q.x, q.y)) : q.y; r.vy = q.vy; r.vx = 0; r.speed = q.speed; r.steer = q.steer; r.grounded = q.grounded; r.duck = q.duck; r.trickT = q.trick > 0 ? (1 - q.trick) * 0.62 : 0; r.stunT = q.stun * STUN; r.frozenT = q.frozen ? 0.3 : 0; r.boostT = q.boost ? 0.3 : 0; r.nitroT = q.nitro ? 0.3 : 0; r.shieldT = q.shield ? 0.3 : 0; r.starT = q.star ? 0.3 : 0; r.gooseT = q.goose ? 0.3 : 0; r.groedT = q.groed ? 0.6 : 0; r.cookies = q.cookies; r.air = Math.max(0, r.y - R.track.groundY(r.s, r.x, r.y)); }
    if (f && !r.finished) { r.finished = true; r.time = f.time; }
  }
  R.netT = R.t; room.sendState(R.pk, room.isHost ? R.pb : undefined);
}
function leaveRoom() { G.choosing = false; const r = G.room; if (r) { G.room = null; r.leave(); G.cup = null; G.stil = null; G.stilNoegle = ''; } G.screen = ''; }
//NET-END

// ---------------------------------------------------------------- løkke
function resize() {
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block';
  if (G.race) { layout(); if (G.mode === 'race' && ui.hudLayout) ui.hudLayout(G.views); input.setViews(G.views); }
}
addEventListener('resize', resize); resize();
const skarp = () => { renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); };
let lastT = performance.now(), slow = 0, avg = 1 / 60, proeve = null, grov = false;
function frame(now) {
  requestAnimationFrame(frame); { const p = performance.now(); if (!(Math.abs(p - now) < 60)) now = p; } // skærmens eget ur er jævnt; performance.now() er det ikke
  const raw = (now - lastT) / 1000, dt = Math.min(raw, 0.05); lastT = now;
  if (G.mode === 'race' && raw < 0.2 && !Q.has('fixed')) { // for langsomt: tegn lidt grovere. Hjælper det ikke (telefon i strømsparetilstand), får billedet sin skarphed tilbage
    avg += (raw - avg) * 0.03; if (proeve) { if ((proeve.t += raw) > 3) { if (avg > proeve.avg * 0.88) { pr = proeve.pr; grov = true; skarp(); } proeve = null; slow = 0; } }
    else if (!grov) { slow = raw > 0.022 ? slow + raw : Math.max(0, slow - raw * 1.5); if (slow > 1.6 && pr > 0.9) { proeve = { pr, avg, t: 0 }; pr = Math.max(0.9, pr * 0.82); slow = 0; skarp(); } }
  }
  if (G.mode === 'race' && G.race) raceFrame(dt, now); else if (G.mode === 'menu') menuFrame(dt, now);
}
if (GUEST) setTimeout(() => { if (G.mode === 'menu' && !G.players.length) { G.kind = 'online'; let d = false; try { d = sessionStorage.getItem('slaederaes.direkte'); sessionStorage.removeItem('slaederaes.direkte'); } catch {} if (d) { G.players = ui.savedPlayers(1); online(); } else { G.players = ui.savedPlayers(1); G.choosing = true; inviteret(); webJoin(); } } }, 0); // kom via et link: vælg figur og kør med
try { Object.assign(G.opts, ui.savedOpts?.()); } catch {}
window.__G = G; window.__R = renderer;
if (Q.has('auto')) { // kun til afprøvning
  window.__start = (c, n = 1, o) => { if (o) G.opts = o; G.players = Array.from({ length: n }, (_, i) => ({ name: 'Test ' + (i + 1), char: CHARACTERS[i].id, sled: SLEDS[i].id, helper: false, color: PLAYER_COLORS[i] })); G.kind = n > 1 ? 'local' : 'solo'; startLocal(c); };
  window.__ove = practice; window.__skip = (sec) => { const R = G.race; if (!R || R.t < 0) return; for (let i = 0; i < sec * 60; i++) R.sim.step(R.inputs, R.own); R.startAt = performance.now() - R.sim.t * 1000; };
}
// Er der kommet en ny udgave? Browseren gemmer siden i ti minutter, så her spørges der direkte. Kun på forsiden, og aldrig midt i noget
const UDGAVE = /[?&]v=(\w+)/.exec(document.querySelector('link[rel=stylesheet]')?.href || '')?.[1]; let set = 0;
async function nyUdgave() {
  if (!UDGAVE || document.hidden || performance.now() - set < 45000 && set) return; set = performance.now();
  try { const v = /style\.css\?v=(\w+)/.exec(await (await fetch(location.pathname, { cache: 'reload' })).text())?.[1]; if (!v || v === UDGAVE || sessionStorage.getItem('slaederaes.udgave') === v) return;
    if (G.mode === 'menu' && !G.room && !G.race && (ui.screen === 'title' || ui.screen === 'inviteret' && !G.net?.joining)) { sessionStorage.setItem('slaederaes.udgave', v); location.reload(); } else set = 1; } catch {}
}
document.addEventListener('visibilitychange', nyUdgave); setTimeout(nyUdgave, 600);
 toTitle(); requestAnimationFrame(frame);
