// Årstiderne: navne på slæder, gaver og ting. Kun data, ingen three.js. Id'erne er de samme hele året, så alle telefoner er enige; kun udseende og navne skifter.
export const AAR = [['vinter', 'Vinter'], ['foraar', 'Forår'], ['sommer', 'Sommer'], ['efteraar', 'Efterår']];
const NAVN = {
  vinter: { slaede: 'Slæde', slaeder: { klassisk: 'Træslæden', badekar: 'Badekarret', sofa: 'Sofaen', ring: 'Baderingen', gryde: 'Suppegryden', brod: 'Wienerbrødet' },
    gaver: { snebold: 'Snebold', kakao: 'Varm kakao', troje: 'Striktrøje', is: 'Glat is', nordlys: 'Nordlys', groed: 'Risengrød', bytte: 'Byttegaven', kugle: 'Kæmpesnebold', gaas: 'Gåsen' },
    kage: ['pebernød', 'pebernødder'], mand: 'snemand', drik: ['Kakaoen', 'kakao'], jord: 'sneen', klar: 'Sneen bliver gjort klar', kakao: 'Kakaofart!', nordlys: 'Nordlys! Vælt dem alle!', groed: 'Ryst grøden af!', eget: 'Hov, din egen is!', is: ['Din is fik ', ' lagde isen!'], troje: 'Trøjen passer på dig!', reddet: 'Trøjen reddede dig!', havde: ' havde trøje på!', kugle: 'kæmpesnebolden', groedK: 'risengrød',
    ting: { snemand: 'en snemand', kasser: 'kasserne', gaes: 'gæssene', kaempebold: 'en kæmpe snebold', plov: 'sneploven', bil: 'en bil', tonde: 'en tønde' } },
  foraar: { slaede: 'Sæde', slaeder: { klassisk: 'Blomsterkassen', badekar: 'Gummistøvlen', sofa: 'Vaskekurven', ring: 'Åkanden', gryde: 'Paraplyen', brod: 'Æggeskallen' },
    gaver: { snebold: 'Mudderklat', kakao: 'Hyldesaft', troje: 'Regnfrakke', is: 'Mudderpøl', nordlys: 'Regnbuen', groed: 'Rabarbergrød', bytte: 'Byttegaven', kugle: 'Kæmpeægget', gaas: 'Gåsen' },
    kage: ['blomst', 'blomster'], mand: 'buskmand', drik: ['Saften', 'saft'], jord: 'græsset', klar: 'Blomsterne springer ud', kakao: 'Saftfart!', nordlys: 'Regnbue! Vælt dem alle!', groed: 'Ryst grøden af!', eget: 'Hov, dit eget mudder!', is: ['Dit mudder fik ', ' lagde mudderet!'], troje: 'Regnfrakken passer på dig!', reddet: 'Regnfrakken reddede dig!', havde: ' havde regnfrakke på!', kugle: 'kæmpeægget', groedK: 'rabarbergrød',
    ting: { snemand: 'en havenisse', kasser: 'bistaderne', gaes: 'ællingerne', kaempebold: 'et kæmpeæg', plov: 'traktoren', bil: 'en ko', tonde: 'en vandtønde' } },
  sommer: { slaede: 'Sæde', slaeder: { klassisk: 'Træstammen', badekar: 'Plastikposen', sofa: 'Luftmadrassen', ring: 'Flamingoen', gryde: 'Vandmelonen', brod: 'Ispinden' },
    gaver: { snebold: 'Vandballon', kakao: 'Kold saftevand', troje: 'Svømmevest', is: 'Bananskræl', nordlys: 'Solstrålen', groed: 'Softice', bytte: 'Byttegaven', kugle: 'Kæmpebadebold', gaas: 'Mågen' },
    kage: ['jordbær', 'jordbær'], mand: 'sandmand', drik: ['Isen', 'is'], jord: 'vandet', klar: 'Solen bliver tændt', kakao: 'Saftevandsfart!', nordlys: 'Solstråle! Vælt dem alle!', groed: 'Ryst isen af!', eget: 'Hov, din egen banan!', is: ['Din banan fik ', ' lagde bananen!'], troje: 'Vesten passer på dig!', reddet: 'Vesten reddede dig!', havde: ' havde svømmevest på!', kugle: 'badebolden', groedK: 'softice',
    ting: { snemand: 'et sandslot', kasser: 'køletaskerne', gaes: 'krabberne', kaempebold: 'en kæmpe badebold', plov: 'isbilen', bil: 'en jolle', tonde: 'en bøje' } },
  efteraar: { slaede: 'Sæde', slaeder: { klassisk: 'Trillebøren', badekar: 'Papkassen', sofa: 'Halmballen', ring: 'Kæmpebladet', gryde: 'Græskarret', brod: 'Æblekassen' },
    gaver: { snebold: 'Blødt æble', kakao: 'Varm æblemost', troje: 'Striktrøje', is: 'Våde blade', nordlys: 'Stjerneskuddet', groed: 'Græskarsuppe', bytte: 'Byttegaven', kugle: 'Kæmpegræskar', gaas: 'Gåsen' },
    kage: ['æble', 'æbler'], mand: 'halmmand', drik: ['Suppen', 'suppe'], jord: 'bladene', klar: 'Bladene bliver revet sammen', kakao: 'Æblemostfart!', nordlys: 'Stjerneskud! Vælt dem alle!', groed: 'Ryst suppen af!', eget: 'Hov, dine egne blade!', is: ['Dine blade fik ', ' lagde bladene!'], troje: 'Trøjen passer på dig!', reddet: 'Trøjen reddede dig!', havde: ' havde trøje på!', kugle: 'kæmpegræskarret', groedK: 'græskarsuppe',
    ting: { snemand: 'et fugleskræmsel', kasser: 'æblekasserne', gaes: 'pindsvinene', kaempebold: 'et kæmpegræskar', plov: 'traktoren', bil: 'en halmvogn', tonde: 'en mælkejunge' } },
};
export const okAar = (a) => (NAVN[a] ? a : 'vinter');
/** Årstiden lige nu i spillet. Sættes af valget på forsiden og af banen, før noget bygges */
export const aar = { nu: 'vinter', saet(a) { this.nu = okAar(a); return this.nu; }, get N() { return NAVN[this.nu]; }, get vinter() { return this.nu === 'vinter'; } };
/** Har man ikke valgt selv, følger spillet kalenderen */
export const kalender = (m = new Date().getMonth()) => (m < 2 || m === 11 ? 'vinter' : m < 5 ? 'foraar' : m < 8 ? 'sommer' : 'efteraar');
export const gaveNavn = (k) => aar.N.gaver[k] || k;
export const slaedeNavn = (id) => aar.N.slaeder[id] || id;
