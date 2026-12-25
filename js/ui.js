// Al DOM: menuer, HUD, pause, resultater. Tegningerne kommer fra icons.js.
import { okChar, famParts, famId, FAM, HUD, HAARFARVE, TROJE, CHARACTERS, SLEDS, PLAYER_COLORS, ITEMS, clamp, damp } from './defs.js';
import { icon, charIcon, sledIcon, coursePic, aarPic, logo, helpPic, hintPic, seatPic, crowdPic, lessonPic, keyPic } from './icons.js';
import { AAR, aar, kalender, okAar, gaveNavn, slaedeNavn } from './aarstid.js';

const KEY = 'slaederaes.v1', NAME_MAX = 14;
const SL = new Set(SLEDS.map((s) => s.id));
let mem = null; // virker også når telefonen ikke vil gemme noget
const load = () => { if (mem) return mem; try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const store = (o) => { const v = { ...load(), ...o }; try { localStorage.setItem(KEY, JSON.stringify(v)); mem = null; } catch (e) { mem = v; } };
const okColor = (c, i = 0) => (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c) ? c : PLAYER_COLORS[i % 8]);
const safeChar = (c) => (okChar(c) ? c : 'nisse');
const pick = (a) => a[Math.floor(Math.random() * a.length)], rnd = (n) => Math.floor(Math.random() * n);
const cleanName = (s, n = 24) => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, n);
export const fmtTime = (t) => { if (!(t >= 0) || !isFinite(t)) return '–'; const d = Math.floor(t * 10), m = Math.floor(d / 600), s = Math.floor(d / 10) % 60; return `${m}:${s < 10 ? '0' : ''}${s},${d % 10}`; };

