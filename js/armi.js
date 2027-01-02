// REGOLE. Le famiglie d'arma e le loro abilità: solo numeri e parole. Niente classi: ciò che si impugna decide che cosa si sa fare.
// Due mani: catena (1) e quattro abilità (2-5). Una mano: catena e due abilità (2-3). Mano sinistra: due abilità (4-5). Altre tre (7-9) vengono da ciò che si indossa.
// Una mossa. gesto: animazione in rig.js; t: durata; colpo o colpi: a che punto arriva l'impatto (0-1); danno: moltiplica la forza; rec: ricarica in secondi; freno: quanto ci si muove intanto
//  da vicino: arco (radianti), r (portata), centro (metri davanti a sé attorno a cui cade), dash: [da, a, metri al secondo], passo: slancio
//  tiro: { k, v, r, n, apre, segue, fora, g, raggio, portata, torna }   zona: { r, lungo, t, dura, ogni, n, sparsi, qui, attira }   raggio: { l, w }   lampo: { l, salti, cala }
//  costo, usa: quanta stamina o quanto mana spende (le calcola costa(), in fondo alle armi)
//  salto: metri in un istante (dietro: 1 alle spalle di chi si mira); scudo: [quota di vita, secondi]; para: secondi; furia: { t, forza, passo, ric }; velo: secondi; torretta: { t, ogni, lungo }
//  su chi è colpito: stordisce, gela, rallenta, paura (secondi), spinge, attira (metri), marchia, sanguina, veleno, brucia (quota del danno), vampiro (quota che torna in vita), finisce (moltiplica sotto un terzo di vita)
import { Tx } from './lingua.js';

export const ELEM = {
  fis: { n: Tx('Fisico'), c: 0xfff0d4 }, fuo: { n: Tx('Fuoco'), c: 0xff8a30, di: Tx('di fuoco'), testo: Tx('I colpi bruciano per 3 secondi.') }, gel: { n: Tx('Gelo'), c: 0x8ae0ff, di: Tx('di gelo'), testo: Tx('I colpi rallentano; al quarto di fila congelano.') },
  spi: { n: Tx('Fulmine'), c: 0xb8a8ff, di: Tx('del fulmine'), testo: Tx('Un colpo su quattro salta su un altro nemico.') }, nat: { n: Tx('Veleno'), c: 0x98f058, di: Tx('di veleno'), testo: Tx('I colpi avvelenano, e il veleno si somma.') },
  omb: { n: Tx('Ombra'), c: 0xb458ff, di: Tx('d’ombra'), testo: Tx('I colpi rubano vita e indeboliscono chi li prende.') }, luc: { n: Tx('Luce'), c: 0xffe48a, di: Tx('di luce'), testo: Tx('I colpi marchiano: chi è marchiato subisce il 12% in più.') },
};
const S = o => ({ passo: 0, danno: o.arco || o.tiro || o.zona || o.raggio || o.lampo || o.torretta || o.para ? 1 : 0, ...o }); // ciò che non tocca nessuno non fa danno

