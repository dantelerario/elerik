// REGOLE. Gli oggetti: come nascono, che cosa danno, come si chiamano, quanto valgono. Un oggetto è un piccolo elenco di numeri: nome, testo e aspetto si ricavano da lì.
// { u: numero unico, t: 'arma' | 'veste' | 'gioia' | 'uso' | 'roba', f: famiglia o pezzo, q: colore 0-5, l: livello, m: materiale, s: seme, el, a: { attributo: valore }, inc: [[posto, incanto]], dono, arte, n: quanti }
import { rng, clamp } from './util.js';
import { ARMI, DONI, ELEM } from './armi.js';
import { corredo } from './mosse.js';
import { DOTI, BASE, RISERVE, migliore, spinta } from './doti.js';
import { Tx } from './lingua.js';
const { round, min, max, floor } = Math;

export const COLORI = [{ n: Tx('Misero'), c: '#9a968c' }, { n: Tx('Comune'), c: '#efeadb' }, { n: Tx('Buono'), c: '#6fd04e' }, { n: Tx('Raro'), c: '#4d9bff' }, { n: Tx('Epico'), c: '#b765ff' }, { n: Tx('Leggendario'), c: '#ff9a2e' }];
const POT = [.86, 1, 1.08, 1.17, 1.28, 1.42], QA = [0, 0, 1, 1.14, 1.32, 1.55], NA = [0, 0, 2, 3, 4, 5], NAG = [0, 1, 2, 3, 4, 5];
export const crescita = l => 1 + .13 * (l - 1); // quanto vale un oggetto di livello l rispetto al primo
// ---------- pezzi ----------
export const PEZZI = {
  testa: { n: Tx('Testa'), p: 1, d: 1 }, spalle: { n: Tx('Spalle'), p: .8, d: .8 }, busto: { n: Tx('Busto'), p: 1.5, d: 1.6 }, guanti: { n: Tx('Mani'), p: .8, d: .8 }, gambe: { n: Tx('Gambe'), p: 1.3, d: 1.3 }, stivali: { n: Tx('Piedi'), p: .8, d: .8 }, mantello: { n: Tx('Mantello'), p: .7, d: .4 },
  collana: { n: Tx('Collana'), p: 1, d: 0 }, anello: { n: Tx('Anello'), p: .8, d: 0 }, ciondolo: { n: Tx('Ciondolo'), p: .9, d: 0 },
};
// posti addosso. Due coppie di mani: si passa dall'una all'altra in mezzo alla mischia
export const POSTI = { dx: { n: Tx('Mano destra') }, sx: { n: Tx('Mano sinistra') }, dx2: { n: Tx('Mano destra, secondo corredo') }, sx2: { n: Tx('Mano sinistra, secondo corredo') }, testa: { f: 'testa' }, spalle: { f: 'spalle' }, busto: { f: 'busto' }, guanti: { f: 'guanti' }, gambe: { f: 'gambe' }, stivali: { f: 'stivali' }, mantello: { f: 'mantello' }, collana: { f: 'collana' }, anello1: { f: 'anello' }, anello2: { f: 'anello' }, ciondolo1: { f: 'ciondolo' }, ciondolo2: { f: 'ciondolo' } };
for (const k in POSTI) POSTI[k].n ||= PEZZI[POSTI[k].f].n;
// ---------- attributi ----------
// b: valore di un pezzo di peso 1; g: cresce con il livello; di: come si chiama un oggetto che ce l'ha per primo
export const ATTR = {
  frz: { n: DOTI.frz.n, b: 2.4, g: 1, di: Tx('del Gigante') }, des: { n: DOTI.des.n, b: 2.4, g: 1, di: Tx('del Gatto') }, int: { n: DOTI.int.n, b: 2.4, g: 1, di: Tx('del Savio') }, vtl: { n: DOTI.vtl.n, b: 2.4, g: 1, di: Tx('della Quercia') },
  sta: { n: Tx('Stamina'), b: 5, di: Tx('del Cervo') }, man: { n: Tx('Mana'), b: 9, di: Tx('della Sorgente') }, rma: { n: Tx('Ripresa del mana'), b: 6, u: '%', di: Tx('della Marea') }, spe: { n: Tx('Danno alla saldezza'), b: 8, u: '%', di: Tx('dell’Ariete'), do: ['guanti', 'spalle', 'anello', 'ciondolo', ...Object.keys(ARMI)] },
  pot: { n: Tx('Potenza'), b: 4.4, g: 1, di: Tx('del Toro') }, vit: { n: Tx('Vita'), b: 40, g: 1, di: Tx('dell’Orso') }, dif: { n: Tx('Difesa'), b: 11, g: 1, di: Tx('del Muro') }, cri: { n: Tx('Colpi critici'), b: 2.1, u: '%', di: Tx('del Falco') }, fer: { n: Tx('Danno dei critici'), b: 6.5, u: '%', di: Tx('del Lupo') },
  ric: { n: Tx('Ricarica'), b: 2.6, u: '%', di: Tx('della Civetta') }, vam: { n: Tx('Vita rubata'), b: .7, u: '%', di: Tx('della Sanguisuga') }, vig: { n: Tx('Ripresa della stamina'), b: 6, u: '%', di: Tx('della Lepre') }, pas: { n: Tx('Passo'), b: 3, u: '%', di: Tx('del Vento'), do: ['stivali', 'mantello', 'gambe'] }, gua: { n: Tx('Cure ricevute'), b: 5, u: '%', di: Tx('della Fonte') }, for: { n: Tx('Fortuna'), b: 6, u: '%', di: Tx('della Gazza') },
  fuo: { n: Tx('Danno da fuoco'), b: 5.5, u: '%', di: Tx('della Vampa'), e: 1 }, gel: { n: Tx('Danno da gelo'), b: 5.5, u: '%', di: Tx('dell’Inverno'), e: 1 }, spi: { n: Tx('Danno da fulmine'), b: 5.5, u: '%', di: Tx('del Temporale'), e: 1 }, omb: { n: Tx('Danno d’ombra'), b: 5.5, u: '%', di: Tx('della Notte'), e: 1 }, nat: { n: Tx('Danno da veleno'), b: 5.5, u: '%', di: Tx('della Vipera'), e: 1 }, luc: { n: Tx('Danno di luce'), b: 5.5, u: '%', di: Tx('dell’Alba'), e: 1 },
};
export const attr = (k, v) => ATTR[k].u ? `+${String(v).replace('.', ',')}%` : `+${v}`;
// ---------- incanti: un'arma rara migliora una delle sue abilità ----------
export const INCANTI = {
  forte: { t: Tx('colpisce il 45% più forte'), v: 1.45, ok: m => m.danno > 0 }, svelto: { t: Tx('si ricarica un terzo più in fretta'), ok: () => true }, largo: { t: Tx('copre un’area più ampia di un terzo'), ok: m => m.zona || m.onda || m.arco > 6 || m.tiro?.raggio }, eco: { t: Tx('si ripete da sola a metà forza'), ok: m => m.danno > 0 && !m.para && !m.canale && !m.torretta && !(m.zona?.dura) },
  scia: { t: Tx('lascia a terra il suo elemento per quattro secondi'), ok: m => (m.arco || m.tiro) && m.danno > 0 && !m.para }, sete: { t: Tx('ti rende in vita un quinto del danno'), ok: m => m.danno > 0 && !m.torretta }, molti: { t: Tx('lancia due colpi in più'), ok: m => m.tiro && !m.tiro.torna && !m.tiro.terra && !m.colpi && m.id !== 'sfera' }, lieve: { t: Tx('costa la metà'), ok: m => m.costo > 0 }, ferma: { t: Tx('stordisce per un secondo'), ok: m => m.danno > 0 && !m.stordisce && !m.gela && !m.zona?.dura && !m.canale },
};
// ---------- opere uniche ----------
export const ARTI = {
  eco: { t: Tx('Un’abilità su quattro si ripete da sola.') }, sete: { t: Tx('Uccidere ti rende il 5% della vita.') }, furiosa: { t: Tx('Ogni uccisione ti dà il 6% di danno per dieci secondi, fino a cinque volte.') }, tuono: { t: Tx('I colpi critici fanno cadere un fulmine.') }, corvo: { t: Tx('Ogni cinque colpi un corvo d’ombra si avventa sul bersaglio.') }, brace: { t: Tx('Chi muore bruciando scoppia.') }, azzera: { t: Tx('Uccidere con un’abilità la rende subito pronta.') },
  patto: { t: Tx('Le abilità si pagano con la vita, non con stamina e mana, e fanno il 25% in più.') }, marea: { t: Tx('Spendere mana ti rende metà in stamina, e spendere stamina metà in mana.') }, orlo: { t: Tx('Sotto un terzo della vita fai il 45% di danno in più.') }, lupo: { t: Tx('Alle spalle fai il 35% di danno in più.') }, breccia: { t: Tx('Quando spezzi un nemico, l’urto travolge chi gli sta attorno.') }, vetro: { t: Tx('Fai il 30% di danno in più, e ne subisci il 30% in più.') }, danza: { t: Tx('Una schivata perfetta accorcia di due secondi tutte le ricariche.') },
  seconda: { t: Tx('Una volta ogni due minuti, invece di cadere resti in piedi con un terzo della vita.'), veste: 1 }, spine: { t: Tx('Chi ti colpisce da vicino subisce metà del danno che fa.'), veste: 1 }, brina: { t: Tx('Quando schivi, lasci un’onda di gelo.'), veste: 1 },
};
const OPERE = { // [nome, famiglia o pezzo, arte, elemento]
  arma: [['Ultima Parola', 'spadone', 'azzera'], ['Dies Irae', 'spadone', 'tuono', 'spi'], ['Mezzogiorno', 'maglio', 'eco', 'luc'], ['Il Coperchio', 'maglio', 'furiosa'], ['Spina del Fondo', 'lancia', 'corvo', 'omb'], ['Quaresima', 'falce', 'sete', 'omb'], ['Vendemmia', 'falce', 'furiosa', 'omb'], ['Filo d’Orizzonte', 'arco', 'azzera'], ['Pioggia Vecchia', 'arco', 'tuono', 'spi'], ['La Porta Sbatte', 'balestra', 'eco', 'fuo'], ['Colui che Bussa', 'balestra', 'furiosa'], ['Cenere del Campanaro', 'bastfuo', 'brace', 'fuo'], ['Ventidue Gradini', 'bastgel', 'eco', 'gel'], ['Voce del Pozzo', 'bastspi', 'tuono', 'spi'], ['Il Priore', 'bastomb', 'corvo', 'omb'], ['Rancore', 'spada', 'furiosa'], ['Bocca di Lupo', 'ascia', 'sete'], ['Vespro', 'mazza', 'tuono', 'luc'], ['Parente Povero', 'pugnale', 'azzera', 'nat'], ['Dito del Santo', 'scettro', 'eco', 'luc'], ['Capello di Strega', 'bacchetta', 'corvo', 'omb'],
    ['Ultimo Scalino', 'spadone', 'orlo'], ['La Vedova del Mastro', 'maglio', 'breccia'], ['Ago', 'lancia', 'vetro'], ['Fame di Marzo', 'falce', 'patto', 'omb'], ['Notte di Vento', 'arco', 'lupo'], ['Congiura', 'balestra', 'vetro'], ['Solstizio', 'bastfuo', 'patto', 'fuo'], ['Acqua Alta', 'bastgel', 'marea', 'gel'], ['Fuoco Santo', 'bastspi', 'marea', 'spi'], ['Ossa Cave', 'bastomb', 'patto', 'omb'], ['Il Creditore', 'spada', 'breccia'], ['Vela Nera', 'ascia', 'orlo'], ['Terzo Rintocco', 'mazza', 'breccia', 'luc'], ['Testa o Croce', 'pugnale', 'lupo', 'nat'], ['Verga del Rabdomante', 'scettro', 'marea', 'gel'], ['Vetro Soffiato', 'bacchetta', 'vetro', 'gel']],
  sinistra: [['Porta di Malpasso', 'scudo', 'spine'], ['Le Pagine Mancanti', 'tomo', 'eco', 'gel'], ['Occhio che non Dorme', 'reliquia', 'corvo', 'luc'], ['Lume del Becchino', 'torcia', 'brace', 'fuo'], ['Muro Maestro', 'scudo', 'breccia'], ['Specchio Cieco', 'tomo', 'marea', 'spi'], ['Dito Mozzo', 'reliquia', 'patto', 'omb'], ['Fiaccola dei Persi', 'torcia', 'orlo', 'fuo']],
  veste: [['Cera sul Viso', 'testa', 'seconda'], ['Costato', 'busto', 'spine'], ['Sudario', 'mantello', 'brina'], ['Undici Nomi', 'anello', 'sete'], ['Dente di Elerik', 'ciondolo', 'furiosa'], ['Fiato di Pietra', 'collana', 'seconda'], ['Scalzo', 'stivali', 'brina'], ['Passo di Volpe', 'stivali', 'danza'], ['Mani del Fornaio', 'guanti', 'breccia'], ['Cilicio', 'busto', 'patto'], ['Corona di Rovi', 'testa', 'orlo'], ['Scapolare', 'spalle', 'danza'], ['Braghe dell’Impiccato', 'gambe', 'lupo'], ['Goccia', 'ciondolo', 'marea'], ['Vetrata', 'mantello', 'vetro'], ['Promessa Sposa', 'anello', 'marea'], ['Nodo Scorsoio', 'collana', 'lupo']],
};
// ---------- nomi ----------
const MAT = { ferro: [Tx('di rame'), Tx('di bronzo'), Tx('di ferro'), Tx('d’acciaio'), Tx('d’acciaio brunito'), Tx('d’argento vivo'), Tx('di ferro meteorico'), Tx('d’oro nero'), Tx('d’osso di drago'), Tx('di stella caduta')], legno: [Tx('di nocciolo'), Tx('di frassino'), Tx('di tasso'), Tx('di quercia'), Tx('di noce nera'), Tx('d’ebano'), Tx('di legno di fossa'), Tx('di radice antica'), Tx('d’osso di drago'), Tx('di legno di stella')], pelle: [Tx('di cuoio grezzo'), Tx('di cuoio bollito'), Tx('di lupo'), Tx('d’orso'), Tx('di foca'), Tx('di serpe'), Tx('di viverna'), Tx('d’ombra'), Tx('di drago'), Tx('di stella')], tela: [Tx('di lana'), Tx('di lino'), Tx('di canapa cerata'), Tx('di feltro'), Tx('di seta grezza'), Tx('di seta di ragno'), Tx('di velluto nero'), Tx('di broccato'), Tx('di tela lunare'), Tx('di tela di stelle')], gemma: [Tx('d’osso'), Tx('di rame'), Tx('di corniola'), Tx('d’ambra'), Tx('di giada'), Tx('di granato'), Tx('d’ossidiana'), Tx('di zaffiro'), Tx('di rubino'), Tx('di zolfo puro')] };
const VESTI = { // per materiale: 0 tela, 1 cuoio, 2 ferro
  testa: [[Tx('Cappuccio'), 'm'], [Tx('Calotta'), 'f'], [Tx('Elmo'), 'm']], spalle: [[Tx('Mantellina'), 'f'], [Tx('Spallacci di pelo'), 'p'], [Tx('Spallacci'), 'p']], busto: [[Tx('Tunica'), 'f'], [Tx('Giubba'), 'f'], [Tx('Corazza'), 'f']], guanti: [[Tx('Fasce'), 'q'], [Tx('Guanti'), 'p'], [Tx('Manopole'), 'q']], gambe: [[Tx('Brache'), 'q'], [Tx('Calzoni'), 'p'], [Tx('Cosciali'), 'p']], stivali: [[Tx('Calzari'), 'p'], [Tx('Stivali'), 'p'], [Tx('Schinieri'), 'p']], mantello: [[Tx('Mantello'), 'm'], [Tx('Mantello'), 'm'], [Tx('Mantello'), 'm']], collana: [[Tx('Collana'), 'f']], anello: [[Tx('Anello'), 'm']], ciondolo: [[Tx('Ciondolo'), 'm']],
};
const accorda = (a, g) => a.replace(/co$/, g === 'p' ? 'chi' : g === 'q' ? 'che' : 'co').replace(/o$/, g === 'f' ? 'a' : g === 'p' ? 'i' : g === 'q' ? 'e' : 'o'), ROTTO = ['arrugginito', 'consumato', 'storto', 'scheggiato', 'spuntato', 'incrinato'], LISO = ['consumato', 'strappato', 'rattoppato', 'ammuffito', 'tarlato', 'macchiato'], ANTICO = ['antico', 'cupo', 'giurato', 'benedetto', 'nero', 'taciuto', 'perduto', 'vegliato'];
const PROPRI = ['Compieta', 'Mattutino', 'Pietà', 'Fame Antica', 'Sangue Freddo', 'Ultima Neve', 'Silenzio', 'Gelosia', 'Buon Consiglio', 'Terza Campana', 'Cattivo Sonno', 'Nona Ora', 'Mala Luna', 'Promessa', 'Debito', 'Vedova', 'Il Convitato', 'Risveglio', 'Lunga Attesa', 'Sale', 'Ruggine', 'Fondo del Bicchiere', 'Prima Pietra', 'Requiem', 'Ossa Vecchie', 'Lume Spento', 'Il Testimone', 'Pozzo Asciutto', 'Croce Storta', 'Pane Nero', 'Occhi Chiusi', 'La Candela', 'Vigilia', 'Erba Amara', 'Notte Bianca', 'Cenere', 'Mezza Voce', 'Ombra Lunga', 'Nido Vuoto', 'Dodicesimo Rintocco'];
const MANCINI = { scudo: 'm', tomo: 'm', reliquia: 'f', torcia: 'f' }, GENERE = { spadone: 'm', maglio: 'm', lancia: 'f', falce: 'f', arco: 'm', balestra: 'f', bastfuo: 'm', bastgel: 'm', bastspi: 'm', bastomb: 'm', spada: 'f', ascia: 'f', mazza: 'f', pugnale: 'm', scettro: 'm', bacchetta: 'f', ...MANCINI };
const DI_LEGNO = { arco: 1, bastfuo: 1, bastgel: 1, bastspi: 1, bastomb: 1, bacchetta: 1, torcia: 1, balestra: 1 };
export const matDi = l => clamp(floor((l - 1) / 10), 0, 9);
export const nomeDi = o => {
  if (o.t === 'uso' || o.t === 'roba') return (USI[o.f] || ROBA[o.f]).n; if (o.arte) { for (const k in OPERE) for (const w of OPERE[k]) if (w[0] === o.nu) return Tx(w[0]); }
  let base, g, mat; if (o.t === 'arma') { base = ARMI[o.f].n; g = GENERE[o.f]; mat = MAT[DI_LEGNO[o.f] ? 'legno' : o.f === 'tomo' ? 'pelle' : o.f === 'reliquia' ? 'gemma' : 'ferro'][matDi(o.l)]; } else { const V = VESTI[o.f];[base, g] = V[min(V.length - 1, o.m || 0)]; mat = MAT[o.t === 'gioia' ? 'gemma' : ['tela', 'pelle', 'ferro'][o.m || 0]][matDi(o.l)]; }
  const primo = Object.keys(o.a || {})[0], di = primo ? ' ' + ATTR[primo].di : '', el = o.el && ARMI[o.f]?.el !== o.el ? ' ' + ELEM[o.el].di : ''; if (o.q === 0) return `${base} ${accorda((o.t === 'arma' ? ROTTO : LISO)[o.s % 6], g)}`; if (o.q === 1) return /^Bastone/.test(base) ? `${base}` : `${base} ${mat}${el}`; if (o.q === 2) return `${base}${el || di}`; if (o.q === 3) return `${base} ${accorda(ANTICO[o.s % 8], g)}${el || di}`; return `${PROPRI[(o.s * 7 + o.f.length) % PROPRI.length]}, ${base[0].toLowerCase() + base.slice(1)}${el || di}`;
};
// sotto il nome: che cos'è
export const tipoDi = o => o.t === 'arma' ? ARMI[o.f].mani === 2 ? Tx('A due mani') : ARMI[o.f].mani ? o.f === 'pugnale' ? Tx('A una mano, anche nella sinistra') : Tx('A una mano') : Tx('Mano sinistra') : o.t === 'uso' ? Tx('Si usa') : o.t === 'roba' ? Tx('Si vende') : PEZZI[o.f].n + (o.t === 'veste' && o.f !== 'mantello' ? ', ' + [Tx('tela'), Tx('cuoio'), Tx('ferro')][o.m] : '');

