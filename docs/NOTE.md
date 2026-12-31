# Note di progetto

Aggiornate alla versione 0.3.1, 31 dicembre 2026.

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
- **Livelli:** 400 metri per lato, 40 stanze di otto tipi più arrivo, sala del guardiano e due rifugi; dislivelli fino a 4,8 metri fra stanze vicine. Dall'arrivo alla scala ci sono da 360 a 860 metri di strada.
- **Orientarsi:** le crepe luminose corrono solo lungo la strada più breve dall'arrivo al guardiano. Entrando in una stanza la mappa ne mostra tutte le porte. Una freccia sul bordo della mappa piccola indica il guardiano, poi la scala.
- **Guardiani:** un corpo fra sette, un nome composto, due colpi di base e tre mosse pescate da sette. A metà vita si arrabbiano, vanno più in fretta e ne usano una quarta. I pericoli si leggono a terra; gli anelli si saltano o si schivano.
- **Crescita provvisoria:** finché non ci sono oggetti, ogni guardiano abbattuto dà +10% di forza e +8% di vita fino al ritorno in paese.
- **Spadone:** catena da tre colpi più quattro abilità (giro di lama, carica, squarciaterra, sentenza). La cura è il sesto tasto e rende il 38% della vita ogni 19 secondi.
- **Rifugi:** il fuoco cura il 7% al secondo e chi insegue torna indietro. Dormire salva ed esce. Il salvataggio si consuma quando si riprende: per salvare di nuovo serve un altro rifugio.
- **Scala per il paese:** si può risalire in ogni momento dall'arrivo del livello, ma la discesa ricomincia dal primo.
- Dopo il decimo livello la scala è crollata: è il confine di questa versione.
- Proposta: nel paese un forziere personale. Se morendo si perde tutto ciò che si indossa, serve un posto dove tenere un corredo di riserva.

## Struttura
- Le regole avanzano a passi fissi di 1/60 di secondo; il disegno interpola fra due passi. `ostacoli.js`, `moto.js`, `mosse.js`, `livello.js` e `nemici.js` non toccano né grafica né pagina: lo controlla `tools/controlla.py`.
- Un luogo (`mondo.js`) tiene geometrie, luci, fuochi e ostacoli. Chi costruisce usa `Geo` di `build.js`, poi `posa`.
- L'aspetto di un personaggio è un abito di partenza (`abiti.js`) più i pezzi indossati: `ar` busto, `pal` tinte, `hel` testa, `sho` spalle, `ck` mantello, `wp` armi.
- Audio: `suoni.js` parte al primo clic o tasto (i browser non permettono altro). Un foglio solo di effetti, `audio/suoni.mp3`, e tre brani. `VERSIONE` in `suoni.js` cambia solo se cambiano i file in `audio/`.
- `case.js`: ogni casa nasce da misure e un seme; il tetto è di scandole singole. `rileva()` in `mondo.js` ricava dagli ostacoli la pianta per la luce.
- **Un livello** nasce da seme e numero: `livello.js` dà pianta, quote, ostacoli e gruppi; `cripta.js` lo veste. Lo stesso seme dà lo stesso livello, quindi per salvarlo basta il seme più l'elenco di chi è caduto.
- **Mischia** (`nemici.js`): si avanza con `passo` e si leggono gli eventi in `ev`. `creature.js` li trasforma in gesti e suoni, `gioco.js` in interfaccia. In rete gli stessi eventi arriveranno dal server.
- **Mappa di luce** (`luce.js`): fino a 1024 punti per lato, con la quota del pavimento nel canale alfa. Un livello intero sta in una sola mappa a 40 centimetri per punto.
- Chiavi del browser: `elerik:opzioni`, `elerik:discesa`, `elerik:v`. Nessun'altra.

## Che cosa è cambiato rispetto al motore
- `char.js`: un solo corpo umano in tre corporature (`umano`, `snello`, `robusto`); via regni e classi; abiti a pezzi; occhi a scelta (`d.occhi`).
- `rig.js`, `models.js`: gesto `capriola`, che gira attorno al corpo raccolto.
- `day.js`: solo il cielo del paese. `terrain.js`: lastre delle strade più piccole. `build.js`: fuochi meno rossi, stili delle case rinominati.
- `volto.js`: sopracciglia meno aggrottate per gli umani.

## Misure
Browser senza scheda grafica: valgono calcolo e triangoli, non i fotogrammi al secondo.
- Un passo delle regole: 0,004 ms.
- Livello: circa 1,8 milioni di triangoli in tutto, 340 mila e 56 chiamate in una navata con tredici nemici. Costruirlo richiede da tre a quattro secondi nel browser di prova. Regole e pose: 0,5 ms per fotogramma.
- Paese 0.2: fino a 1,2 milioni di triangoli e circa 430 chiamate di disegno.

## Da verificare
- Fotogrammi al secondo su una scheda grafica vera (F9 li mostra).
- Presa del mouse e ritorno da Esc in Firefox e Safari. In Chrome la presa funziona.
- Difficoltà con una persona vera: finora l'ha misurata solo un combattente automatico (`tools/prove/dungeon.mjs`), che al primo piano vince contro il guardiano più di una volta su due.
- Volumi relativi di musica ed effetti: tarati sulle misure, non a orecchio.

## Che cosa manca
- Per chiudere la seconda fase: creazione del personaggio, altri due corredi d'armi (una mano e scudo, due mani diversa), oggetti con colori e livelli, abilità dagli oggetti, sacco a pelo.
- Tasti riassegnabili: la tabella `AZIONI` in `comandi.js` è pronta, manca la finestra.

## Versioni
- **0.3.1** Non ci si perde più: la mappa segna il guardiano e le porte ancora da aprire, e lungo la strada giusta il pavimento è crepato e fa luce. La scritta del livello non ricompare più uscendo dalla pausa.
- **0.3.0** La grata si apre. Dieci livelli di cripte casuali, otto tipi di nemici, guardiani generati, vita, cura, quattro abilità dello spadone, mappa, rifugi con salvataggio, morte.
- **0.2.0** Scatto, suoni, musica, volumi nelle opzioni. Villaggio rifatto: locanda, case a graticcio, casa abbandonata e casa bruciata, orto, cimitero con mausoleo, edera, pozze, nebbia, corvi, un cane, due abitanti in più.
- **0.1.0** Motore copiato e pulito, Malpasso, telecamera, comandi, schivata, catena dello spadone sui fantocci, quattro abitanti.
