// Alle ikoner er tegnet her som SVG. Ingen three.js og ingen eksterne filer.
import { famParts, HUD, HAARFARVE, TROJE } from './defs.js';
import { aar } from './aarstid.js';
import { AARIKON, GAVEIKON, SAEDEIKON, BANEBILLED } from './icons-aar.js';
const N = '#14264d', W = '#fffdf6', R = '#e5392f', Y = '#ffc62b', G = '#2fae57', B = '#3f8fe0', K = '#f6c9a0', T = '#a8692f';
const st = (w = 4) => `stroke="${N}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (b, v = '0 0 64 64', c = '') => `<svg class="ic ${c}" viewBox="${v}" aria-hidden="true" focusable="false">${b}</svg>`;

const head = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${K}" ${st(3)}/><path d="M${x - r - 1} ${y - r * .2}Q${x} ${y - r * 2.7} ${x + r + 1} ${y - r * .2}Z" fill="${c}" ${st(3)}/><circle cx="${x}" cy="${y - r * 1.65}" r="${r * .36}" fill="${W}" ${st(2.5)}/>`;
const phone = (x, y, w, h, scr = '#8fd0f5') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${N}"/><rect x="${x + 3.5}" y="${y + 4}" width="${w - 7}" height="${h - 8}" rx="2.5" fill="${scr}"/>`;
const sledS = `<path d="M10 44H50Q58 44 57 36" fill="none" ${st(5)}/><path d="M18 35V44M42 35V44" ${st(4)}/><rect x="9" y="29" width="42" height="8" rx="4" fill="${R}" ${st(4)}/>`;