// ---------- cose che si usano o si vendono ----------
export const USI = {
  pozione: { n: Tx('Pozione di vita'), pila: 20, prezzo: 18, testo: Tx('Rende metà della vita in tre secondi. Un sorso ogni dodici.') }, mana: { n: Tx('Pozione di mana'), pila: 20, prezzo: 20, testo: Tx('Rende metà del mana in tre secondi. Un sorso ogni dodici.') },
  portale: { n: Tx('Pergamena del portale'), pila: 10, prezzo: 120, testo: Tx('Si legge in tre secondi, senza muoversi e senza farsi colpire. Apre un passaggio per Malpasso, che resta lì finché non lo riattraversi: intanto puoi vendere, riposare, uscire dal gioco.') },
  sacco: { n: Tx('Sacco a pelo'), pila: 5, prezzo: 140, testo: Tx('Si stende dove vuoi, se nessuno ti insegue. Dormi: la discesa si salva lì e il gioco si chiude.') },
  furore: { n: Tx('Fiasca di furore'), pila: 10, prezzo: 60, testo: Tx('Per trenta secondi fai il 20% di danno in più.') }, scorza: { n: Tx('Fiasca di scorza'), pila: 10, prezzo: 60, testo: Tx('Assorbe il 40% della tua vita, o dura venti secondi.') },
  borsa: { n: Tx('Borsa di tela'), pila: 1, prezzo: 160, testo: Tx('Otto posti in più nello zaino, per sempre. Ne porti al massimo cinque.') },
};
export const ROBA = { dente: { n: Tx('Dente di ratto'), v: 3 }, falange: { n: Tx('Falange'), v: 3 }, cera: { n: Tx('Moccolo di cera nera'), v: 5 }, chiodo: { n: Tx('Chiodo di bara'), v: 4 }, seta: { n: Tx('Matassa di seta'), v: 7 }, medaglia: { n: Tx('Medaglia di un disceso'), v: 14 }, icona: { n: Tx('Icona senza volto'), v: 22 } };
export const pila = o => o.t === 'uso' ? USI[o.f].pila : o.t === 'roba' ? 20 : 1;
export const uguali = (a, b) => a && b && a.t === b.t && a.f === b.f && pila(a) > 1;

