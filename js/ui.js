// Al DOM: menuer, HUD, pause, resultater. Tegningerne kommer fra icons.js.
import { CHARACTERS, SLEDS, PLAYER_COLORS, ITEMS, clamp } from './defs.js';
import { icon, charIcon, sledIcon, coursePic, logo, helpPic, hintPic, seatPic, crowdPic, lessonPic, keyPic } from './icons.js';

const NAMES = ['Kaptajn Kælk', 'Fru Fnug', 'Sne-Sofus', 'Mormor Turbo', 'Bobslæde-Bo', 'Pebernødde-Per', 'Hop-Hanne', 'Onkel Overhal', 'Tante Tø', 'Luffe-Lars', 'Isen Ib', 'Glide-Gerda', 'Vante-Viggo', 'Kælke-Karla', 'Rutsje-Rasmus', 'Søren Snefnug', 'Fru Fuld Fart', 'Hr. Hopla', 'Frosne Frode', 'Lyn-Lone'];
const KEY = 'slaederaes.v1', NAME_MAX = 16;
const CH = new Set(CHARACTERS.map((c) => c.id)), SL = new Set(SLEDS.map((s) => s.id));
let mem = null; // virker også når telefonen ikke vil gemme noget
const load = () => { if (mem) return mem; try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const store = (o) => { const v = { ...load(), ...o }; try { localStorage.setItem(KEY, JSON.stringify(v)); mem = null; } catch (e) { mem = v; } };
const okColor = (c, i = 0) => (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c) ? c : PLAYER_COLORS[i % 8]);
const okChar = (c) => (CH.has(c) ? c : 'nisse');
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const cleanName = (s) => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, 24);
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
  let huds = [], mode = '', paused = null, helpEl = null, pauseBtn = null;
  let lessons = [], skipBtn = null, itemTaught = 0, lastDone = null;
  const TOUCH = navigator.maxTouchPoints > 0 || !(window.matchMedia && matchMedia('(pointer:fine)').matches), PHONE = TOUCH && Math.min(screen.width, screen.height) < 600;
  const SAME = PHONE ? 'Samme telefon' : 'Samme skærm', OWN = PHONE ? 'Hver sin telefon' : 'Hver sin skærm';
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
    const s = e.target.closest && e.target.closest('.scroll'); if (e.touches.length > 1 || !s || s.scrollHeight <= s.clientHeight + 1) { if (e.cancelable) e.preventDefault(); }
  }, { passive: false });
  listen(window, 'keydown', (e) => {
    if ((e.code === 'Escape' || e.code === 'KeyP') && !(e.target.closest && e.target.closest('input'))) {
      if (helpEl) return closeHelp(); if (paused) return setPaused(false); if (huds.length && cur === 'none') setPaused(true);
    }
  });

  // Portrætter: rigtige fra racers.js når de findes, ellers egne tegninger
  const picCache = new Map();
  function face(id, cls = '') {
    id = okChar(id); const i = ic(charIcon(id), 'face' + (cls ? '.' + cls : '')); i.dataset.char = id; paintFace(i); return i;
  }
  function paintFace(i) {
    if (!iconFn) return;
    try {
      const id = i.dataset.char; if (!picCache.has(id)) { const r = iconFn(id, 160); picCache.set(id, typeof r === 'string' ? r : r && r.toDataURL ? r.toDataURL() : null); }
      const src = picCache.get(id); if (src) i.replaceChildren(el('img', { src, alt: '', draggable: 'false' }));
    } catch (e) { iconFn = null; }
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

  function savedPlayers(n = 1) {
    const s = load().players || [], usedC = new Set(), usedN = new Set(), out = [];
    for (let i = 0; i < n; i++) {
      const o = s[i] || {}; let c = CH.has(o.char) ? o.char : CHARACTERS[i % 8].id;
      if (usedC.has(c)) c = CHARACTERS.find((x) => !usedC.has(x.id)).id; usedC.add(c);
      let nm = cleanName(o.name).trim(); if (!nm || usedN.has(nm)) do nm = pick(NAMES); while (usedN.has(nm)); usedN.add(nm);
      out.push({ name: nm, char: c, sled: SL.has(o.sled) ? o.sled : SLEDS[i % 6].id, helper: !!o.helper, color: PLAYER_COLORS[i % 8] });
    }
    return out;
  }
  function savePlayers(list) { const old = load().players || []; list.forEach((p, i) => { old[i] = { name: p.name, char: p.char, sled: p.sled, helper: !!p.helper }; }); store({ players: old.slice(0, 4) }); }

  // ---------- fliserne: ét stort billede pr. valg, tryk for at ændre ----------
  const lbane = () => { const b = load().bane; return b === 'cup' || lastCourses.some((c) => c.id === b) ? b : 'by'; };
  /** src: {course, opts, locked, me} (holdet) eller tomt (det man sidst valgte på denne telefon) */
  function fliser({ figur, course, opts, locked, onCourse, ekstra } = {}) {
    const o = fixOpts(opts || savedOpts()), c = course || lbane(), cs = lastCourses.length ? lastCourses : [], cc = cs.find((x) => x.id === c), p = figur && savedPlayers(1)[0];
    const f = (cls, pic, label, value, fn) => el('button.fl.' + cls, { type: 'button', disabled: !!locked, 'aria-label': label + ': ' + value, on: () => { snd('klik'); fn(); } }, el('span.flp', null, pic), el('span.flt', null, value), !locked && ic(icon('blyant'), 'flb'));
    const bots = (n) => (ekstra ? (n ? n + ' ekstra' : 'Kun os') : n ? n + ' mod dig' : 'Alene');
    return el('div.fliser' + (figur ? '.fire' : ''), null,
      figur && f('fl-fig', face(p.char), 'Figur', CHARACTERS.find((x) => x.id === p.char).name.split(' ')[0], () => call('onFigure')),
      f('fl-bane', ic(c === 'cup' ? icon('pokal') : coursePic(cc ? cc.theme : 'by')), 'Bane', c === 'cup' ? 'Pokalen' : cc ? cc.name : 'Julebyen', () => ark('Hvilken bane?', 'baner2', cs.map((x) => [x.id, coursePic(x.theme), x.name, x.tagline]).concat([['cup', icon('pokal'), 'Pokalen', 'Alle tre baner']]), c, (v) => { store({ bane: v }); if (onCourse) onCourse(v); else show(cur, data); })),
      f('fl-mod', ic(crowdPic(o.bots)), 'Modstandere', bots(o.bots), () => ark(ekstra ? 'Skal der flere med?' : 'Hvor mange vil du køre mod?', 'mod2', BOTS.map((n) => [n, crowdPic(n), n ? String(n) : ekstra ? 'Ingen' : 'Alene']), o.bots, (v) => setOpts({ ...o, bots: v }))),
      f('fl-fart', ic(icon(SPEED[o.level][0])), 'Fart', SPEED[o.level][1], () => ark('Hvor hurtigt?', 'fart2', SPEED.map(([i, t], n) => [n, icon(i), t, ['God tid til alt', 'Lidt af hvert', 'For de øvede'][n]]), o.level, (v) => setOpts({ ...o, level: v }))));
  }
  function setOpts(o) { store({ opts: o }); const was = layer; call('onOpts', o); if (layer === was) show(cur, { ...data, opts: cur === 'lobby' ? o : undefined }); }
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
      mount('title',
        el('div.logo-w', null, ic(logo(true), 'lg-s'), ic(logo(false), 'lg-b')),
        el('div.hjoerne', null, muteBtn(), round(icon('hjaelp'), 'Sådan gør du', openHelp)),
        el('div.knapper', null, fliser({ figur: true }),
          btn('stor.roed.kornu', icon('kor'), 'Kør nu', () => call('onQuick')),
          el('div.flere', null, el('span', null, 'Kør sammen')),
          btn('gul', icon('sammen'), SAME, () => show('local')),
          btn('blaa', icon('hversin'), OWN, () => call('onOnline'))));
    },
    local() { // to små valg, ét ad gangen: hvor mange, og hvordan I sidder
      const n = data.n, port = innerHeight > innerWidth, c = ['', '', 'roed', 'gul', 'blaa'];
      mount('local', el('div.top', null, round(icon('tilbage'), 'Tilbage', () => (n ? show('local') : show('title'))), sign(n ? 'Hvordan sidder I?' : 'Hvor mange er I?')),
        el('div.midt', null, el('div.pladser' + (n ? '.sid' : ''), null, n
          ? [true, false].map((f) => btn((f ? 'gul' : 'blaa') + '.plads', seatPic(n, f, port), f ? 'Over for hinanden' : 'Ved siden af', () => call('onLocal', n, f)))
          : [2, 3, 4].map((k) => btn(c[k] + '.plads.antal', crowdPic(k), String(k), () => show('local', { n: k }), { label: k + ' spillere' })))));
    },
    setup() {
      const max = Math.max(1, data.max || (data.players ? data.players.length : 1)), base = savedPlayers(Math.max(max, (data.players || []).length || 1));
      const ps = base.map((b, i) => { const p = (data.players || [])[i] || {}; const o = { ...b, ...p };
        o.name = cleanName(p.name).trim() || b.name; o.char = CH.has(p.char) ? p.char : b.char; o.sled = SL.has(p.sled) ? p.sled : b.sled; o.helper = p.helper ?? b.helper; o.color = okColor(p.color, i); return o; });
      const fromLobby = prev === 'lobby', before = ps.map((o) => ({ ...o }));
      let idx = clamp(data.index || 0, 0, ps.length - 1), tab = 'char';
      const step = () => {
        const p = ps[idx], many = ps.length > 1;
        const preview = () => call('onPreview', { char: p.char, sled: p.sled, index: idx, color: p.color });
        const inp = el('input', { type: 'text', maxlength: NAME_MAX, 'aria-label': 'Navn', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done' });
        inp.value = p.name; inp.addEventListener('input', () => { p.name = cleanName(inp.value).trim(); });
        inp.addEventListener('focus', () => inp.select()); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
        inp.addEventListener('blur', () => { if (!p.name) { p.name = pick(NAMES); inp.value = p.name; } window.scrollTo(0, 0); });
        const title = el('div.figurnavn'), grid = el('div.gitter');
        const draw = () => {
          const list = tab === 'char' ? CHARACTERS : SLEDS; grid.className = 'gitter ' + tab;
          title.textContent = list.find((x) => x.id === p[tab]).name;
          grid.replaceChildren(...list.map((x) => el('button.brik', { type: 'button', 'aria-label': x.name, 'aria-pressed': String(p[tab] === x.id), 'data-id': x.id, on: () => {
            p[tab] = x.id; snd('vaelg'); title.textContent = x.name; for (const b of grid.children) b.setAttribute('aria-pressed', String(b.dataset.id === x.id)); preview();
          } }, tab === 'char' ? face(x.id) : ic(sledIcon(x.id)))));
          tabs.forEach((t, i) => t.setAttribute('aria-selected', String((i ? 'sled' : 'char') === tab)));
        };
        const tabs = [['char', 'hue', 'Figur'], ['sled', 'slaede', 'Slæde']].map(([k, i, t]) => el('button.fane', { type: 'button', role: 'tab', on: () => { tab = k; snd('klik'); draw(); } }, ic(icon(i)), el('span', null, t)));
        const help = el('button.hjaelp', { type: 'button', 'aria-pressed': String(!!p.helper), on: () => { p.helper = !p.helper; snd('vaelg'); help.setAttribute('aria-pressed', String(p.helper)); } }, ic(icon('hjaelper')), el('span', null, 'Slæden hjælper mig'), ic(icon('ok'), 'flue'));
        const done = () => { if (!p.name) p.name = pick(NAMES); savePlayers(ps); if (idx < ps.length - 1) { idx++; tab = 'char'; step(); } else { lastDone = ps.map((o) => ({ ...o })); call('onSetupDone', ps.map((o) => ({ ...o }))); } };
        mount('setup',
          el('div.top', null, round(icon('tilbage'), 'Tilbage', () => { if (idx > 0) { idx--; step(); } else if (fromLobby) call('onSetupDone', before); else leave('onTitle'); }),
            el('label.navn', { css: { '--pc': p.color } }, many && el('b.nr', null, String(idx + 1)), inp, el('button.tern', { type: 'button', 'aria-label': 'Nyt navn', on: () => { let n; do n = pick(NAMES); while (n === p.name); p.name = n; inp.value = n; snd('vaelg'); } }, ic(icon('terning'))))),
          el('div.fri', null, help, title),
          el('div.bakke', null, el('div.faner', { role: 'tablist' }, tabs), grid, btn('groen.stor', icon(idx < ps.length - 1 ? 'frem' : 'ok'), idx < ps.length - 1 ? 'Næste spiller' : 'Klar!', done)));
        draw(); preview();
      };
      step();
    },
    start() { // flere på samme telefon: figurerne er valgt, nu er der ét tryk til løbet
      mount('start', el('div.top', null, round(icon('tilbage'), 'Tilbage', () => (lastDone ? show('setup', { players: lastDone, index: lastDone.length - 1, max: lastDone.length }) : leave('onTitle'))), sign('Klar til start?')),
        el('div.knapper', null, fliser({ ekstra: true }), btn('stor.groen.kornu', icon('start'), 'Kør!', () => call('onStart'))));
    },
    online() {
      const st = data.status || 'connecting', rooms = data.rooms || [], ready = st === 'ready';
      const msg = { connecting: data.web ? 'Samler holdet' : 'Leder efter venner', unavailable: 'Det virker ikke her. Prøv “' + SAME + '”.', offline: 'Der er ingen forbindelse. Tjek nettet.' }[st];
      mount('online', el('div.top', null, round(icon('tilbage'), 'Tilbage', () => leave('onLeave')), sign(OWN)),
        el('div.panel.scroll', null,
          msg ? el('div.besked' + (st === 'connecting' ? '.venter' : ''), null, ic(icon('hversin')), el('p', null, msg)) :
          rooms.length ? rooms.map((r) => { const full = r.count >= r.max; return el('button.rum', { type: 'button', disabled: full || r.racing, on: () => { snd('klik'); call('onJoinRoom', r.id); } }, ic(icon('slaede')), el('span.rn', null, cleanName(r.name) || 'Slædehold'), el('span.ra', null, r.racing ? 'Kører nu' : full ? 'Fuldt' : `${+r.count || 0} af ${+r.max || 0}`)); }) :
          el('div.besked', null, ic(icon('hversin')), el('p', null, 'Ingen hold endnu. Start et, så kan de andre komme med.'))),
        el('div.bund', null, ready ? btn('groen.stor', icon('plus'), 'Start et hold', () => call('onCreateRoom')) : st !== 'connecting' && btn('gul.stor', icon('sammen'), SAME, () => show('local'))));
    },
    lobby() {
      const ps = data.players || [], h = !!data.isHost, cs = data.courses || lastCourses, c = data.cup ? 'cup' : data.course;
      const choose = (id) => { if (h) { snd('vaelg'); call('onLobbyCourse', id); } };
      mount('lobby', el('div.top', null, round(icon('tilbage'), 'Forlad holdet', () => leave('onLeave')), sign('Holdet'), data.invite && btn('gul.inviter', icon('hversin'), 'Send link til en ven', () => invite(data.invite))),
        el('div.hold.scroll', null, ps.map((p, i) => el('div.medl' + (p.me ? '.mig' : '') + (p.ready === false ? '.ikke' : ''), { css: { '--pc': okColor(p.color, i) } }, face(p.char), p.host && ic(icon('krone'), 'kr'), el('span', null, cleanName(p.name) || 'Ukendt'),
            p.me && el('button.ret', { type: 'button', 'aria-label': 'Skift figur', on: () => { snd('klik'); call('onLobbyEdit'); } }, ic(icon('blyant')))))),
        el('div.bakke', null,
          fliser({ course: c, opts: data.opts, locked: !h, ekstra: true, onCourse: choose }),
          h ? el('div.raekke', null, btn('groen.stor', icon('start'), 'Kør!', () => call('onLobbyStart'))) :
            el('div.vent', null, el('span', null, 'Vi venter på, at holdet kører'))));
    },
    results() {
      const rows = (data.rows || []).slice().sort((a, b) => (a.place || 99) - (b.place || 99)), cup = data.cup, final = !!data.final;
      const me = rows.find((r) => r.me), solo = rows.filter((r) => r.me).length === 1;
      const one = rows.length === 1, head = one && !cup ? (data.rekord === true ? 'Ny bedste tid!' : 'I mål!') : final && cup ? 'Pokalen er kørt!' : solo && me && me.place === 1 ? 'Du vandt!' : solo && me ? `Du blev nummer ${me.place}` : 'I mål!';
      const pts = (r) => (cup && r.total != null ? `${r.total} point` : fmtTime(r.time));
      const pod = [1, 0, 2].map((k) => rows[k] && el('div.pod.p' + (k + 1) + (rows[k].me ? '.mig' : ''), { css: { '--pc': okColor(rows[k].color, k) } }, k === 0 && !one && ic(icon(final && cup ? 'pokal' : 'krone'), 'top1'), face(rows[k].char), el('span.pn', null, cleanName(rows[k].name)), el('div.trin', null, !one && el('b', null, String(k + 1)), el('small', null, pts(rows[k])))));
      const next = data.canContinue && !final, guestWait = !data.waiting && cup && !final && !data.canContinue;
      mount('results', el('div.top.c', null, sign(head), data.rekord === true && !(one && !cup) && el('div.lob.rek', null, 'Ny bedste tid!'), cup && el('div.lob', null, `Bane ${cup.race} af ${cup.of}`)),
        el('div.podie' + (one ? '.ene' : ''), null, pod),
        el('div.bakke' + (data.snemand ? '.medsne' : ''), null, snowman(data.snemand), rows.length > 3 && el('div.liste.scroll', null, rows.slice(3).map((r, i) => el('div.rk' + (r.me ? '.mig' : ''), { css: { '--pc': okColor(r.color, i + 3) } }, el('b', null, String(r.place || i + 4)), face(r.char), el('span', null, cleanName(r.name)), el('small', null, pts(r))))),
          data.waiting || guestWait ? el('div.raekke', null, round(icon('hjem'), 'Til forsiden', () => call('onMenu')), el('div.vent', null, el('span', null, guestWait ? 'Værten starter næste bane' : 'Venter på de andre'))) :
          el('div.raekke', null, round(icon('hjem'), 'Til forsiden', () => call('onMenu')), next ? btn('groen.stor', icon('frem'), 'Næste bane', () => call('onNext')) : btn('groen.stor', icon('igen'), 'Kør igen', () => call('onAgain')), !next && round(icon('bane'), 'Vælg en anden bane', () => call('onNext')))));
      const mine = layer.querySelector('.rk.mig'); if (mine) mine.parentNode.scrollTop = mine.offsetTop - mine.parentNode.offsetTop - 48;
    },
    klar() {
      mount('klar', el('div.top.c', null, sign('Nu kan du køre!')),
        el('div.kan', null, ['styr', 'hop', 'duk', 'gave'].map((k) => el('div.kanp', null, ic(TOUCH ? lessonPic(k) : keyPic(k)), ic(icon('ok'), 'kf')))),
        el('div.bund', null, btn('groen.stor', icon('hue'), 'Vælg din figur', () => call('onPracticeDone'))));
    },
    none() { if (layer) layer.remove(); layer = null; },
  };
  // Familiens snemand: peberkagerne samles på tværs af løb
  function snowman(o) {
    if (!o || typeof o !== 'object') return null;
    const n = (v) => Math.max(0, Math.round(+v || 0)), a = n(o.after), g = Math.max(1, n(o.goal)), pct = (v) => clamp((v / g) * 100, 0, 100) + '%', nyt = typeof o.nyt === 'string' && o.nyt;
    const text = nyt ? `Ny del til familiens snemand: ${cleanName(nyt)}!` : `I alt ${a} ${a === 1 ? 'pebernød' : 'pebernødder'}.` + (o.name ? ` Næste: ${cleanName(o.name)}` : '');
    return el('div.sne' + (nyt ? '.nyt' : ''), null, ic(charIcon('snemand')), el('div.snt', null, el('span', null, text), el('div.snb', null, el('div', { css: { '--fra': nyt ? '0%' : pct(n(o.before)), '--til': nyt ? '100%' : pct(a) } }))));
  }
  let lastCourses = [];
  /** Telefonens egen delemenu, ellers kopieres linket */
  async function invite(url) {
    const say = (m) => { const n = root.querySelector('.inviter'); if (!n) return; const q = [...n.querySelectorAll('span')].at(-1) || n, old = 'Send link til en ven'; q.textContent = m; setTimeout(() => { if (q.isConnected) q.textContent = old; }, 2600); };
    if (navigator.share) { try { await navigator.share({ title: 'Slæderæs', text: 'Kom og kør slæderæs med mig!', url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); say('Linket er kopieret'); } catch { say('Kopiér adressen øverst'); try { history.replaceState(null, '', url); } catch {} }
  }

  // Lister fra nettet kan komme mens et barn trykker: vent til fingeren er løftet, og spring ens data over
  let prev = 'none', pressing = false, queued = null, lastJson = '';
  const LIVE = { online: 1, lobby: 1, results: 1 };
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
    data = d || {}; if (data.courses) lastCourses = data.courses;
    const same = cur === name; prev = cur; cur = name; closeHelp();
    if (name !== 'none') clearHud();
    screens[name]();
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
  function closeHelp() { if (helpEl) { helpEl.remove(); helpEl = null; } }
  function setPaused(v, silent) {
    if (!!v === !!paused) return;
    if (v) {
      paused = el('div.ov.pausen', { role: 'dialog', 'aria-label': 'Pause' }, el('div.ovi', null, sign('Pause'), btn('groen.stor', icon('start'), 'Kør videre', () => setPaused(false)),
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
      h.root.style.setProperty('--k', k.toFixed(3)); h.k = k; h.trackH = h.track.clientHeight || 1; h.last.pp = -1; h.dots.forEach((d) => { d.y = -1; });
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
    clearHud(); closeHelp(); mode = m || ''; if (layer) { layer.remove(); layer = null; } cur = 'none';
    const many = views.length > 1;
    huds = views.map((v, i) => {
      const h = { v, last: { place: -1, total: -1, cookies: -1, item: undefined, roll: null, pp: -1, sec: -1, boost: null, fin: null }, dots: [], msgNext: 0, hintK: null, msgT: 0, cdT: 0 };
      h.num = el('b', null, ''); h.of = el('small', null, ''); h.cookie = el('b', null, '0'); h.time = el('div.tid', null, '0:00');
      h.itemI = ic(''); h.item = el('button.gst.tom', { type: 'button', 'data-item': String(v.index ?? i), 'aria-label': 'Brug genstand', tabindex: '-1' }, el('span.gi', null, h.itemI, el('span.rul', null, el('span', null, [...Object.keys(ITEMS), 'snebold'].map((k) => ic(icon(k)))))), el('span.tryk', null, TOUCH ? 'Tryk' : many ? 'Tryk' : 'Mellemrum'));
      h.me = el('div.prik.jeg'); h.track = el('div.spor', null, ic(icon('maal'), 'mf'), h.me);
      h.cd = el('div.taael'); h.msg = el('div.msg'); h.hint = el('div.pil'); h.les = el('div.lek', { 'aria-live': 'polite' });
      h.root = el('div.hud', null, el('div.plads-nr', null, h.num, h.of), h.time, el('div.kager', null, ic(icon('kage')), h.cookie), h.track, h.hint, h.msg, h.cd, h.les, h.item);
      placeHud(h, v, i, many); root.append(h.root); return h;
    });
    pauseBtn = round(icon('pause'), 'Pause', () => setPaused(true)); pauseBtn.classList.add('pk', many ? 'midt' : 'hj'); pauseBtn.tabIndex = -1; root.append(pauseBtn); placePause(views);
    if (mode === 'ove') { skipBtn = btn('blaa.spring', null, 'Spring over', () => call('onPracticeSkip')); skipBtn.tabIndex = -1; root.append(skipBtn); }
    sizeHud();
  }
  const trackY = (h, p) => Math.round(clamp(p, 0, 1) * h.trackH * 2) / 2;
  function hud(i, d) {
    const h = huds[i]; if (!h) return; const L = h.last;
    if (d.place !== L.place) { const up = L.place > 0 && d.place < L.place; L.place = d.place; h.num.textContent = d.place + '.'; h.root.classList.toggle('foerst', d.place === 1); if (up) replay(h.num, 'hudhop'); }
    if (d.total !== L.total) { L.total = d.total; h.of.textContent = 'af ' + d.total; h.root.classList.toggle('alene', d.total < 2); }
    if (d.cookies !== L.cookies) { const more = L.cookies >= 0 && d.cookies > L.cookies; L.cookies = d.cookies; h.cookie.textContent = d.cookies; if (more) replay(h.cookie.parentNode, 'hudhop'); }
    const roll = !!d.itemRolling, item = roll ? null : d.item || null;
    if (roll !== L.roll || item !== L.item) {
      L.roll = roll; if (item && item !== L.item) h.itemI.innerHTML = icon(item); L.item = item;
      if (item && !h.itemOn2) h.item.classList.toggle('laer', itemTaught++ < 3); h.itemOn2 = !!item;
      const on = roll || !!item; if (on !== h.itemOn) { h.itemOn = on; h.root.classList.toggle('har-gave', on); }
      h.item.classList.toggle('rul-nu', roll); h.item.classList.toggle('tom', !item && !roll); h.item.classList.toggle('har', !!item);
    }
    const y = trackY(h, d.progress || 0); if (y !== L.pp) { L.pp = y; h.me.style.transform = `translate3d(0,${y}px,0)`; }
    const o = d.others; if (o) {
      while (h.dots.length < o.length) { const e = el('div.prik'); h.track.insertBefore(e, h.me); h.dots.push({ e, y: -1, c: '' }); }
      for (let k = 0; k < h.dots.length; k++) { const t = h.dots[k]; if (k >= o.length) { if (t.y !== -2) { t.y = -2; t.e.style.opacity = 0; } continue; }
        const yy = trackY(h, o[k].p || 0); if (yy !== t.y) { if (t.y < 0) t.e.style.opacity = 1; t.y = yy; t.e.style.transform = `translate3d(0,${yy}px,0)`; }
        if (o[k].color !== t.c) { t.c = o[k].color; t.e.style.background = okColor(t.c, k); } }
    }
    const sec = Math.max(0, Math.floor(d.time || 0)); if (sec !== L.sec && !L.fin) { L.sec = sec; h.time.textContent = Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + (sec % 60); }
    const b = !!d.boost; if (b !== L.boost) { L.boost = b; h.root.classList.toggle('boost', b); }
    const f = !!d.finished; if (f !== L.fin) { L.fin = f; h.root.classList.toggle('faerdig', f); if (f) { hint(i, null); h.time.textContent = fmtTime(d.time); } }
  }
  function replay(e, c) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }
  function countdown(n) {
    for (const h of huds) { clearTimeout(h.cdT); if (n == null || n < 0) { h.cd.className = 'taael'; continue; }
      h.cd.textContent = n === 0 ? 'KØR!' : String(n); h.cd.className = 'taael t' + n; replay(h.cd, 'vis'); h.cdT = later(() => { h.cd.className = 'taael'; }, n === 0 ? 1000 : 1100); }
  }
  function message(i, text, kind) {
    const h = huds[i], t = performance.now(); if (!h || (t < h.msgNext && kind !== 'maal')) return; h.msgNext = t + 2000; clearTimeout(h.msgT);
    h.msg.replaceChildren(el('span', null, cleanName(text).slice(0, 40))); h.msg.className = 'msg' + (/^[a-zæøå]+$/i.test(kind || '') ? ' m-' + kind : ''); replay(h.msg, 'vis');
    h.msgT = later(() => { h.msg.className = 'msg'; }, 1300);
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
    show, hudInit, hudLayout, hud, countdown, message, hint, lesson, savedPlayers, savedOpts, savedCourse: lbane, setMuted: (b) => setMuted(b, true), get muted() { return muted; }, get screen() { return cur; }, get paused() { return !!paused; },
    pause: (b) => setPaused(b, true), hudClear: clearHud, help: openHelp,
    dispose() { disposed = true; off.forEach((f) => f()); timers.forEach(clearTimeout); clearHud(); closeHelp(); if (layer) layer.remove(); },
  };
}
