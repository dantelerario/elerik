// Prove dei livelli e della mischia, senza browser: node tools/prove/dungeon.mjs [quanti livelli]
import { Livello, T, N, LATO } from '../../js/livello.js';
import { Ostacoli } from '../../js/ostacoli.js';
import { Mischia, Campo, TIPI, campione } from '../../js/nemici.js';
import { corpo, muovi, PASSO } from '../../js/moto.js';
import { attacco, colpisci, attesa } from '../../js/mosse.js';
import { ARMI } from '../../js/armi.js';
import * as O from '../../js/oggetti.js';
import { rng } from '../../js/util.js';
let male = 0; const prova = (n, ok, v = '') => { if (!ok) male++; console.log(`${ok ? 'ok ' : 'NO '} ${n}${v !== '' ? `: ${v}` : ''}`); };
const mondo = L => new Ostacoli(L.quota, 1e9, L.cielo).metti(L.ostacoli);
// strada più breve sulla griglia da un metro
function strada(C, da, a) { const n = C.n, D = new Int32Array(n * n).fill(-1), q = p => Math.floor(p[1] + C.h) * n + Math.floor(p[0] + C.h), s = q(a), f = q(da), Q = [s]; D[s] = 0; for (let k = 0; k < Q.length; k++) { const c = Q[k]; if (c === f) break; for (const d of [1, -1, n, -n]) if (C.B[c + d] && D[c + d] < 0) { D[c + d] = D[c] + 1; Q.push(c + d); } } if (D[f] < 0) return null; const o = []; let c = f; while (c !== s) { let b = c, bd = D[c]; for (const d of [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1]) if (D[c + d] >= 0 && D[c + d] < bd && (Math.abs(d) === 1 || Math.abs(d) === n || C.B[c + d - Math.sign(d) * n] && C.B[c + Math.sign(d) * n])) { b = c + d; bd = D[c + d]; } if (b === c) break; c = b; o.push([c % n + .5 - C.h, Math.floor(c / n) + .5 - C.h]); } return o; }
const quanti = +process.argv[2] || 12; let lungo = 0, corto = 1e9, ferme = [], cadute = 0, isole = 0, tempo = 0, stanze = 0, gruppi = [];
for (let s = 1; s <= quanti; s++) {
  const t0 = performance.now(), L = new Livello(s * 104729, 1 + s % 10); tempo += performance.now() - t0; stanze += L.stanze.length; gruppi.push(L.gruppi.length); const O = mondo(L), C = new Campo(L, O), f = L.discesa.c[2], fine = [L.x(f[0]), L.x(f[1])], P = strada(C, [L.nascita.x, L.nascita.z], fine); if (!P) { ferme.push(`seme ${s}: nessuna strada`); continue; } lungo = Math.max(lungo, P.length); corto = Math.min(corto, P.length);
  for (const R of L.stanze) { const v = L.porte && strada(C, [L.nascita.x, L.nascita.z], ((a) => a)(R.porte[0])); if (!v) isole++; }
  // si percorre tutto correndo, con le regole vere
  const p = corpo(L.nascita.x, O.suolo(L.nascita.x, L.nascita.z, 99), L.nascita.z), giu = 0; let k = 0, t = 0, fermo = 0; void giu; while (k < P.length && t < 400) { const [x, z] = P[Math.min(P.length - 1, k)], a = Math.atan2(x - p.x, z - p.z), ox = p.x, oz = p.z; muovi(p, { x: Math.sin(a), z: Math.cos(a), mira: a, corre: true }, O); t += PASSO; if (Math.hypot(x - p.x, z - p.z) < 1.1) k++; fermo = Math.hypot(p.x - ox, p.z - oz) < .01 ? fermo + PASSO : 0; if (fermo > 1) break; if (Math.abs(p.y - L.quota(p.x, p.z)) > 1.6) cadute++; } if (k < P.length) ferme.push(`seme ${s}: bloccato a ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)} (${k}/${P.length}) in ${L.casella(L.i(p.x), L.i(p.z))?.R?.k || 'passaggio'}`);
}
prova(`${quanti} livelli percorribili dall'arrivo alla discesa`, !ferme.length, ferme.join(' | ') || `strada fra ${corto} e ${lungo} m`); prova('nessuna caduta sotto o sopra il pavimento', cadute === 0, cadute); prova('ogni stanza si raggiunge', isole === 0, isole); console.log(`   ${(tempo / quanti).toFixed(0)} ms per livello, ${(stanze / quanti).toFixed(0)} stanze, da ${Math.min(...gruppi)} a ${Math.max(...gruppi)} nemici`);
{ const a = JSON.stringify(new Livello(77, 3).ostacoli), b = JSON.stringify(new Livello(77, 3).ostacoli); prova('stesso seme, stesso livello', a === b); }
// un combattente automatico con ogni arma: tiene la distanza giusta, usa le abilità quando sono pronte, schiva i colpi annunciati con una certa prontezza
// ini: corredo di partenza (INIZI); veste: quanta parte del corredo è trovata al livello del piano; fermo: bersagli immobili, per misurare il danno
export function duello(ini, piano, tipi, { abile = .5, veste = 0, seme = 1, lv = 1, tmax = 300, fermo = 0 } = {}) {
  const L = new Livello(4242 + seme, piano), W = new Ostacoli(L.quota, 1e9, L.cielo).metti(L.ostacoli), M = new Mischia(L, W, piano), R = L.stanze[1], r = rng(seme * 31 + piano);
  const E = O.primo(ini, veste ? 2 : 1, seme); if (veste) { const q = () => Math.max(1, O.colore(r, piano, 0, 1)); for (const p of ['dx', 'sx']) if (E[p]) E[p] = O.crea(r, { t: 'arma', f: E[p].f, q: q(), l: piano }); for (const p in O.POSTI) { const f = O.POSTI[p].f; if (f && r() < veste) E[p] = O.crea(r, { t: ['collana', 'anello', 'ciondolo'].includes(f) ? 'gioia' : 'veste', f, q: q(), l: piano }); } }
  const S = O.conta(E, 0, lv), K = O.kitDi(E, 0), s = M.entra(Object.assign(corpo(R.x, W.suolo(R.x, R.z, 99), R.z), S, { vita: S.vitaMax, el: K.el, schiena: K.schiena })); const at = attacco(K); at.ric = S.ricarica;
  const RR = Math.random; const rr = () => RR(); rr.r = (a, b) => a + (b - a) * RR(); rr.i = (a, b) => Math.floor(rr.r(a, b + 1)); rr.pick = L => L[rr.i(0, L.length - 1)]; M.r = rr;
  if (tipi === 'capo') { M.nem = M.nem.filter(u => u.D.capo); s.x = R.x + Math.sin(M.capo.yaw) * 13; s.z = R.z + Math.cos(M.capo.yaw) * 13; } else { M.nem = []; tipi.forEach((t, i) => { const a = i / tipi.length * 6.28, c = t.startsWith('+'); t = t.replace('+', ''); M.nuovo(t, c ? campione(t, rr.pick(['rapido', 'gelido', 'ardente', 'vorace', 'corazza'])) : TIPI[t], R.x + Math.sin(a) * 8, R.z + Math.cos(a) * 8, a + 3.14, 1, 'p' + i); }); }
  if (fermo) M.nem.forEach((u, i) => { u.x = R.x + (i - (M.nem.length - 1) / 2) * 1.1; u.z = R.z + 2.4; }); if (fermo) for (const u of M.nem) { u.D = { ...u.D, fantoccio: 1, capo: 0 }; u.vita = u.max = 1e9; }
  const A = ARMI[E.dx.f], lontano = A.tira; let t = 0, presi = 0, danno = 0, lato = 1; 
  while (t < tmax && !s.morto && M.nem.some(u => !u.morto)) {
    t += PASSO; const V = M.nem.filter(u => !u.morto).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z)), u = V[0]; const a = Math.atan2(u.x - s.x, u.z - s.z), d = Math.hypot(u.x - s.x, u.z - s.z), c = { x: 0, z: 0, mira: a }; const port = lontano ? 9 : (K.catena.mosse[0].r || 2.5) - .5;
    s.punto = { x: u.x, y: u.y + 1, z: u.z }; s.preso = u;
    if (!fermo) { if (d > port + u.r) { c.x = Math.sin(a); c.z = Math.cos(a); } else if (lontano && d < 5.5) { c.x = -Math.sin(a) + Math.cos(a) * lato * .8; c.z = -Math.cos(a) - Math.sin(a) * lato * .8; if (RR() < .01) lato *= -1; } }
    const minaccia = V.some(v => v.m && !v._v && v.m.colpo * v.m.t - v.t < .3 && v.m.colpo * v.m.t - v.t > 0 && Math.hypot(v.x - s.x, v.z - s.z) < 5 && (v._v = 1, RR() < abile)) || M.aree.some(q => !q.muta && q.t < .35 && !q._v && Math.hypot(q.x - s.x, q.z - s.z) < q.r && (q._v = 1, RR() < abile)); for (const v of V) if (!v.m) v._v = 0; if (minaccia && !fermo) { c.schiva = 1; c.x = Math.sin(a + 1.5); c.z = Math.cos(a + 1.5); }
    let ch = 0; if (s.vita < s.vitaMax * .5 && !attesa(at, 6)) ch = 6; else for (const k of [5, 4, 3, 2, 7, 8, 9]) { const m = K.ab[k]; if (!m || attesa(at, k) || m.para && !V.some(v => v.m) || m.scudo && s.vita > s.vitaMax * .7 || m.cura && s.vita > s.vitaMax * .6 || m.velo) continue; const po = m.tiro?.portata || m.zona?.lungo || m.raggio?.l || m.lampo?.l || (m.dash?.[2] > 0 ? 8 : 0) || (m.vola ? 11 : 0) || (m.dietro ? 11 : 0) || m.r || 4; if (d < po * .85 + u.r && !(m.dash?.[2] < 0 && d > 5) && !(m.salto && !m.dietro && (lontano ? d > 5 : d < 6))) { ch = k; break; } }
    const e = colpisci(at, s, d < port + 1 + u.r + (lontano ? 12 : 0), PASSO, ch); if (e === 'inizio') { at.mira = a; s.yaw = a; M.inizia(s, at.m); s.vx += Math.sin(a) * at.m.passo * 8; s.vz += Math.cos(a) * at.m.passo * 8; } muovi(s, c, W); if (e === 'colpo') { M.esegui(s, at.m, at.fatti); if (at.m.ripete2) M.eco(s, at.m, .5); } M.passo(PASSO); for (const q of M.ev) { if (q.k === 'ferito') presi++; if (q.k === 'colpito' || q.k === 'consuma') danno += q.d; } M.ev.length = 0;
  }
  return { t, vivo: !s.morto, vita: Math.max(0, s.vita / s.vitaMax), presi, dps: danno / t / S.forza };
}
export const media = (f, n) => { let t = 0, v = 0, r = 0, p = 0, d = 0; for (let i = 0; i < n; i++) { const o = f(i + 1); t += o.t; v += o.vivo; r += o.vita; p += o.presi; d += o.dps; } return { vince: Math.round(v / n * 100), t: +(t / n).toFixed(0), vita: Math.round(r / n * 100), presi: +(p / n).toFixed(1), dps: +(d / n).toFixed(2) }; };
if (process.argv[3] !== 'solo') {
  const f = o => `${String(o.vince).padStart(3)}% ${String(o.t).padStart(3)} s ${String(o.vita).padStart(3)}%`, mix = ['scheletro', 'scheletro', 'ghoul', 'arciere', 'ratto', 'ratto'], n = +process.argv[4] || 8; console.log('   vince, durata, vita rimasta. ' + 'arma'.padEnd(12) + '| sei nemici al piano 1 | guardiano 1 | guardiano 5 | guardiano 10');
  O.INIZI.forEach((q, i) => console.log('   ' + q.join('+').padEnd(20), '|', f(media(s => duello(i, 1, mix, { seme: s, abile: .35 }), n)), '|', ...[[1, .3, 2], [5, .75, 7], [10, .9, 13]].map(([p, veste, lv]) => f(media(s => duello(i, p, 'capo', { seme: s, veste, lv, abile: .35 }), n)) + ' |')));
}
// peso: un livello pieno con venti nemici addosso
{ const L = new Livello(99, 5), O = mondo(L), M = new Mischia(L, O, 5), R = L.stanze.find(r => r.k === 'navata' || r.k === 'sala'), s = M.entra(corpo(R.x, R.y, R.z)); s.vita = s.vitaMax = 1e9; for (let i = 0; i < 20; i++) M.nuovo('scheletro', TIPI.scheletro, R.x + Math.sin(i) * 6, R.z + Math.cos(i) * 6, 0, R.n, 'z' + i); const t0 = performance.now(); for (let i = 0; i < 1200; i++) { M.passo(PASSO); M.ev.length = 0; } const ms = (performance.now() - t0) / 1200; prova('un passo della mischia resta sotto il millisecondo', ms < 1, ms.toFixed(3) + ` ms con ${M.vivi.length} svegli`); }
console.log(male ? `${male} PROVE NON RIUSCITE` : 'il dungeon tiene'); process.exit(male ? 1 : 0);