// ---------- come nasce un oggetto ----------
let numero = 0; const unico = () => (Date.now() % 1e9) * 100 + (numero = (numero + 1) % 100);
const pesca = (r, L) => { let t = L.reduce((a, q) => a + q[1], 0) * r(); for (const [k, p] of L) if ((t -= p) <= 0) return k; return L[0][0]; };
const FAMIGLIE = [['spadone', 5], ['maglio', 4.5], ['lancia', 4.5], ['falce', 4], ['arco', 5], ['balestra', 4.5], ['bastfuo', 2.6], ['bastgel', 2.6], ['bastspi', 2.6], ['bastomb', 2.6], ['spada', 4], ['ascia', 4], ['mazza', 4], ['pugnale', 4.5], ['scettro', 4], ['bacchetta', 4], ['scudo', 4], ['tomo', 3], ['reliquia', 3], ['torcia', 3]];
const TIRI_EL = ['fuo', 'gel', 'spi', 'omb', 'nat', 'luc'];
export function crea(r, o) {
  const x = { u: unico(), t: o.t, f: o.f, q: o.q, l: max(1, o.l), s: r.i(0, 9999) }; if (o.t === 'uso' || o.t === 'roba') { x.q = o.q ?? (o.t === 'roba' ? 0 : 1); x.n = o.n || 1; delete x.s; return x; }
  const A = o.t === 'arma' ? ARMI[o.f] : null, mano = A && !A.mani; let peso = A ? A.mani === 2 ? 2 : mano ? .9 : 1.1 : PEZZI[o.f].p;
  if (o.t === 'veste') x.m = o.m ?? r.i(0, 2);
  if (x.q === 5) { const L = OPERE[A ? mano ? 'sinistra' : 'arma' : 'veste'].filter(w => w[1] === o.f); if (L.length) { const w = r.pick(L); x.nu = w[0]; x.arte = w[2]; if (w[3]) x.el = w[3]; } else { x.arte = r.pick(Object.keys(ARTI).filter(k => A ? !ARTI[k].veste : true)); } }
  if (A && !x.el) { if (A.el) x.el = A.el; else if (A.magica) x.el = o.el || r.pick(TIRI_EL); else if (o.el || r() < [0, 0, .3, .55, .85, 1][x.q]) x.el = o.el || r.pick(TIRI_EL); }
  const n = o.t === 'gioia' ? NAG[x.q] : NA[x.q]; if (n) { const K = Object.entries(ATTR).filter(([k, a]) => (!a.do || a.do.includes(o.f)) && (!a.e || A && x.el === k || o.t === 'gioia' || o.f === 'guanti')).map(([k, a]) => [k, a.e ? (x.el === k ? 2 : .35) : DOTI[k] ? k === 'vtl' ? 1.5 : A ? (A.doti.includes(k) ? 3 / A.doti.length : .1) : o.t === 'veste' && o.f !== 'mantello' ? (['int', 'des', 'frz'][x.m] === k ? 2.4 : .35) : 1 : k === 'pot' || k === 'vit' ? 1.5 : k === 'dif' ? A && !mano ? .4 : 1.3 : k === 'man' || k === 'rma' ? A ? (A.mana ? 1.3 : .1) : x.m === 0 || o.t === 'gioia' ? .8 : .15 : k === 'for' || k === 'gua' || k === 'vig' || k === 'sta' || k === 'spe' ? .7 : 1.1]); x.a = {};
    for (let i = 0; i < n && K.length; i++) { const k = pesca(r, K), a = ATTR[k], v = a.b * peso * (o.t === 'gioia' ? 1.15 : 1) * max(.8, QA[x.q]) * r.r(.82, 1.18) * (a.g ? crescita(x.l) : 1); K.splice(K.findIndex(q => q[0] === k), 1); x.a[k] = a.u ? round(v * 10) / 10 : max(1, round(v)); } }
  // incanti: le armi rare migliorano una abilità, le epiche due
  if (A && x.q >= 3) { const kit = mano ? corredo('spada', o.f) : corredo(o.f), posti = (mano ? [4, 5] : A.mani === 2 ? [2, 3, 4, 5] : [2, 3]); x.inc = []; for (let i = 0; i < (x.q > 3 ? 2 : 1) && posti.length; i++) { const p = r.pick(posti); posti.splice(posti.indexOf(p), 1); const m = kit.ab[p], I = Object.keys(INCANTI).filter(k => INCANTI[k].ok(m)); if (I.length) x.inc.push([p, r.pick(I)]); } }
  if (!A) { const D = Object.keys(DONI).filter(k => DONI[k].do.includes(o.f)), gioia = o.t === 'gioia'; if (D.length && (o.dono || r() < (gioia ? [0, .12, .35, .7, 1, 1] : [0, 0, .12, .4, .75, 1])[x.q])) x.dono = o.dono && D.includes(o.dono) ? o.dono : r.pick(D); }
  return x;
}
// quanto spesso esce ogni colore, secondo il livello, la fortuna e chi lo lascia (cura: 0 un nemico, 1 un forziere o un campione, 2 un guardiano)
export function colore(r, piano, fortuna = 0, cura = 0) { const f = (1 + fortuna / 100) * (1 + piano * .012), W = [[48, 36, 14.5, 1.4, .1, .008], [24, 41, 30, 4.4, .36, .03], [0, 20, 56, 20, 3, .45]][cura]; return +pesca(r, W.map((w, i) => [i, i < 2 ? w : w * f ** (1 + i * .25)])); }
export function caso(r, piano, fortuna = 0, cura = 0, q = null) {
  q ??= colore(r, piano, fortuna, cura); const l = max(1, piano + (r() < .3 ? 1 : 0) + (cura === 2 ? 1 : 0)), t = pesca(r, [['arma', 34], ['veste', 42], ['gioia', 24]]);
  if (t === 'arma') return crea(r, { t, f: pesca(r, FAMIGLIE), q, l }); if (t === 'veste') return crea(r, { t, f: pesca(r, [['testa', 1], ['spalle', 1], ['busto', 1.1], ['guanti', 1], ['gambe', 1], ['stivali', 1], ['mantello', .8]]), q, l }); return crea(r, { t, f: pesca(r, [['collana', 1], ['anello', 1.7], ['ciondolo', 1.4]]), q: max(1, q), l });
}
// ciò che lascia chi muore: { oro, L }
export function lascito(r, u, piano, fortuna = 0) {
  const D = u.D, L = [], k = crescita(piano); let oro = 0; if (u.servo) return { oro, L };
  if (D.capo) { oro = round(r.r(70, 110) * k); L.push(crea(r, { t: 'gioia', f: r.pick(['anello', 'ciondolo', 'collana']), q: r() < .06 ? 4 : r() < .4 ? 3 : 2, l: piano + 1 })); for (let i = 0; i < 2; i++) L.push(caso(r, piano, fortuna, 2)); L.push(crea(r, { t: 'uso', f: 'pozione', q: 1, l: 1, n: 2 }), crea(r, { t: 'uso', f: 'mana', q: 1, l: 1, n: 2 })); if (r() < .35) L.push(crea(r, { t: 'uso', f: 'portale', q: 1, l: 1 })); if (r() < .3) L.push(crea(r, { t: 'uso', f: 'sacco', q: 1, l: 1 })); return { oro, L }; }
  if (D.campione) { oro = round(r.r(14, 26) * k); L.push(caso(r, piano, fortuna, 1)); if (r() < .15) L.push(caso(r, piano, fortuna, 1)); if (r() < .45) L.push(crea(r, { t: 'uso', f: r.pick(['pozione', 'pozione', 'mana', 'mana', 'furore', 'scorza', 'portale']), q: 1, l: 1 })); return { oro, L }; }
  if (r() < .3) oro = round(r.r(2, 6) * k); if (r() < (u.tipo === 'ratto' ? .01 : .055)) L.push(caso(r, piano, fortuna, 0)); if (r() < .035) L.push(crea(r, { t: 'uso', f: r() < .55 ? 'pozione' : 'mana', q: 1, l: 1 })); if (r() < .002) L.push(crea(r, { t: 'uso', f: 'portale', q: 1, l: 1 })); if (r() < .08) L.push(crea(r, { t: 'roba', f: u.tipo === 'ratto' ? 'dente' : u.tipo === 'ragno' ? 'seta' : u.tipo === 'adepto' ? 'cera' : r.pick(['falange', 'chiodo', 'medaglia']) })); return { oro, L };
}
export function forziere(r, piano, fortuna = 0, ricco = 0) { const L = ricco || r() < .7 ? [caso(r, piano, fortuna, 1)] : []; if (ricco && r() < .6) L.push(caso(r, piano, fortuna, 1, max(2, colore(r, piano, fortuna, 1)))); if (r() < .45) L.push(crea(r, { t: 'uso', f: r() < .55 ? 'pozione' : 'mana', q: 1, l: 1, n: r.i(1, 2) })); if (r() < .05) L.push(crea(r, { t: 'uso', f: 'portale', q: 1, l: 1 })); if (r() < .1) L.push(crea(r, { t: 'uso', f: 'sacco', q: 1, l: 1 })); if (r() < .06) L.push(crea(r, { t: 'uso', f: 'borsa', q: 2, l: 1 })); if (r() < .2) L.push(crea(r, { t: 'roba', f: 'icona' })); return { oro: round(r.r(12, 30) * crescita(piano) * (ricco ? 2.5 : 1)), L }; }
// quanto vale vendendolo. Comprarlo costa quattro volte tanto
export const valore = o => o.t === 'uso' ? round(USI[o.f].prezzo / 4) * (o.n || 1) : o.t === 'roba' ? ROBA[o.f].v * (o.n || 1) : max(1, round(5 * crescita(o.l) * [1, 2.2, 5, 14, 40, 130][o.q] * (o.t === 'arma' && ARMI[o.f].mani === 2 ? 1.5 : 1)));
export const prezzo = o => o.t === 'uso' ? USI[o.f].prezzo * (o.n || 1) : round(valore(o) * 4);

