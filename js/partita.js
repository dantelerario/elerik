// Una discesa: il seme da cui nascono i livelli, il livello in cui si è, chi è caduto e che cosa si è visto. Quella salvata in un rifugio sta dentro il personaggio (eroi.js).
import { GEN } from './livello.js';
export const nuova = () => ({ seme: (Math.random() * 4294967295) >>> 0, piano: 1, morti: [], visto: [], vita: null, dove: null, gen: GEN });