// ---------- a due mani ----------
const spadone = {
  n: Tx('Spadone'), g: 'f', mani: 2, posa: 'two', ruolo: 'tank', lama: 1.28, modello: 'spadone', catena: { freno: .55, attesa: .55, mosse: [
    S({ gesto: 'slash', t: .66, colpo: .455, arco: 2.2, r: 3.1, passo: .5, danno: .97 }), S({ gesto: 'slash2', t: .62, colpo: .45, arco: 2.2, r: 3.1, passo: .5, danno: .97 }), S({ gesto: 'chop', t: .92, colpo: .5, arco: 1.5, r: 3.4, passo: .9, danno: 1.65, forte: 1 })] },
  ab: [
    S({ id: 'giro', n: Tx('Giro di lama'), ic: 'giro', testo: Tx('Due giri completi. Colpisce tutti attorno, e puoi muoverti.'), gesto: 'whirl', t: .95, colpi: [.34, .68], arco: 7, r: 3.3, danno: .95, rec: 8, freno: .85, forte: 1 }),
    S({ id: 'carica', n: Tx('Carica'), ic: 'carica', testo: Tx('Un balzo in avanti di otto metri, con la lama davanti.'), gesto: 'stab', t: .72, colpo: .66, arco: 1.7, r: 3.4, danno: 1.6, rec: 10, dash: [.08, .62, 20], forte: 1 }),
    S({ id: 'squarcia', n: Tx('Squarciaterra'), ic: 'terra', testo: Tx('La lama nel pavimento: colpisce in cerchio davanti a te e stordisce.'), gesto: 'pesante', t: 1.02, colpo: .5, arco: 7, r: 3.7, centro: 3.6, passo: .3, danno: 1.9, rec: 14, stordisce: 1.4, forte: 2 }),
    S({ id: 'sentenza', n: Tx('Sentenza'), ic: 'sentenza', testo: Tx('Un solo colpo, lento. Vale il doppio su chi è sotto un terzo di vita.'), gesto: 'chop', t: 1.4, colpo: .56, arco: 1.3, r: 3.8, passo: 1.1, danno: 3.4, rec: 22, finisce: 2, forte: 2 })],
};
const maglio = {
  n: Tx('Maglio'), g: 'm', mani: 2, posa: 'two', ruolo: 'tank', lama: .75, modello: 'maglio', catena: { freno: .45, attesa: .7, mosse: [
    S({ gesto: 'sweep', t: .95, colpo: .49, arco: 2.4, r: 3, passo: .4, danno: 1.3, forte: 1 }), S({ gesto: 'chop', t: 1.12, colpo: .52, arco: 1.6, r: 3.2, passo: .7, danno: 2, forte: 2, stordisce: .5 })] },
  ab: [
    S({ id: 'onda', n: Tx('Onda sorda'), ic: 'onda', testo: Tx('Il pavimento si solleva in linea retta per quindici metri e butta indietro chi incontra.'), gesto: 'chop', t: .95, colpo: .5, tiro: { k: 'onda', v: 17, r: 1.4, fora: 99, portata: 15, terra: 1 }, danno: 1.8, rec: 9, spinge: 5, forte: 1 }),
    S({ id: 'balzo', n: Tx('Balzo'), ic: 'balzo', testo: Tx('Salti fin dove guardi, al massimo dodici metri, e l’atterraggio travolge tutti attorno.'), gesto: 'leap', t: 1.05, colpo: .66, arco: 7, r: 3.8, danno: 2, rec: 12, vola: [.14, .64, 12], forte: 2, spinge: 3 }),
    S({ id: 'campana', n: Tx('Campana'), ic: 'campana', testo: Tx('Un colpo a terra che allontana tutti e li lascia intontiti.'), gesto: 'slam', t: 1, colpo: .5, arco: 7, r: 4.8, danno: 1.5, rec: 14, spinge: 7, stordisce: .9, forte: 2 }),
    S({ id: 'incudine', n: Tx('Incudine'), ic: 'incudine', testo: Tx('Schiaccia un nemico e lo stordisce per tre secondi.'), gesto: 'pesante', t: 1.25, colpo: .56, arco: 1.4, r: 3.5, passo: .4, danno: 3.1, rec: 24, stordisce: 3, forte: 2 })],
};
const lancia = {
  n: Tx('Lancia'), g: 'f', mani: 2, posa: 'spear', ruolo: 'tank', lama: 1.35, modello: 'lancia', catena: { freno: .7, attesa: .5, mosse: [
    S({ gesto: 'stab', t: .56, colpo: .45, arco: .62, r: 4.3, passo: .3, danno: .82 }), S({ gesto: 'stab', t: .54, colpo: .45, arco: .62, r: 4.3, passo: .3, danno: .82 }), S({ gesto: 'sweep', t: .84, colpo: .49, arco: 2.7, r: 3.9, passo: .2, danno: 1.2, forte: 1 })] },
  ab: [
    S({ id: 'puntate', n: Tx('Quattro punte'), ic: 'puntate', testo: Tx('Quattro affondi rapidi davanti a te, e puoi muoverti.'), gesto: 'stab', ripete: 1, t: 1.15, colpi: [.16, .4, .64, .88], arco: .8, r: 4.5, danno: .62, rec: 8, freno: .75 }),
    S({ id: 'asta', n: Tx('Asta a terra'), ic: 'indietro', testo: Tx('Colpisci davanti e salti indietro di sette metri. In volo nessuno ti prende.'), gesto: 'sweep2', t: .7, colpo: .16, arco: 2.6, r: 4, danno: 1.1, rec: 10, dash: [.18, .7, -14], salvo: .5, spinge: 3 }),
    S({ id: 'scaglia', n: Tx('Lancia scagliata'), ic: 'scaglia', testo: Tx('Attraversa fino a cinque nemici in fila e torna in mano.'), gesto: 'throwx', t: .85, colpo: .46, tiro: { k: 'lancia', v: 36, r: .4, fora: 5, portata: 34 }, danno: 2, rec: 9, sanguina: .4, forte: 1 }),
    S({ id: 'mulinello', n: Tx('Mulinello'), ic: 'giro', testo: Tx('Tre giri larghi: chi è colpito viene spinto fuori portata.'), gesto: 'whirl', t: 1.3, colpi: [.26, .52, .78], arco: 7, r: 4.5, danno: .95, rec: 20, freno: .7, spinge: 2.4, forte: 1 })],
};
const falce = {
  n: Tx('Falce'), g: 'f', mani: 2, posa: 'two', ruolo: 'melee', lama: 1.1, modello: 'falce', el: 'omb', catena: { freno: .55, attesa: .6, mosse: [
    S({ gesto: 'sweep', t: .86, colpo: .49, arco: 3.4, r: 3.5, passo: .4, danno: 1.08, vampiro: .04 }), S({ gesto: 'sweep2', t: .84, colpo: .49, arco: 3.4, r: 3.5, passo: .4, danno: 1.08, vampiro: .04 })] },
  ab: [
    S({ id: 'mietitura', n: Tx('Mietitura'), ic: 'mietitura', testo: Tx('Due giri larghi. Un quinto del danno torna a te come vita.'), gesto: 'whirl', t: 1.05, colpi: [.34, .68], arco: 7, r: 4, danno: .9, rec: 9, freno: .8, vampiro: .2, forte: 1 }),
    S({ id: 'ritorno', n: Tx('Lama che torna'), ic: 'falce', testo: Tx('La falce vola in tondo e torna: colpisce all’andata e al ritorno.'), gesto: 'throwx', t: .8, colpo: .46, tiro: { k: 'falce', v: 20, r: 1, fora: 99, torna: 1, portata: 14 }, danno: 1.25, rec: 10 }),
    S({ id: 'soglia', n: Tx('Oltre la soglia'), ic: 'ombra', testo: Tx('Compari alle spalle di chi stai guardando, entro sedici metri, e colpisci.'), gesto: 'slash2', t: .7, colpo: .45, salto: 16, dietro: 1, arco: 2.4, r: 3.6, danno: 1.8, rec: 13, forte: 1 }),
    S({ id: 'raccolto', n: Tx('Raccolto'), ic: 'raccolto', testo: Tx('Tira a te tutti quelli che hai attorno e li falcia. Ogni colpito ti cura.'), gesto: 'pesante', t: 1.2, colpo: .56, arco: 7, r: 7, danno: 2, rec: 24, attira: 5, vampiro: .3, forte: 2 })],
};
const arco = {
  n: Tx('Arco'), g: 'r', mani: 2, posa: 'bow', ruolo: 'stealth', modello: 'arcol', tira: 1, catena: { freno: .8, attesa: .6, mosse: [
    S({ gesto: 'shoot', t: .74, colpo: .5, tiro: { k: 'freccia', v: 48, r: .2, g: 3, portata: 42 }, danno: 1 }), S({ gesto: 'shoot', t: .74, colpo: .5, tiro: { k: 'freccia', v: 48, r: .2, g: 3, portata: 42 }, danno: 1 }), S({ gesto: 'shoot', t: .92, colpo: .56, tiro: { k: 'freccia', v: 56, r: .24, g: 2, fora: 2, portata: 46 }, danno: 1.55, forte: 1 })] },
  ab: [
    S({ id: 'ventaglio', n: Tx('Ventaglio'), ic: 'ventaglio', testo: Tx('Cinque frecce insieme, aperte davanti a te.'), gesto: 'shoot', t: .8, colpo: .52, tiro: { k: 'freccia', v: 44, r: .24, n: 5, apre: .55, portata: 26 }, danno: .75, rec: 7, freno: .7 }),
    S({ id: 'passofreccia', n: Tx('Un passo più in là'), ic: 'indietro', testo: Tx('Salti indietro di otto metri e la freccia inchioda chi ti insegue. In volo nessuno ti prende.'), gesto: 'shoot', t: .62, colpo: .34, dash: [.02, .75, -17], salvo: .45, tiro: { k: 'freccia', v: 48, r: .3, portata: 30 }, danno: 1.1, gela: 1.6, rec: 10 }),
    S({ id: 'pioggia', n: Tx('Pioggia'), ic: 'pioggia', testo: Tx('Le frecce cadono per tre secondi sul punto che guardi.'), gesto: 'shoot', t: .95, colpo: .55, zona: { k: 'frecce', r: 4.6, lungo: 32, t: .35, dura: 3.2, ogni: .4 }, danno: .5, rec: 16, freno: .5, rallenta: 1 }),
    S({ id: 'lunga', n: Tx('Corda tesa'), ic: 'lunga', testo: Tx('Un tiro lento e pesante che attraversa tutto ciò che trova.'), gesto: 'shoot', t: 1.5, colpo: .66, tiro: { k: 'frecciona', v: 72, r: .4, fora: 99, portata: 60 }, danno: 3.7, rec: 20, freno: .3, forte: 2 })],
};
const balestra = {
  n: Tx('Balestra'), g: 'r', mani: 2, posa: 'bales', ruolo: 'melee', modello: 'balestra', tira: 1, catena: { freno: .75, attesa: .6, mosse: [
    S({ gesto: 'scatta', t: .92, colpo: .12, tiro: { k: 'dardo', v: 66, r: .2, fora: 1, portata: 48 }, danno: 1.24, forte: 1 })] },
  ab: [
    S({ id: 'scoppiante', n: Tx('Quadrello scoppiante'), ic: 'scoppio', testo: Tx('Si pianta e scoppia in un cerchio di tre metri e mezzo.'), gesto: 'scatta', t: .7, colpo: .16, tiro: { k: 'dardo', v: 44, r: .25, raggio: 3.5, portata: 40 }, danno: 2, rec: 9, el: 'fuo', forte: 1 }),
    S({ id: 'rete', n: Tx('Rete'), ic: 'rete', testo: Tx('Si apre a terra e ferma tutti quelli che copre per due secondi e mezzo.'), gesto: 'scatta', t: .65, colpo: .16, tiro: { k: 'rete', v: 26, r: .35, g: 6, raggio: 3.2, portata: 28 }, danno: .5, gela: 2.5, rec: 14 }),
    S({ id: 'raffica', n: Tx('Raffica'), ic: 'raffica', testo: Tx('Otto quadrelli in un secondo e mezzo. Puoi muoverti mentre tiri.'), gesto: 'scatta', ripete: 1, t: 1.5, colpi: [.06, .18, .3, .42, .54, .66, .78, .9], tiro: { k: 'dardo', v: 58, r: .2, sparsi: .05, portata: 40 }, danno: .46, rec: 13, freno: .7 }),
    S({ id: 'bruciapelo', n: Tx('A bruciapelo'), ic: 'bruciapelo', testo: Tx('Da vicino fa malissimo e scaraventa via chi hai davanti.'), gesto: 'scatta', t: .85, colpo: .18, arco: 1.2, r: 6, danno: 3.1, rec: 18, spinge: 9, stordisce: .8, dash: [.2, .4, -9], forte: 2 })],
};

