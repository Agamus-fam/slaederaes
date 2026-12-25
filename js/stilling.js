// Stillingen over flere runder, når flere spiller sammen: på samme skærm eller på hver sin telefon.
// { n: antal runder, r: [{ id, name, char, color, point, sejre, plus, plads }] }. plus og plads er fra den seneste runde.
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
const tal = (v, m) => (Number.isFinite(+v) ? Math.max(0, Math.min(m, Math.round(+v))) : 0), txt = (v, n) => String(v ?? '').slice(0, n);
export const sorter = (r) => r.slice().sort((a, b) => b.point - a.point || b.sejre - a.sejre || a.plads - b.plads);

/** Læg en runde til. folk: menneskerne i løbet med deres plads blandt alle. Giver en ny stilling */
export function tael(st, folk) {
  const foer = sorter(st?.r || []), brugt = new Set(), nye = folk.map((p) => {
    // kom man tilbage med et nyt id (siden blev genindlæst), kendes man på navn og figur
    const g = foer.find((q) => q.id === p.id) || foer.find((q) => !brugt.has(q.id) && !folk.some((f) => f.id === q.id) && q.name === p.name && q.char === p.char), plus = POINTS[p.place - 1] || 1; if (g) brugt.add(g.id);
    return { id: p.id, name: p.name, char: p.char, color: p.color, point: (g?.point || 0) + plus, sejre: (g?.sejre || 0) + (p.place === 1 ? 1 : 0), plus, plads: p.place };
  });
  return { n: (st?.n || 0) + 1, r: sorter([...nye, ...foer.filter((q) => !brugt.has(q.id)).map((q) => ({ ...q, plus: 0, plads: 0 }))]).slice(0, 8) };
}
/** Til skærmen: pladser (lige mange point deler plads), og hvor man lå før runden */
export function vis(st, mig = () => false) {
  if (!st?.n) return null; const foer = st.r.slice().sort((a, b) => (b.point - b.plus) - (a.point - a.plus) || (b.sejre - (b.plads === 1)) - (a.sejre - (a.plads === 1)));
  const rows = st.r.map((q, i) => ({ ...q, me: mig(q), nr: 1 + st.r.filter((o) => o.point > q.point).length, flyt: st.n > 1 ? foer.indexOf(q) - i : 0 }));
  const [a, b] = rows, lige = !!b && a.point === b.point;
  return { n: st.n, rows, tekst: lige ? 'Det står lige!' : b ? `${a.name} fører med ${a.point - b.point} point` : '' };
}
/** Over nettet: værten sender stillingen med holdet */
export const pak = (st) => (st?.n ? { n: st.n, r: st.r.map((q) => [q.id, q.name, q.char, q.color, q.point, q.sejre, q.plus, q.plads]) } : null);
export function udpak(o) {
  if (!o || typeof o !== 'object' || !tal(o.n, 999) || !Array.isArray(o.r)) return null;
  return { n: tal(o.n, 999), r: o.r.filter(Array.isArray).slice(0, 8).map((a) => ({ id: txt(a[0], 40), name: txt(a[1], 14), char: txt(a[2], 20), color: /^#[0-9a-f]{6}$/i.test(a[3]) ? a[3] : '#ffd23f', point: tal(a[4], 9999), sejre: tal(a[5], 999), plus: tal(a[6], 10), plads: tal(a[7], 8) })) };
}
