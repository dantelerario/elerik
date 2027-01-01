// REGOLE. Le quattro caratteristiche di chi scende, e ciò che ne viene: danno, vita, stamina, mana. A ogni livello si hanno punti da mettere dove si vuole.
import { Tx } from './lingua.js';
export const BASE = 10, PUNTI = 5; // da dove si parte; quanti punti dà un livello
export const DOTI = {
  frz: { n: Tx('Forza'), c: 0xe07a54, per: Tx('+1% di danno con le armi pesanti'), altro: Tx('+2 di difesa') },
  des: { n: Tx('Destrezza'), c: 0x8fca5e, per: Tx('+1% di danno con le armi agili'), altro: Tx('+0,15% di colpi critici, la stamina torna lo 0,8% più in fretta') },
  int: { n: Tx('Intelligenza'), c: 0x72a8f2, per: Tx('+1% di danno con le armi magiche'), altro: Tx('+4 di mana, che torna l’1% più in fretta') },
  vtl: { n: Tx('Vitalità'), c: 0xd85a4a, per: Tx('+16 di vita'), altro: Tx('+1 di stamina') },
};
export const nuove = () => ({ frz: BASE, des: BASE, int: BASE, vtl: BASE });
// quanti punti ha avuto in tutto chi è al livello lv
export const totale = lv => PUNTI * lv;
export const spesi = c => Object.keys(DOTI).reduce((a, k) => a + (c?.[k] ?? BASE) - BASE, 0);
// la caratteristica che conta per un'arma: se ne accetta più d'una, vale la più alta
export const migliore = (L, C) => L.reduce((a, k) => C[k] > C[a] ? k : a, L[0]);
export const spinta = v => 1 + .01 * (v - BASE); // quanto moltiplica il danno
export const RISERVE = { sta: 100, mana: 100, ripresa: 14, ripresaM: 3.4, sosta: .75, mano: 2 }; // stamina e mana di partenza, quanto ne torna al secondo, pausa dopo averla spesa, mana reso da ogni colpo di base con un'arma magica
