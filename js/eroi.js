// Chi scende: aspetto, corredo, zaino, monete, esperienza. Tutto sta nella memoria di questo browser, con il prefisso di questo gioco.
import * as O from './oggetti.js';
import { ARMI, ELEM, posaDi } from './armi.js';
import { impugnata, tinte, BAGLIO } from './pezzi3d.js';
import { rng } from './util.js';
import { DOTI, BASE, nuove, totale, spesi } from './doti.js';
import { Tx } from './lingua.js';
const CHIAVE = 'elerik:eroi', VUOTO = { v: 1, L: [], ultimo: null };
export const POSTI_ZAINO = 24, POSTI_BANCO = 60, ESTRO = { corpi: [['umano', Tx('Media')], ['snello', Tx('Snella')], ['robusto', Tx('Robusta')]] };
export const leggi = () => { try { localStorage.removeItem('elerik:discesa'); /* fino alla 0.3 la discesa si salvava da sola */ const d = JSON.parse(localStorage.getItem(CHIAVE)); if (d?.v === 1 && Array.isArray(d.L)) for (const h of d.L) h.car ||= nuove(); /* fino alla 0.7 le caratteristiche non c'erano: i punti dei livelli già fatti sono tutti da mettere */ return d?.v === 1 && Array.isArray(d.L) ? d : { ...VUOTO, L: [] }; } catch { return { ...VUOTO, L: [] }; } };
export const scrivi = d => { try { localStorage.setItem(CHIAVE, JSON.stringify(d)); return true; } catch { return false; } };
export const casoAspetto = (sex = Math.random() < .5 ? 0 : 1) => { const i = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); return { sex, corpo: ESTRO.corpi[i(0, 2)][0], sk: i(0, 7), hc: i(0, 9), hs: i(0, 5), bd: sex ? 0 : i(0, 3), fc: i(0, 4), occhi: [0x6a5a40, 0x4a6a8a, 0x4a7a4a, 0x3a2a1c, 0x7a7a80][i(0, 4)] }; };

export function nuovo(nome, asp, ini) {
  const h = { id: Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), solo: 1, nome, asp, ini, lv: 1, xp: 0, car: nuove(), oro: 40, E: {}, w: 0, Z: Array(POSTI_ZAINO).fill(null), borse: 0, B: Array(POSTI_BANCO).fill(null), bOro: 0, doni: [], disc: null, fondo: 1, morti: 0, elmo: 1 }; vesti(h); aggiungi(h, uso('pozione', 3)); aggiungi(h, uso('mana', 2)); aggiungi(h, uso('sacco', 1)); aggiungi(h, uso('portale', 1)); return h;
}
export const uso = (f, n = 1) => O.crea(rng(1), { t: 'uso', f, n, q: f === 'borsa' ? 2 : 1, l: 1 });
// il corredo con cui si comincia, e quello che il fabbro presta a chi torna senza niente
export function vesti(h) { const r = rng(Date.now() % 1e6), E = h.E = O.primo(h.ini, 1, r.i(1, 9999)); E.busto = O.crea(r, { t: 'veste', f: 'busto', q: 1, l: 1, m: 1 }); E.gambe = O.crea(r, { t: 'veste', f: 'gambe', q: 0, l: 1, m: 0 }); E.stivali = O.crea(r, { t: 'veste', f: 'stivali', q: 0, l: 1, m: 1 }); h.w = 0; h.doni = []; }

