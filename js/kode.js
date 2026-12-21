// Kort kode til dem der sidder sammen: fem tal, der kun virker mens arket med koden er åbent.
// Den lange kode til holdet sendes krypteret med en nøgle, som kun de to telefoner kender (ECDH), så de fem tal ikke er nok til at læse den bagefter.
import { relayChannel, okCode } from './relay.js';

const EC = { name: 'ECDH', namedCurve: 'P-256' }, b64 = (a) => btoa(String.fromCharCode(...new Uint8Array(a))), un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const okShort = (c) => { const d = String(c ?? '').replace(/\D/g, ''); return d.length === 5 ? d : null; };
const pair = async () => { const k = await crypto.subtle.generateKey(EC, false, ['deriveKey']); return { k, pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)) }; };
const shared = async (k, pub) => crypto.subtle.deriveKey({ name: 'ECDH', public: await crypto.subtle.importKey('raw', un(pub), EC, false, []) }, k.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const open = (d, brokers) => relayChannel('kort-' + d, brokers);
const parse = (e) => { try { const m = JSON.parse(e.data); return m && typeof m === 'object' ? m : {}; } catch { return {}; } };

/** Værten: vis en kode og svar dem der taster den. Husk close(). */
export async function showShort(full, brokers) {
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 90000 + 10000), me = await pair(), ch = await open(code, brokers); let n = 0;
  ch.onmessage = async (e) => { const m = parse(e); if (typeof m.q !== 'string' || m.q.length > 120 || n > 60) return; n++;
    try { const iv = crypto.getRandomValues(new Uint8Array(12)), key = await shared(me.k, m.q); ch.postMessage(JSON.stringify({ a: me.pub, til: m.q, iv: b64(iv), c: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(full))) })); } catch {} };
  return { code, close: () => ch.close() };
}
/** Gæsten: fem tal ind, holdets lange kode ud, eller null hvis ingen svarer */
export async function findShort(short, brokers, ms = 11000) {
  const d = okShort(short); if (!d) return null; const me = await pair(), ch = await open(d, brokers);
  return new Promise((done) => {
    const ask = () => { if (ch.up()) ch.postMessage(JSON.stringify({ q: me.pub })); }, iv = setInterval(ask, 900), end = (v) => { clearInterval(iv); clearTimeout(to); ch.close(); done(v); }, to = setTimeout(() => end(null), ms); ch.onup = ask; ask();
    ch.onmessage = async (e) => { const m = parse(e); if (m.til !== me.pub || typeof m.a !== 'string') return; try { const f = okCode(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un(m.iv) }, await shared(me.k, m.a), un(m.c)))); if (f) end(f); } catch {} };
  });
}
