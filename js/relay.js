// Netversionen: spillere med samme link taler sammen gennem offentlige MQTT-mellemstationer (WebSocket).
// Alt krypteres med en nøgle lavet af koden i linket, så mellemstationen hverken kan læse eller forfalske noget.
const BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder();
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => ABC[b % ABC.length]).join('');
export const okCode = (c) => (typeof c === 'string' && /^[a-z2-9]{12}$/.test(c) ? c : null);

const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type, ...parts) { // MQTT 3.1.1-pakke med variabel længde
  let n = 0; for (const p of parts) n += p.length; const head = [type]; let l = n; do { let b = l & 127; l >>= 7; if (l) b |= 128; head.push(b); } while (l);
  const out = new Uint8Array(head.length + n); out.set(head); let i = head.length; for (const p of parts) { out.set(p, i); i += p.length; } return out;
}
class Link { // én forbindelse til én mellemstation; forbinder selv igen
  constructor(url, topic, onData, onUp) { Object.assign(this, { url, topic, onData, onUp, up: false, dead: false, tries: 0 }); this.open(); }
  open() {
    if (this.dead) return; let ws; this.buf = new Uint8Array(0);
    try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch { return this.retry(); }
    ws.binaryType = 'arraybuffer'; const slow = setTimeout(() => ws.close(), 9000);
    this.heard = performance.now(); ws.onopen = () => ws.send(packet(0x10, str('MQTT'), [4, 2, 0, 30], str('slr' + newCode())));
    ws.onmessage = (e) => { this.heard = performance.now(); if (!(e.data instanceof ArrayBuffer)) return; const a = new Uint8Array(e.data), b = new Uint8Array(this.buf.length + a.length); b.set(this.buf); b.set(a, this.buf.length); this.buf = b; this.read(slow); };
    ws.onclose = () => { clearTimeout(slow); if (this.ws !== ws) return; this.up = false; this.onUp(); this.retry(); }; ws.onerror = () => {};
    clearInterval(this.ping); this.ping = setInterval(() => { if (this.up) this.check(ws, 9000); }, 20000);
  }
  /** Lever forbindelsen? Efter en slumrende telefon kan den se åben ud uden at være det */
  check(ws = this.ws, ms = 3000) { try { ws.send(packet(0xc0)); } catch {} const t = performance.now(); setTimeout(() => { if (!this.dead && this.ws === ws && this.heard < t && !document.hidden) { this.up = false; this.onUp(); ws.onclose = null; try { ws.close(); } catch {} this.tries = 0; this.open(); } }, ms); }
  retry() { if (!this.dead) setTimeout(() => this.open(), Math.min(8000, 600 * 2 ** this.tries++)); }
  read(slow) {
    for (;;) {
      const b = this.buf; if (b.length < 2) return; let i = 1, n = 0, sh = 0, c; do { if (i >= b.length) return; if (i > 4) return this.ws.close(); c = b[i++]; n |= (c & 127) << sh; sh += 7; } while (c & 128);
      if (n > 65536) return this.ws.close(); if (b.length < i + n) return; const body = b.slice(i, i + n), type = b[0] >> 4; this.buf = b.slice(i + n);
      if (type === 2) { if (body[1]) return this.ws.close(); this.ws.send(packet(0x82, [0, 1], str(this.topic), [0])); }
      else if (type === 9) { clearTimeout(slow); this.tries = 0; this.up = true; this.onUp(); }
      else if (type === 3) { const t = (body[0] << 8) | body[1]; this.onData(body.slice(2 + t + ((b[0] >> 1) & 3 ? 2 : 0))); }
    }
  }
  send(data) { if (this.up && this.ws.readyState === 1 && this.ws.bufferedAmount < 60000) this.ws.send(packet(0x30, str(this.topic), data)); }
  close() { this.dead = true; clearInterval(this.ping); try { this.ws.close(); } catch {} }
}

/** Samme grænseflade som BroadcastChannel (postMessage/onmessage/close) plus up() */
export async function relayChannel(code, brokers = BROKERS) {
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('slaederaes-v1'), iterations: 60000 }, base, 384));
  const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const topic = 'slaederaes/' + Array.from(bits.slice(32), (b) => b.toString(16).padStart(2, '0')).join('');
  const ch = { onmessage: null, onup: null, up: () => links.some((l) => l.up),
    async postMessage(s) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(s))), out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12); for (const l of links) l.send(out); },
    close() { for (const l of links) l.close(); } };
  const hear = async (d) => { if (d.length < 29) return; try { const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, key, d.slice(12)); ch.onmessage?.({ data: dec.decode(p) }); } catch {} };
  const links = brokers.map((u) => new Link(u, topic, hear, () => ch.onup?.()));
  const vaagn = () => { if (!document.hidden) links.forEach((l) => { if (l.dead) return; if (l.up) l.check(); else l.tries = 0; }); };
  addEventListener('online', vaagn); document.addEventListener('visibilitychange', vaagn);
  return ch;
}