// ---------- che cosa dà un oggetto ----------
export const danno = o => o.t !== 'arma' ? 0 : round(100 * crescita(o.l) * POT[o.q] * (ARMI[o.f].mani === 2 ? 1 : ARMI[o.f].mani ? .87 : o.f === 'scudo' ? 0 : .15));
export const difesa = o => o.t === 'veste' ? round(14 * PEZZI[o.f].d * [.6, 1, 1.45][o.m] * crescita(o.l) * POT[o.q]) : o.t === 'arma' && o.f === 'scudo' ? round(46 * crescita(o.l) * POT[o.q]) : 0;
// che caratteristica chiede un oggetto, e quanta. Non vieta di usarlo: per ogni punto che manca rende il 3% in meno, fino a meno della metà
export const richiede = o => { if (o.t === 'arma') { const A = ARMI[o.f]; return { L: A.doti, v: round(8.4 + o.l * (A.mani === 2 ? 1.7 : A.mani ? 1.5 : 1.1)) }; } if (o.t !== 'veste' || o.f === 'mantello') return null; return { L: [['int'], ['des'], ['frz']][o.m], v: round(8.4 + o.l * [1, 1.3, 1.6][o.m]) }; };
export const resa = (o, C) => { const q = C && richiede(o); return q ? max(.4, 1 - .03 * max(0, q.v - C[migliore(q.L, C)])) : 1; };
// tela, cuoio, ferro: la tela tiene mana, il cuoio lascia respirare, il ferro pesa
export const indole = o => o.t !== 'veste' || o.f === 'mantello' ? null : o.m === 0 ? { k: 'man', v: round(5 * PEZZI[o.f].d) } : { k: 'vig', v: round((o.m === 1 ? 2 : -2) * PEZZI[o.f].d * 10) / 10 };
// il potere in un numero solo, per confrontare a colpo d'occhio
export const potere = o => { if (!o || o.t === 'uso' || o.t === 'roba') return 0; let v = danno(o) * 1 + difesa(o) * .45; for (const k in o.a || {}) { const a = ATTR[k]; v += o.a[k] / a.b * 4.4 * (a.g ? 1 : crescita(o.l)); } return round(v + (o.dono ? 6 * crescita(o.l) : 0) + (o.inc?.length || 0) * 5 * crescita(o.l) + (o.arte ? 14 * crescita(o.l) : 0)); };
// quanto vale per chi lo porterebbe: S è ciò che dà conta(). Le caratteristiche che la sua arma non usa contano poco, un requisito mancato si sconta
export const vale = (o, S) => { if (!o || o.t === 'uso' || o.t === 'roba') return 0; const q = resa(o, S.C), c = crescita(o.l); let v = danno(o) * q * (o.t === 'arma' ? spinta(S.C[migliore(ARMI[o.f].doti, S.C)]) / spinta(S.C[S.mia]) : 1) + difesa(o) * q * .45; for (const k in o.a || {}) { const a = ATTR[k]; v += o.a[k] / a.b * 4.4 * (a.g ? 1 : c) * (DOTI[k] && k !== S.mia && k !== 'vtl' ? .35 : 1); } return round(v + (o.dono ? 6 * c : 0) + (o.inc?.length || 0) * 5 * c + (o.arte ? 14 * c : 0)); };
// dove può andare: elenco di posti
export const dove = o => o.t === 'arma' ? ARMI[o.f].mani === 2 ? ['dx', 'dx2'] : ARMI[o.f].mani ? o.f === 'pugnale' ? ['dx', 'sx', 'dx2', 'sx2'] : ['dx', 'dx2'] : ['sx', 'sx2'] : o.t === 'veste' || o.t === 'gioia' ? Object.keys(POSTI).filter(k => POSTI[k].f === o.f) : [];
export const dueMani = o => o?.t === 'arma' && ARMI[o.f].mani === 2;

