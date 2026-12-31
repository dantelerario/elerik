// Testi. L'italiano sta nel codice ed è anche la chiave: Tx('Borsa piena'), Tx`Livello ${n}`. Per ora il gioco è solo in italiano;
// quando arriverà un'altra lingua basterà caricare un dizionario con carica(), senza toccare chi scrive i testi.
// Questo modulo gira anche nei worker e sul server, che di testi non hanno bisogno: non deve toccare la pagina.
export const LOCALE = 'it-IT';
let DIZ = null; // testo italiano → altra lingua; i pezzi variabili sono {0}, {1}…
export function carica(o) { DIZ = new Map(Object.entries(o)); }
const unisci = (s, v) => { let r = s[0]; for (let i = 0; i < v.length; i++) r += `${v[i]}` + s[i + 1]; return r; };
export function Tx(a, ...v) {
  if (typeof a === 'string') return DIZ?.get(a) ?? a;
  if (!DIZ) return unisci(a, v);
  const k = a.reduce((s, q, i) => `${s}{${i - 1}}${q}`); return (DIZ.get(k) ?? k).replace(/\{(\d+)\}/g, (_, i) => v[i]);
}