// ---------- bastoni: quattro nature, quattro modi di combattere ----------
const bastone = (n, k, ab) => ({ n, g: 'a', mani: 2, posa: 'staff', ruolo: 'caster', modello: 'verga', el: k, tira: 1, catena: { freno: .75, attesa: .6, mosse: [
  S({ gesto: 'release', t: .72, colpo: .3, tiro: { k, v: 30, r: .28, segue: 1.4, portata: 30 }, danno: .82 }), S({ gesto: 'luce!', t: .7, colpo: .3, tiro: { k, v: 30, r: .28, segue: 1.4, portata: 30 }, danno: .82 }), S({ gesto: 'fuoco!', t: .95, colpo: .34, tiro: { k, v: 27, r: .4, segue: 1.2, raggio: 1.8, portata: 32 }, danno: 1.3, forte: 1 })] }, ab });
const B = {
  fuo: bastone(Tx('Bastone di brace'), 'fuo', [
    S({ id: 'palla', n: Tx('Palla di fuoco'), ic: 'palla', testo: Tx('Scoppia dove arriva e incendia tutto entro tre metri e mezzo.'), gesto: 'fuoco!', t: .85, colpo: .34, tiro: { k: 'fuo', v: 25, r: .45, raggio: 3.5, portata: 36, grande: 1 }, danno: 1.8, rec: 7, forte: 1, brucia: .4 }),
    S({ id: 'passobrace', n: Tx('Passo di brace'), ic: 'fiammapasso', testo: Tx('Compari nove metri più avanti. Dove stavi, il pavimento brucia per quattro secondi.'), gesto: 'svelto!', t: .4, colpo: .2, salto: 9, zona: { k: 'fuo', r: 3.2, qui: 1, t: 0, dura: 4, ogni: .5 }, danno: .34, rec: 12 }),
    S({ id: 'terrarossa', n: Tx('Terra rossa'), ic: 'terrarossa', testo: Tx('Un cerchio di fuoco dove guardi, per cinque secondi.'), gesto: 'evoca!', t: .85, colpo: .34, zona: { k: 'fuo', r: 4.4, lungo: 30, t: .3, dura: 5, ogni: .5 }, danno: .4, rec: 15 }),
    S({ id: 'meteora', n: Tx('Meteora'), ic: 'meteora', testo: Tx('Ci mette più di un secondo ad arrivare. Poi non resta molto.'), gesto: 'folgore!', t: 1.1, colpo: .34, zona: { k: 'meteora', r: 5.6, lungo: 34, t: 1.25 }, danno: 4.3, rec: 26, stordisce: 1, brucia: .5, forte: 2 })]),
  gel: bastone(Tx('Bastone di brina'), 'gel', [
    S({ id: 'schegge', n: Tx('Tre schegge'), ic: 'schegge', testo: Tx('Tre lame di ghiaccio che passano da parte a parte.'), gesto: 'gelo!', t: .8, colpo: .32, tiro: { k: 'gel', v: 36, r: .32, n: 3, apre: .22, fora: 2, portata: 32 }, danno: .95, rec: 6 }),
    S({ id: 'nova', n: Tx('Nova di brina'), ic: 'nova', testo: Tx('Congela per quasi due secondi chi ti sta attorno.'), gesto: 'scoppio!', t: .8, colpo: .3, arco: 7, r: 5.4, onda: 'gel', danno: 1.1, gela: 1.8, rec: 13 }),
    S({ id: 'corazza', n: Tx('Corazza di ghiaccio'), ic: 'corazza', testo: Tx('Assorbe un terzo della tua vita per sette secondi. Quando finisce, si rompe addosso agli altri.'), gesto: 'scudo!', t: .7, colpo: .3, scudo: [.33, 7], rompe: 1.4, danno: 1.4, rec: 18 }),
    S({ id: 'bufera', n: Tx('Bufera'), ic: 'bufera', testo: Tx('Sei secondi di grandine sul punto che guardi. Chi ci sta dentro rallenta.'), gesto: 'folgore!', t: 1.05, colpo: .34, zona: { k: 'gel', r: 5.6, lungo: 32, t: .4, dura: 6, ogni: .5 }, danno: .44, rec: 26, rallenta: 1.2 })]),
  spi: bastone(Tx('Bastone del tuono'), 'spi', [
    S({ id: 'folgore', n: Tx('Folgore'), ic: 'folgore', testo: Tx('Una linea istantanea di ventisei metri: colpisce tutti quelli che attraversa.'), gesto: 'folgore!', t: .75, colpo: .3, raggio: { l: 26, w: .9 }, danno: 2.1, rec: 6, forte: 1 }),
    S({ id: 'scarica', n: Tx('Scarica'), ic: 'scarica', testo: Tx('Diventi un fulmine per dieci metri: colpisci dove arrivi.'), gesto: 'svelto!', t: .45, colpo: .25, salto: 10, arco: 7, r: 3.4, onda: 'spi', danno: 1.3, rec: 11, stordisce: .6 }),
    S({ id: 'catena', n: Tx('Fulmine a catena'), ic: 'catena', testo: Tx('Salta fra sei nemici vicini, perdendo un poco di forza a ogni salto.'), gesto: 'luce!', t: .75, colpo: .3, lampo: { l: 28, salti: 5, cala: .87 }, danno: 1.8, rec: 9 }),
    S({ id: 'occhio', n: Tx('Occhio del temporale'), ic: 'occhio', testo: Tx('Per quattro secondi i fulmini cadono a caso in un cerchio di sette metri dove guardi.'), gesto: 'folgore!', t: 1.05, colpo: .34, zona: { k: 'spi', r: 7, lungo: 32, t: .3, dura: 4.2, ogni: .3, sparsi: 2.4 }, danno: 1.05, rec: 26, forte: 1 })]),
  omb: bastone(Tx('Bastone d’ossa'), 'omb', [
    S({ id: 'teschio', n: Tx('Teschio errante'), ic: 'teschio', testo: Tx('Insegue da solo chi stai guardando, e scoppia.'), gesto: 'ombra!', t: .8, colpo: .3, tiro: { k: 'omb', v: 15, r: .5, segue: 4, raggio: 2.6, portata: 40, grande: 1 }, danno: 1.9, rec: 7 }),
    S({ id: 'sanguisuga', n: Tx('Sanguisuga'), ic: 'sanguisuga', testo: Tx('Un filo che beve vita per due secondi, finché lo tieni puntato. Metà di ciò che prende è tua.'), gesto: 'ombra', t: 2, colpi: [.1, .28, .46, .64, .82], raggio: { l: 18, w: .8, uno: 1 }, danno: .55, rec: 12, vampiro: .5, freno: .5, canale: 1 }),
    S({ id: 'lamento', n: Tx('Lamento'), ic: 'lamento', testo: Tx('Chi ti sta attorno scappa per due secondi e mezzo.'), gesto: 'scoppio!', t: .8, colpo: .3, arco: 7, r: 6.5, onda: 'omb', danno: .8, paura: 2.5, rec: 16 }),
    S({ id: 'fossa', n: Tx('Fossa comune'), ic: 'fossa', testo: Tx('Il terreno si apre per cinque secondi e tira tutti verso il centro.'), gesto: 'evoca!', t: 1, colpo: .34, zona: { k: 'omb', r: 5.6, lungo: 30, t: .3, dura: 5, ogni: .5, attira: 1.6 }, danno: .48, rec: 26, vampiro: .06 })]),
};