// el('div.klasse', {attr}, børn...)  Tekst sættes altid som textContent.
function el(tag, props, ...kids) {
  const [t, ...cls] = tag.split('.'), e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
  if (props) for (const k in props) { const v = props[k]; if (v == null || v === false) continue;
    if (k === 'svg') e.innerHTML = v; else if (k === 'on') e.addEventListener('click', v); else if (k === 'css') for (const c in v) e.style.setProperty(c, v[c]);
    else e.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
  return e;
}
const ic = (s, cls = '') => el('i' + (cls ? '.' + cls : ''), { svg: s });

export function createUI(root, handlers = {}) {
  let cur = 'none', data = {}, layer = null, iconFn = null, muted = !!load().muted, disposed = false;
  let huds = [], mode = '', paused = null, helpEl = null, helpDone = null, pauseBtn = null;
  let lessons = [], skipBtn = null, itemTaught = 0;
  const TOUCH = navigator.maxTouchPoints > 0 || !(window.matchMedia && matchMedia('(pointer:fine)').matches), PHONE = TOUCH && Math.min(screen.width, screen.height) < 600;
  const SAME = PHONE ? 'Samme telefon' : 'Samme skærm', OWN = PHONE ? 'Hver sin telefon' : 'Hver sin skærm', ENHED = PHONE ? 'telefon' : 'skærm';
  const off = [], timers = new Set();
  const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); return t; };
  const call = (n, ...a) => { const f = handlers[n]; return f ? f(...a) : undefined; };
  const snd = (n) => call('onSound', n);
  const listen = (t, n, f, o) => { t.addEventListener(n, f, o); off.push(() => t.removeEventListener(n, f, o)); };

  root.classList.add('ui');

  // iOS: ingen zoom, markering, langt tryk eller gummi-rul
  for (const n of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart', 'dragstart'])
    listen(document, n, (e) => { if (!(e.target.closest && e.target.closest('input'))) e.preventDefault(); }, { passive: false });
  listen(document, 'touchmove', (e) => {
    const s = e.target.closest && e.target.closest('.scroll,.ov'); if (e.touches.length === 1 && e.target.closest && e.target.closest('.scrollx')) return; if (e.touches.length > 1 || !s || s.scrollHeight <= s.clientHeight + 1) { if (e.cancelable) e.preventDefault(); }
  }, { passive: false });
  listen(window, 'keydown', (e) => {
    if ((e.code === 'Escape' || e.code === 'KeyP') && !(e.target.closest && e.target.closest('input'))) {
      if (helpEl) return closeHelp(); if (paused) return setPaused(false); if (huds.length && cur === 'none') setPaused(true);
    }
  });

  // computer: Enter trykker på skærmens store knap, så man kan spille uden musen
  listen(window, 'keydown', (e) => {
    if (e.code !== 'Enter' && e.code !== 'NumpadEnter' || e.repeat || e.metaKey || e.ctrlKey || (e.target.closest && e.target.closest('button,input,a'))) return;
    const hvor = helpEl || [...root.querySelectorAll('.ov')].pop() || root, L = [...hvor.querySelectorAll('.kornu,.groen.stor,.groen')].filter((b) => !b.disabled && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden');
    if (L[0]) { e.preventDefault(); L[0].click(); }
  });

  // Portrætter: rigtige fra racers.js når de findes, ellers egne tegninger
  const picCache = new Map();
  function face(id, cls = '') {
    id = safeChar(id); const i = ic(charIcon(id), 'face' + (cls ? '.' + cls : '')); i.dataset.char = id; paintFace(i); return i;
  }
  function paintFace(i) {
    if (!iconFn) return;
    try {
      const id = i.dataset.char; if (famParts(id) && !famOk()) return; if (picCache.size > 160) picCache.clear(); if (!picCache.has(id)) { const r = iconFn(id, 160); picCache.set(id, typeof r === 'string' ? r : r && r.toDataURL ? r.toDataURL() : null); }
      const src = picCache.get(id); if (src) i.replaceChildren(el('img', { src, alt: '', draggable: 'false' }));
    } catch (e) { picCache.set(i.dataset.char, null); }
  }
  // Kan racers.js tegne familien endnu? To vidt forskellige koder skal give to forskellige billeder
  let famCan = null;
  function famOk() {
    if (famCan === null) try { const d = (id) => { const r = iconFn(id, 32); return typeof r === 'string' ? r : r.toDataURL(); }; famCan = d('f0000000') !== d('f2572357'); } catch (e) { famCan = false; }
    return famCan;
  }
  import('./racers.js').then((m) => { if (disposed || !m.racerIcon) return; iconFn = m.racerIcon; root.querySelectorAll('.face').forEach(paintFace); }).catch(() => {});

  const btn = (cls, svg, text, fn, extra) => el('button.b' + (cls ? '.' + cls : ''), { type: 'button', 'aria-label': extra && extra.label, on: (e) => { e.currentTarget.blur(); snd('klik'); fn(e); } }, el('span.bi', null, svg && ic(svg), text && el('span.bt', null, text)));
  const round = (svg, label, fn, cls = 'blaa') => btn('rund.' + cls, svg, null, fn, { label });
  const muteBtn = () => { const b = round(icon(muted ? 'lydfra' : 'lyd'), 'Lyd', () => setMuted(!muted)); b.dataset.mute = ''; return b; };
  function setMuted(v, silent) { muted = !!v; store({ muted }); root.querySelectorAll('[data-mute] i').forEach((i) => { i.innerHTML = icon(muted ? 'lydfra' : 'lyd'); }); if (!silent) call('onMute', muted); }
  const sign = (text, cls = '') => el('h1.skilt' + (cls ? '.' + cls : ''), null, el('span', null, text));
  // Kald lead; hvis skærmen ikke skiftede, gå selv til forsiden
  const leave = (h) => { const was = layer; call(h); if (layer === was && cur !== 'none') show('title'); };

  function mount(name, ...kids) {
    if (layer) layer.remove();
    layer = el('div.scr.s-' + name, null, ...kids); root.append(layer);
  }

  const BOTS = [0, 1, 3, 5, 7], SPEED = [['snegl', 'Rolig'], ['kor', 'Frisk'], ['raket', 'Vild']];
  const fixOpts = (o) => { o = o || {}; const b = Number.isFinite(+o.bots) ? +o.bots : 3; return { bots: BOTS.reduce((a, n) => (Math.abs(n - b) < Math.abs(a - b) ? n : a), 0), level: [0, 1, 2].includes(o.level) ? o.level : 0 }; };
  const savedOpts = () => fixOpts(load().opts);
  if (load().opts) later(() => call('onOpts', savedOpts()), 0);

  // ---------- familien: navne og udseende gemmes kun på denne telefon ----------
  const FAM_MAX = 8, KATEGORIER = [['hvem', 'hue', 'Hvem'], ['hud', 'hud', 'Hud'], ['haar', 'haar', 'Hår'], ['haarfarve', 'haarfarve', 'Hårfarve'], ['ansigt', 'ansigt', 'Ansigt'], ['hue', 'kvast', 'Hue'], ['troje', 'troje', 'Trøje'], ['sled', 'slaede', 'Slæde']];
  // [alder, hud, hår, hårfarve, ansigt, hue, trøje]
  const ROLLER = [['Barn', [0, 1, 5, 2, 0, 2, 3]], ['Mor', [1, 1, 1, 1, 0, 0, 0]], ['Far', [1, 1, 0, 1, 2, 0, 1]], ['Mormor', [2, 1, 4, 6, 1, 0, 4]], ['Morfar', [2, 1, 7, 6, 5, 0, 3]], ['Farmor', [2, 1, 2, 7, 1, 0, 5]], ['Farfar', [2, 1, 0, 7, 3, 0, 7]]];
  const KAEL = ['Snefnug', 'Lynet', 'Turbo', 'Vanten', 'Kakao', 'Stjerne', 'Raketten', 'Pebernød', 'Kometen', 'Istap']; // hvis man ikke skriver et navn
  let hold = { n: 2, sel: [] };
  function family() {
    const l = load().familie, seen = new Set(); if (!Array.isArray(l)) return [];
    return l.filter((m) => m && typeof m.id === 'string' && !seen.has(m.id) && seen.add(m.id) && okChar(m.char)).slice(0, FAM_MAX).map((m) => ({ id: m.id, name: cleanName(m.name).trim() || 'Mig', char: m.char, sled: SL.has(m.sled) ? m.sled : 'klassisk', helper: !!m.helper }));
  }
  const player = (m, i) => ({ fid: m.id, name: m.name, char: m.char, sled: m.sled, helper: !!m.helper, color: PLAYER_COLORS[i % 8] });
  /** Først den der spiller her, så resten af familien, og til sidst dyr og nisser */
  function savedPlayers(n = 1) {
    const d = load(), fam = family(), first = fam.find((m) => m.id === d.hvem) || fam[0], out = (first ? [first, ...fam.filter((m) => m !== first)] : []).slice(0, n).map(player), s = fam.length ? [] : d.players || [];
    for (let i = out.length; i < n; i++) {
      const o = s[i] || {}, used = new Set(out.map((p) => p.char)); let c = CHARACTERS.find((x) => x.id === o.char) || CHARACTERS[i % 8]; if (used.has(c.id)) c = CHARACTERS.find((x) => !used.has(x.id));
      out.push({ name: cleanName(o.name).trim() || c.name, char: c.id, sled: SL.has(o.sled) ? o.sled : SLEDS[i % 6].id, helper: !!o.helper, color: PLAYER_COLORS[i % 8] });
    }
    return out;
  }
  const kort = (m, { on, nr, fn, edit }) => el('div.fk' + (on ? '.on' : ''), nr ? { css: { '--pc': PLAYER_COLORS[nr - 1] } } : null, el('button.fkb', { type: 'button', 'aria-label': m.name, 'aria-pressed': String(!!on), on: () => { snd('vaelg'); fn(); } }, face(m.char), el('span.fkn', null, m.name)), nr ? el('b.fknr', null, String(nr)) : null, edit && el('button.fkr', { type: 'button', 'aria-label': 'Ret ' + m.name, on: () => { snd('klik'); edit(); } }, ic(icon('blyant'))));
  const nytKort = (t, fn) => el('div.fk.ny', null, el('button.fkb', { type: 'button', 'aria-label': t, on: () => { snd('klik'); fn(); } }, ic(icon('plus'), 'face0'), el('span.fkn', null, t)));
  function confirmBox(text, yes, fn) {
    closeHelp(); helpEl = el('div.ov', { role: 'dialog', 'aria-label': text }, el('div.ovi', null, sign(text), btn('groen.stor', icon('hue'), 'Behold', closeHelp), btn('roed', icon('slet'), yes, () => { closeHelp(); fn(); }))); root.append(helpEl);
  }
  function savePlayers(list) { const old = load().players || []; list.forEach((p, i) => { old[i] = { name: p.name, char: p.char, sled: p.sled, helper: !!p.helper }; }); store({ players: old.slice(0, 4) }); }

  // ---------- valgene: bane, modstandere og fart samlet ét sted, så de ikke fylder på vejen til løbet ----------
  // Årstiden vælger man selv. Har man ikke valgt, følger den kalenderen. Hver årstid husker sin egen bane
  const aarstid = () => { const a = load().aar; return a ? okAar(a) : kalender(); };
  const iAar = (a) => lastCourses.filter((c) => c.aar === a);
  const lbane = (a = aarstid()) => { const b = (load().baner || {})[a] || load().bane, L = iAar(a); return b === 'cup' || L.some((c) => c.id === b) ? b : (L[0] || {}).id || 'by'; };
  const gemBane = (id, a = aarstid()) => store({ baner: { ...load().baner, [a]: id } });
  const baner = (a = aarstid()) => iAar(a).map((x) => [x.id, coursePic(x.theme), x.name, x.tagline]).concat([['cup', icon('pokal'), 'Pokalen', iAar(a).length > 2 ? 'Alle fire baner' : 'Begge baner']]);
  const aarValg = () => AAR.map(([id, n]) => [id, aarPic(id), n]);
  const vaelgAar = () => ark('Hvilken årstid?', 'aarv', aarValg(), aarstid(), (a) => { store({ aar: a }); call('onAar'); show('title', data); });
  /** Alle valg på ét ark. Et tryk vælger, og det gælder, når arket lukkes. {course, opts, ekstra, onCourse} kommer fra holdet, ellers er det det, der er gemt på telefonen */
  function valg({ course, opts, ekstra, onCourse, aar: a0 } = {}) {
    closeHelp(); const foer = { aar: a0 || aarstid(), course: course || lbane(), ...fixOpts(opts || savedOpts()) }, o = { ...foer };
    const raekke = (t, k, cls, items) => el('div.vr', null, el('h3', null, t), el('div.vrv.' + cls, null, items.map(([v, pic, n]) => { const b = el('button.vb', { type: 'button', 'aria-label': n, 'aria-pressed': String(v === o[k]), on: () => { snd('vaelg'); o[k] = v; if (k === 'aar') { o.course = v === foer.aar ? foer.course : lbane(v); const ny = baneRk(); bRk.replaceWith(ny); bRk = ny; } for (const q of b.parentNode.children) q.setAttribute('aria-pressed', String(q === b)); } }, ic(pic), el('span', null, n)); return b; })));
    const baneRk = () => raekke('Bane', 'course', 'v4', baner(o.aar)); let bRk = baneRk();
    const me = el('div.ov.valgark', { role: 'dialog', 'aria-label': 'Valg', on: (e) => { if (e.target === e.currentTarget) closeHelp(); } }, el('div.ovi', null, sign('Valg'),
      el('div.vk.scroll', null, raekke('Årstid', 'aar', 'v44', aarValg()), bRk, raekke(ekstra ? 'Flere med i løbet' : 'Modstandere', 'bots', 'v5', BOTS.map((n) => [n, crowdPic(n), n ? String(n) : 'Ingen'])), raekke('Fart', 'level', 'v3', SPEED.map(([i, t], n) => [n, icon(i), t])), kanApp() && !ekstra && btn('blaa.fuldk', icon('hjem'), 'Spil i fuld skærm', hjemme)),
      el('div.raekke', null, muteBtn(), round(icon('hjaelp'), 'Sådan gør du', () => { closeHelp(); openHelp(); }), btn('groen.stor', icon('ok'), 'Færdig', closeHelp))));
    root.append(helpEl = me); helpDone = () => {
      const ny = o.aar !== foer.aar; if (ny) store({ aar: o.aar }); if (ny || o.course !== foer.course) { gemBane(o.course, o.aar); if (onCourse) { store({ aar: o.aar }); onCourse(o.course); } }
      if (ny && !onCourse) { call('onAar'); if (cur === 'title') show('title', data); }
      if (o.bots !== foer.bots || o.level !== foer.level) { const n = { bots: o.bots, level: o.level }; store({ opts: n }); call('onOpts', n); }
    };
  }
  // Som app på hjemmeskærmen er der ingen adresselinje
  const APP = !!navigator.standalone || !!(window.matchMedia && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches), IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  let spoerg = null; listen(window, 'beforeinstallprompt', (e) => { e.preventDefault(); spoerg = e; });
  const kanApp = () => TOUCH && !APP && /^https?:$/.test(location.protocol);
  function hjemme() {
    store({ hjemme: 1 }); if (spoerg) { const e = spoerg; spoerg = null; closeHelp(); e.prompt(); return; }
    const DEL = '<svg viewBox="0 0 24 24" fill="none" stroke="#1f7ae0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9H6v12h12V9h-2M12 15V3M8.500 6 12 2.500 15.500 6"/></svg>', PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="#0a2545" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>', PRIK = '<svg viewBox="0 0 24 24" fill="#0a2545"><circle cx="5" cy="12" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="19" cy="12" r="2.200"/></svg>';
    const inde = IOS && !/Safari\//.test(navigator.userAgent), trin = inde ? [[PRIK, 'Åbn først siden i Safari']] : []; // åbnet inde i en anden app
    trin.push(...(IOS ? [[DEL, 'Tryk på Del. Kan du ikke se den, så tryk først på de tre prikker'], [PLUS, 'Rul ned, og vælg “Føj til hjemmeskærm”'], [`<img src="billeder/ikon.png" alt="">`, 'Tryk “Tilføj”, og åbn spillet på ikonet']] : [[PRIK, 'Tryk på menuen med de tre prikker'], [PLUS, 'Vælg “Føj til startskærm”'], [`<img src="billeder/ikon.png" alt="">`, 'Åbn spillet på ikonet']]));
    closeHelp(); root.append(helpEl = el('div.ov.hjemme', { role: 'dialog', 'aria-label': 'Spil i fuld skærm', on: (e) => { if (e.target === e.currentTarget) closeHelp(); } }, el('div.ovi', null, sign('Spil i fuld skærm'), el('div.kmk', null, el('p', null, 'Læg spillet på hjemmeskærmen, så forsvinder adresselinjen'), el('ol.trin3', null, trin.map(([p, t]) => el('li', null, ic(p), el('span', null, t))))), btn('groen.stor', icon('ok'), 'Forstået', closeHelp))));
  }
  const valgKnap = (o) => round(icon('valg'), 'Valg', () => valg(o));
  /** Et ark med store billeder. Et tryk vælger og lukker. */
  function ark(title, cls, items, now, pickIt) {
    closeHelp(); helpEl = el('div.ov.arket', { role: 'dialog', 'aria-label': title, on: (e) => { if (e.target === e.currentTarget) closeHelp(); } }, el('div.ovi', null, sign(title),
      el('div.arkv.' + cls, null, items.map(([v, pic, t, sub]) => el('button.av', { type: 'button', 'aria-pressed': String(v === now), 'aria-label': t, on: () => { snd('vaelg'); closeHelp(); pickIt(v); } }, ic(pic, 'avp'), el('span.avt', null, t), sub && el('span.avs', null, sub), v === now && ic(icon('ok'), 'avo')))),
      round(icon('tilbage'), 'Tilbage', closeHelp)));
    root.append(helpEl);
  }

  // ---------- skærme ----------
  const screens = {
    title() {
      const me = savedPlayers(1); if (!(load().players || [])[0]) savePlayers(me); call('onPreview', { char: me[0].char, sled: me[0].sled, index: 0, color: me[0].color });
      const kendt = family().length > 0 || data.kendt; // første gang er der ikke andet at tage stilling til end at køre
      mount('title',
        el('div.logo-w', null, ic(logo(true), 'lg-s'), ic(logo(false), 'lg-b')),
        el('div.hjoerne', null, kendt ? el('button.mig', { type: 'button', 'aria-label': 'Hvem er du?', on: () => { snd('klik'); show('familie'); } }, face(me[0].char), el('span', null, me[0].fid ? me[0].name : 'Hvem?')) : el('span'), el('div.hjr', null, btn('aark', icon(aarstid()), AAR.find((x) => x[0] === aarstid())[1], vaelgAar, { label: 'Skift årstid' }), valgKnap())),
        el('div.gaa', null, btn('stor.roed.kornu', icon('kor'), 'Kør nu', () => call('onQuick')), btn('blaa.smn', crowdPic(2), 'Kør sammen', () => show('sammen', { kode: kodeOk = !!data.kode }))));
    },
    sammen() {
      mount('local', el('div.top', null, round(icon('tilbage'), 'Tilbage', () => leave('onTitle')), sign('Kør sammen')),
        el('div.midt.lodret', null, el('div.pladser.sid', null, btn('gul.plads', icon('sammen'), 'Vi deler denne ' + ENHED, () => show('local')), btn('blaa.plads', icon('hversin'), 'Vi har ' + OWN.toLowerCase(), () => call('onOnline')))));
    },
    inviteret() { // åbnet via et link: se hvem der venter, og ét tryk så er man med
      call('onPreview', { ...data.mig, index: 0 });
      mount('inviteret', el('div.top', null, round(icon('hjem'), 'Til forsiden', () => leave('onLeave')), sign('Du er inviteret!')), el('div.midt'),
        el('div.bakke', null, el('div.hvem', null, data.vaert && face(data.vaert.char), el('p.alle', { 'aria-live': 'polite' }, data.vaert ? `${cleanName(data.vaert.name)} vil køre slæderæs med dig` : 'Kom med til slæderæs')), btn('groen.stor', icon('kor'), 'Kør med', () => call('onKoerMed'))));
    },
    local() { // to små valg, ét ad gangen: hvor mange, og hvordan I sidder
      const n = data.n, port = innerHeight > innerWidth, c = ['', '', 'roed', 'gul', 'blaa'];
      mount('local', el('div.top', null, round(icon('tilbage'), 'Tilbage', () => (n ? show('local') : show('sammen', { kode: kodeOk }))), sign(n ? 'Hvordan sidder I?' : 'Hvor mange er I?')),
        el('div.midt', null, el('div.pladser' + (n ? '.sid' : ''), null, n
          ? [true, false].map((f) => btn((f ? 'gul' : 'blaa') + '.plads', seatPic(n, f, port), f ? 'Over for hinanden' : 'Ved siden af', () => call('onLocal', n, f)))
          : [2, 3, 4].map((k) => btn(c[k] + '.plads.antal', crowdPic(k), String(k), () => show('local', { n: k }), { label: k + ' spillere' })))));
    },
    // Hvem spiller på denne telefon? Hele familien som store portrætter
    familie() {
      const fam = family(), me = savedPlayers(1)[0], via = data.via, lobby = data.lobby;
      const choose = (m) => { store({ hvem: m.id }); const p = savedPlayers(1); if (via === 'setup') call('onSetupDone', p); else leave('onTitle'); };
      const back = () => (via === 'setup' && lobby ? call('onSetupDone', savedPlayers(1)) : leave('onTitle'));
      call('onPreview', { char: me.char, sled: me.sled, index: 0, color: me.color });
      mount('familie', el('div.top', null, round(icon('tilbage'), 'Tilbage', back), sign('Hvem er du?')),
        el('div.fam.scroll' + (fam.length ? '' : '.tomt'), null, fam.map((m) => kort(m, { on: m.id === me.fid, fn: () => choose(m), edit: () => show('person', { id: m.id, via, lobby }) })),
          fam.length < FAM_MAX && nytKort(fam.length ? 'Ny' : 'Lav dig selv', () => show('person', { via, lobby })),
          !fam.length && kort({ name: me.name, char: me.char }, { on: true, fn: () => (via === 'setup' ? call('onSetupDone', savedPlayers(1)) : leave('onTitle')) })));
    },
    // Lav eller ret én person. Figuren står i 3D over bakken
    person() {
      const old = family().find((m) => m.id === data.id), ctx = data, p = old ? { ...old } : { id: 'm' + Date.now().toString(36) + rnd(1e4).toString(36), name: '', char: famId([0, rnd(3), pick([0, 1, 2, 3, 5, 6]), rnd(6), 0, 2, rnd(8)]), sled: SLEDS[family().length % 6].id, helper: false };
      let tab = famParts(p.char) ? 'hvem' : 'dyr', lastFam = famParts(p.char) ? p.char : famId([0, 1, 5, 2, 0, 2, 0]), role = '';
      const color = PLAYER_COLORS[0], preview = () => call('onPreview', { char: p.char, sled: p.sled, index: 0, color });
      const inp = el('input', { type: 'text', maxlength: NAME_MAX, placeholder: 'Navn', 'aria-label': 'Navn', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done' });
      inp.value = p.name; inp.addEventListener('input', () => { p.name = cleanName(inp.value).trim(); }); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); }); inp.addEventListener('blur', () => window.scrollTo(0, 0));
      const tabsEl = el('div.kat.scrollx', { role: 'tablist' }), grid = el('div.gitter');
      const setChar = (c) => { p.char = c; if (famParts(c)) lastFam = c; snd('vaelg'); preview(); draw(); };
      const opt = (cls, on, label, kid, fn, text) => el('button.brik' + cls, { type: 'button', 'aria-label': label, 'aria-pressed': String(on), on: fn }, kid, text && el('span.brt', null, text));
      const draw = () => {
        const v = famParts(p.char), KATEGORI = KATEGORIER.map((k) => (k[0] === 'sled' ? [k[0], 'saede', aar.N.slaede] : k)), cats = v ? KATEGORI : [KATEGORI[0], ['dyr', 'hue', 'Figur'], KATEGORI[7]];
        if (!cats.some((k) => k[0] === tab)) tab = 'hvem';
        const sx = tabsEl.scrollLeft;
        tabsEl.replaceChildren(...cats.map(([k, pic, t]) => el('button.katb', { type: 'button', role: 'tab', 'aria-selected': String(k === tab), on: () => { tab = k; snd('klik'); draw(); } }, ic(icon(pic)), el('span', null, t))));
        tabsEl.scrollLeft = sx; const at = tabsEl.querySelector('[aria-selected=true]'); if (at) { const x = at.offsetLeft - tabsEl.offsetLeft; if (x < sx + 30) tabsEl.scrollLeft = x - 70; else if (x + at.offsetWidth > sx + tabsEl.clientWidth - 30) tabsEl.scrollLeft = x + at.offsetWidth + 70 - tabsEl.clientWidth; }
        grid.className = 'gitter t-' + tab;
        const f = FAM.findIndex((k) => k.id === (tab === 'hvem' ? 'alder' : tab)), dots = { hud: HUD, haarfarve: HAARFARVE, troje: TROJE }[tab];
        grid.replaceChildren(...(tab === 'hvem' ? ROLLER.map(([t, look]) => { const c = famId(look.map((x, k) => (k === 1 && v ? v[1] : x)));
          return opt('.rolle', role === t || (!role && p.name === t && !!v), t, face(c), () => { role = t; if (!p.name || ROLLER.some((r) => r[0] === p.name)) { p.name = t === 'Barn' ? '' : t; inp.value = p.name; } setChar(c); }, t); })
            .concat(opt('.rolle', !v, 'Dyr og nisser', face('bjorn'), () => { role = ''; tab = 'dyr'; setChar(v ? 'bjorn' : p.char); }, 'Dyr'))
          : tab === 'dyr' ? CHARACTERS.map((x) => opt('', p.char === x.id, x.name, face(x.id), () => setChar(x.id)))
          : tab === 'sled' ? SLEDS.map((x) => opt('', p.sled === x.id, slaedeNavn(x.id), ic(sledIcon(x.id)), () => { p.sled = x.id; snd('vaelg'); preview(); draw(); }))
          : Array.from({ length: FAM[f].n }, (_, n) => { const w = v.slice(); w[f] = n; const c = famId(w); return opt(dots ? '.prikv' : '', v[f] === n, FAM[f].name + ' ' + (n + 1), dots ? el('i.farve', { css: { background: dots[n] } }) : face(c), () => setChar(c)); })));
      };
      const help = el('button.hjaelp', { type: 'button', 'aria-pressed': String(!!p.helper), on: () => { p.helper = !p.helper; snd('vaelg'); help.setAttribute('aria-pressed', String(p.helper)); } }, ic(icon('hjaelper')), el('span', null, 'Hjælp mig med at styre'), ic(icon('ok'), 'flue'));
      const back = () => (ctx.via === 'multi' ? show('setup', { videre: true }) : show('familie', { via: ctx.via, lobby: ctx.lobby }));
      const done = () => {
        const fam = family(), k = fam.findIndex((m) => m.id === p.id); if (!p.name) p.name = pick(KAEL.filter((n) => !fam.some((m) => m.name === n)));
        if (k < 0) fam.push(p); else fam[k] = p; store({ familie: fam.slice(0, FAM_MAX) });
        if (!load().hvem || (k < 0 && ctx.via !== 'multi')) store({ hvem: p.id });
        if (ctx.first) return call('onPersonDone'); if (ctx.via === 'multi') { if (hold.sel.length < hold.n) hold.sel.push(p.id); return show('setup', { videre: true }); }
        if (ctx.via === 'setup') { store({ hvem: p.id }); return call('onSetupDone', savedPlayers(1)); } show('familie');
      };
      const start = JSON.stringify(p); // går man tilbage, er det man har lavet gemt
      const wipe = () => { store({ familie: family().filter((m) => m.id !== p.id) }); if (load().hvem === p.id) store({ hvem: (family()[0] || {}).id }); back(); };
      mount('setup.s-person', el('div.top', null, !ctx.first && round(icon('tilbage'), 'Tilbage', () => (JSON.stringify(p) !== start ? done() : back())), el('label.navn', { css: { '--pc': color } }, inp, ic(icon('blyant'), 'navnb'))),
        el('div.fri', null, el('div.fria', null, round(icon('terning'), 'Overrask mig', () => { const v = famParts(p.char) || famParts(lastFam); role = ''; setChar(famId(FAM.map((k, n) => (n === 0 ? v[0] : n === 4 ? (Math.random() < 0.6 ? 0 : rnd(k.n)) : rnd(k.n))))); }, 'gul'), old && !ctx.first && round(icon('slet'), 'Slet', () => confirmBox(`Slet ${p.name}?`, 'Slet', wipe), 'roed'), help)),
        el('div.bakke', null, tabsEl, grid, btn('groen.stor', icon('ok'), 'Færdig', done)));
      draw(); preview();
    },
    // Flere på samme telefon: tryk på dem der kører, i rækkefølge. Én spiller bruger familieskærmen
    setup() {
      if (!data.videre) { const n = Math.max(1, data.max || (data.players || []).length || 1); if (n === 1) return show('familie', { via: 'setup', lobby: prev === 'lobby' }); hold = { n, sel: [] }; }
      const all = family().concat(CHARACTERS.map((c, i) => ({ id: c.id, name: c.name, char: c.id, sled: SLEDS[i % 6].id, helper: false }))), fam = family().length;
      hold.sel = hold.sel.filter((id) => all.some((m) => m.id === id)).slice(0, hold.n);
      const who = (id) => all.find((m) => m.id === id), full = hold.sel.length === hold.n;
      const toggle = (m) => { const k = hold.sel.indexOf(m.id); if (k >= 0) hold.sel.splice(k, 1); else if (hold.sel.length < hold.n) hold.sel.push(m.id); else return; snd('vaelg'); if (k < 0) call('onPreview', { char: m.char, sled: m.sled, index: 0, color: PLAYER_COLORS[hold.sel.length - 1] }); show('setup', { videre: true }); };
      const card = (m) => { const k = hold.sel.indexOf(m.id); return kort(m, { on: k >= 0, nr: k >= 0 ? k + 1 : 0, fn: () => toggle(m) }); };
      mount('hvem', el('div.top', null, round(icon('tilbage'), 'Tilbage', () => show('local', { n: hold.n })), sign('Hvem kører?')),
        el('div.pladsr', null, Array.from({ length: hold.n }, (_, k) => { const m = who(hold.sel[k]); return el('div.plr' + (m ? '' : k === hold.sel.length ? '.nu' : '.tom'), { css: { '--pc': PLAYER_COLORS[k] } }, el('span.plf', null, m ? face(m.char) : el('b', null, String(k + 1))), el('span.pln', null, m ? m.name : 'Spiller ' + (k + 1))); })),
        el('div.bakke', null, el('div.fam.lille.scroll', null, all.slice(0, fam).map(card), fam < FAM_MAX && nytKort('Ny', () => show('person', { via: 'multi' })), all.slice(fam).map(card)),
          full ? el('div.raekke', null, valgKnap({ ekstra: true }), btn('groen.stor', icon('start'), 'Kør!', () => { call('onSetupDone', hold.sel.map((id, i) => player(who(id), i))); })) : el('div.vent2', null, `Spiller ${hold.sel.length + 1}, tryk på din figur`)));
    },
    online() {
      const st = data.status || 'connecting', rooms = data.rooms || [], ready = st === 'ready';
      const msg = { connecting: data.web ? 'Samler holdet' : 'Leder efter venner', unavailable: 'Det virker ikke her. Prøv “' + SAME + '”.', offline: 'Der er ingen forbindelse. Vi prøver igen, når nettet er der.', fuldt: 'Holdet er fuldt. I kan være 8.' }[st];
      mount('online', el('div.top', null, round(icon('tilbage'), 'Tilbage', () => leave('onLeave')), sign(OWN)),
        el('div.panel.scroll', null,
          msg ? el('div.besked' + (st === 'connecting' ? '.venter' : ''), null, ic(icon('hversin')), el('p', null, msg)) :
          rooms.length ? rooms.map((r) => { const full = r.count >= r.max; return el('button.rum', { type: 'button', disabled: full || r.racing, on: () => { snd('klik'); call('onJoinRoom', r.id); } }, ic(icon('slaede')), el('span.rn', null, cleanName(r.name) || 'Slædehold'), el('span.ra', null, r.racing ? 'Kører nu' : full ? 'Fuldt' : `${+r.count || 0} af ${+r.max || 0}`)); }) :
          el('div.besked', null, ic(icon('hversin')), el('p', null, 'Ingen hold endnu. Start et, så kan de andre komme med.'))),
        el('div.bund', null, ready ? btn('groen.stor', icon('plus'), 'Start et hold', () => call('onCreateRoom')) : st !== 'connecting' && btn('gul.stor', icon('sammen'), SAME, () => show('local'))));
    },
    lobby() {
      const stl = (p) => (data.stil ? data.stil.rows.find((q) => q.id === p.id) : null);
      const ps = data.players || [], h = !!data.isHost, cs = data.courses || lastCourses, c = data.cup ? 'cup' : data.course;
      const o = fixOpts(data.opts), navn = c === 'cup' ? 'Pokalen' : (cs.find((x) => x.id === c) || {}).name || '';
      const andre = ps.filter((p) => !p.me), klar = andre.filter((p) => p.ready !== false), vaert = ps.find((p) => p.host), nv = (p) => cleanName(p.name) || 'Den anden', vent = (t) => el('div.vent', null, el('span', null, t));
      if (data.invite && !andre.length && !data.gaest) { // alene: her er der kun én ting at gøre, nemlig at få den anden med
        const url = data.invite; if (!inv || inv.url !== url) { inv?.luk(); inv = { url, ...kodeArk(url) }; }
        return mount('inviter', el('div.top', null, round(icon('tilbage'), 'Tilbage', () => leave('onLeave')), sign('Få en ven med')),
          el('div.saeder', null, ps.map((p) => el('div.medl.mig', { css: { '--pc': okColor(p.color, 0) } }, face(p.char), el('span', null, 'Dig'))), el('div.medl.tom', null, el('i.face', null, '?'), el('span', null, 'Din ven')), el('div.vent', null, el('span', null, data.off ? 'Ingen forbindelse. Vi prøver igen' : 'Venter på din ven'))),
          el('div.midt.scroll', null, inv.el), btn('blaa.kodek', icon('blyant'), 'Har du selv fået en kode?', tastKode));
      }
      const besked = data.off ? 'Ingen forbindelse. Vi prøver igen' : data.waiting ? 'De andre kører nu. Du er med i næste løb' : !andre.length ? 'Din ven er her ikke endnu. Bed om at få spillet åbnet på den anden ' + ENHED : !h ? `${nv(vaert || {})} starter løbet for jer alle` : !klar.length ? 'Din ven er på vej' : '';
      mount('lobby', el('div.top', null, round(icon('tilbage'), 'Forlad holdet', () => leave('onLeave')), sign(h ? 'Holdet' : 'Du er med!'), h && data.invite && andre.length > 0 && btn('gul.inviter', icon('plus'), 'Få flere med', () => kommed(data.invite))),
        el('div.hold.scroll', null, ps.map((p, i) => el('div.medl' + (p.me ? '.mig' : '') + (p.ready === false ? '.ikke' : ''), { css: { '--pc': okColor(p.color, i) } }, face(p.char), p.host && ic(icon('krone'), 'kr'), el('span', null, p.ready === false && !p.me ? 'På vej…' : cleanName(p.name) || 'Ukendt'), stl(p) && el('small.pt', null, stl(p).nr === 1 && ic(icon('pokal')), `${stl(p).point} point`),
            p.me && el('button.ret', { type: 'button', 'aria-label': 'Skift figur', on: () => { snd('klik'); call('onLobbyEdit'); } }, ic(icon('blyant')))))),
        data.gaest && !andre.length && el('div.enlig', null, btn('gul.stor', icon('plus'), 'Inviter selv', () => call('onInviter'))),
        el('div.bakke', null, el('div.plan', null, [navn, o.bots ? o.bots + ' ekstra' : '', SPEED[o.level][1]].filter(Boolean).join('  ·  ')),
          h && !besked && el('p.alle', null, klar.length < andre.length ? 'Én er stadig på vej' : 'Tryk Kør, så starter løbet hos jer alle'),
          h && (andre.length || !data.gaest) ? el('div.raekke', null, valgKnap({ course: c, aar: data.aar, opts: o, ekstra: true, onCourse: (id) => call('onLobbyCourse', id) }), besked && (!klar.length && andre.length || data.off) ? vent(besked) : btn('groen.stor', icon('start'), 'Kør!', () => call('onLobbyStart'))) : vent(besked)));
    },
    results() {
      const st = data.stil && data.stil.rows && data.stil.rows.length > 1 ? data.stil : null;
      const rows = (data.rows || []).slice().sort((a, b) => (a.place || 99) - (b.place || 99)), cup = data.cup, final = !!data.final;
      const me = rows.find((r) => r.me), solo = rows.filter((r) => r.me).length === 1;
      const one = rows.length === 1, head = one && !cup ? (data.rekord === true ? 'Ny bedste tid!' : 'I mål!') : final && cup ? 'Pokalen er kørt!' : solo && me && me.place === 1 ? 'Du kom først hjem!' : solo && me ? `Du blev nummer ${me.place}` : rows[0] ? `${cleanName(rows[0].name)} kom først hjem!` : 'I mål!';
      const pts = (r) => (r.live === false ? 'På vej hjem' : cup && r.total != null && (!st || final) ? `${r.total} point` : fmtTime(r.time));
      const pod = [1, 0, 2].map((k) => rows[k] && el('div.pod.p' + (k + 1) + (rows[k].me ? '.mig' : ''), { css: { '--pc': okColor(rows[k].color, k) } }, k === 0 && !one && ic(icon(final && cup ? 'pokal' : 'krone'), 'top1'), face(rows[k].char), el('span.pn', null, cleanName(rows[k].name)), el('div.trin', null, !one && el('b', null, String(k + 1)), el('small', null, pts(rows[k])))));
      const next = data.canContinue && !final, guestWait = !data.waiting && cup && !final && !data.canContinue;
      mount('results', el('div.top.c', null, sign(head), data.rekord === true && !(one && !cup) && el('div.lob.rek', null, 'Ny bedste tid!'), typeof data.duel === 'string' && data.duel && el('div.lob.duel', null, cleanName(data.duel, 60)), cup && el('div.lob', null, `Bane ${cup.race} af ${cup.of}`), kanApp() && !load().hjemme && !data.waiting && !cup && !st && !data.foto && btn('blaa.fuldk', icon('hjem'), 'Spil i fuld skærm', hjemme)),
        el('div.podie' + (one ? '.ene' : ''), null, pod),
        el('div.bakke' + (data.snemand && !st ? '.medsne' : ''), null, !st && snowman(data.snemand), st ? tavle(st, !data.hold || data.canContinue) : rows.length > 3 && el('div.liste.scroll', null, rows.slice(3).map((r, i) => el('div.rk' + (r.me ? '.mig' : ''), { css: { '--pc': okColor(r.color, i + 3) } }, el('b', null, String(r.place || i + 4)), face(r.char), el('span', null, cleanName(r.name)), el('small', null, pts(r))))),
          data.foto && el('button.polaroid', { type: 'button', 'aria-label': 'Se og send billedet', on: () => { snd('klik'); billede(data.foto, data.klip); } }, el('img', { src: data.foto, alt: '' }), el('span', null, 'Løbets sjoveste øjeblik'), ic(icon('frem'))),
          data.waiting || guestWait ? el('div.raekke', null, round(icon('hjem'), 'Til forsiden', () => call('onMenu')), el('div.vent', null, el('span', null, guestWait ? 'Værten starter næste bane' : 'Venter på de andre'))) :
          el('div.raekke', null, round(icon('hjem'), 'Til forsiden', () => call('onMenu')), next ? btn('groen.stor', icon('frem'), 'Næste bane', () => call('onNext')) : btn('groen.stor', icon('igen'), 'Kør igen', () => call('onAgain')), !next && round(icon('bane'), 'Vælg en anden bane', () => (data.hold ? call('onNext') : ark('Hvilken bane?', 'baner2', baner(), lbane(), (v) => { gemBane(v); call('onStart'); }))))));
      if (prev !== 'results') { layer.classList.add('laast'); const l = layer; later(() => l.classList.remove('laast'), 1100); } // et sidste hop må ikke starte et nyt løb
      const mine = layer.querySelector('.rk.mig'); if (mine) mine.parentNode.scrollTop = mine.offsetTop - mine.parentNode.offsetTop - 48;
    },
    klip() { // løbets sjoveste øjeblik: ét tryk hvor som helst går videre
      mount('klip', el('button.klipt', { type: 'button', 'aria-label': 'Spring over', on: () => call('onKlip') }, el('span.klipo', null, 'Løbets sjoveste øjeblik'), el('span.klipn', null, el('b', null, data.tekst), el('small', null, 'Tryk for at gå videre'))));
    },
    klar() {
      mount('klar', el('div.top.c', null, sign('Nu kan du køre!')),
        el('div.kan', null, ['styr', 'hop', 'duk', 'gave'].map((k) => el('div.kanp', null, ic(TOUCH ? lessonPic(k) : keyPic(k)), ic(icon('ok'), 'kf')))),
        el('div.bund', null, btn('groen.stor', icon(family().length ? 'frem' : 'hue'), family().length ? 'Videre' : 'Lav dig selv', () => call('onPracticeDone'))));
    },
    none() { if (layer) layer.remove(); layer = null; },
  };
  /** Stillingen: hvem fører samlet, når man har kørt flere runder sammen */
  function tavle(st, kan) {
    let sikker = false; const nul = kan && st.n > 1 && el('button.nulst', { type: 'button', 'aria-label': 'Start stillingen forfra', on: (e) => { snd('klik'); const k = e.currentTarget; if (!sikker) { sikker = true; k.textContent = 'Sikker?'; return later(() => { sikker = false; k.textContent = 'Nulstil'; }, 3000); } call('onNulstil'); box.classList.add('nul'); later(() => { data.stil = null; if (cur === 'results') screens.results(); }, 350); } }, 'Nulstil');
    const box = el('div.tavle', null, el('div.tvh', null, ic(icon('pokal')), el('div', null, el('b', null, st.n > 1 ? `Stilling efter ${st.n} runder` : 'Stillingen'), el('small', null, cleanName(st.tekst, 40))), nul),
      el('div.liste.scroll', null, st.rows.map((r, i) => el('div.rk.tv' + (r.me ? '.mig' : '') + (r.nr === 1 ? '.nr1' : ''), { css: { '--pc': okColor(r.color, i), '--flyt': (r.flyt || 0) * 48 + 'px' } }, el('b', null, String(r.nr)), face(r.char), el('span', null, cleanName(r.name)), r.sejre > 0 && el('em', { 'aria-label': `Vundet ${r.sejre}` }, ic(icon('krone')), String(r.sejre)), el('small.plus', null, r.plads ? `+${r.plus}` : ''), el('strong', null, `${r.point}`, el('small', null, ' point'))))));
    return box;
  }
  // Familiens snemand: peberkagerne samles på tværs af løb
  function snowman(o) {
    if (!o || typeof o !== 'object') return null;
    const n = (v) => Math.max(0, Math.round(+v || 0)), a = n(o.after), g = Math.max(1, n(o.goal)), pct = (v) => clamp((v / g) * 100, 0, 100) + '%', nyt = typeof o.nyt === 'string' && o.nyt;
    const text = nyt ? `Ny del til familiens ${aar.N.mand}: ${cleanName(nyt)}!` : `I alt ${a} ${aar.N.kage[a === 1 ? 0 : 1]}.` + (o.name ? ` Næste: ${cleanName(o.name)}` : '');
    return el('div.sne' + (nyt ? '.nyt' : ''), null, ic(aar.vinter ? charIcon('snemand') : icon(aar.nu)), el('div.snt', null, el('span', null, text), el('div.snb', null, el('div', { css: { '--fra': nyt ? '0%' : pct(n(o.before)), '--til': nyt ? '100%' : pct(a) } }))));
  }
  let lastCourses = [], kodeOk = false;
  /** Billedet stort. Det forlader kun telefonen, når man selv sender det */
  function billede(url, tekst) {
    closeHelp(); const send = btn('groen.stor', icon('frem'), 'Send billede', async () => {
      const b = call('onFoto'); if (!b) return; const f = new File([b], 'slaederaes.jpg', { type: 'image/jpeg' }); try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e && e.name === 'AbortError') return; }
      const a = el('a', { href: url, download: 'slaederaes.jpg' }); root.append(a); a.click(); a.remove(); });
    root.append(helpEl = el('div.ov.fotoark', { role: 'dialog', 'aria-label': tekst, on: (e) => { if (e.target === e.currentTarget) closeHelp(); } }, el('div.ovi', null, el('img', { src: url, alt: tekst }), el('div.raekke', null, round(icon('tilbage'), 'Tilbage', closeHelp), round(icon('igen'), 'Se det igen', () => { closeHelp(); call('onSeIgen'); }), send))));
  }
  let inv = null;
  /** Scan, tast fem tal, eller send linket (telefonens delemenu har også AirDrop) */
  function kodeArk(url) {
    const qr = el('div.qr', { role: 'img', 'aria-label': 'Kode til at scanne' }), tal = el('div.tal', { 'aria-live': 'polite' }, '· · · · ·'); let s = null, gone = false;
    const node = el('div.kodeark', null, el('div.langt', null, btn('groen.stor.del', icon('frem'), 'Send link til en ven', () => invite(url)), el('p', null, 'Din ven trykker på linket og er med')),
      el('div.kmk', null, el('h3', null, 'Sidder I sammen?'), qr, el('div.kmt', null, el('p', null, 'Peg kameraet på den anden ' + ENHED + ' mod mærket')), el('div.kmt.koden', null, el('p', null, 'Eller tryk “Kør sammen” på den anden ' + ENHED + ', og tast koden'), tal)));
    import('../vendor/qrcode.mjs').then(({ default: Q }) => { const q = Q(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 3} ${y + 3}h1v1h-1z`; qr.innerHTML = `<svg viewBox="0 0 ${n + 6} ${n + 6}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`; }).catch(() => qr.remove());
    Promise.resolve(call('onShort')).then((q) => { if (gone) return q.close(); s = q; tal.textContent = q.code.slice(0, 2) + ' ' + q.code.slice(2); }).catch(() => { node.querySelector('.koden')?.remove(); });
    return { el: node, luk: () => { gone = true; s?.close(); } };
  }
  function kommed(url) {
    closeHelp(); const k = kodeArk(url);
    root.append(helpEl = el('div.ov.kommed', { role: 'dialog', 'aria-label': 'Få flere med', on: (e) => { if (e.target === e.currentTarget) closeHelp(); } }, el('div.ovi', null, sign('Få flere med'), k.el, round(icon('tilbage'), 'Tilbage', closeHelp)))); helpDone = k.luk;
  }
  function tastKode() {
    closeHelp(); const inp = el('input.talfelt', { type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 6, 'aria-label': 'Koden', placeholder: '12 345' }), info = el('p.kinfo', { 'aria-live': 'polite' }, 'Din ven har fem tal på sin skærm'); let busy = false;
    const go = async () => { const d = inp.value.replace(/\D/g, ''); if (busy || d.length !== 5) { if (!busy) info.textContent = 'Koden har fem tal'; return; } busy = true; inp.blur(); info.textContent = 'Finder holdet…'; let ok = false; try { ok = await call('onCode', d); } catch {} busy = false; if (!helpEl || !helpEl.contains(inp)) return; if (ok) info.textContent = 'Fundet!'; else { info.textContent = 'Ingen svarer. Er koden stadig fremme på den anden skærm?'; inp.value = ''; } };
    inp.addEventListener('input', () => { const d = inp.value.replace(/\D/g, '').slice(0, 5); inp.value = d.length > 2 ? d.slice(0, 2) + ' ' + d.slice(2) : d; if (d.length === 5) go(); });
    helpEl = el('div.ov.kommed.tast', { role: 'dialog', 'aria-label': 'Tast koden' }, el('div.ovi', null, sign('Tast koden'), inp, info, el('div.raekke', null, round(icon('tilbage'), 'Tilbage', closeHelp), btn('groen.stor', icon('ok'), 'Kom med', go)))); root.append(helpEl); inp.focus();
  }
  /** Telefonens egen delemenu, ellers kopieres linket */
  async function invite(url) {
    const say = (m) => { const q = root.querySelector('.del .bt'); if (!q) return; q.textContent = m; setTimeout(() => { if (q.isConnected) q.textContent = 'Send link til en ven'; }, 2600); };
    if (navigator.share) { try { await navigator.share({ title: 'Slæderæs', text: 'Kom og kør slæderæs med mig!', url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); say('Kopieret!'); } catch { say('Kopiér adressen øverst'); try { history.replaceState(null, '', url); } catch {} }
  }

  // Lister fra nettet kan komme mens et barn trykker: vent til fingeren er løftet, og spring ens data over
  let prev = 'none', pressing = false, queued = null, lastJson = '';
  const LIVE = { online: 1, lobby: 1, inviteret: 1, results: 1 };
  listen(window, 'pointerdown', () => { pressing = true; }, true);
  for (const n of ['pointerup', 'pointercancel', 'blur']) listen(window, n, () => { pressing = false; later(() => { if (queued && !pressing) { const q = queued; queued = null; if (cur === q[0]) show(...q); } }, 60); }, true);
  // Husket "lyd fra" sendes videre ved første tryk
  const firstTap = () => { window.removeEventListener('pointerdown', firstTap, true); window.removeEventListener('keydown', firstTap, true); if (muted) call('onMute', true); };
  listen(window, 'pointerdown', firstTap, true); listen(window, 'keydown', firstTap, true);

  function show(name, d) {
    if (disposed) return;
    if (LIVE[name]) {
      const j = JSON.stringify(d || {});
      if (cur === name && layer) { if (j === lastJson) { queued = null; return; } if (pressing) { queued = [name, d]; return; } }
      lastJson = j;
    }
    queued = null;
    if (name === 'race') { screens.none(); cur = 'none'; closeHelp(); return; }
    if (!screens[name]) return;
    // bevar rulning når en liste opdateres
    const sc = cur === name && layer ? [...layer.querySelectorAll('.scroll')].map((s) => s.scrollTop) : null;
    document.documentElement.dataset.aar = aar.nu; data = d || {}; if (data.courses) lastCourses = data.courses;
    const same = cur === name; prev = cur; cur = name; if (!(same && helpEl?.matches('.valgark,.tast,.fotoark'))) closeHelp();
    if (name !== 'none') clearHud();
    screens[name]();
    if (inv && !inv.el.isConnected) { inv.luk(); inv = null; }
    if (layer) { layer.classList.toggle('ro', same); if (sc) layer.querySelectorAll('.scroll').forEach((s, i) => { s.scrollTop = sc[i] || 0; }); }
  }

  // ---------- hjælp og pause ----------
  function openHelp() {
    if (helpEl) return;
    helpEl = el('div.ov.hjaelpen', { role: 'dialog', 'aria-label': 'Sådan gør du' }, el('div.ovi', null, sign('Sådan gør du'),
      el('div.trek', null, [['styr', 'Træk og styr'], ['op', 'Tryk og hop'], ['ned', 'Ned og duk']].map(([k, t]) => el('figure', null, ic(helpPic(k)), el('figcaption', null, t)))),
      el('div.raekke.hk', null, cur === 'title' && btn('blaa', icon('kor'), 'Prøv øvebakken', () => { closeHelp(); call('onPractice'); }), btn('groen.stor', icon('ok'), 'Forstået', closeHelp))));
    root.append(helpEl);
  }
  function closeHelp() { if (helpEl) { helpEl.remove(); helpEl = null; } if (helpDone) { const f = helpDone; helpDone = null; f(); } }
  function setPaused(v, silent) {
    if (!!v === !!paused) return;
    if (v) {
      paused = el('div.ov.pausen', { role: 'dialog', 'aria-label': 'Pause' }, el('div.ovi', null, sign(mode === 'online' ? 'Løbet kører videre' : 'Pause'), btn('groen.stor', icon('start'), 'Kør videre', () => setPaused(false)),
        el('div.raekke', null, muteBtn(), round(icon('hjaelp'), 'Sådan gør du', openHelp), round(icon('hjem'), 'Stop løbet', () => { setPaused(false, true); call('onMenu'); }, 'roed'))));
      root.append(paused);
    } else { paused.remove(); paused = null; closeHelp(); }
    if (!silent) call('onPause', !!v);
  }

  // ---------- HUD ----------
  function clearHud() { lessons.forEach((x) => clearTimeout(x && x.t)); lessons = []; if (skipBtn) { skipBtn.remove(); skipBtn = null; } for (const h of huds) h.root.remove(); huds = []; if (pauseBtn) { pauseBtn.remove(); pauseBtn = null; } if (paused) { paused.remove(); paused = null; } }
  function sizeHud() {
    const W = root.clientWidth || innerWidth, H = root.clientHeight || innerHeight;
    for (const h of huds) {
      const r = h.v.rect, w = r.w * W, hh = r.h * H, k = clamp(Math.sqrt(w * hh) / 574, 0.6, 1.35);
      h.root.style.setProperty('--k', k.toFixed(3)); h.root.style.setProperty('--b', Math.round(clamp(Math.min(w * 0.255, hh * 0.25), 56, 150)) + 'px'); h.root.style.setProperty('--l', Math.round(hh * (hh > 600 ? 0.085 : 0.035)) + 'px'); h.k = k; h.trackH = h.track.clientHeight || 1; h.maal = 0; h.dots.forEach((d) => { d.y = null; }); if (h.mig) h.mig.y = null;
    }
  }
  function placeHud(h, v, i, many) {
    const E = 0.001, r = v.rect, s = { t: r.y < E && 'top', r: r.x + r.w > 1 - E && 'right', b: r.y + r.h > 1 - E && 'bottom', l: r.x < E && 'left' };
    const o = v.rotated ? { t: s.b, r: s.l, b: s.t, l: s.r } : s, css = { left: r.x * 100 + '%', top: r.y * 100 + '%', width: r.w * 100 + '%', height: r.h * 100 + '%', '--pc': okColor(v.color ?? h.v.color, i) };
    for (const k of 'trbl') css['--p' + k] = o[k] ? `max(10px, env(safe-area-inset-${o[k]}, 0px))` : '8px';
    // Pauseknappen ligger midt på skærmen; hold det hjørne af udsnittet frit
    const near = (a) => Math.abs(a - 0.5) < 0.01, L = near(r.x), R = near(r.x + r.w), T = near(r.y), B = near(r.y + r.h);
    const corner = many && (L || R) && (T || B) ? (v.rotated ? (T ? 'b' : 't') + (L ? 'r' : 'l') : (T ? 't' : 'b') + (L ? 'l' : 'r')) : '';
    h.v = { ...h.v, ...v }; for (const k in css) h.root.style.setProperty(k, css[k]);
    h.root.className = 'hud' + (many ? ' delt' : '') + (v.rotated ? ' rot' : '') + (corner ? ' c-' + corner : '') + (mode === 'solo' ? ' solo' : mode === 'ove' ? ' ove' : '');
    if (h.itemOn) h.root.classList.add('har-gave'); if (h.lk) h.root.classList.add('l-' + h.lk);
    h.last.place = h.last.total = -1; h.last.fin = h.last.boost = null;
  }
  // Pauseknappen må aldrig ligge oven på en racer: midt på skærmen, eller på grænsen ved tre striber
  function placePause(views) {
    if (!pauseBtn || views.length < 2) return; const a = views[0].rect, mid = views.some(({ rect: q }) => q.x < 0.49 && q.x + q.w > 0.51 && q.y < 0.49 && q.y + q.h > 0.51);
    pauseBtn.style.left = (mid && a.h > 0.9 ? (a.x + a.w) * 100 : 50) + '%'; pauseBtn.style.top = (mid && a.w > 0.9 ? (a.y + a.h) * 100 : 50) + '%';
  }
  // Skærmen er drejet: samme spillere, nye udsnit
  function hudLayout(views) { if (views.length !== huds.length) return; huds.forEach((h, i) => placeHud(h, views[i], i, views.length > 1)); placePause(views); sizeHud(); }
  function hudInit(views, m) {
    document.documentElement.dataset.aar = aar.nu;
    clearHud(); closeHelp(); mode = m || ''; if (layer) { layer.remove(); layer = null; } cur = 'none';
    const many = views.length > 1;
    huds = views.map((v, i) => {
      const h = { v, last: { place: -1, total: -1, cookies: -1, item: undefined, roll: null, pp: -1, sec: -1, boost: null, fin: null }, dots: [], msgNext: 0, bobEnd: 0, hintK: null, msgT: 0, cdT: 0 };
      h.num = el('b', null, ''); h.of = el('small', null, ''); h.cookie = el('b', null, '0'); h.time = el('div.tid', null, '0:00');
      h.itemI = ic(''); h.item = el('button.gst.tom', { type: 'button', 'data-item': String(v.index ?? i), 'aria-label': 'Brug genstand', tabindex: '-1' }, el('span.gi', null, h.itemI, el('span.rul', null, el('span', null, [...Object.keys(ITEMS), 'snebold'].map((k) => ic(icon(k)))))), h.gor = el('span.tryk'));
      h.nit = el('button.nit', { type: 'button', 'data-nitro': String(v.index ?? i), 'aria-label': 'Nitro', tabindex: '-1' }, el('span.nir', null, el('span.nib', null, ic(icon('nitro')))), el('span.nit-t', null, TOUCH || many ? 'NITRO' : 'NITRO: N'));
      h.me = el('div.prik.jeg'); h.vej = el('div.vejf'); h.track = el('div.spor', { 'aria-hidden': 'true' }, h.vej, ic(icon('maal'), 'mf'), h.me);
      h.cd = el('div.taael'); h.msg = el('div.msg'); h.bob = el('div.bob'); h.bag = el('div.bagv', { 'aria-hidden': 'true' }); h.hint = el('div.pil'); h.les = el('div.lek', { 'aria-live': 'polite' }); h.fik = el('div.fik', { 'aria-hidden': 'true' }); h.kold = el('div.kold', { 'aria-hidden': 'true' });
      h.root = el('div.hud', null, h.kold, el('div.plads-nr', null, h.num, h.of), h.time, el('div.kager', null, ic(icon('kage')), h.cookie), h.track, h.hint, h.msg, h.bob, h.bag, h.cd, h.les, h.nit, h.item, h.fik);
      placeHud(h, v, i, many); root.append(h.root); return h;
    });
    pauseBtn = round(icon('pause'), 'Pause', () => setPaused(true)); pauseBtn.classList.add('pk', many ? 'midt' : 'hj'); pauseBtn.tabIndex = -1; root.append(pauseBtn); placePause(views);
    if (mode === 'ove') { skipBtn = btn('blaa.spring', null, 'Spring over', () => call('onPracticeSkip')); skipBtn.tabIndex = -1; root.append(skipBtn); }
    sizeHud();
  }
  /** Banelinjen: mål øverst, og alle i løbet som ansigter i den rækkefølge de ligger. Feltet er tit kun få meter langt, så her tæller rækkefølgen: ansigterne skubbes fri af hinanden,
   *  og afstanden kan kun anes. Egen plads på linjen viser, hvor langt der er hjem */
  function raekke(h, d) {
    const now = performance.now(), dt = clamp((now - (h.rt || 0)) / 1000, 0, 0.1), H = h.trackH, len = d.len || 1960, P = clamp(d.progress || 0, 0, 1), o = (d.others || []).filter((q) => !q.me); h.rt = now;
    if (h.dots.length !== o.length || h.dots.some((t, k) => t.c !== o[k].color || t.id !== o[k].char)) {
      h.dots.forEach((t) => t.e.remove()); h.dots = o.map((q, k) => { const e = el('div.prik' + (q.ghost ? '.sky' : ''), { css: { '--pc': okColor(q.color, k) } }, q.char && face(q.char)); h.track.insertBefore(e, h.me); return { e, y: null, v: null, c: q.color, id: q.char, d: 0, k: d.others.indexOf(q) }; });
      h.orden = null; h.maal = 0;
    }
    if (d.char && h.meC !== d.char) { h.meC = d.char; h.me.replaceChildren(face(d.char)); }
    if (!h.maal) { h.maal = clamp(Math.min(40 * h.k, H * 0.94 / (o.length + 1.5)), 15, 54); h.track.style.setProperty('--s', h.maal.toFixed(1) + 'px'); }
    const me = h.mig ||= { e: h.me, y: null, v: null, d: 0 }; h.dots.forEach((t, k) => { t.d = ((o[k].p || 0) - P) * len; });
    // forrest først. To der kører side om side, bytter først plads, når den ene er tydeligt foran
    const R = h.orden ||= [me, ...h.dots].sort((a, b) => b.d - a.d); for (let n = 0; n < R.length; n++) for (let k = 1; k < R.length; k++) if (R[k].d > R[k - 1].d + 1.1) { const t = R[k]; R[k] = R[k - 1]; R[k - 1] = t; }
    const S = h.maal, gab = (a, b) => S * (a === me || b === me ? 1.2 : 1.02), luft = (a, b) => S * 1.2 * Math.min(1, Math.abs(a.d - b.d) / 45), m = R.indexOf(me); me.m = H * (1 - P);
    for (let k = m - 1; k >= 0; k--) R[k].m = R[k + 1].m - gab(R[k], R[k + 1]) - luft(R[k], R[k + 1]);
    for (let k = m + 1; k < R.length; k++) R[k].m = R[k - 1].m + gab(R[k], R[k - 1]) + luft(R[k], R[k - 1]);
    // hold hele rækken på linjen: klem først luften ud, og flyt så resten
    let lo = S * 0.5; for (const t of R) { t.m = Math.max(t.m, lo); lo = t.m + S * 1.02; } let hi = H - S * 0.3; for (let k = R.length - 1; k >= 0; k--) { R[k].m = Math.min(R[k].m, hi); hi = R[k].m - S * 1.02; }
    for (const t of R) { t.y = t.y === null || Math.abs(t.m - t.y) < 0.4 ? t.m : damp(t.y, t.m, 13, dt); const y = Math.round(t.y * 2) / 2; if (y !== t.v) { t.v = y; t.e.style.transform = `translate3d(0,${y}px,0)`; } }
    const f = Math.round(clamp(1 - me.y / H, 0, 1) * 200) / 200; if (f !== h.fyld) { h.fyld = f; h.vej.style.transform = `scaleY(${f})`; }
    return m + 1;
  }
  function hud(i, d) {
    const h = huds[i]; if (!h) return; const L = h.last;
    const nr = raekke(h, d), plads = d.finished ? d.place : nr; // tallet og linjen siger altid det samme
    if (plads !== L.place) { const up = L.place > 0 && plads < L.place; L.place = plads; h.num.textContent = plads + '.'; h.root.classList.toggle('foerst', plads === 1); if (up) replay(h.num, 'hudhop'); }
    if (d.total !== L.total) { L.total = d.total; h.of.textContent = 'af ' + d.total; h.root.classList.toggle('alene', d.total < 2); }
    if (d.cookies !== L.cookies) { const L0 = L.cookies, more = L0 >= 0 && d.cookies > L0; L.cookies = d.cookies; h.cookie.textContent = d.cookies; const mindre = d.cookies < L0; if (more) replay(h.cookie.parentNode, 'hudhop'); else if (mindre) replay(h.cookie.parentNode, 'hudtab'); }
    const roll = !!d.itemRolling, item = roll ? null : d.item || null;
    if (roll !== L.roll || item !== L.item) {
      L.roll = roll; if (item && item !== L.item) h.itemI.innerHTML = icon(item); L.item = item;
      if (item) { h.gor.textContent = !TOUCH && huds.length < 2 && itemTaught++ < 3 ? 'Mellemrum' : ITEMS[item].gor; h.fik.replaceChildren(ic(icon(item)), el('b', null, gaveNavn(item))); replay(h.fik, 'vis'); } else h.fik.className = 'fik';
      const on = roll || !!item; if (on !== h.itemOn) { h.itemOn = on; h.root.classList.toggle('har-gave', on); }
      h.item.classList.toggle('rul-nu', roll); h.item.classList.toggle('tom', !item && !roll); h.item.classList.toggle('har', !!item);
    }
    { const v = d.tank ?? -1, q = v < 0 ? -1 : Math.round((d.nitro > 0 ? d.nitro : v) * 50) / 50, st = v < 0 ? 'vaek' : d.nitro > 0 ? 'brug' : v >= 1 ? 'klar' : ''; if (q !== L.tank) { L.tank = q; h.nit.style.setProperty('--f', Math.max(0, q)); } if (st !== L.nst) { L.nst = st; h.nit.className = 'nit ' + st; } }
    const sec = Math.max(0, Math.floor(d.time || 0)); if (sec !== L.sec && !L.fin) { L.sec = sec; h.time.textContent = Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + (sec % 60); }
    const b = !!d.boost; if (b !== L.boost) { L.boost = b; h.root.classList.toggle('boost', b); }
    const bl = !!d.baal; if (bl !== L.baal) { L.baal = bl; h.root.classList.toggle('baal', bl); }
    const f = !!d.finished; if (f !== L.fin) { L.fin = f; h.root.classList.toggle('faerdig', f); if (f) { hint(i, null); h.time.textContent = fmtTime(d.time); } }
    return plads;
  }
  function replay(e, c) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }
  function countdown(n) {
    for (const h of huds) { clearTimeout(h.cdT); if (n == null || n < 0) { h.cd.className = 'taael'; continue; }
      h.cd.textContent = n === 0 ? 'KØR!' : String(n); h.cd.className = 'taael t' + n; replay(h.cd, 'vis'); h.cdT = later(() => { h.cd.className = 'taael'; }, n === 0 ? 1000 : 1100); }
  }
  /** o: {char, k} viser hvem det handler om, og hvilken gave der ramte. De beskeder går foran alt andet end målet */
  function message(i, text, kind, o) {
    const h = huds[i], t = performance.now(); if (!h || ((t < h.msgNext || t < h.bobEnd) && kind !== 'maal' && !o)) return; if (kind === 'maal' || o) { h.bob.className = 'bob'; h.bobEnd = 0; } h.msgNext = t + (o ? 2500 : 2000); clearTimeout(h.msgT);
    h.msg.replaceChildren(el('span', null, o?.char && face(o.char), o?.k && ic(icon(o.k)), el('em', null, cleanName(text, 40)))); h.msg.className = 'msg' + (/^[a-zæøå]+$/i.test(kind || '') ? ' m-' + kind : ''); replay(h.msg, 'vis');
    h.msg.style.animationDuration = o ? '1.8s' : ''; h.msgT = later(() => { h.msg.className = 'msg'; }, o ? 1800 : 1300);
  }
  /** Sne og rim i kanten af skærmen, når man selv bliver ramt */
  function kold(i, k) { const h = huds[i]; if (h) { h.kold.className = 'kold k-' + k; replay(h.kold, 'vis'); } }
  /** Den nærmeste slæde uden for billedet, lige bag en: et ansigt i bunden, der bliver større når den nærmer sig */
  function behind(i, o) {
    const h = huds[i]; if (!h) return; if (!o) { if (h.bagK) { h.bagK = ''; h.bag.className = 'bagv'; } return; }
    if (h.bagK !== o.char + o.color) { h.bagK = o.char + o.color; h.bag.replaceChildren(face(o.char)); h.bag.style.setProperty('--pc', okColor(o.color, 0)); h.bag.className = 'bagv vis'; }
    const x = Math.round(o.x * 200) / 2, z = Math.round(clamp(1.12 - o.d / 80, 0.6, 1.1) * 20) / 20; if (h.bagX !== x) h.bag.style.left = (h.bagX = x) + '%'; if (h.bagZ !== z) h.bag.style.setProperty('--z', h.bagZ = z);
  }
  /** Jeg ramte den, der kører bag mig: ansigtet i bunden ryster */
  function bagRamt(i) { const h = huds[i]; if (h?.bagK) { h.bag.classList.remove('ramt'); void h.bag.offsetWidth; h.bag.classList.add('ramt'); later(() => h.bag.classList.remove('ramt'), 1000); } }
  /** Racer nummer k blev ramt: ansigtet på banelinjen ryster */
  function ramt(i, k) { const h = huds[i], e = h && (h.dots.find((t) => t.k === k)?.e || h.me); if (e) { replay(e, 'ramt'); later(() => e.classList.remove('ramt'), 800); } }
  /** Lille taleboble med portræt. Én ad gangen, og aldrig oven i en besked */
  function bubble(i, o) {
    const h = huds[i], t = performance.now(); if (!h || !o || !o.text || t < h.bobEnd || t < h.msgNext - 700) return false; h.bobEnd = t + 1700; clearTimeout(h.msgT); h.msg.className = 'msg';
    h.bob.replaceChildren(el('div.bobi', null, face(o.char), el('div.bobt', null, o.name && el('b', null, cleanName(o.name)), el('span', null, cleanName(o.text, 48))))); h.bob.className = 'bob vis'; later(() => { h.bob.className = 'bob'; }, 1600); return true;
  }
  function hint(i, dir) {
    const h = huds[i]; if (!h || h.hintK === (dir || null)) return; h.hintK = dir || null;
    if (dir) { h.hint.innerHTML = hintPic(dir); h.hint.className = 'pil vis ' + dir; } else h.hint.className = 'pil';
  }
  // Øvebakken: vis én bevægelse ad gangen. Må kaldes hvert billede; DOM røres kun ved ændringer
  const LESSON = { styr: ['Træk fingeren til siden', 'Styr med pilene'], hop: ['Tryk for at hoppe', 'Pil op for at hoppe'], duk: ['Stryg ned for at dukke', 'Pil ned for at dukke'], gave: ['Tryk på gaven', 'Tryk på mellemrum'] };
  function lesson(i, o) {
    const h = huds[i]; if (!h) return; const x = lessons[i] || (lessons[i] = { kind: '', step: 0, done: false, t: 0 });
    if (!o || !LESSON[o.kind]) { if (x.kind) { clearTimeout(x.t); x.kind = ''; hideLesson(h); } return; }
    const done = !!o.done; if (x.kind === o.kind && x.step === o.step && x.done === done) return;
    const fresh = x.kind !== o.kind || x.step !== o.step; x.kind = o.kind; x.step = o.step; x.done = done; clearTimeout(x.t);
    if (h.lk && h.lk !== o.kind) h.root.classList.remove('l-' + h.lk); h.lk = done ? '' : o.kind; h.root.classList.toggle('l-' + o.kind, !done);
    if (fresh || !done) {
      const of = clamp(o.of | 0 || 4, 1, 8), dots = []; for (let k = 1; k <= of; k++) dots.push(el('b' + (k < o.step ? '.nu' : k === o.step ? '.her' : '')));
      h.les.replaceChildren(el('div.lekb', null, ic(TOUCH ? lessonPic(o.kind) : keyPic(o.kind), 'lekp'), ic(icon('ok'), 'lekf'), el('div.lekt', null, el('span', null, LESSON[o.kind][TOUCH ? 0 : 1]), el('div.lekd', null, dots))));
    }
    h.les.className = 'lek vis' + (TOUCH ? '' : ' taster') + (done ? ' klaret' : '');
    if (done) { h.les.querySelector('.lekt span').textContent = 'Flot!'; x.t = later(() => hideLesson(h), 1000); }
  }
  function hideLesson(h) { h.les.className = 'lek'; if (h.lk) { h.root.classList.remove('l-' + h.lk); h.lk = ''; } }
  listen(window, 'resize', sizeHud); listen(window, 'orientationchange', () => later(sizeHud, 250));

  return {
    show, hudInit, hudLayout, hud, countdown, message, kold, bagRamt, hint, bubble, ramt, behind, lesson, family, savedPlayers, savedOpts, savedCourse: () => lbane(), aarstid, setMuted: (b) => setMuted(b, true), get muted() { return muted; }, get screen() { return cur; }, get paused() { return !!paused; },
    pause: (b) => setPaused(b, true), pauseNow: () => { if (huds.length && cur === 'none' && !paused) setPaused(true); }, hudClear: clearHud, help: openHelp,
    dispose() { disposed = true; off.forEach((f) => f()); timers.forEach(clearTimeout); clearHud(); closeHelp(); if (layer) layer.remove(); },
  };
}
