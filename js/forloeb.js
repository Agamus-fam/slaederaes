// Banernes forløb. Hver bane skrives som en række stykker, og her bliver de til vejens form og til steder (s) for det, der ligger på den.
// Fald er meter ned pr. meter frem: .15 er almindelig bakke, .3 er stejlt, .5 og op er et styrt.
export function forloeb(rows, W = 9.5) {
  const segments = [], forks = [], loops = [], knuder = [], huse = [], toppe = [], bump = [], platforms = [], landmarks = [], sted = {}; let s = 0;
  const stejl = (f) => f < .12 ? f : Math.min(1, f < .2 ? f + .04 : f < .3 ? f * 1.3 : f * 1.5); // tallene i banerne er grundformen. Her bliver bakkerne til rigtige styrt
  const seg = (len, turn, slope, width = W) => { len = Math.round(len); segments.push({ len, turn, slope, width }); s += len; };
  const F = {
    lige: (len, slope = .16, w) => seg(len, 0, stejl(slope), w),
    /** Et sving på så mange grader (+ er højre) med radius r */
    sving: (grader, r = 60, slope = .16, w) => seg(Math.abs(grader) * Math.PI / 180 * r, grader, slope < .2 ? slope + .03 : slope, w),
    maal: (len = 140) => seg(len, 0, .08, 10.3),
    /** Vejen deler sig. v og h: [navn, stil] */
    gaffel(v, h, { half = 6, slope = .15, turn = 0, len = 182 } = {}) {
      seg(26, 0, slope); const s0 = s; seg(len, turn, slope); seg(22, 0, slope); forks.push({ s0, s1: s0 + len, half, left: { navn: v[0], stil: v[1] }, right: { navn: h[0], stil: h[1] } });
      for (const [m, q] of [[-1, v], [1, h]]) if (q[1] === 'tag') { const x = m < 0 ? [-15.2, -10.7] : [10.7, 15.2]; platforms.push({ s0: s0 + 50, s1: s0 + 88, x0: x[0], x1: x[1], y: 3, rampIn: 14, solid: true, kind: 'tag' }, { s0: s0 + 93, s1: s0 + 134, x0: x[0], x1: x[1], y: 2, rampIn: 0, solid: m > 0, kind: m > 0 ? 'tag' : 'bro' }); }
    },
    loop(side = 1, N = 100) { seg(42, 0, .24); loops.push({ s0: s, s1: s + N, side }); seg(N, 0, .02); seg(30, 0, .16); },
    /** Over en bro, 270 grader rundt og ind under sig selv. spring: et stykke af broen mangler */
    knude(dir = 1, spring) { seg(46, 0, .16); knuder.push({ s0: s, s1: s + 242, dir, ...(spring ? { spring: true } : {}) }); seg(242, 0, .1); seg(44, 0, .14); },
    hus(side) { seg(40, 0, .15); huse.push({ s0: s, s1: s + 38, side }); seg(38, 0, .15); seg(20, 0, .15); },
    /** En bakketop, man flyver ud over, og et styrt ned på den anden side */
    top(slope = .45, len = 64, op = -.06) { seg(34, 0, op - .12); toppe.push({ s: s + 4 }); seg(len + 6, 0, stejl(slope)); seg(16, 0, .2); },
    /** En række bump lige efter hinanden. Slæden letter på hver top */
    bump(n = 3, { h = 4.2, L = 44, slope = .19, turn = 0 } = {}) { seg(12, 0, slope); for (let i = 0; i < n; i++) bump.push({ s: s + L * (i + .5), L, h, i, n }); seg(n * L, turn, slope); seg(16, 0, slope); },
    lm: (type, side, off = 0) => { landmarks.push({ type, s: s + off, ...(side ? { side } : {}) }); },
    /** Noget, man kører igennem: tunnel, isgrotte, rør */
    igennem(type, len, slope = .15, turn = 0) { seg(22, 0, slope); landmarks.push({ type, s0: s, s1: s + len }); sted[type] = s; seg(len, turn, slope); seg(16, 0, slope); },
    her: (navn) => { sted[navn] = s; },
  };
  for (const [k, ...a] of rows) F[k](...a);
  return { segments, forks, loops, knuder, huse, toppe, bump, platforms, landmarks, sted, laengde: s };
}
