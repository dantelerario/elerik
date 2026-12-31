// REGOLE. Le mosse delle armi: solo numeri. Un'arma dà una catena di base (tasto 1) e quattro abilità (2-5); la cura (6) è di chi gioca.
// gesto: animazione in rig.js; t: durata; colpo o colpi: a che punto arriva l'impatto (0-1); arco: apertura in radianti; r: portata; passo: slancio in avanti
// danno: moltiplica la forza; centro: metri davanti a sé attorno a cui cade un colpo ad area; dash: [da, a, metri al secondo]; rec: secondi di ricarica; stordisce: secondi
import { angDiff } from './util.js';
import { Tx } from './lingua.js';
export const CATENE = {
  spadone: { posa: 'two', lama: 1.28, freno: .55, attesa: .55, mosse: [
    { gesto: 'slash', t: .66, colpo: .455, arco: 2.2, r: 3.1, passo: .5, danno: .9 },
    { gesto: 'slash2', t: .62, colpo: .45, arco: 2.2, r: 3.1, passo: .5, danno: .9 },
    { gesto: 'chop', t: .92, colpo: .5, arco: 1.5, r: 3.4, passo: .9, danno: 1.5, forte: 1 },
  ], abilita: [
    { n: Tx('Giro di lama'), ic: 'giro', testo: Tx('Due giri completi. Colpisce tutti attorno, e puoi muoverti.'), gesto: 'whirl', t: .95, colpi: [.34, .68], arco: 7, r: 3.3, passo: 0, danno: .95, rec: 8, freno: .85, forte: 1 },
    { n: Tx('Carica'), ic: 'carica', testo: Tx('Un balzo in avanti di otto metri, con la lama davanti.'), gesto: 'stab', t: .72, colpo: .66, arco: 1.7, r: 3.4, passo: 0, danno: 1.6, rec: 10, dash: [.08, .62, 20], forte: 1 },
    { n: Tx('Squarciaterra'), ic: 'terra', testo: Tx('La lama nel pavimento: colpisce in cerchio davanti a te e stordisce.'), gesto: 'pesante', t: 1.02, colpo: .5, arco: 7, r: 3.7, centro: 3.6, passo: .3, danno: 1.9, rec: 14, stordisce: 1.4, forte: 2 },
    { n: Tx('Sentenza'), ic: 'sentenza', testo: Tx('Un solo colpo, lento. Vale il doppio su chi è sotto un terzo di vita.'), gesto: 'chop', t: 1.4, colpo: .56, arco: 1.3, r: 3.8, passo: 1.1, danno: 3.4, rec: 22, finisce: 2, forte: 2 },
  ] },
};
export const CURA = { n: Tx('Fiato'), ic: 'fiato', testo: Tx('Ti fermi un istante e recuperi più di un terzo della vita.'), gesto: 'raise', t: 1.05, colpo: .72, cura: .38, rec: 19, freno: .35 };
export const attacco = arma => ({ arma, i: 0, t: 0, m: null, k: 0, fatti: 0, dopo: 0, coda: 0, rec: [0, 0, 0, 0, 0, 0, 0] });
export const mossaDi = (a, k) => k === 6 ? CURA : k > 1 ? CATENE[a.arma].abilita[k - 2] : CATENE[a.arma].mosse[a.i];
export const istanti = m => m.colpi || [m.colpo];

// avanza la mossa in corso. vuole: tasto dell'attacco tenuto; chiede: abilità richiesta in questo passo (2-6, 0 nessuna)
// restituisce 'inizio' quando parte una mossa e 'colpo' nell'istante di un impatto
export function colpisci(a, s, vuole, dt, chiede = 0) {
  const C = CATENE[a.arma]; let ev = ''; for (let k = 2; k < 7; k++) if (a.rec[k] > 0) a.rec[k] = Math.max(0, a.rec[k] - dt);
  if (s.cap || s.stordito > 0 || s.morto) { if (a.m && a.k > 1 && !a.fatti) a.rec[a.k] = Math.min(a.rec[a.k], 2); a.m = null; a.i = 0; a.dopo = 0; a.coda = 0; s.freno = 1; s.slancio = null; return ev; } // la schivata interrompe tutto; un'abilità interrotta prima del colpo torna presto
  if (chiede && a.rec[chiede] <= 0) a.coda = chiede;
  if (a.m) {
    const m = a.m; if (vuole && !a.coda && a.t > m.t * .35) a.coda = 1;
    a.t += dt; const L = istanti(m), k = a.t / m.t; if (a.fatti < L.length && k >= L[a.fatti]) { a.fatti++; ev = 'colpo'; }
    s.slancio = m.dash && k >= m.dash[0] && k < m.dash[1] ? { x: Math.sin(a.mira), z: Math.cos(a.mira), v: m.dash[2] } : null;
    if (a.t >= m.t || a.coda > 1 && a.fatti === L.length && k > .72) { a.i = a.k > 1 ? 0 : (a.i + 1) % C.mosse.length; a.m = null; a.dopo = C.attesa; s.freno = 1; s.slancio = null; }
  } else if (a.dopo > 0 && (a.dopo -= dt) <= 0) a.i = 0; // troppa attesa: la catena ricomincia
  if (!a.m && (vuole || a.coda) && s.terra) { const k = a.coda || 1; if (k > 1 && a.rec[k] > 0) { a.coda = 0; return ev; } a.k = k; a.m = mossaDi(a, k); if (k > 1) a.rec[k] = a.m.rec; a.t = 0; a.fatti = 0; a.coda = 0; s.freno = a.m.freno ?? C.freno; if (k !== 6) s.guardia = 5; ev ||= 'inizio'; }
  return ev;
}
// chi viene colpito dalla mossa m. bersagli: { x, y, z, r }
export const colpiti = (s, m, bersagli) => { const cx = s.x + Math.sin(s.yaw) * (m.centro || 0), cz = s.z + Math.cos(s.yaw) * (m.centro || 0); return bersagli.filter(b => { const dx = b.x - cx, dz = b.z - cz, d = Math.hypot(dx, dz) - b.r; if (Math.abs((b.y ?? s.y ?? 0) - (s.y ?? 0)) > 2.6) return false; return d < .4 || d < m.r && (m.arco > 6.2 || Math.abs(angDiff(s.yaw, Math.atan2(dx, dz))) < m.arco / 2); }); };