// ---------- zaino ----------
export const capienza = h => POSTI_ZAINO + h.borse * 8;
export function aggiungi(h, o, Z = h.Z) { // restituisce falso se non c'è posto
  const p = O.pila(o); if (p > 1) for (const q of Z) if (O.uguali(q, o) && q.n < p) { const n = Math.min(o.n, p - q.n); q.n += n; o.n -= n; if (o.n <= 0) return true; } const i = Z.indexOf(null); if (i < 0) return false; Z[i] = o; return true;
}
export const quanti = (h, f) => h.Z.reduce((a, o) => a + (o?.t === 'uso' && o.f === f ? o.n : 0), 0);
export function consuma(h, f) { let b = -1; h.Z.forEach((o, i) => { if (o?.t === 'uso' && o.f === f && (b < 0 || o.n < h.Z[b].n)) b = i; }); if (b < 0) return false; if (--h.Z[b].n <= 0) h.Z[b] = null; return true; }
export function allarga(h) { if (h.borse >= 5) return false; h.borse++; for (let i = 0; i < 8; i++) h.Z.push(null); return true; }
// mette addosso l'oggetto o preso dal posto i di Z. dove: posto voluto. Ciò che si toglie torna nello zaino; falso se non ci sta
export function indossa(h, Z, i, dove = null) {
  const o = Z[i], P = O.dove(o); if (!P.length) return false; const w = h.w ? '2' : ''; let p = dove && P.includes(dove) ? dove : null;
  if (!p) { const mio = P.filter(k => !/^(dx|sx)/.test(k) || (h.w ? k.endsWith('2') : !k.endsWith('2'))); p = mio.find(k => !h.E[k]) || mio.reduce((a, b) => O.potere(h.E[a]) <= O.potere(h.E[b]) ? a : b); }
  const via = [h.E[p]], coppia = p.endsWith('2') ? '2' : ''; void w; if (/^dx/.test(p) && O.dueMani(o)) { via.push(h.E['sx' + coppia]); } if (/^sx/.test(p) && O.dueMani(h.E['dx' + coppia])) via.push(h.E['dx' + coppia]); const T = via.filter(Boolean); if (T.length > 1 && !h.Z.includes(null)) return false;
  Z[i] = null; if (/^dx/.test(p) && O.dueMani(o)) delete h.E['sx' + coppia]; if (/^sx/.test(p) && O.dueMani(h.E['dx' + coppia])) delete h.E['dx' + coppia]; h.E[p] = o; T.forEach((q, k) => { if (k === 0 && Z[i] === null) Z[i] = q; else aggiungi(h, q); }); return p;
}
export function togli(h, p) { const o = h.E[p]; if (!o || !aggiungi(h, o)) return false; delete h.E[p]; return true; }
// punti delle caratteristiche ancora da mettere; metterne n in una; toglierli tutti per ricominciare
export const liberi = h => Math.max(0, totale(h.lv) - spesi(h.car));
export function metti(h, k, n = 1) { n = Math.min(n, liberi(h)); if (!DOTI[k] || n <= 0) return 0; h.car[k] = (h.car[k] ?? BASE) + n; return n; }
export const azzera = h => { h.car = nuove(); };
// livelli
export function impara(h, xp) { let su = 0; h.xp += xp; while (h.lv < 100 && h.xp >= O.serve(h.lv)) { h.xp -= O.serve(h.lv); h.lv++; su++; } return su; }
// morire: resta laggiù tutto ciò che si aveva addosso e nello zaino
export function perdi(h) { h.morti++; h.oro = 0; h.Z = Array(capienza(h)).fill(null); h.disc = null; vesti(h); aggiungi(h, uso('pozione', 2)); aggiungi(h, uso('mana', 1)); }

// ---------- come lo si vede ----------
const V = (L, o) => L[o.s % L.length], ELMI = [['hood', 'coif', 'cappello', 'circlet', 'hood'], ['calotta', 'hoodcap', 'furhood', 'wolfhood', 'osso'], ['nasale', 'kettle', 'spect', 'barbuta', 'corna', 'maskhelm', 'alato']];
export function aspettoDi(h) {
  const E = h.E, w = h.w ? '2' : '', D = E['dx' + w], S = O.dueMani(D) ? null : E['sx' + w], a = h.asp, B = E.busto, T = o => tinte(o), pal = [0x6a5a48, 0x3c342c, 0x4a3828, 0x77736a, 0x7a6a50, 0xd8c860];
  if (B) { const t = T(B); pal[0] = t[0]; pal[1] = t[1]; pal[2] = t[2]; pal[3] = t[3]; pal[4] = t[4]; } if (E.gambe) pal[1] = T(E.gambe)[E.gambe.m === 1 ? 2 : 0]; if (E.stivali) pal[2] = T(E.stivali)[2]; const mt = [E.spalle, E.testa, D].find(o => o && (o.m === 2 || o.t === 'arma')); if (mt && B?.m !== 2) pal[3] = T(mt)[3]; const el = D && (D.el || ARMI[D.f]?.el) || S?.el; if (el && el !== 'fis') pal[5] = BAGLIO[el] ?? ELEM[el].c; const bello = Object.values(E).reduce((m, o) => o && o.q > (m?.q ?? -1) ? o : m, null); if (bello?.q > 2) pal[4] = T(bello)[4];
  const tr = E.testa && h.elmo ? E.testa.q > 3 && E.testa.m === 2 ? 'crownhelm' : V(ELMI[E.testa.m], E.testa) : 'none';
  return { race: a.corpo, sex: a.sex, cls: 'disceso', seed: 4, sk: a.sk, hc: a.hc, hs: a.hs, bd: a.bd, fc: a.fc, occhi: a.occhi, pal, ar: !B ? 'folk' : B.m === 2 ? B.q > 2 ? 'plate' : B.s % 2 ? 'scale' : 'mail' : B.m ? B.s % 2 ? 'leather' : 'light' : B.s % 3 ? 'coat' : 'robe', hel: tr, sho: E.spalle ? E.spalle.q > 3 && E.spalle.s % 2 ? 'feather' : ['mantle', 'fur', 'plates'][E.spalle.m] : 'none', ck: E.mantello ? E.mantello.q < 2 ? ['short', 'ragged'][E.mantello.s % 2] : E.mantello.q > 3 ? ['furcloak', 'feather', 'cloak'][E.mantello.s % 3] : ['cloak', 'short', 'furcloak'][E.mantello.s % 3] : 'none', wp: D?.f === 'arco' ? ',' + impugnata(D) : `${D ? impugnata(D) : ''},${S ? impugnata(S) : ''}`, st: posaDi(D?.f, S?.f), porta: D ? [D.f, S?.f] : null, foggia: (D || S)?.s % 3 || 0 };
}
