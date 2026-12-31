// La discesa in corso: che cosa si salva nei rifugi e che cosa si perde. Sta solo nella memoria del browser, con il prefisso di questo gioco.
const CHIAVE = 'elerik:discesa';
export const nuova = () => ({ seme: (Math.random() * 4294967295) >>> 0, piano: 1, segni: 0, morti: [], visto: [], vita: null, dove: null });
export const legge = () => { try { const d = JSON.parse(localStorage.getItem(CHIAVE)); return d && d.v === 1 && d.piano > 0 ? d : null; } catch { return null; } };
export const salva = d => { try { localStorage.setItem(CHIAVE, JSON.stringify({ ...d, v: 1 })); return true; } catch { return false; } };
export const cancella = () => { try { localStorage.removeItem(CHIAVE); } catch { /* niente memoria, niente da cancellare */ } };
// ogni guardiano caduto lascia un segno: più forza e più vita fino al ritorno in paese
export const vitaMax = segni => Math.round(1000 * (1 + .08 * segni)), forza = segni => 100 * (1 + .1 * segni);
