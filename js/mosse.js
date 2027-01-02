// REGOLE. Come si esegue una mossa: catena, abilità in attesa, ricariche. Le mosse stanno in armi.js; che cosa fanno quando arrivano, in poteri.js.
import { angDiff } from './util.js';
import { ARMI, CURA, PUGNI } from './armi.js';
import { spende } from './moto.js';
// un corredo: { catena, ab }, con ab[2..5] dalle armi, ab[6] la cura, ab[7..9] da ciò che si indossa. Oggetti e incanti lo cambiano (oggetti.js)
export const corredo = (d = 'spadone', s = null) => { const A = ARMI[d] || PUGNI, B = ARMI[s], ab = [null, null, ...(A.ab || []).slice(0, 4)]; ab.length = 10; if (A.mani !== 2 && B) { ab[4] = B.abs[0]; ab[5] = B.abs[1]; } ab[6] = CURA; for (let i = 0; i < 10; i++) ab[i] ||= null; return { d, s, catena: A.catena, ab, lama: A.lama, posa: A.posa, el: A.el || null, schiena: A.schiena || 1, urto: A.urto || '', mana: A.mana || 0 }; };
export const attacco = (kit = corredo()) => ({ kit, i: 0, t: 0, m: null, k: 0, fatti: 0, dopo: 0, coda: 0, rec: {}, ric: 0, mira: 0, volo: 0 });
export const mossaDi = (a, k) => k > 1 ? a.kit.ab[k] : a.kit.catena.mosse[a.i % a.kit.catena.mosse.length];
export const istanti = m => m.colpi || [m.colpo];
export const attesa = (a, k) => { const m = a.kit.ab[k]; return m ? a.rec[m.id] || 0 : 0; };
// c'è abbastanza stamina, o mana, per la mossa m? Un oggetto unico le fa pagare con la vita
export const sangue = s => !!s.arti?.includes('patto');
export const basta = (s, m) => !m.costo || (sangue(s) ? s.vita > s.vitaMax * .1 : s[m.usa] >= m.costo);
const paga = (s, m) => { if (!m.costo) return; if (sangue(s)) { s.vita = Math.max(1, Math.round(s.vita - s.vitaMax * .0022 * m.costo)); return; } spende(s, m.usa, m.costo); if (s.arti?.includes('marea')) { const k = m.usa === 'mana' ? 'sta' : 'mana'; s[k] = Math.min(s[k + 'Max'], s[k] + m.costo * .5); } };
// quanta saldezza toglie un colpo della mossa m (nemici.js): i colpi pesanti, e soprattutto ciò che fermerebbe un nemico comune
export const scossa = m => (m.danno || 0) * 3.2 + (m.forte || 0) * 3 + (m.stordisce || 0) * 26 + (m.gela || 0) * 22 + (m.paura || 0) * 15 + (m.rallenta || 0) * 5 + (m.spinge || 0) * 2.4 + (m.attira || 0) * 4;
// quanto dura la ricarica di m per chi ha a.ric (0,2 = un quinto più svelta)
export const ricarica = (a, m) => m.rec / (1 + a.ric);

// il paese è in tregua tranne nel cortile dei fantocci: un elenco di rettangoli [x0, x1, z0, z1]. Sotto il paese il cortile non c'è, e si combatte ovunque
export const inTregua = (cortile, x, z) => !!cortile && !cortile.some(q => x > q[0] && x < q[1] && z > q[2] && z < q[3]);
// dove c'è tregua non partono né attacchi né magie: restano il movimento e Fiato, la cura personale. Dice se ha tolto qualcosa
export const tregua = c => { const v = !!c.attacca || c.chiede > 1 && c.chiede !== 6; c.attacca = false; if (v && c.chiede !== 6) c.chiede = 0; return v; };
// avanza la mossa in corso. vuole: tasto dell'attacco tenuto; chiede: abilità richiesta in questo passo (2-9, 0 nessuna)
// restituisce 'inizio' quando parte una mossa, 'colpo' nell'istante di un impatto (a.fatti dice quale), 'manca' se non c'è di che pagarla (a.manca dice che cosa)
export function colpisci(a, s, vuole, dt, chiede = 0) {
  const C = a.kit.catena; let ev = ''; for (const k in a.rec) if ((a.rec[k] -= dt) <= 0) delete a.rec[k];
  const fine = () => { a.m = null; s.freno = 1; s.slancio = null; s.para = 0; };
  if (s.cap || s.stordito > 0 || s.morto) { if (a.m && a.k > 1 && !a.fatti && a.rec[a.m.id] > 2) a.rec[a.m.id] = 2; fine(); a.i = 0; a.dopo = 0; a.coda = 0; return ev; } // la schivata interrompe tutto; un'abilità interrotta prima del colpo torna presto
  if (chiede && a.kit.ab[chiede] && !(attesa(a, chiede) > 0)) { if (basta(s, a.kit.ab[chiede])) a.coda = chiede; else { a.manca = a.kit.ab[chiede].usa; ev = 'manca'; } }
  if (a.m) {
    const m = a.m; if (vuole && !a.coda && a.t > m.t * .35) a.coda = 1;
    a.t += dt; const L = istanti(m), k = a.t / m.t; if (a.fatti < L.length && k >= L[a.fatti]) { a.fatti++; ev = 'colpo'; }
    const v = m.dash || m.vola; s.slancio = v && k >= v[0] && k < v[1] ? { x: Math.sin(a.mira), z: Math.cos(a.mira), v: m.vola ? a.volo : v[2] } : null;
    if (ev !== 'colpo' && (a.t >= m.t || a.coda && a.fatti === L.length && k > (a.coda > 1 ? .72 : .9))) { a.i = a.k > 1 ? 0 : (a.i + 1) % C.mosse.length; fine(); a.dopo = C.attesa; }
  } else if (a.dopo > 0 && (a.dopo -= dt) <= 0) a.i = 0; // troppa attesa: la catena ricomincia
  if (!a.m && ev !== 'colpo' && (vuole || a.coda) && s.terra) {
    const k = a.coda || 1, m = mossaDi(a, k); if (!m || k > 1 && (attesa(a, k) > 0 || !basta(s, m))) { a.coda = 0; return ev; }
    a.k = k; a.m = m; if (k > 1) { a.rec[m.id] = ricarica(a, m); paga(s, m); } a.t = 0; a.fatti = 0; a.coda = 0; s.freno = m.freno ?? C.freno; if (!m.cura || m.danno) s.guardia = 5; if (m.para) { s.para = m.para; s.parati = 0; } if (m.salvo) s.evita = m.salvo;
    // un salto arriva dove si guarda, se è a tiro
    if (m.vola) { const p = s.punto, d = p ? Math.hypot(p.x - s.x, p.z - s.z) : m.vola[2]; a.volo = Math.max(1.5, Math.min(m.vola[2], d)) / ((m.vola[1] - m.vola[0]) * m.t); }
    ev = 'inizio';
  }
  return ev;
}
// chi viene colpito dalla mossa m. bersagli: { x, y, z, r }
export const colpiti = (s, m, bersagli) => { const cx = s.x + Math.sin(s.yaw) * (m.centro || 0), cz = s.z + Math.cos(s.yaw) * (m.centro || 0); return bersagli.filter(b => { const dx = b.x - cx, dz = b.z - cz, d = Math.hypot(dx, dz) - b.r; if (Math.abs((b.y ?? s.y ?? 0) - (s.y ?? 0)) > 2.6) return false; return d < .4 || d < m.r && (m.arco > 6.2 || Math.abs(angDiff(s.yaw, Math.atan2(dx, dz))) < m.arco / 2); }); };
