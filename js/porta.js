// Come si porta ogni arma: a riposo, in guardia e di corsa. La destra segue l'arma, la sinistra ciò che stringe, così ogni coppia sta insieme.
// Misure in metri dalla spalla: (in fuori, su, avanti). Le direzioni sono quelle dell'asta o della lama; in guardia si scrivono rispetto a dove si guarda, e il busto girato si conta qui.
// th: quanto più su (o giù) sull'asta stringe la sinistra. du: 1 se la stringe davvero. el, er: gomiti in fuori.
const giro = (w, [x, y, z], s) => { const c = Math.cos(w), n = Math.sin(w); return [(x * c - z * n) * s, y, x * n + z * c]; };
const LIB = { L: [.09, -.515, .03], Ld: [.15, .1, 1] }, FR = [.07, -.27, .12], FD = [-.12, .5, .86];
const GUARDIA = { sw: -.34, hw: -.24 }, W = GUARDIA.sw + GUARDIA.hw;

// ---------- a due mani, o ciò che sta nella destra ----------
const alta = { // lama o testa posata sulla spalla destra
  calm: { du: 1, R: [-.02, -.25, .22], Rd: [.34, .7, -.62], th: -.17, el: .3 }, run: { du: 1, R: [-.02, -.27, .22], Rd: [.34, .64, -.76], th: -.17, el: .3 } };