// ---------- a una mano: catena e due abilità ----------
const spada = {
  n: Tx('Spada'), g: 'f', mani: 1, ruolo: 'melee', lama: .9, modello: 'spada', catena: { freno: .65, attesa: .5, mosse: [
    S({ gesto: 'slash', t: .52, colpo: .455, arco: 2, r: 2.7, passo: .4, danno: .9 }), S({ gesto: 'slash2', t: .5, colpo: .45, arco: 2, r: 2.7, passo: .4, danno: .9 }), S({ gesto: 'stab', t: .66, colpo: .44, arco: 1, r: 3.2, passo: .8, danno: 1.45, forte: 1 })] },
  ab: [
    S({ id: 'affondo', n: Tx('Affondo'), ic: 'affondo', testo: Tx('Scivoli in avanti di sette metri e trapassi chi trovi.'), gesto: 'stab', t: .6, colpo: .6, arco: 1.4, r: 3.2, dash: [.06, .56, 22], danno: 1.85, rec: 8, forte: 1 }),
    S({ id: 'croce', n: Tx('Doppio taglio'), ic: 'croce', testo: Tx('Due fendenti incrociati che lasciano sanguinare.'), gesto: 'slash', ripete: 'rise', t: .95, colpi: [.24, .72], arco: 2, r: 3, passo: .5, danno: 1.4, rec: 11, sanguina: .5, forte: 1 })],
};
const ascia = {
  n: Tx('Ascia'), g: 'f', mani: 1, ruolo: 'melee', lama: .55, modello: 'ascia', catena: { freno: .6, attesa: .55, mosse: [
    S({ gesto: 'slash', t: .6, colpo: .455, arco: 1.9, r: 2.6, passo: .4, danno: .84 }), S({ gesto: 'slash2', t: .58, colpo: .45, arco: 1.9, r: 2.6, passo: .4, danno: .84 }), S({ gesto: 'chop', t: .82, colpo: .5, arco: 1.3, r: 2.8, passo: .6, danno: 1.42, forte: 1, sanguina: .35 })] },
  ab: [
    S({ id: 'lancioascia', n: Tx('Ascia che torna'), ic: 'lancioascia', testo: Tx('La lanci, colpisce chi incontra e ti torna in mano.'), gesto: 'throwx', t: .75, colpo: .46, tiro: { k: 'ascia', v: 24, r: .6, fora: 99, torna: 1, portata: 13 }, danno: 1.15, rec: 8 }),
    S({ id: 'spaccacarne', n: Tx('Spaccacarne'), ic: 'spaccacarne', testo: Tx('Un colpo dall’alto. Fa il 60% in più su chi è quasi a terra.'), gesto: 'chop', t: .95, colpo: .52, arco: 1.3, r: 3, passo: .8, danno: 2.4, rec: 14, finisce: 1.6, forte: 2 })],
};
const mazza = {
  n: Tx('Mazza'), g: 'm', mani: 1, ruolo: 'tank', lama: .5, modello: 'mazza', catena: { freno: .58, attesa: .6, mosse: [
    S({ gesto: 'slash', t: .66, colpo: .455, arco: 1.9, r: 2.6, passo: .3, danno: 1.1 }), S({ gesto: 'chop', t: .92, colpo: .5, arco: 1.3, r: 2.7, passo: .5, danno: 1.75, forte: 1, stordisce: .35 })] },
  ab: [
    S({ id: 'rintocco', n: Tx('Rintocco'), ic: 'rintocco', testo: Tx('Un colpo alla testa: stordisce per quasi due secondi.'), gesto: 'slash2', t: .7, colpo: .45, arco: 1.7, r: 2.8, passo: .6, danno: 1.3, rec: 10, stordisce: 1.8, forte: 1 }),
    S({ id: 'terremoto', n: Tx('Terremoto'), ic: 'terra', testo: Tx('Colpisci a terra davanti a te: chi è dentro rallenta per tre secondi.'), gesto: 'slam', t: .95, colpo: .5, arco: 7, r: 3.8, centro: 2.4, danno: 1.8, rec: 13, rallenta: 3, forte: 2 })],
};
const pugnale = {
  n: Tx('Pugnale'), g: 'f', mani: 1, sinistra: 1, ruolo: 'stealth', lama: .36, modello: 'pugnale', schiena: 1.3, catena: { freno: .8, attesa: .4, mosse: [
    S({ gesto: 'slash', t: .36, colpo: .455, arco: 1.8, r: 2.3, passo: .3, danno: .47 }), S({ gesto: 'offhand', t: .36, colpo: .45, arco: 1.8, r: 2.3, passo: .3, danno: .47 }), S({ gesto: 'stab', t: .46, colpo: .44, arco: 1, r: 2.6, passo: .6, danno: .76 })] },
  ab: [
    S({ id: 'allespalle', n: Tx('Alle spalle'), ic: 'ombra', testo: Tx('Compari dietro a chi stai guardando, entro dodici metri, e colpisci.'), gesto: 'stab', t: .5, colpo: .44, salto: 12, dietro: 1, arco: 1.6, r: 2.8, danno: 1.3, rec: 9, forte: 1 }),
    S({ id: 'lamaunta', n: Tx('Lama unta'), ic: 'veleno', testo: Tx('Avvelena: in otto secondi fa quasi una volta e mezza il danno del colpo.'), gesto: 'slash2', t: .46, colpo: .45, arco: 1.8, r: 2.5, passo: .4, danno: .8, veleno: 1.4, rec: 11 })],
  abs: [
    S({ id: 'lame', n: Tx('Lame nel buio'), ic: 'ventaglio', testo: Tx('Cinque coltelli aperti davanti a te.'), gesto: 'offhand', t: .5, colpo: .45, tiro: { k: 'lama', v: 34, r: .25, n: 5, apre: .7, portata: 18 }, danno: .42, rec: 8, sanguina: .3 }),
    S({ id: 'fumo', n: Tx('Fumo'), ic: 'fumo', testo: Tx('Sparisci per tre secondi e mezzo: chi ti insegue ti perde. Il primo colpo che dai vale doppio.'), gesto: 'svelto!', t: .45, colpo: .3, velo: 3.5, rec: 20 })],
};
const scettro = {
  n: Tx('Scettro'), g: 'a', mani: 1, ruolo: 'caster', modello: 'scettro', magica: 1, tira: 1, catena: { freno: .8, attesa: .6, mosse: [
    S({ gesto: 'throwx', t: .6, colpo: .42, tiro: { k: '*', v: 28, r: .28, segue: 2.4, portata: 26 }, danno: .7 }), S({ gesto: 'slash2', t: .58, colpo: .42, tiro: { k: '*', v: 28, r: .28, segue: 2.4, portata: 26 }, danno: .7 }), S({ gesto: 'chop', t: .78, colpo: .5, tiro: { k: '*', v: 26, r: .4, segue: 2, raggio: 1.6, portata: 28 }, danno: 1.1, forte: 1 })] },
  ab: [
    S({ id: 'sfera', n: Tx('Sfera lenta'), ic: 'sfera', testo: Tx('Avanza piano e ferisce di continuo ciò che attraversa.'), gesto: 'throwx', t: .75, colpo: .46, tiro: { k: '*', v: 6.5, r: 1.5, fora: 99, portata: 22, ogni: .35, grande: 2 }, danno: .5, rec: 11 }),
    S({ id: 'colonna', n: Tx('Colonna'), ic: 'colonna', testo: Tx('Sale dal pavimento dove guardi, dopo mezzo secondo.'), gesto: 'raise', t: .8, colpo: .36, zona: { k: 'colonna', r: 2.9, lungo: 28, t: .5 }, danno: 2.3, rec: 12, stordisce: .7, forte: 1 })],
};
const bacchetta = {
  n: Tx('Bacchetta'), g: 'a', mani: 1, ruolo: 'caster', modello: 'bacchetta', magica: 1, tira: 1, catena: { freno: .9, attesa: .4, mosse: [
    S({ gesto: 'pizzica', t: .3, colpo: .4, tiro: { k: '*', v: 40, r: .2, segue: .8, portata: 21 }, danno: .36 }), S({ gesto: 'pizzica2', t: .3, colpo: .4, tiro: { k: '*', v: 40, r: .2, segue: .8, portata: 21 }, danno: .36 })] },
  ab: [
    S({ id: 'sciame', n: Tx('Sciame'), ic: 'sciame', testo: Tx('Sette dardi che si cercano un bersaglio da soli.'), gesto: 'pizzica', t: .55, colpo: .4, tiro: { k: '*', v: 20, r: .25, n: 7, apre: 1.7, segue: 5.5, portata: 30 }, danno: .42, rec: 8 }),
    S({ id: 'guizzo', n: Tx('Guizzo'), ic: 'guizzo', testo: Tx('Sparisci e riappari nove metri più avanti. Dove stavi, qualcosa scoppia.'), gesto: 'pizzica2', t: .35, colpo: .2, salto: 9, zona: { k: 'scoppio', r: 3.2, qui: 1, t: .15 }, danno: 1.3, rec: 10 })],
};
// ---------- mano sinistra: due abilità ----------
const scudo = {
  n: Tx('Scudo'), g: 'm', mani: 0, posa: 'shield', modello: 'scudom', difende: 1, abs: [
    S({ id: 'parata', n: Tx('Parata'), ic: 'parata', testo: Tx('Per un secondo e mezzo fermi ogni colpo. Se ne fermi almeno uno, lo scudo risponde attorno a te.'), gesto: 'block', t: 1.6, colpo: .97, para: 1.55, rec: 10, freno: .45, danno: 2.2 }),
    S({ id: 'caricascudo', n: Tx('Carica di scudo'), ic: 'caricascudo', testo: Tx('Otto metri in avanti dietro lo scudo: chi trovi resta stordito.'), gesto: 'bash', t: .7, colpo: .62, arco: 2, r: 2.6, dash: [.08, .6, 20], danno: 1.6, rec: 13, stordisce: 1.5, spinge: 3, forte: 1 })],
};
const tomo = {
  n: Tx('Tomo'), g: 'a', mani: 0, posa: 'shield', modello: 'tomo', magica: 1, abs: [
    S({ id: 'pagina', n: Tx('Pagina di guardia'), ic: 'pagina', testo: Tx('Uno scudo di parole assorbe un quarto della tua vita, e ne recuperi un decimo.'), gesto: 'cura!', t: .65, colpo: .3, scudo: [.25, 8], cura: .1, rec: 17 }),
    S({ id: 'parola', n: Tx('Parola detta'), ic: 'nova', testo: Tx('Un’onda allontana tutti quelli che hai attorno.'), gesto: 'scoppio!', t: .8, colpo: .3, arco: 7, r: 6, onda: '*', danno: 1.7, spinge: 6, rec: 16, forte: 1 })],
};
const reliquia = {
  n: Tx('Reliquia'), g: 'a', mani: 0, posa: 'shield', modello: 'cimelio', magica: 1, abs: [
    S({ id: 'lume', n: Tx('Lume che veglia'), ic: 'lume', testo: Tx('Resta dove lo lasci per nove secondi e colpisce da solo chi si avvicina.'), gesto: 'luce!', t: .6, colpo: .3, torretta: { t: 9, ogni: .7, lungo: 17, v: 26 }, danno: .5, rec: 18 }),
    S({ id: 'giudizio', n: Tx('Giudizio'), ic: 'colonna', testo: Tx('Dopo quasi un secondo la luce cade in un cerchio di quattro metri e mezzo.'), gesto: 'folgore!', t: .9, colpo: .34, zona: { k: 'colonna', r: 4.5, lungo: 30, t: .8 }, danno: 2.7, rec: 21, stordisce: 1, forte: 2 })],
};
const torcia = {
  n: Tx('Torcia'), g: 'm', mani: 0, posa: 'shield', modello: 'torcia', el: 'fuo', abs: [
    S({ id: 'soffio', n: Tx('Soffio'), ic: 'soffio', testo: Tx('Una vampata a ventaglio di sette metri che lascia bruciare a lungo.'), gesto: 'offhand', t: .65, colpo: .45, arco: 1.3, r: 7, vampa: 1, danno: 1.2, brucia: .7, rec: 10, el: 'fuo' }),
    S({ id: 'braci', n: Tx('Cerchio di braci'), ic: 'terrarossa', testo: Tx('Ti accende il pavimento attorno per cinque secondi, e ti segue.'), gesto: 'scoppio!', t: .6, colpo: .3, zona: { k: 'fuo', r: 4, qui: 1, segue: 1, t: 0, dura: 5, ogni: .5 }, danno: .34, rec: 18, el: 'fuo' })],
};
export const ARMI = { spadone, maglio, lancia, falce, arco, balestra, bastfuo: B.fuo, bastgel: B.gel, bastspi: B.spi, bastomb: B.omb, spada, ascia, mazza, pugnale, scettro, bacchetta, scudo, tomo, reliquia, torcia };

