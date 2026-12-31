# Elerik

Dungeon crawler d'azione nel browser. Un paese, una chiesa in rovina, cento livelli sotto terra. In fondo c'è Elerik.

**Gioca:** https://dantelerario.github.io/elerik/

Serve un computer con tastiera, mouse e accelerazione grafica attiva. Dopo un aggiornamento ricarica con Ctrl+F5.

## A che punto è

Si gioca da soli, dall'inizio alla fine del primo bioma. Nella chiesa di Malpasso, in fondo alla scala, si alza la grata con F e si scende: dieci livelli di cripte grandi 400 metri per lato, diversi a ogni discesa. In ogni livello un guardiano generato a caso tiene chiusa la scala successiva. Chi cade riparte dal primo livello; chi dorme in un rifugio salva la discesa e la riprende da lì.

Mancano ancora oggetti e corredi, la creazione del personaggio, il multigiocatore e gli altri 90 livelli.

## Comandi

| Tasto | Azione |
| --- | --- |
| W A S D | Muoviti |
| Mouse | Guarda e mira |
| Clic sinistro, 1 | Attacca: tre colpi in catena, anche tenendo premuto |
| Maiusc | Scatta, finché lo tieni. Gratis fuori dal combattimento, in combattimento consuma vigore |
| V, clic destro | Schiva. Senza una direzione si rotola all'indietro |
| Spazio | Salta |
| 2 3 4 5, oppure Q E R T | Abilità dell'arma: giro di lama, carica, squarciaterra, sentenza |
| 6, C | Cura |
| M, Tab | Mappa grande |
| F | Parla, usa |
| Rotella | Distanza della visuale |
| Esc | Pausa e opzioni |
| F9 | Fotogrammi al secondo |

## Avvio in locale

Non c'è nessuna compilazione. I moduli JavaScript richiedono un server web:

```sh
python3 -m http.server 8000
```

Poi apri http://localhost:8000. Three.js 0.180 arriva da jsDelivr, quindi serve la rete.

## Struttura

- `index.html`: contiene `V`, la versione dei file, e l'elenco dei moduli. `V` cambia a ogni pubblicazione.
- **Regole**, solo numeri, senza grafica né pagina: `js/ostacoli.js` (muri, scale, raggi), `js/moto.js` (corsa, scatto, salto, schivata, vigore), `js/mosse.js` (colpi e abilità), `js/livello.js` (la pianta di un livello da un seme), `js/nemici.js` (chi lo abita, i guardiani, la mischia). Gireranno identiche sul server.
- **Gioco**: `js/gioco.js` (partita e ciclo), `js/giocatore.js`, `js/telecamera.js`, `js/comandi.js`, `js/hud.js`, `js/mondo.js` (un luogo), `js/paese.js` (Malpasso), `js/case.js` (case, tombe e arredi), `js/cripta.js` (l'aspetto delle cripte), `js/creature.js` (l'aspetto dei nemici), `js/segni.js` (pericoli a terra e proiettili), `js/mappa.js`, `js/partita.js` (salvataggio della discesa), `js/icone.js`, `js/nebbia.js`, `js/fauna.js` (corvi e cane), `js/suoni.js` (effetti, ambiente, musica; `js/foglio.js` è la sua tabella), `js/abiti.js` (abiti e corpi).
- **Motore**, copiato da Brumaferro e ripulito: `gfx env luce day terrain flora build fx sdf models rig char volto capelli forme gesti marcia arms arsenale corpi mostri beast cavallo andature drago testa mano algebra util nav worker`. `lingua` e `misura` sono versioni ridotte.
- `tools/prove/regole.mjs` e `tools/prove/dungeon.mjs`: prove in Node delle regole, dei livelli (si percorrono davvero dall'arrivo alla discesa) e del bilanciamento. `tools/controlla.py`: moduli collegati, chiavi e nomi. `tools/banco/`: il gioco in un browser vero, a comando e con le foto. `tools/pubblica.sh`: tutto insieme, poi il push.
- `tools/musica/`: il sintetizzatore, gli spartiti e gli effetti. `foglio.sh` rifà tutto ciò che sta in `audio/`.
- `docs/NOTE.md`: scelte, stato, che cosa resta da verificare.

## Ringraziamenti

Il motore viene da [Brumaferro](https://github.com/dantelerario/brumaferro), dello stesso autore, al commit `8e8d9c4` (versione 6.8.6).

Cammino, trotto e corsa vengono dalla banca di movimenti della Carnegie Mellon University: The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

Testa e mani partono dal corpo di base di [MakeHuman](https://github.com/makehumancommunity/makehuman), di pubblico dominio (CC0 1.0), rimodellato e dipinto per il gioco.

Musica ed effetti sono sintetizzati e scritti apposta per il gioco: nessun campione e nessun tema viene da altri giochi. Una parte degli effetti viene dal foglio di Brumaferro.

Caratteri: IM Fell Double Pica, di Igino Marini, e Fira Sans Condensed, entrambi con licenza SIL Open Font License.