const una = (Rd, R = [.14, -.47, .08]) => ({ calm: { R, Rd }, war: { R: [.17, -.2, .17], Rd: giro(W, [-.12, .8, .5], -1) }, run: { R: [.13, -.33, .08], Rd: [.28, .42, .86] } });
export const DESTRA = {
  spadone: { ...alta, war: { du: 1, R: [-.04, -.27, .27], Rd: giro(W, [.02, .86, .46], -1), th: -.21, el: .3, ...GUARDIA }, largo: .05, bra: [.3, 0], ozio: ['peso', 'scruta', 'spalle2'] },
  maglio: { ...alta, war: { du: 1, R: [-.02, -.28, .25], Rd: giro(W, [-.1, .84, .4], -1), th: -.24, el: .3, ...GUARDIA }, largo: .06, bra: [.3, 0], ozio: ['peso', 'scruta', 'spalle2'] },
  falce: { ...alta, war: { du: 1, R: [-.02, -.24, .27], Rd: giro(W, [-.1, .88, .36], -1), th: -.24, el: .3, ...GUARDIA }, largo: .05, bra: [.3, 0], ozio: ['peso', 'scruta', 'spalle2'] },
  lancia: { calm: { R: [.15, -.3, .22], Rd: [0, 1, .03], ...LIB }, war: { du: 1, R: [.12, -.3, .02], Rd: giro(W, [.06, .26, 1], -1), th: .42, el: .2, ...GUARDIA }, run: { du: 1, R: [.1, -.36, .08], Rd: [-.5, .46, .74], th: .36, el: .2 }, largo: .04, bra: [.3, .9], ozio: ['scruta', 'spalle2', 'asta'] },
  arco: { sola: 1, calm: { R: [.09, -.515, .03], Rd: [.15, .1, 1], L: [.12, -.4, .2], Ld: [.06, 1, .12] }, war: { R: [.0, -.26, .26], Rd: [0, .2, 1], L: [.05, -.2, .42], Ld: [.25, .95, .1], sw: -.45, hw: -.3, nw: .4 }, run: { R: FR, Rd: FD, L: [.12, -.33, .16], Ld: [.1, .74, .66] }, largo: .03, bra: [.95, .42], ozio: ['corda', 'scruta', 'spalle2'] },
  balestra: { calm: { du: 1, R: [.05, -.35, .19], Rd: [-.3, -.22, .93], th: .24, el: .1 }, war: { du: 1, R: [.0, -.07, .3], Rd: giro(W, [.02, .17, 1], -1), th: .27, np: .05, ...GUARDIA }, run: { du: 1, R: [.02, -.32, .16], Rd: [-.5, .42, .76], th: .25 }, largo: .03, bra: [.3, 0], ozio: ['controlla', 'scruta', 'spalle2'] },
  bastone: { calm: { R: [.17, -.22, .24], Rd: [.02, 1, .03], ...LIB }, war: { R: [.18, -.18, .28], Rd: giro(W, [-.06, 1, .22], -1), L: [.06, -.14, .38], Ld: [-.5, .3, .6], sw: -.18, hw: -.12 }, run: { R: [.15, -.27, .23], Rd: [.1, .93, .3], L: FR, Ld: FD }, largo: .02, bra: [.34, .95], ozio: ['bastone', 'scruta', 'spalle2'] },
  spada: { ...una([.16, -.5, .85]), ozio: ['lama2', 'spalle2'] }, ascia: { ...una([.14, -.72, .66]), ozio: ['lama2', 'spalle2'] }, mazza: { ...una([.12, -.8, .56]), ozio: ['peso1', 'spalle2'] },
  pugnale: { calm: { R: [.15, -.46, .08], Rd: [.12, -.5, .85] }, war: { R: [.18, -.18, .16], Rd: giro(W, [-.1, .5, .85], -1) }, run: { R: [.14, -.31, .07], Rd: [.4, .12, .9] }, ozio: ['gira', 'spalle2'] },
  scettro: { ...una([.14, -.5, .85]), ozio: ['peso1', 'spalle2'] }, bacchetta: { ...una([.12, -.35, .92]), ozio: ['peso1', 'spalle2'] },
};
for (const b of ['bastfuo', 'bastgel', 'bastspi', 'bastomb']) DESTRA[b] = DESTRA.bastone;
// ---------- ciò che sta nella sinistra ----------
export const SINISTRA = {
  scudo: { calm: { L: [.07, -.34, .2], Ld: [0, 1, .06], el: .1 }, war: { L: [-.02, -.28, .34], Ld: [.04, 1, .02], ul: .04 }, run: { L: [.05, -.3, .23], Ld: [.05, 1, .12] }, bra: .16, ozio: ['imbraccia', 'scruta'] },
  tomo: { calm: { L: [.1, -.44, .12], Ld: [.02, .5, .86] }, war: { L: [-.02, -.22, .36], Ld: [.04, 1, .02] }, run: { L: [.04, -.3, .22], Ld: [.05, 1, .12] }, bra: .16, ozio: ['legge', 'scruta'] },
  reliquia: { calm: { L: [.08, -.34, .26], Ld: [0, 1, .1] }, war: { L: [.02, -.14, .38], Ld: [0, 1, .05] }, run: { L: [.06, -.28, .24], Ld: [0, 1, .1] }, bra: .16, ozio: ['alza', 'scruta'] },
  torcia: { calm: { L: [.12, -.3, .25], Ld: [.12, .95, .28] }, war: { L: [.24, -.17, .2], Ld: giro(W, [.42, .88, .2], 1), el: .15 }, run: { L: [.12, -.26, .24], Ld: [.16, .95, .2] }, bra: .3, ozio: ['alza', 'scruta'] },
  pugnale: { calm: { L: [.15, -.46, .06], Ld: [.12, -.5, .85] }, war: { L: [.08, -.25, .37], Ld: giro(W, [.05, .42, .9], 1) }, run: { L: [.14, -.31, .07], Ld: [.4, .12, .9] }, bra: .8, ozio: ['scruta'] },
  vuota: { calm: LIB, war: { L: [.06, -.22, .32], Ld: [-.3, .4, .8] }, run: { L: FR, Ld: FD }, bra: 1, ozio: ['scruta'] },
};
// la postura per una coppia di armi, già in tabella
const M = new Map();
export const portata = (mk, d, s) => { const k = `${d}|${s || ''}`; let P = M.get(k); if (P) return P; const A = DESTRA[d]; if (!A) return null; const due = !A.ozio || /spadone|maglio|falce|lancia|arco|balestra|bast/.test(d), B = due ? null : SINISTRA[s] || SINISTRA.vuota; P = { peso: { spadone: 1.7, maglio: 2.2, falce: 1.5, lancia: 1.3, balestra: 1.4, ascia: 1.25, mazza: 1.35 }[d] || 1, largo: A.largo ?? .03, bra: [A.bra ? A.bra[0] : .6, B ? B.bra : A.bra[1]], ozio: [...A.ozio, ...(B ? B.ozio : [])], du: {} };
  for (const m of ['calm', 'war', 'run']) { const o = { ...(m === 'war' && !due ? GUARDIA : 0), ...LIB, ...A[m], ...(B ? B[m] : 0) }; P.du[m] = o.du || 0; delete o.du; P[m] = o; } const th = P.war.th || P.calm.th || P.run.th; if (th) for (const m of ['calm', 'war', 'run']) P[m].th ??= th; for (const m of ['calm', 'war', 'run']) P[m] = mk(P[m]); M.set(k, P); return P; };
