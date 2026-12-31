# Note di progetto

Aggiornate alla versione 0.2.0, 31 dicembre 2026.

## Scelte di Dante
- **Multigiocatore:** un server Node, fino a 20 persone. Il gioco da soli gira tutto nel browser, e i suoi personaggi si usano solo da soli.
- **Discesa:** si parte dal livello 1. Con un sacco a pelo, o in un rifugio, si esce salvando: al rientro si riparte da lì e il livello è lo stesso. In ogni altro caso si torna al livello 1, si tengono oggetti e progressi, e i livelli si rigenerano.
- **PvP:** ovunque sotto il paese.
- **Morte:** si perde anche ciò che si indossa.
- **Elerik:** è il boss finale, al centesimo livello. Ogni livello ha un boss generato a caso, con la difficoltà giusta per quel livello.
- **Dalla descrizione:** niente classi. Le abilità vengono dalle armi (5 dalla due mani; 3 dalla una mano più 2 dalla mano sinistra), più 3 da altri oggetti. Colori e livelli degli oggetti come negli MMO. Solo umani, uomo o donna, personalizzabili. Azione come in Guild Wars 2. 100 livelli enormi, tutti sotterranei e casuali, un bioma nuovo ogni 10.
- **Fasi approvate:** 1 motore pulito; 2 gioco minimo da soli con 10 livelli; 3 multigiocatore e PvP; 4 gli altri 90 livelli.

## Scelte mie, da cambiare con una parola
- Il paese si chiama Malpasso. È sempre notte, attorno alle 20:20 del motore (`day.fix` in `gioco.js`).
- La luce che sale da sotto è giallo zolfo, diversa dal blu della notte e dall'arancio dei fuochi.
- Telecamera alle spalle, un poco a destra, con il mouse preso dal gioco. A riposo il corpo guarda dove corre; con l'arma in uso guarda dove si mira.
- Corsa 6,6 m/s, in guardia 5,6. Salto di circa un metro. Capriola: 0,74 s, circa 6 m, colpi a vuoto per 0,56 s, 50 di vigore su 100, che torna a 7 al secondo.
- Scatto con Maiusc: 9,6 m/s, gratis fuori dal combattimento; in combattimento consuma 16 di vigore al secondo e non parte sotto 12. La schivata passa a V e al clic destro.
- Paese dopo la pioggia: pozze, fango, nebbia bassa. Le finestre e i fuochi illuminano da lontano grazie alla mappa di luce, usata anche all'aperto.
- Musica: chitarra a dodici corde in sei ottavi lenti, re minore con il mi acuto fermo sotto tutto il giro; flauto, tamburi lontani, voci. Fra un ascolto e l'altro restano undici secondi di solo ambiente.
- Proposta per la seconda fase: nel paese un forziere personale. Se morendo si perde tutto ciò che si indossa, serve un posto dove tenere un corredo di riserva.

## Struttura
- Le regole avanzano a passi fissi di 1/60 di secondo; il disegno interpola fra due passi. `ostacoli.js`, `moto.js` e `mosse.js` non toccano né grafica né pagina: lo controlla `tools/controlla.py`.
- Un luogo (`mondo.js`) tiene geometrie, luci, fuochi e ostacoli. Chi costruisce usa `Geo` di `build.js`, poi `posa`.
- L'aspetto di un personaggio è un abito di partenza (`abiti.js`) più i pezzi indossati: `ar` busto, `pal` tinte, `hel` testa, `sho` spalle, `ck` mantello, `wp` armi.
- Audio: `suoni.js` parte al primo clic o tasto (i browser non permettono altro). Un foglio solo di effetti, `audio/suoni.mp3`, e tre brani. `VERSIONE` in `suoni.js` cambia solo se cambiano i file in `audio/`.
- `case.js`: ogni casa nasce da misure e un seme; il tetto è di scandole singole. `rileva()` in `mondo.js` ricava dagli ostacoli la pianta per la luce.
- Chiavi del browser: `elerik:opzioni`, `elerik:v`. Nessun'altra.

## Che cosa è cambiato rispetto al motore
- `char.js`: un solo corpo umano in tre corporature (`umano`, `snello`, `robusto`); via regni e classi; abiti a pezzi; occhi a scelta (`d.occhi`).
- `rig.js`, `models.js`: gesto `capriola`, che gira attorno al corpo raccolto.
- `day.js`: solo il cielo del paese. `terrain.js`: lastre delle strade più piccole. `build.js`: fuochi meno rossi, stili delle case rinominati.
- `volto.js`: sopracciglia meno aggrottate per gli umani.

## Misure
Browser senza scheda grafica: valgono calcolo e triangoli, non i fotogrammi al secondo.
- Un passo delle regole: 0,004 ms.
- Paese 0.2: fino a 1,2 milioni di triangoli e circa 430 chiamate di disegno.

## Da verificare
- Fotogrammi al secondo su una scheda grafica vera (F9 li mostra).
- Presa del mouse e ritorno da Esc in Firefox e Safari. In Chrome la presa funziona.
- La mappa di luce dei sotterranei perde dettaglio nei livelli grandi: nel motore copre tutto il livello con 512 punti per lato. Va rifatta a finestra attorno a chi gioca, nella seconda fase.

## Che cosa manca
- Tasti riassegnabili: la tabella `AZIONI` in `comandi.js` è pronta, manca la finestra.

## Versioni
- **0.2.0** Scatto, suoni, musica, volumi nelle opzioni. Villaggio rifatto: locanda, case a graticcio, casa abbandonata e casa bruciata, orto, cimitero con mausoleo, edera, pozze, nebbia, corvi, un cane, due abitanti in più.
- **0.1.0** Motore copiato e pulito, Malpasso, telecamera, comandi, schivata, catena dello spadone sui fantocci, quattro abitanti.