const incanta = (m, L) => { let x = m; for (const k of L) { x = { ...x }; if (k === 'forte') x.danno *= 1.45; else if (k === 'svelto') x.rec *= .68; else if (k === 'largo') { if (x.zona) x.zona = { ...x.zona, r: x.zona.r * 1.33 }; if (x.tiro?.raggio) x.tiro = { ...x.tiro, raggio: x.tiro.raggio * 1.33 }; if (x.arco > 6) x.r *= 1.33; } else if (k === 'eco') x.ripete2 = 1; else if (k === 'scia') x.scia = 1; else if (k === 'sete') x.vampiro = (x.vampiro || 0) + .2; else if (k === 'molti') x.tiro = { ...x.tiro, n: (x.tiro.n || 1) + 2, apre: x.tiro.apre || .24 }; else if (k === 'ferma') x.stordisce = 1; else if (k === 'lieve') x.costo = round(x.costo / 2); x.incanti = [...x.incanti || [], k]; } return x; };
// il corredo di chi porta E con la coppia di mani w (0 o 1). doni: le tre abilità scelte fra quelle degli oggetti
export function kitDi(E, w = 0, doni = [], C = null) {
  const D = E[w ? 'dx2' : 'dx'], S = dueMani(D) ? null : E[w ? 'sx2' : 'sx'], K = corredo(D?.f || null, S?.f || null); K.el = D?.el || ARMI[D?.f]?.el || null; K.elS = S?.el || null;
  for (const o of [D, S]) for (const [p, k] of o?.inc || []) if (K.ab[p]) K.ab[p] = incanta(K.ab[p], [k]);
  if (K.elS) for (const p of [4, 5]) if (K.ab[p] && !K.ab[p].el) K.ab[p] = { ...K.ab[p], el: K.elS };
  if (C && D && S) { const q = spinta(C[migliore(ARMI[S.f].doti, C)]) * resa(S, C) / (spinta(C[migliore(ARMI[D.f].doti, C)]) * resa(D, C)); if (Math.abs(q - 1) > .005) for (const p of [4, 5]) if (K.ab[p]?.danno) K.ab[p] = { ...K.ab[p], danno: K.ab[p].danno * q }; }
  const tutti = doniDi(E); K.doni = tutti; const scelti = doni.filter(k => tutti.includes(k)); for (const k of tutti) if (scelti.length < 3 && !scelti.includes(k)) scelti.push(k); scelti.slice(0, 3).forEach((k, i) => K.ab[7 + i] = DONI[k]); K.scelti = scelti.slice(0, 3); return K;
}
export const doniDi = E => [...new Set(Object.keys(E).filter(k => E[k]?.dono).map(k => E[k].dono))];
// tutto ciò che conta in combattimento. car: i punti messi nelle caratteristiche (doti.js)
export function conta(E, w = 0, lv = 1, car = null) {
  const A = Object.fromEntries(Object.keys(ATTR).map(k => [k, 0])), via = w ? ['dx', 'sx'] : ['dx2', 'sx2'], D = E[w ? 'dx2' : 'dx'], U = []; for (const p in E) { const o = E[p]; if (!o || via.includes(p) || dueMani(D) && p === (w ? 'sx2' : 'sx')) continue; U.push([p, o]); for (const k in o.a || {}) A[k] += o.a[k]; const i = indole(o); if (i) A[i.k] += i.v; }
  const C = {}; for (const k in DOTI) C[k] = (car?.[k] ?? BASE) + A[k];
  let arma = 0, dif = 0; const arti = [], rese = {}; for (const [p, o] of U) { const q = resa(o, C); if (q < 1) rese[p] = q; arma += danno(o) * q; dif += difesa(o) * q; if (o.arte && !arti.includes(o.arte)) arti.push(o.arte); }
  const di = {}; for (const k in ATTR) if (ATTR[k].e) di[k] = A[k] / 100; const mia = D ? migliore(ARMI[D.f].doti, C) : 'frz';
  return { arma: arma || 35, mia, C, rese, forza: round(((arma || 35) + A.pot) * spinta(C[mia])), vitaMax: round(1000 + 22 * (lv - 1) + 16 * (C.vtl - BASE) + A.vit), difesa: round(dif + A.dif + 2 * (C.frz - BASE)), critico: min(.65, .08 + .0015 * (C.des - BASE) + A.cri / 100), ferocia: 1.6 + A.fer / 100, ricarica: min(.6, A.ric / 100), vampiro: min(.1, A.vam / 100),
    staMax: round(RISERVE.sta + (C.vtl - BASE) + A.sta), ripresa: max(.5, 1 + .008 * (C.des - BASE) + A.vig / 100), manaMax: round(RISERVE.mana + 4 * (C.int - BASE) + A.man), ripresaM: 1 + .01 * (C.int - BASE) + A.rma / 100, spezza: 1 + A.spe / 100, passo: 1 + min(.25, A.pas / 100), guarigione: 1 + A.gua / 100, fortuna: A.for, di, arti };
}
// quanta parte del danno ferma la difesa contro un nemico del livello p
export const ferma = (dif, p) => dif / (dif + 420 * (1 + .1 * (p - 1)));
// ---------- esperienza ----------
export const serve = lv => round(3000 * (1 + .165 * (lv - 1))); // ripulire un piano intero vale circa due livelli
export const esperienza = (u, p) => round((u.D.capo ? 460 : u.D.vita / 10 * (u.D.campione ? 1.4 : 1)) * crescita(p) * (u.servo ? .1 : 1));
// ---------- il primo corredo ----------
export const INIZI = [['spadone'], ['maglio'], ['lancia'], ['falce'], ['spada', 'scudo'], ['ascia', 'torcia'], ['mazza', 'scudo'], ['pugnale', 'pugnale'], ['arco'], ['balestra'], ['bastfuo'], ['bastgel'], ['bastspi'], ['bastomb'], ['scettro', 'tomo'], ['bacchetta', 'reliquia']];
export const primo = (i, q = 1, seme = 7) => { const r = rng(seme), [d, s] = INIZI[i] || INIZI[0], E = {}; E.dx = crea(r, { t: 'arma', f: d, q, l: 1, el: ARMI[d].magica ? 'fuo' : null }); if (s) E.sx = crea(r, { t: 'arma', f: s, q, l: 1, el: ARMI[s].magica ? 'fuo' : null }); return E; };