// la caratteristica che le fa crescere (se sono più d'una vale la più alta), come colpiscono, e che cosa spendono le abilità: le armi che lanciano magie il mana, le altre la stamina
export const URTI = { taglio: Tx('tagli'), punta: Tx('punte'), botta: Tx('botte') };
for (const [L, u, nomi] of [[['frz'], 'taglio', 'spadone ascia'], [['frz'], 'botta', 'maglio mazza scudo'], [['des'], 'punta', 'lancia arco balestra pugnale'], [['frz', 'des'], 'taglio', 'spada'], [['frz', 'int'], 'taglio', 'falce'], [['int'], '', 'bastfuo bastgel bastspi bastomb scettro bacchetta tomo reliquia'], [['frz', 'des', 'int'], 'botta', 'torcia']]) for (const k of nomi.split(' ')) { const A = ARMI[k]; A.doti = L; A.urto = u; A.mana = L[0] === 'int' ? 1 : 0; }
const costa = (m, mana) => { m.usa = mana ? 'mana' : 'sta'; m.costo ??= Math.round(mana ? 8 + m.rec * 1.3 : 9 + m.rec * 1.1); };
for (const k in ARMI) for (const m of [...ARMI[k].ab || [], ...ARMI[k].abs || []]) costa(m, ARMI[k].mana);