const I = {
  kor: `<g transform="rotate(14 32 34)">${sledS}<path d="M20 29Q19 16 30 16Q40 17 40 29Z" fill="${B}" ${st(4)}/>${head(31, 13, 7, R)}</g><path d="M3 20H11M2 30H7" stroke="${W}" stroke-width="4" stroke-linecap="round"/>`,
  valg: `<g stroke-linecap="round"><path d="M11 18H53M11 33H53M11 48H53" stroke="${N}" stroke-width="11"/><path d="M11 18H53M11 33H53M11 48H53" stroke="${W}" stroke-width="5"/></g><g fill="${Y}" stroke="${N}" stroke-width="4"><circle cx="41" cy="18" r="7.5"/><circle cx="22" cy="33" r="7.5"/><circle cx="45" cy="48" r="7.5"/></g>`,
  sammen: `${phone(18, 18, 28, 44)}<path d="M20 40H44" stroke="${N}" stroke-width="3"/>${head(13, 17, 7.5, R)}${head(51, 17, 7.5, Y)}`,
  hversin: `<g transform="rotate(-9 17 40)">${phone(5, 20, 22, 38)}</g><g transform="rotate(9 47 40)">${phone(37, 20, 22, 38, '#ffd873')}</g><path d="M22 13Q32 3 42 13M27 19Q32 14 37 19" fill="none" stroke="${W}" stroke-width="4.5" stroke-linecap="round"/>`,
  lyd: `<path d="M8 25H18L32 12V52L18 39H8Z" fill="${W}" ${st()}/><path d="M41 23Q47 32 41 41M49 16Q59 32 49 48" fill="none" stroke="${W}" stroke-width="5" stroke-linecap="round"/>`,
  lydfra: `<path d="M8 25H18L32 12V52L18 39H8Z" fill="${W}" ${st()}/><path d="M42 24L57 40M57 24L42 40" stroke="${R}" stroke-width="7" stroke-linecap="round"/>`,
  hjaelp: `<path d="M22 23Q22 11 33 11Q44 11 44 22Q44 29 33 34V41" fill="none" stroke="${N}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><circle cx="33" cy="53" r="7.5" fill="${N}"/><path d="M22 23Q22 11 33 11Q44 11 44 22Q44 29 33 34V41" fill="none" stroke="${W}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="33" cy="53" r="4.5" fill="${W}"/>`,
  tilbage: `<path d="M36 12L14 32L36 52V40H52V24H36Z" fill="${W}" ${st()}/>`,
  frem: `<path d="M28 12L50 32L28 52V40H12V24H28Z" fill="${W}" ${st()}/>`,
  start: `<path d="M18 11Q18 7 22 9L52 28Q57 32 52 36L22 55Q18 57 18 53Z" fill="${W}" ${st()}/>`,
  pause: `<rect x="14" y="12" width="13" height="40" rx="5" fill="${W}" ${st()}/><rect x="37" y="12" width="13" height="40" rx="5" fill="${W}" ${st()}/>`,
  hjem: `<path d="M13 30V54H51V30" fill="${R}" ${st()}/><path d="M6 33L32 10L58 33" fill="none" ${st(12)}/><path d="M6 33L32 10L58 33" fill="none" stroke="${W}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><rect x="26" y="37" width="12" height="17" rx="3" fill="${Y}" ${st(3)}/>`,
  igen: `<path d="M50 34A18 18 0 1 1 42 18" fill="none" stroke="${N}" stroke-width="15" stroke-linecap="round"/><path d="M36 5L56 17L37 31Z" fill="${W}" ${st(5)}/><path d="M50 34A18 18 0 1 1 42 18" fill="none" stroke="${W}" stroke-width="7" stroke-linecap="round"/>`,
  ok: `<path d="M11 34L26 49L54 16" fill="none" stroke="${N}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><path d="M11 34L26 49L54 16" fill="none" stroke="${W}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`,
  plus: `<path d="M32 12V52M12 32H52" stroke="${N}" stroke-width="17" stroke-linecap="round"/><path d="M32 12V52M12 32H52" stroke="${W}" stroke-width="9" stroke-linecap="round"/>`,
  terning: `<g transform="rotate(-10 32 32)"><rect x="11" y="11" width="42" height="42" rx="10" fill="${W}" ${st()}/><g fill="${R}"><circle cx="22" cy="22" r="4.6"/><circle cx="42" cy="22" r="4.6"/><circle cx="32" cy="32" r="4.6"/><circle cx="22" cy="42" r="4.6"/><circle cx="42" cy="42" r="4.6"/></g></g>`,
  blyant: `<path d="M12 52L16 38L42 12Q46 9 50 13L52 15Q55 19 52 22L26 48Z" fill="${Y}" ${st()}/><path d="M37 17L47 27" ${st()}/><path d="M12 52L16 38L26 48Z" fill="${K}" ${st()}/>`,
  hue: `${head(32, 41, 17, R)}<g fill="${N}"><circle cx="26" cy="45" r="2.6"/><circle cx="38" cy="45" r="2.6"/></g><path d="M27 51Q32 55 37 51" fill="none" ${st(3)}/>`,
  slaede: `<g transform="translate(-1 -4) scale(1.03)"><path d="M6 50H50Q61 50 58 36" fill="none" ${st(6)}/><path d="M16 38V50M42 38V50" ${st(5)}/><rect x="6" y="28" width="46" height="11" rx="5" fill="${T}" ${st(4)}/><path d="M12 33H46" stroke="#e0a35d" stroke-width="3" stroke-linecap="round"/></g>`,
  hjaelper: `<path d="M20 54V34Q12 32 12 24Q14 18 20 23L23 27V17Q23 7 34 7Q48 7 48 20V54Z" fill="${R}" ${st()}/><rect x="17" y="45" width="34" height="12" rx="5" fill="${W}" ${st()}/><path d="M35 34C24 27 28 18 35 23C42 18 46 27 35 34Z" fill="${W}"/>`,
  pokal: `<path d="M17 14H6Q6 31 21 32M47 14H58Q58 31 43 32" fill="none" ${st(9)}/><path d="M17 14H6Q6 31 21 32M47 14H58Q58 31 43 32" fill="none" stroke="${Y}" stroke-width="3" stroke-linecap="round"/><path d="M15 8H49Q50 40 32 40Q14 40 15 8Z" fill="${Y}" ${st()}/><path d="M32 40V50" ${st(8)}/><rect x="18" y="49" width="28" height="9" rx="4" fill="${T}" ${st()}/><path d="M32 14L35 20L41 21L37 25L38 31L32 28L26 31L27 25L23 21L29 20Z" fill="${W}"/>`,
  krone: `<path d="M9 50L6 20L20 31L32 11L44 31L58 20L55 50Z" fill="${Y}" ${st()}/><circle cx="32" cy="40" r="4" fill="${R}"/>`,
  robot: `<path d="M32 8V17" ${st()}/><circle cx="32" cy="8" r="4" fill="${R}" ${st(3)}/><rect x="11" y="17" width="42" height="36" rx="10" fill="#2fb5a4" ${st()}/><rect x="18" y="25" width="28" height="14" rx="6" fill="${N}"/><circle cx="26" cy="32" r="3.5" fill="${Y}"/><circle cx="38" cy="32" r="3.5" fill="${Y}"/><path d="M25 46H39" ${st()}/>`,
  kage: `<circle cx="32" cy="33" r="23" fill="#c9823c" ${st()}/><circle cx="29" cy="29" r="15" fill="#dd9d53"/><path d="M32 20V46M21 26L43 40M43 26L21 40" stroke="${W}" stroke-width="4" stroke-linecap="round"/>`,
  maal: `<path d="M13 6V60" ${st(7)}/><path d="M16 9H56V37H16Z" fill="${W}" ${st()}/><path d="M16 9H26V18H16ZM36 9H46V18H36ZM26 18H36V28H26ZM46 18H56V28H46ZM16 28H26V37H16ZM36 28H46V37H36Z" fill="${N}"/>`,
  snegl: `<path d="M5 53H50Q59 53 58 42V31" fill="none" ${st(15)}/><path d="M5 53H50Q59 53 58 42V31" fill="none" stroke="#f2cf8e" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M55 27L50 16M60 27L62 15" ${st(4)}/><circle cx="29" cy="32" r="19" fill="${B}" ${st()}/><path d="M29 33Q35 29 32 25Q25 20 20 28Q17 39 28 42Q40 42 41 30" fill="none" stroke="${W}" stroke-width="4.5" stroke-linecap="round"/><circle cx="58" cy="35" r="2.4" fill="${N}"/>`,
  raket: `<path d="M20 38L6 58L27 46Z" fill="#ff8a1f" ${st()}/><path d="M18 42L12 52L23 46Z" fill="${Y}"/><path d="M22 27L9 31L16 40ZM37 42L33 55L24 48Z" fill="${B}" ${st()}/><path d="M16 38Q22 14 57 7Q50 42 26 48Z" fill="${R}" ${st()}/><circle cx="39" cy="25" r="6.5" fill="${W}" ${st()}/>`,
  gave: `<rect x="11" y="28" width="42" height="29" rx="4" fill="${R}" ${st()}/><rect x="7" y="19" width="50" height="13" rx="4" fill="${R}" ${st()}/><path d="M27 19H37V57H27Z" fill="${Y}"/><path d="M32 19Q15 17 18 9Q24 3 32 19Q40 3 46 9Q49 17 32 19Z" fill="${Y}" ${st()}/>`,
  bane: `<path d="M32 28V60" ${st(9)}/><path d="M8 7H44L54 15L44 23H8Z" fill="${Y}" ${st()}/><path d="M56 27H22L12 35L22 43H56Z" fill="${W}" ${st()}/>`,
  hud: `<circle cx="22" cy="24" r="15" fill="#f7c9a4" ${st()}/><circle cx="43" cy="28" r="15" fill="#c08457" ${st()}/><circle cx="29" cy="43" r="15" fill="#5f3a26" ${st()}/>`,
  haar: `<path d="M8 56Q4 8 32 8Q60 8 56 56Q48 58 45 50Q48 30 32 28Q16 30 19 50Q16 58 8 56Z" fill="#9a6232" ${st()}/><path d="M20 22Q26 15 34 16" fill="none" stroke="#d9a441" stroke-width="4" stroke-linecap="round"/>`,
  haarfarve: `<path d="M38 28L55 7Q60 5 59 11L43 33Z" fill="${T}" ${st()}/><path d="M26 27L44 41Q38 58 10 57Q19 49 18 38Q19 28 26 27Z" fill="#d2622a" ${st()}/>`,
  ansigt: `<g fill="${W}" ${st(5)}><circle cx="18" cy="32" r="12"/><circle cx="46" cy="32" r="12"/></g><path d="M30 31Q32 28 34 31M6 29L2 24M58 29L62 24" fill="none" ${st(5)}/><path d="M22 52Q32 60 42 52" fill="none" ${st(5)}/>`,
  kvast: `<path d="M11 42Q10 14 32 14Q54 14 53 42Z" fill="${B}" ${st()}/><rect x="6" y="38" width="52" height="15" rx="7" fill="${W}" ${st()}/><circle cx="32" cy="12" r="7" fill="${W}" ${st()}/>`,
  slet: `<path d="M14 20H50L46 57H18Z" fill="${W}" ${st()}/><path d="M9 19H55M25 18V9H39V18" fill="none" ${st(6)}/><path d="M27 29V48M37 29V48" ${st()}/>`,
  nitro: `<path d="M37 3L11 36H28L22 61L53 25H35Z" fill="${Y}" ${st()}/><path d="M34 13L21 31" fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round"/>`,
  // genstande
  snebold: `<circle cx="36" cy="32" r="21" fill="${W}" ${st()}/><path d="M22 41Q36 53 51 39" fill="none" stroke="#a9cdea" stroke-width="6" stroke-linecap="round"/><path d="M4 22H12M2 33H9M5 44H13" stroke="${W}" stroke-width="5" stroke-linecap="round"/><circle cx="30" cy="24" r="3" fill="#cfe5f5"/><circle cx="42" cy="27" r="2.4" fill="#cfe5f5"/>`,
  kakao: `<path d="M44 29H52Q59 29 58 38Q57 47 45 46" fill="none" ${st(9)}/><path d="M44 29H52Q59 29 58 38Q57 47 45 46" fill="none" stroke="${R}" stroke-width="3"/><path d="M9 23H47V46Q47 57 36 57H20Q9 57 9 46Z" fill="${R}" ${st()}/><path d="M8 23Q9 12 19 15Q25 6 34 14Q46 11 48 23Q28 31 8 23Z" fill="${W}" ${st()}/><path d="M17 36L28 44L39 36" fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  troje: `<path d="M20 9L5 24L12 36L18 32V56H46V32L52 36L59 24L44 9Q32 20 20 9Z" fill="${G}" ${st()}/><path d="M19 34L25 28L32 34L39 28L45 34" fill="none" stroke="${W}" stroke-width="4" stroke-linejoin="round"/><path d="M20 44H44" stroke="${Y}" stroke-width="4" stroke-dasharray="4 4"/>`,
  is: `<path d="M5 41Q2 29 18 28Q26 15 40 24Q61 23 59 38Q59 53 38 50Q12 56 5 41Z" fill="#7fd4f5" ${st()}/><path d="M16 38L29 32M35 42L49 34" stroke="${W}" stroke-width="5" stroke-linecap="round"/><path d="M46 6V18M40 9L52 15M52 9L40 15" stroke="${W}" stroke-width="3.5" stroke-linecap="round"/>`,
  nordlys: `<circle cx="32" cy="32" r="28" fill="#182f6b" ${st()}/><path d="M9 40Q17 14 26 28T43 22T55 25V37Q47 32 42 41T25 43T11 48Z" fill="#46e3a0"/><path d="M13 45Q20 33 28 37T42 32T54 38Q50 52 37 57Q20 57 13 45Z" fill="#ff79b8" opacity=".75"/><path d="M32 6L34 12L40 13L35 16L36 22L32 18L27 21L29 16L24 13L30 12Z" fill="${Y}"/>`,
  groed: `<path d="M12 33Q6 14 24 17Q34 6 44 17Q60 16 53 33Z" fill="#fff0cf" ${st()}/><rect x="25" y="17" width="14" height="10" rx="3" fill="${Y}" transform="rotate(-8 32 22)" ${st(3)}/><path d="M6 32H58Q57 56 32 57Q7 56 6 32Z" fill="${R}" ${st()}/><path d="M13 41Q32 48 51 41" fill="none" stroke="${W}" stroke-width="5" stroke-linecap="round"/>`,
  bytte: `<rect x="17" y="24" width="30" height="24" rx="4" fill="#9b4dff" ${st()}/><path d="M32 24V48M17 34H47" stroke="${Y}" stroke-width="6"/><path d="M32 23Q20 21 23 14Q29 11 32 23Q35 11 41 14Q44 21 32 23Z" fill="${Y}" ${st(3)}/><path d="M6 32Q5 12 20 7" fill="none" ${st(9)}/><path d="M6 32Q5 12 20 7" fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round"/><path d="M58 34Q59 53 44 58" fill="none" ${st(9)}/><path d="M58 34Q59 53 44 58" fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round"/>`,
  kugle: `<path d="M3 60L61 43V61H3Z" fill="#a9cdea" ${st(3)}/><circle cx="33" cy="28" r="24" fill="${W}" ${st()}/><path d="M17 38Q34 53 50 36" fill="none" stroke="#a9cdea" stroke-width="7" stroke-linecap="round"/><circle cx="25" cy="19" r="4" fill="#cfe5f5"/><circle cx="40" cy="22" r="3" fill="#cfe5f5"/><path d="M47 9L56 3M53 17L61 15" ${st(5)}/>`,
  gaas: `<path d="M9 37Q13 58 36 56Q58 55 58 35Q48 42 40 34Q33 31 33 20Q34 7 22 7Q12 8 13 18Q19 24 17 30Q10 31 9 37Z" fill="${W}" ${st()}/><path d="M13 13L2 18L13 22Z" fill="#ff8a1f" ${st(3)}/><circle cx="21" cy="15" r="2.8" fill="${N}"/><path d="M28 43Q38 51 49 43" fill="none" ${st(3.5)}/><path d="M15 27Q24 32 33 26" fill="none" stroke="${R}" stroke-width="6"/>`,
};
/** Gaver og sæder skifter udseende med årstiden */
const korPaa = () => { const s = (SAEDEIKON[aar.nu] || {}).klassisk; return s ? `<g transform="rotate(8 32 34)"><path d="M20 36Q19 18 31 18Q42 18 42 36Z" fill="${B}" ${st(4)}/>${head(31, 13, 7, R)}<g transform="translate(8 26) scale(.72 .6)">${s}</g></g><path d="M1 24H9M0 34H5" stroke="${W}" stroke-width="4" stroke-linecap="round"/>` : I.kor; };
export const icon = (id, cls) => (id === 'kor' ? svg(korPaa(), undefined, cls) : id === 'saede' ? sledIcon('klassisk') : svg(AARIKON[id] || (GAVEIKON[aar.nu] || {})[id] || I[id] || I.kage, undefined, cls));

// Figurer (reserve, indtil racers.js leverer portrætter)
const eyes = (x1, x2, y, r = 3.4) => `<g fill="${N}"><circle cx="${x1}" cy="${y}" r="${r}"/><circle cx="${x2}" cy="${y}" r="${r}"/></g><g fill="#fff"><circle cx="${x1 + 1}" cy="${y - 1}" r="1.2"/><circle cx="${x2 + 1}" cy="${y - 1}" r="1.2"/></g>`;
const C = {
  nisse: `<circle cx="32" cy="38" r="19" fill="${K}" ${st()}/><path d="M12 33Q22 4 48 6Q56 9 52 17Q46 15 45 19L52 33Q32 25 12 33Z" fill="${R}" ${st()}/><circle cx="53" cy="17" r="5" fill="${W}" ${st(3)}/><path d="M13 42Q18 62 32 62Q46 62 51 42Q42 48 32 45Q22 48 13 42Z" fill="${W}" ${st()}/><circle cx="32" cy="43" r="4" fill="#f08a72"/>${eyes(24, 40, 36)}`,
  bjorn: `<circle cx="14" cy="18" r="8" fill="#8a5a35" ${st()}/><circle cx="50" cy="18" r="8" fill="#8a5a35" ${st()}/><circle cx="32" cy="34" r="24" fill="#a9713f" ${st()}/><ellipse cx="32" cy="43" rx="12" ry="9.5" fill="#f1d3a5"/><ellipse cx="32" cy="39" rx="4.5" ry="3.2" fill="${N}"/><path d="M27 46Q32 50 37 46" fill="none" ${st(2.6)}/>${eyes(22, 42, 30)}`,
  pingvin: `<circle cx="32" cy="33" r="25" fill="#27405f" ${st()}/><path d="M32 22Q20 14 14 28Q10 48 32 55Q54 48 50 28Q44 14 32 22Z" fill="${W}"/><path d="M24 38Q32 32 40 38Q32 48 24 38Z" fill="#ff9a24" ${st(3)}/>${eyes(23, 41, 31)}`,
  raev: `<path d="M9 34L8 7L25 18H39L56 7L55 34Q48 56 32 58Q16 56 9 34Z" fill="#ee7a23" ${st()}/><path d="M10 37Q24 34 32 47Q40 34 54 37Q47 56 32 58Q17 56 10 37Z" fill="${W}"/><ellipse cx="32" cy="50" rx="4.5" ry="3.5" fill="${N}"/>${eyes(22, 42, 32)}`,
  snemand: `<circle cx="32" cy="38" r="21" fill="${W}" ${st()}/><rect x="17" y="3" width="30" height="16" rx="3" fill="${N}"/><path d="M17 14H47" stroke="${R}" stroke-width="4"/><path d="M10 20H54" ${st(6)}/><path d="M31 37L52 43L31 45Z" fill="#ff8a1f" ${st(3)}/><path d="M22 50Q29 55 37 51" fill="none" ${st(3)}/>${eyes(24, 40, 33)}`,
  kat: `<path d="M9 34L10 7L25 16H39L54 7L55 34Q54 57 32 57Q10 57 9 34Z" fill="#7d7a8a" ${st()}/><path d="M28 41H36L32 46Z" fill="#ff8fa8"/><path d="M26 49Q32 52 32 46Q32 52 38 49" fill="none" ${st(2.6)}/><path d="M3 38L15 40M3 48L15 45M61 38L49 40M61 48L49 45" ${st(2.4)}/><path d="M32 17V25M25 18V23M39 18V23" ${st(3)}/>${eyes(22, 42, 34, 4)}`,
  elg: `<path d="M20 21Q4 23 4 6M10 17L14 6M44 21Q60 23 60 6M54 17L50 6" fill="none" ${st(8)}/><path d="M20 21Q4 23 4 6M10 17L14 6M44 21Q60 23 60 6M54 17L50 6" fill="none" stroke="#e8bd7e" stroke-width="3.5" stroke-linecap="round"/><path d="M18 20H46Q50 34 46 44Q46 61 32 61Q18 61 18 44Q14 34 18 20Z" fill="#7a4d2c" ${st()}/><ellipse cx="32" cy="50" rx="12.5" ry="9" fill="#c9935c"/><g fill="${N}"><circle cx="27" cy="49" r="2.2"/><circle cx="37" cy="49" r="2.2"/></g>${eyes(24, 40, 31)}`,
  robot: `<path d="M32 4V14" ${st()}/><circle cx="32" cy="5" r="4" fill="${R}" ${st(3)}/><rect x="4" y="29" width="8" height="15" rx="3" fill="${Y}" ${st(3)}/><rect x="52" y="29" width="8" height="15" rx="3" fill="${Y}" ${st(3)}/><rect x="10" y="14" width="44" height="43" rx="12" fill="#2fb5a4" ${st()}/><rect x="17" y="23" width="30" height="17" rx="7" fill="${N}"/><circle cx="25" cy="31" r="4" fill="${Y}"/><circle cx="39" cy="31" r="4" fill="${Y}"/><path d="M23 48H41" ${st()}/>`,
};
// Familiefigur tegnet ud fra koden (reserve, indtil racers.js har et portræt)
function famDraw([alder, hud, haar, hf, ansigt, hue, troje]) {
  const s = HUD[hud], h = HAARFARVE[hf], t = TROJE[troje], fy = alder === 0 ? 34 : 32, r = alder === 0 ? 16 : 17;
  const back = { 1: `<path d="M13 30Q12 10 32 10Q52 10 51 30V50Q51 54 45 53H19Q13 54 13 50Z" fill="${h}" ${st(3)}/>`, 2: `<g fill="${h}" ${st(3)}><circle cx="16" cy="32" r="8"/><circle cx="48" cy="32" r="8"/><circle cx="19" cy="20" r="8"/><circle cx="45" cy="20" r="8"/><circle cx="32" cy="14" r="9"/></g>`,
    3: `<g fill="${h}" ${st(3)}><circle cx="12" cy="38" r="5"/><circle cx="11" cy="47" r="5"/><circle cx="52" cy="38" r="5"/><circle cx="53" cy="47" r="5"/></g>`, 4: `<circle cx="32" cy="9" r="7" fill="${h}" ${st(3)}/>`, 6: `<path d="M44 16Q60 14 57 32Q55 42 49 40Q52 30 44 25Z" fill="${h}" ${st(3)}/>` }[haar] || '';
  const top = haar === 7 ? '' : haar === 5 ? `<path d="M15 31L12 21L19 22L20 12L27 16L32 8L37 16L45 12L45 22L52 21L49 31Q42 23 32 24Q22 23 15 31Z" fill="${h}" ${st(3)}/>` : `<path d="M14.500 32Q13 14 32 14Q51 14 49.500 32Q46 24 32 23Q18 24 14.500 32Z" fill="${h}" ${st(3)}/>`;
  const beard = `<path d="M15.500 37Q17 52 32 52Q47 52 48.500 37Q42 42 32 40Q22 42 15.500 37Z" fill="${h}" ${st(3)}/><path d="M27 45Q32 48 37 45" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`, glas = `<g fill="#fff" fill-opacity=".4" ${st(2.6)}><circle cx="25" cy="34" r="6"/><circle cx="39" cy="34" r="6"/></g><path d="M31 34H33" ${st(2.6)}/>`;
  const fx = { 1: glas, 2: beard, 3: `<path d="M32 41Q24 38 20 43Q27 47 32 43Q37 47 44 43Q40 38 32 41Z" fill="${h}" ${st(2.4)}/>`, 4: `<g fill="#b8643a"><circle cx="20" cy="40" r="1.3"/><circle cx="24" cy="41" r="1.300"/><circle cx="40" cy="41" r="1.300"/><circle cx="44" cy="40" r="1.300"/></g>`, 5: beard + glas }[ansigt] || '';
  const hat = { 1: `<path d="M13 25Q20 3 42 3Q56 5 54 16Q48 12 47 15L51 25Q32 19 13 25Z" fill="${R}" ${st(3)}/><circle cx="54" cy="16" r="4.500" fill="${W}" ${st(3)}/>`, 2: `<path d="M14 24Q14 6 32 6Q50 6 50 24Z" fill="${B}" ${st(3)}/><rect x="11" y="20" width="42" height="8" rx="4" fill="${W}" ${st(3)}/><circle cx="32" cy="5" r="4.500" fill="${W}" ${st(3)}/>`,
    3: `<path d="M13 32Q13 9 32 9Q51 9 51 32" fill="none" ${st(6)}/><circle cx="13" cy="34" r="6" fill="${Y}" ${st(3)}/><circle cx="51" cy="34" r="6" fill="${Y}" ${st(3)}/>`, 4: `<path d="M14 27Q32 18 50 27V21Q32 12 14 21Z" fill="${G}" ${st(3)}/>`, 5: `<path d="M17 21L15 6L25 13L32 4L39 13L49 6L47 21Q32 16 17 21Z" fill="${Y}" ${st(3)}/>` }[hue] || '';
  return `<path d="M9 64Q10 48 32 48Q54 48 55 64Z" fill="${t}" ${st(3)}/>${back}<circle cx="32" cy="${fy}" r="${r}" fill="${s}" ${st(3)}/><g fill="#f28b78" opacity=".55"><circle cx="21" cy="40" r="3.200"/><circle cx="43" cy="40" r="3.200"/></g>${top}${ansigt === 2 || ansigt === 5 ? '' : `<path d="M27 43Q32 47 37 43" fill="none" ${st(2.6)}/>`}${alder === 2 ? `<path d="M17 30L20 31M47 30L44 31M18 38L16 37" ${st(1.4)}/>` : ''}${eyes(25, 39, 34, 2.8)}${fx}${hat}`;
}
export const charIcon = (id) => { const v = famParts(id); return svg(v ? famDraw(v) : C[id] || C.nisse, '0 0 64 64', 'ch'); };

const S = {
  klassisk: I.slaede,
  badekar: `<path d="M5 27H59Q58 49 44 49H20Q6 49 5 27Z" fill="${W}" ${st()}/><path d="M18 49L15 57M46 49L49 57" ${st(5)}/><circle cx="17" cy="21" r="6" fill="#bfe6fb" ${st(3)}/><circle cx="27" cy="16" r="8" fill="#e6f6ff" ${st(3)}/><circle cx="38" cy="21" r="6" fill="#bfe6fb" ${st(3)}/><path d="M52 27V13H45" fill="none" ${st(5)}/><path d="M3 27H61" ${st(7)}/>`,
  sofa: `<rect x="11" y="13" width="42" height="28" rx="9" fill="#e5594f" ${st()}/><path d="M32 14V36" ${st(3)}/><rect x="14" y="33" width="36" height="13" rx="5" fill="#ff8577" ${st()}/><rect x="4" y="26" width="13" height="25" rx="6" fill="#e5594f" ${st()}/><rect x="47" y="26" width="13" height="25" rx="6" fill="#e5594f" ${st()}/><path d="M12 52V57M52 52V57" ${st(5)}/>`,
  ring: `<ellipse cx="32" cy="35" rx="28" ry="20" fill="${R}" ${st()}/><path d="M23 16.5L26 26M41 16.5L38 26M4.500 32L20 35M59.500 32L44 35M21 53L27 43M43 53L37 43" stroke="${W}" stroke-width="8"/><ellipse cx="32" cy="35" rx="28" ry="20" fill="none" ${st()}/><ellipse cx="32" cy="34" rx="11" ry="7" fill="#254a86" ${st()}/>`,
  gryde: `<path d="M9 24H55V43Q55 56 42 56H22Q9 56 9 43Z" fill="${B}" ${st()}/><path d="M9 32H2M55 32H62" ${st(8)}/><ellipse cx="32" cy="24" rx="23" ry="7" fill="#ff9d3b" ${st()}/><circle cx="25" cy="23" r="3" fill="${G}"/><circle cx="38" cy="25" r="3" fill="${R}"/><path d="M41 21L52 5" ${st(7)}/><path d="M41 21L52 5" stroke="#d99b58" stroke-width="3" stroke-linecap="round"/>`,
  brod: `<ellipse cx="32" cy="34" rx="28" ry="20" fill="#dd9443" ${st()}/><path d="M32 34Q38 29 38 36Q33 43 25 38Q19 29 31 24Q47 22 48 36Q44 50 27 47Q11 43 13 29" fill="none" stroke="#a65f22" stroke-width="4" stroke-linecap="round"/><path d="M14 26Q24 34 31 25T49 25M18 42Q28 47 35 39T50 41" fill="none" stroke="${W}" stroke-width="4.5" stroke-linecap="round"/>`,
};
export const sledIcon = (id) => svg((SAEDEIKON[aar.nu] || S)[id] || S[id] || S.klassisk, '0 0 64 64', 'sl');

// Banebilleder
const hill = `<path d="M0 78Q40 60 80 74T160 66V110H0Z" fill="#fff"/><path d="M66 110Q92 92 78 82Q66 74 88 70L96 70Q82 76 96 83Q116 94 108 110Z" fill="#bcdcf3"/>`;
const hus = (x, y, w, h, c, r = '#8f2f2a') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${st(2.5)}/><path d="M${x - 4} ${y + 1}L${x + w / 2} ${y - w * .62}L${x + w + 4} ${y + 1}Z" fill="${r}" ${st(2.5)}/><path d="M${x - 5} ${y}L${x + w / 2} ${y - w * .68}L${x + w + 5} ${y}" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><g fill="#ffd965" ${st(1.6)}><rect x="${x + w * .16}" y="${y + 6}" width="${w * .24}" height="8" rx="1"/><rect x="${x + w * .6}" y="${y + 6}" width="${w * .24}" height="8" rx="1"/></g>`;
const flakes = `<g fill="#fff">${[[12, 12], [34, 26], [58, 9], [84, 20], [110, 8], [134, 24], [150, 11]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2"/>`).join('')}</g>`;
const gran = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-34L13-14H7L17 4H-17L-7-14H-13Z" fill="#1f8a55" ${st(2.5)}/><path d="M0-34L7-23Q0-20-7-23Z" fill="#fff"/></g>`;
const P = {
  by: `<rect width="160" height="110" fill="#5aa9e6"/>${flakes}${hus(8, 46, 26, 34, '#e5493c', '#6d3327')}${hus(38, 40, 24, 36, '#f2b233')}${hus(108, 40, 24, 32, '#29a59a')}${hus(136, 44, 24, 34, '#f08aa8')}${hill}${gran(26, 92, .8)}${gran(140, 94, .9)}`,
  havn: `<rect width="160" height="110" fill="#ffb27a"/><circle cx="118" cy="38" r="15" fill="#fff0b8"/>${flakes}<rect y="52" width="160" height="30" fill="#2f7fc0"/><path d="M8 62H52L45 75H16Z" fill="${R}" ${st(2.5)}/><path d="M30 62V24L49 56H30ZM27 58V32L13 56Z" fill="#fff" ${st(2.5)}/><path d="M122 70L125 28H139L142 70Z" fill="#fff" ${st(2.5)}/><path d="M124 42H140L141 54H123Z" fill="${R}"/><rect x="125" y="19" width="14" height="10" fill="#ffd965" ${st(2.5)}/><path d="M122 20L132 10L142 20Z" fill="${R}" ${st(2.5)}/>${hill}`,
  skov: `<rect width="160" height="110" fill="#12405f"/><path d="M-4 40Q26 6 58 30T120 20T168 30V46Q138 34 116 42T58 50T-4 58Z" fill="#4be3a6" opacity=".75"/><path d="M-4 30Q30 0 62 20T124 10T168 18V26Q136 18 118 28T58 36T-4 44Z" fill="#a58bff" opacity=".55"/>${flakes}${hill}${gran(26, 88, 1.45)}${gran(136, 90, 1.6)}${gran(52, 78, .8)}${gran(110, 76, .85)}`,
  tivoli: `<rect width="160" height="110" fill="#1d3a7a"/>${flakes}<circle cx="46" cy="42" r="29" fill="none" stroke="#ffc62b" stroke-width="4"/><path d="M46 13V71M17 42H75M26 22L66 62M66 22L26 62" stroke="#ffe28a" stroke-width="2"/>${[[46, 13], [75, 42], [66, 62], [26, 62], [17, 42], [26, 22], [66, 22]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="6" fill="${[R, '#2fae57', '#ff7ac0', '#19c8c8'][i % 4]}" ${st(2)}/>`).join('')}<path d="M104 46H150V74H104Z" fill="#fff" ${st(2.5)}/><path d="M110 46H119V74H110ZM128 46H137V74H128Z" fill="${R}"/><path d="M98 47L127 18L156 47Z" fill="${R}" ${st(2.5)}/><path d="M127 18L118 47H136Z" fill="#fff"/><path d="M127 18V7L138 11L127 15" fill="#ffc62b" ${st(2)}/>${hill}`,
};
export const coursePic = (theme) => svg(P[theme] || BANEBILLED[theme] || P.by, '0 0 160 110', 'pic').replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');

/** Et lille billede af hver årstid */
export const aarPic = (a) => coursePic({ foraar: 'eng', sommer: 'strand', efteraar: 'blad' }[a] || 'by');

// Logo: bogstavskeletter med tyk maling og sne på toppen
const L = { S: [60, 'M50 20C46 4 10 3 10 22C10 41 51 37 51 58C51 78 13 79 8 61'], L: [52, 'M12 8V72H46'], 'Æ': [84, 'M9 72L35 8H77M46 8V72H77M46 40H70M23 50H46'],
  D: [62, 'M12 8V72H24C62 72 62 8 24 8Z'], E: [54, 'M47 8H12V72H47M12 40H41'], R: [60, 'M12 72V8H30C55 8 55 43 30 43H12M31 43L51 72'] };
const COL = ['#f04438', '#ffc62b', '#2fbf6b', '#f04438', '#3aa0f2'];
const TOP = { vinter: ['#b9dcf5', '#fff'], foraar: ['#3f9a3a', '#8fdc5a'], sommer: ['#e0a848', '#ffeab0'], efteraar: ['#b8501c', '#ffa53c'] }; // sne, græs, sand eller blade oven på bogstaverne
let uid = 0;
export function logo(stacked) {
  const id = 'lg' + (++uid), rows = stacked ? ['SLÆDE', 'RÆS'] : ['SLÆDERÆS'];
  const parts = [[], [], [], [], []]; let defs = '', n = 0, maxW = 0;
  rows.forEach((row, ri) => {
    let x = stacked ? (ri ? 34 : 18) : 18;
    [...row].forEach((ch, i) => {
      const [w, d] = L[ch], rot = [-5, 3, -3, 4, -2, 4, -4, 5][n % 8], y = 26 + ri * 100 + (stacked ? i * 5 : i * 6) + [0, -4, 3, -2][n % 4];
      const t = `transform="translate(${x} ${y}) rotate(${rot} ${w / 2} 40)"`, p = (c, sw, e = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
      defs += `<clipPath id="${id}${n}"><path d="M-20-30H${w + 20}V${11}Q${w} ${20} ${w * .8} ${11}T${w * .52} ${12}T${w * .24} ${11}T-20 14Z"/></clipPath>`;
      parts[0].push(`<g ${t}>${p(N, 38)}${p(N, 38, 'transform="translate(0 9)"')}</g>`);
      parts[1].push(`<g ${t}>${p('#0003', 24, 'transform="translate(0 7)"')}${p(COL[n % 5], 24)}<g transform="translate(-3 -4)" opacity=".5">${p('#fff', 4)}</g></g>`);
      parts[2].push(`<g ${t}><g clip-path="url(#${id}${n})"><g transform="translate(0 -4)">${p(TOP[aar.nu][0], 30, 'transform="translate(0 4)"')}${p(TOP[aar.nu][1], 29)}</g></g></g>`);
      x += w + 13; n++; maxW = Math.max(maxW, x);
    });
    if (stacked && ri) parts[3].push(`<g transform="translate(${x + 4} 146) rotate(8) scale(1.42)">${I.kor.replace(/stroke="#fffdf6" stroke-width="4" stroke-linecap/, 'stroke="#fff" stroke-width="4" stroke-linecap')}</g>`);
  });
  if (!stacked) { parts[3].push(`<g transform="translate(${maxW} 48) rotate(8) scale(1.55)">${I.kor}</g>`); maxW += 104; }
  return `<svg class="logo" role="img" aria-label="Slæderæs" viewBox="0 0 ${maxW + 10} ${stacked ? 256 : 182}"><defs>${defs}</defs>${parts.map((a) => a.join('')).join('')}</svg>`;
}

// Hjælp: fingerbilleder. Animeres i style.css
const hand = `<g class="hand"><path d="M-7 0Q-7-8 0-8T7 0V20L20 24Q28 27 26 36L22 54H-10L-22 34Q-24 27-16 27L-7 33Z" fill="${K}" ${st(4)}/><rect x="-14" y="50" width="40" height="14" rx="5" fill="${R}" ${st(4)}/></g>`;
const mini = `<g class="mini">${head(0, -14, 9, R)}<path d="M-10 4Q-9-7 0-7Q9-7 10 4Z" fill="${B}" ${st(3)}/><rect x="-15" y="3" width="30" height="7" rx="3" fill="${T}" ${st(3)}/></g>`;
const ring = `<circle class="ring" r="19" fill="none" stroke="${Y}" stroke-width="7"/>`;
export const helpPic = (k) => `<svg class="hp hp-${k}" viewBox="0 0 160 150" aria-hidden="true"><rect x="2" y="2" width="156" height="146" rx="18" fill="#8cc8f0"/><path d="M52 2H108L142 148H18Z" fill="#fff"/>${k === 'op' ? `<rect x="50" y="52" width="60" height="13" rx="6" fill="${T}" ${st(3)}/><g transform="translate(80 84)">${ring}</g>` : k === 'ned' ? `<path d="M24 26V62M136 26V62" ${st(5)}/><path d="M24 30Q80 44 136 30" fill="none" ${st(3)}/><path d="M50 35h12v12h7v6h-19ZM92 35h12v12h7v6h-19Z" fill="${R}" ${st(3)}/>` : `<path d="M34 92L16 104L34 116M126 92L144 104L126 116" fill="none" stroke="${Y}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`}<g transform="translate(80 58)">${mini}</g><g transform="translate(80 98) scale(.8)">${hand}</g></svg>`;

// Øvebakken: lille telefon med en hånd der viser bevægelsen
export const lessonPic = (k) => `<svg class="hp lp hp-${{ styr: 'styr', hop: 'op', duk: 'ned', gave: 'gave' }[k]}" viewBox="0 0 100 150" aria-hidden="true"><rect x="3" y="3" width="94" height="144" rx="16" fill="${N}"/><rect x="10" y="10" width="80" height="130" rx="9" fill="#8cc8f0"/><path d="M38 10H62L88 140H12Z" fill="#fff"/>${k === 'hop' ? `<rect x="26" y="50" width="48" height="11" rx="5" fill="${T}" ${st(3)}/>` : k === 'duk' ? `<path d="M15 28Q50 38 85 28" fill="none" ${st(3)}/><path d="M27 32h10v9h6v5h-16ZM60 33h10v9h6v5h-16Z" fill="${R}" ${st(3)}/>` : k === 'styr' ? `<path d="M27 88L16 97L27 106M73 88L84 97L73 106" fill="none" stroke="${Y}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` : ''}<g transform="translate(50 58) scale(.85)">${mini}</g>${k === 'gave' ? `<rect x="52" y="100" width="35" height="35" rx="10" fill="${Y}" ${st(4)}/><g transform="translate(57 104) scale(.4)">${I.gave}</g><g transform="translate(68 116) scale(.8)">${ring}</g>` : k === 'hop' ? `<g transform="translate(50 92)">${ring}</g>` : ''}<g transform="translate(${k === 'gave' ? 70 : 50} ${k === 'gave' ? 118 : 95}) scale(.72)">${hand}</g></svg>`;
const kbd = (x, y, r, on) => `<g class="${on ? 'tast' : ''}"><rect x="${x}" y="${y}" width="42" height="42" rx="9" fill="${on ? Y : W}" ${st(4)}/><path transform="translate(${x + 21} ${y + 21}) rotate(${r})" d="M0-11L10 1H4V11H-4V1H-10Z" fill="${N}"/></g>`;
export const keyPic = (k) => svg(k === 'gave' ? `<g class="tast"><rect x="6" y="30" width="138" height="42" rx="10" fill="${Y}" ${st(4)}/><path d="M50 48V57H100V48" fill="none" ${st(5)}/></g>` : kbd(54, 6, 0, k === 'hop') + kbd(6, 54, 270, k === 'styr') + kbd(54, 54, 180, k === 'duk') + kbd(102, 54, 90, k === 'styr').replace('tast', 'tast sen'), '0 0 150 102', 'kb');

// Store halvgennemsigtige pile i løbet
const A = 'M50 8L90 50H66V92H34V50H10Z';
const arrow = (r, t = '') => `<g transform="${t}rotate(${r} 50 50)"><path d="${A}" fill="${Y}" stroke="${N}" stroke-width="7" stroke-linejoin="round"/></g>`;
export const hintPic = (dir) => dir === 'snebold' ? svg(`<g transform="rotate(180 50 50)"><path d="${A}" fill="${R}" stroke="${N}" stroke-width="7" stroke-linejoin="round"/></g><circle cx="50" cy="30" r="23" fill="${W}" stroke="${N}" stroke-width="6"/><path d="M36 38Q50 50 64 38" fill="none" stroke="#a9cdea" stroke-width="6" stroke-linecap="round"/>`, '0 0 100 100') : dir === 'grib' ? svg(`<circle cx="50" cy="50" r="44" fill="${G}" stroke="${N}" stroke-width="6"/><circle cx="50" cy="30" r="16" fill="${W}" stroke="${N}" stroke-width="5"/><g transform="translate(47 56)"><g class="tapper">${hand}</g></g>`, '0 0 100 100') : dir === 'tap' ? svg(`<g transform="translate(50 34)">${ring}<g class="tapper"><g transform="scale(1.05)">${hand}</g></g></g>`, '0 0 100 100')
  : dir === 'fork' ? svg(arrow(270, 'translate(-58 0) ') + arrow(90, 'translate(58 0) '), '0 0 100 100')
  : svg(`<g transform="rotate(${{ jump: 0, right: 90, duck: 180, left: 270 }[dir]} 50 50)"><path d="${A}" fill="${Y}" stroke="${N}" stroke-width="7" stroke-linejoin="round"/><path d="M50 21L70 43H59V83H41V43H30Z" fill="#fff" opacity=".45"/></g>`, '0 0 100 100');
// Små hoveder: hvor mange computer-racere
export function crowdPic(n) {
  const p = { 0: [], 1: [[32, 36]], 2: [[18, 36], [46, 36]], 4: [[18, 20], [46, 20], [18, 48], [46, 48]], 3: [[32, 20], [17, 45], [47, 45]], 5: [[20, 18], [44, 18], [11, 44], [32, 46], [53, 44]], 7: [[14, 16], [32, 14], [50, 16], [9, 36], [55, 36], [22, 52], [42, 52]] }[n] || [], r = { 1: 13, 2: 11, 4: 9, 3: 9.5, 5: 7.6, 7: 6.4 }[n];
  return svg(p.length ? p.map(([x, y], i) => head(x, y, r, [R, B, Y, G, '#b45cff', '#ff7ac0', '#19c8c8'][i])).join('') : `<circle cx="32" cy="34" r="18" fill="none" stroke="${N}" stroke-width="5" stroke-dasharray="7 8" stroke-linecap="round" opacity=".55"/>`);
}
// Telefon set ovenfra med spillere omkring
export function seatPic(n, face, port) {
  const cs = [R, B, Y, G];
  let pos = []; if (n === 2) pos = face ? [[50, 90, 0], [50, 14, 180]] : [[30, 90, 0], [70, 90, 0]];
  else if (n === 3) pos = face ? [[27, 90, 0], [73, 90, 0], [50, 14, 180]] : [[18, 90, 0], [50, 90, 0], [82, 90, 0]];
  else pos = face ? [[27, 90, 0], [73, 90, 0], [27, 14, 180], [73, 14, 180]] : [[12, 90, 0], [37, 90, 0], [63, 90, 0], [88, 90, 0]];
  const y0 = face ? 28 : 16, h = face ? 48 : 58, ln = n === 2 ? (face ? `M20 52H80` : port ? `M20 ${y0 + h / 2}H80` : `M50 ${y0}V${y0 + h}`) : n === 3 && face ? `M20 52H80M50 52V${y0 + h}` : port && n === 3 ? `M20 ${y0 + h / 3}H80M20 ${y0 + h * 2 / 3}H80` : n === 3 ? `M40 ${y0}V${y0 + h}M60 ${y0}V${y0 + h}` : `M20 ${y0 + h / 2}H80M50 ${y0}V${y0 + h}`;
  return svg(`<rect x="16" y="${y0 - 4}" width="68" height="${h + 8}" rx="8" fill="${N}"/><rect x="20" y="${y0}" width="60" height="${h}" rx="4" fill="#a5dbf8"/><path d="${ln}" stroke="${N}" stroke-width="3"/>${pos.map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r})">${head(0, 2, 8.5, cs[i])}</g>`).join('')}`, '0 0 100 104', 'seat');
}
