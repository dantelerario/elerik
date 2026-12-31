// REGOLE. Le mosse delle armi: solo numeri. Per ora c'è la catena di base dello spadone, per provare comandi e gesti.
// gesto: animazione in rig.js; t: durata; colpo: a che punto arriva l'impatto (0-1); arco: apertura in radianti; r: portata; passo: slancio in avanti
import { angDiff } from './util.js';
export const CATENE = {
  spadone: { posa: 'two', lama: 1.28, freno: .55, attesa: .55, mosse: [
    { gesto: 'slash', t: .66, colpo: .455, arco: 2.2, r: 3.1, passo: .5 },
    { gesto: 'slash2', t: .62, colpo: .45, arco: 2.2, r: 3.1, passo: .5 },
    { gesto: 'chop', t: .92, colpo: .5, arco: 1.5, r: 3.4, passo: .9, forte: 1 },
  ] },
};
export const attacco = arma => ({ arma, i: 0, t: 0, m: null, dato: false, dopo: 0, coda: false });

// avanza la catena. vuole: il tasto è premuto. Restituisce 'inizio' quando parte una mossa e 'colpo' nell'istante dell'impatto
export function colpisci(a, s, vuole, dt) {
  const C = CATENE[a.arma]; let ev = '';
  if (s.cap) { a.m = null; a.i = 0; a.dopo = 0; s.freno = 1; return ev; } // la schivata interrompe tutto
  if (a.m) {
    if (vuole && a.t > a.m.t * .35) a.coda = true;
    a.t += dt; if (!a.dato && a.t >= a.m.t * a.m.colpo) { a.dato = true; ev = 'colpo'; }
    if (a.t >= a.m.t) { a.i = (a.i + 1) % C.mosse.length; a.m = null; a.dopo = C.attesa; s.freno = 1; }
  } else if (a.dopo > 0 && (a.dopo -= dt) <= 0) a.i = 0; // troppa attesa: la catena ricomincia
  if (!a.m && (vuole || a.coda) && s.terra) { a.m = C.mosse[a.i]; a.t = 0; a.dato = a.coda = false; s.freno = C.freno; s.guardia = 5; ev ||= 'inizio'; }
  return ev;
}
// chi sta nell'arco davanti a s. bersagli: { x, z, r }
export const colpiti = (s, m, bersagli) => bersagli.filter(b => { const dx = b.x - s.x, dz = b.z - s.z, d = Math.hypot(dx, dz) - b.r; return d < .4 || d < m.r && Math.abs(angDiff(s.yaw, Math.atan2(dx, dz))) < m.arco / 2; });