// ---------- abilità dagli oggetti indossati (7-9) ----------
// do: su quali pezzi si trova
export const DONI = {
  ombra: S({ n: Tx('Passo nell’ombra'), ic: 'ombra', do: ['stivali'], testo: Tx('Compari undici metri più avanti.'), gesto: 'svelto!', t: .35, colpo: .2, salto: 11, rec: 15 }),
  vento: S({ n: Tx('Vento alle spalle'), ic: 'vento', do: ['stivali'], testo: Tx('Ti muovi il 40% più in fretta per otto secondi.'), gesto: 'svelto!', t: .4, colpo: .25, furia: { t: 8, passo: 1.4 }, rec: 24 }),
  velo: S({ n: Tx('Velo'), ic: 'fumo', do: ['mantello'], testo: Tx('Nessuno ti vede per quattro secondi. Il primo colpo che dai vale doppio.'), gesto: 'svelto!', t: .45, colpo: .3, velo: 4, rec: 30 }),
  corvi: S({ n: Tx('Stormo'), ic: 'corvi', do: ['mantello'], testo: Tx('Sei corvi d’ombra si avventano su chi stai guardando.'), gesto: 'benedici!', t: .55, colpo: .32, tiro: { k: 'omb', v: 17, r: .3, n: 6, apre: 2.4, segue: 5, portata: 34 }, danno: .4, el: 'omb', rec: 18 }),
  pietra: S({ n: Tx('Pelle di pietra'), ic: 'corazza', do: ['busto', 'gambe'], testo: Tx('Assorbe il 35% della tua vita per otto secondi.'), gesto: 'scudo!', t: .6, colpo: .3, scudo: [.35, 8], rec: 28 }),
  sangue: S({ n: Tx('Sangue in testa'), ic: 'furia', do: ['busto', 'spalle'], testo: Tx('Per otto secondi fai il 30% di danno in più.'), gesto: 'grido!', t: .7, colpo: .34, furia: { t: 8, forza: 1.3 }, rec: 32 }),
  presa: S({ n: Tx('Presa'), ic: 'presa', do: ['guanti'], testo: Tx('Afferri tutti quelli attorno al punto che guardi e li trascini insieme.'), gesto: 'ombra!', t: .7, colpo: .3, zona: { k: 'omb', r: 6, lungo: 24, t: .15, attira: 5 }, danno: .7, el: 'omb', rec: 18 }),
  pugno: S({ n: Tx('Pugno di ferro'), ic: 'pugno', do: ['guanti'], testo: Tx('Un colpo a mano piena che stordisce per due secondi.'), gesto: 'bash', t: .6, colpo: .43, arco: 1.4, r: 2.6, passo: .8, danno: 2, stordisce: 2, forte: 2, rec: 16 }),
  urlo: S({ n: Tx('Urlo'), ic: 'urlo', do: ['testa'], testo: Tx('Chi è entro otto metri scappa per tre secondi.'), gesto: 'grido!', t: .8, colpo: .34, arco: 7, r: 8, onda: 'fis', danno: .3, paura: 3, rec: 27 }),
  sguardo: S({ n: Tx('Sguardo'), ic: 'occhio', do: ['testa', 'collana'], testo: Tx('Marchia chi è attorno al punto che guardi: per otto secondi subisce il 25% in più.'), gesto: 'point', t: .5, colpo: .3, zona: { k: 'luc', r: 6, lungo: 30, t: .1 }, danno: .5, marchia: 8, el: 'luc', rec: 20 }),
  respiro: S({ n: Tx('Respiro lungo'), ic: 'fiato', do: ['collana', 'gambe'], testo: Tx('Recuperi il 30% della vita.'), gesto: 'cura!', t: .7, colpo: .3, cura: .3, rec: 32 }),
  veglia: S({ n: Tx('Lume che veglia'), ic: 'lume', do: ['collana', 'ciondolo'], testo: Tx('Resta dove lo lasci per nove secondi e colpisce da solo chi si avvicina.'), gesto: 'luce!', t: .55, colpo: .3, torretta: { t: 9, ogni: .7, lungo: 17, v: 26 }, danno: .45, el: 'luc', rec: 24 }),
  cerchio: S({ n: Tx('Cerchio di fuoco'), ic: 'nova', do: ['anello'], testo: Tx('Una vampata tutto attorno, larga cinque metri e mezzo.'), gesto: 'scoppio!', t: .65, colpo: .3, arco: 7, r: 5.5, onda: 'fuo', danno: 1.7, brucia: .5, el: 'fuo', rec: 16 }),
  inverno: S({ n: Tx('Inverno'), ic: 'schegge', do: ['anello'], testo: Tx('Congela per un secondo e mezzo chi hai attorno.'), gesto: 'scoppio!', t: .65, colpo: .3, arco: 7, r: 5.5, onda: 'gel', danno: .8, gela: 1.5, el: 'gel', rec: 21 }),
  scintilla: S({ n: Tx('Scintilla'), ic: 'catena', do: ['anello'], testo: Tx('Un fulmine salta fra cinque nemici.'), gesto: 'point', t: .5, colpo: .3, lampo: { l: 26, salti: 4, cala: .9 }, danno: 1.2, el: 'spi', rec: 14 }),
  bomba: S({ n: Tx('Fiasca di pece'), ic: 'bomba', do: ['ciondolo'], testo: Tx('La lanci dove guardi: scoppia in un cerchio di quattro metri.'), gesto: 'throwx', t: .7, colpo: .46, tiro: { k: 'bomba', v: 20, r: .25, g: 14, raggio: 4, portata: 24 }, danno: 2.2, el: 'fuo', forte: 1, rec: 15 }),
  altare: S({ n: Tx('Altare da viaggio'), ic: 'altare', do: ['ciondolo'], testo: Tx('Per otto secondi, chi sta nel cerchio recupera il 4% della vita al secondo.'), gesto: 'benedici!', t: .65, colpo: .32, zona: { k: 'sacro', r: 4.5, qui: 1, t: 0, dura: 8, ogni: .5, cura: .02 }, danno: 0, el: 'luc', rec: 34 }),
};
const MAGICI = 'ombra velo corvi presa sguardo veglia cerchio inverno scintilla altare pietra respiro'.split(' ');
for (const k in DONI) { DONI[k].id = 'd_' + k; DONI[k].costo = Math.round(6 + DONI[k].rec * .85); costa(DONI[k], MAGICI.includes(k)); }
export const CURA = { id: 'fiato', n: Tx('Fiato'), ic: 'fiato', testo: Tx('Ti fermi un istante e recuperi un terzo della vita. Non costa niente.'), gesto: 'raise', t: 1.05, colpo: .72, cura: .33, rec: 24, freno: .35 };
// a mani nude: capita solo se ci si toglie tutto
export const PUGNI = { n: Tx('Mani nude'), mani: 1, posa: 'free', ruolo: 'melee', lama: .3, catena: { freno: .8, attesa: .4, mosse: [S({ gesto: 'bash', t: .5, colpo: .43, arco: 1.5, r: 2, passo: .4, danno: .4 }), S({ gesto: 'offhand', t: .5, colpo: .45, arco: 1.5, r: 2, passo: .4, danno: .4 })] }, ab: [] };

// come si sta in guardia con ciò che si impugna
export const posaDi = (d, s) => { const A = ARMI[d], B = ARMI[s]; if (!A && !B) return 'free'; if (A?.mani === 2) return A.posa; return !s || s === 'pugnale' ? 'dual' : 'shield'; };
