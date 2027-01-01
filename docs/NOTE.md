# Note di progetto

Aggiornate alla versione 0.7.0, 1 gennaio 2027.

## Scelte di Dante
- **Multigiocatore:** un server Node, fino a 20 persone. Il gioco da soli gira tutto nel browser, e i suoi personaggi si usano solo da soli.
- **Discesa:** si parte dal livello 1. Con un sacco a pelo, o in un rifugio, si esce salvando: al rientro si riparte da lì e il livello è lo stesso. In ogni altro caso si torna al livello 1, si tengono oggetti e progressi, e i livelli si rigenerano.
- **PvP:** ovunque sotto il paese.
- **Morte:** si perde anche ciò che si indossa.
- **Elerik:** è il boss finale, al centesimo livello. Ogni livello ha un boss generato a caso, con la difficoltà giusta per quel livello.
- **Dalla descrizione:** niente classi. Le abilità vengono dalle armi (5 dalla due mani; 3 dalla una mano più 2 dalla mano sinistra), più 3 da altri oggetti. Colori e livelli degli oggetti come negli MMO. Solo umani, uomo o donna, personalizzabili. Azione come in Guild Wars 2. 100 livelli enormi, tutti sotterranei e casuali, un bioma nuovo ogni 10.
- **Fasi approvate:** 1 motore pulito; 2 gioco minimo da soli con 10 livelli; 3 multigiocatore e PvP; 4 gli altri 90 livelli.

## Scelte mie, da cambiare con una parola
- Il paese si chiama Malpasso. Dalla 0.7 è un borgo di pietra ricalcato sui centri storici dell'Abruzzo, Santo Stefano di Sessanio per primo: anello di case-mura con due porte, vicoli coperti, scale esterne, tetti di coppi con i sassi, piazza lastricata con portico e fontana, torre rotonda merlata su uno spiazzo rialzato. La chiesa in rovina sta fuori dalle mura, dietro la porta nord. Il borgo è stato scelto da me; Dante può indicarne un altro.
- **Ora del paese:** il tempo passa (un giorno dura 48 minuti, con sole, velature, nebbia e pioggia), e sotto terra si ferma; risalendo è un'altra ora. Nelle opzioni si può tenere sempre notte (`orario()` in `gioco.js`). Fino alla 0.6 era sempre notte. Scelta mia.
- La luce che sale da sotto è giallo zolfo, diversa dal blu della notte e dall'arancio dei fuochi.
- Telecamera alle spalle, un poco a destra, con il mouse preso dal gioco. A riposo il corpo guarda dove corre; con l'arma in uso guarda dove si mira.
- Corsa 6,6 m/s, in guardia 5,6. Salto di circa un metro. Capriola: 0,74 s, circa 6 m, colpi a vuoto per 0,56 s, 50 di vigore su 100, che torna a 7 al secondo.
- Scatto con Maiusc: 9,6 m/s, gratis fuori dal combattimento; in combattimento consuma 16 di vigore al secondo e non parte sotto 12. La schivata passa a V e al clic destro.
- Paese dopo la pioggia: pozze, fango, nebbia bassa. Le finestre e i fuochi illuminano da lontano grazie alla mappa di luce, usata anche all'aperto.
- Musica: chitarra a dodici corde in sei ottavi lenti, re minore con il mi acuto fermo sotto tutto il giro; flauto, tamburi lontani, voci. Fra un ascolto e l'altro restano undici secondi di solo ambiente.
- **Livelli:** 400 metri per lato, circa 40 stanze di venti forme (chiesa con navate e transetto, chiostro, voragine con il ponte, prigione, biblioteca, laboratorio, mausoleo, grotta e altre), più arrivo, sala del guardiano, due rifugi e da una a tre stanze nascoste. Dall'arrivo alla scala ci sono da 330 a 1070 metri di strada.
- **Zone:** ogni piano mescola tre zone su quattro: sacro, ossa, acqua, frana. Cambiano pietre, pavimenti, arredi, passaggi, nemici e colore del buio.
- **Dislivelli dentro le stanze:** palchi, fosse, cori rialzati, voragini. Dal basso un salto di 1,2 metri si scala saltando; i nemici passano solo dalle scale.
- **Stanze nascoste:** dietro un arco murato da cui filtra luce. F lo sfonda. Dentro c'è un forziere ricco e un campione. Non servono mai per scendere.
- **Orientarsi:** due lumini rossi ardono ai lati delle porte sulla strada più breve dall'arrivo al guardiano, e alle svolte dei passaggi. Entrando in una stanza la mappa ne mostra la forma e tutte le porte. Una freccia sul bordo della mappa piccola indica il guardiano, poi la scala.
- **Guardiani:** un corpo fra sette, un nome composto, due colpi di base e tre mosse pescate da sette. A metà vita si arrabbiano, vanno più in fretta e ne usano una quarta. I pericoli si leggono a terra; gli anelli si saltano o si schivano.
- **Armi:** venti famiglie. Dieci a due mani (spadone, maglio, lancia, falce, arco, balestra e quattro bastoni: brace, brina, tuono, ossa), sei a una mano (spada, ascia, mazza, pugnale, scettro, bacchetta), quattro per la sinistra (scudo, tomo, reliquia, torcia); il pugnale sta anche nella sinistra. Ogni bastone ha le sue quattro abilità.
- **Elementi:** fuoco brucia, gelo rallenta e al quarto colpo congela, fulmine salta, veleno si somma, ombra ruba vita e indebolisce, luce marchia. Scettri, bacchette, tomi e reliquie hanno sempre un elemento; le altre armi lo hanno se sono magiche.
- **Due corredi d'armi:** si passa dall'uno all'altro con Tab. In combattimento serve un respiro di quattro secondi.
- **Colori:** misero grigio, comune bianco, buono verde, raro blu, epico viola, leggendario arancio. Le armi rare migliorano una loro abilità (incanto), le epiche due. Le leggendarie hanno un nome fisso e un potere che nessun altro oggetto ha.
- **Livello degli oggetti:** quello del piano in cui cadono. Nessun livello minimo per indossarli.
- **Livello di chi scende:** da 1 a 100, con l'esperienza. Dà vita (4,5% a livello) e un poco di forza (1,2%). Morendo si tiene.
- **Morte:** si perdono corredo, zaino e monete. Restano livello, esperienza, borse e forziere. Il fabbro presta il corredo di partenza.
- **Uscire dal gioco senza dormire:** gli oggetti restano, la discesa ricomincia dal primo piano.
- **Campioni:** da cinque a sette per piano, più grossi, con un vizio fra cinque (svelto, gelido, ardente, vorace, duro). Stanno a guardia dei forzieri più ricchi.
- **Mercanti:** il fabbro vende armi e vesti e riforgia un oggetto portandolo al livello del piano più profondo raggiunto; la guaritrice vende pozioni e gioie; l'ostessa sacchi a pelo e borse. La merce cambia a ogni ritorno. Si vende a un quarto del prezzo.
- **Fuori dal combattimento** la vita torna del 2% al secondo, dopo cinque secondi di quiete.
- **Parole:** «livello» è di chi scende e degli oggetti, «piano» è del dungeon.
- La cura è il sesto tasto e rende il 38% della vita ogni 19 secondi.
- **Rifugi e sacco a pelo:** nei rifugi il fuoco cura il 7% al secondo e chi insegue torna indietro. Il sacco si stende ovunque, se nessuno insegue. Dormire salva ed esce. Il salvataggio si consuma quando si riprende: per salvare di nuovo serve un altro rifugio o un altro sacco.
- **Scala per il paese:** si può risalire in ogni momento dall'arrivo del livello, ma la discesa ricomincia dal primo.
- Dopo il decimo livello la scala è crollata: è il confine di questa versione.
- **Forziere personale** accanto al fuoco del paese, sessanta posti più le monete: ciò che sta lì non si perde. Era una mia proposta; Dante non si è ancora espresso.

## Struttura
- Le regole avanzano a passi fissi di 1/60 di secondo; il disegno interpola fra due passi. `ostacoli.js`, `moto.js`, `armi.js`, `mosse.js`, `poteri.js`, `oggetti.js`, `livello.js` e `nemici.js` non toccano né grafica né pagina: lo controlla `tools/controlla.py`.
- Un luogo (`mondo.js`) tiene geometrie, luci, fuochi e ostacoli. Chi costruisce usa `Geo` di `build.js`, poi `posa`.
- L'aspetto di un personaggio è un abito di partenza (`abiti.js`) più i pezzi indossati: `ar` busto, `pal` tinte, `hel` testa, `sho` spalle, `ck` mantello, `wp` armi.
- Audio: `suoni.js` parte al primo clic o tasto (i browser non permettono altro). Un foglio solo di effetti, `audio/suoni.mp3`, e tre brani. `VERSIONE` in `suoni.js` cambia solo se cambiano i file in `audio/`.
- `case.js`: ogni casa nasce da misure e un seme; il tetto è di scandole singole. `rileva()` in `mondo.js` ricava dagli ostacoli la pianta per la luce.
- **Armi e abilità.** `armi.js` è la tabella: ogni mossa è un oggetto con i suoi numeri (arco, tiro, zona, raggio, lampo, salto, scudo...). `mosse.js` fa avanzare catena e ricariche. `poteri.js` decide che cosa succede all'impatto: sono metodi della mischia. `effetti.js` traduce gli eventi in luce e suoni. Per aggiungere un'arma basta una voce in `ARMI`, un modello in `arsenale.js` e un'icona in `icone.js`.
- **Oggetti.** `oggetti.js` li genera, li pesa e li nomina: di ogni oggetto si salvano solo pochi numeri. `kitDi()` ricava le nove abilità, `conta()` le statistiche. `pezzi3d.js` ne fa il modello, usato a terra, in mano, in aria e fotografato per l'icona.
- **Personaggi.** `eroi.js`: elenco in `elerik:eroi`, con zaino, forziere, corredo e l'eventuale discesa in pausa. `aspettoDi()` veste il corpo con ciò che si indossa. Il campo `solo` segna quelli che non potranno giocare in rete.
- **Finestre.** `finestre.js`: zaino, abilità, mercanti, forziere, creazione. Aprendole il gioco da soli si ferma.
- **Il borgo:** `borgo.js` ha gli edifici (muri con intonaco caduto, finestre, porte, tetti, scale, passaggi coperti, torre, portico) e ogni pezzo porta con sé i suoi ostacoli; `paese.js` li mette in pianta. Ciò che è minuto e non fa ombra va in `g.fini`, che sulle schede deboli si nasconde da lontano. `orizzonte.js` disegna i monti.
- In paese gira la stessa mischia di sotto, con i fantocci come bersagli.
- **Un livello** nasce da seme e numero. `piante.js` descrive le forme delle stanze (parti, scale, quote), `livello.js` le posa, le collega, le arreda e dà ostacoli e gruppi; alla fine cammina tutto il livello e toglie gli arredi che chiudono una porta o un forziere (`sgombra`). `cripta.js` disegna muri, volte e arcate, `arredi.js` gli arredi. Lo stesso seme dà lo stesso livello, quindi per salvarlo basta il seme più l'elenco di chi è caduto. `GEN` in `livello.js` cambia quando un seme vecchio non darebbe più lo stesso livello: chi dormiva riparte dall'inizio del piano.
- **Aggiungere una forma:** una voce in `FORME` e un caso in `arreda()`. Le costole delle volte scendono agli incroci delle campate: lì serve un muro, una colonna o la spalla di un'arcata. `tools/prove/dungeon.mjs` lo controlla.
- **Mischia** (`nemici.js`): si avanza con `passo` e si leggono gli eventi in `ev`. `creature.js` li trasforma in gesti e suoni, `gioco.js` in interfaccia. In rete gli stessi eventi arriveranno dal server.
- **Mappa di luce** (`luce.js`): fino a 1024 punti per lato, con la quota del pavimento nel canale alfa. Un livello intero sta in una sola mappa a 40 centimetri per punto.
- Chiavi del browser: `elerik:opzioni`, `elerik:eroi`, `elerik:v`. Nessun'altra.

## Che cosa è cambiato rispetto al motore
- `char.js`: un solo corpo umano in tre corporature (`umano`, `snello`, `robusto`); via regni e classi; abiti a pezzi; occhi a scelta (`d.occhi`).
- `rig.js`, `models.js`: gesto `capriola`, che gira attorno al corpo raccolto.
- `day.js`: solo il cielo del paese. `terrain.js`: lastre delle strade più piccole. `build.js`: fuochi meno rossi, stili delle case rinominati.
- `volto.js`: sopracciglia meno aggrottate per gli umani.

## Misure
Browser senza scheda grafica: valgono calcolo e triangoli, non i fotogrammi al secondo.
- Regole, pose ed effetti in combattimento nel dungeon: 0,6 ms per fotogramma.
- Dungeon: circa 400 mila triangoli e 54 chiamate in una stanza. Costruire un piano richiede da tre a quattro secondi nel browser di prova.
- Paese: fino a 1,4 milioni di triangoli e circa 510 chiamate di disegno.
- Bilanciamento, con un combattente automatico poco pronto a schivare: ogni arma batte sei nemici al primo piano; contro i guardiani le vittorie vanno dal 50% al 100% e la durata da 27 a 55 secondi. Tabella intera: `node tools/prove/dungeon.mjs 10 tutto`.

## Da verificare
- Fotogrammi al secondo su una scheda grafica vera (F9 li mostra).
- Presa del mouse e ritorno da Esc in Firefox e Safari. In Chrome la presa funziona.
- Difficoltà con una persona vera: finora l'ha misurata solo il combattente automatico. Da guardare: quanto pesano gli oggetti trovati, se i guardiani durano troppo, se le monete bastano.
- Volumi relativi di musica ed effetti: tarati sulle misure, non a orecchio.

## Che cosa manca
- Terza fase: server Node fino a venti persone e PvP ovunque sotto il paese.
- Quarta fase: gli altri novanta piani, nove biomi, Elerik.
- Tasti riassegnabili: la tabella `AZIONI` in `comandi.js` è pronta, manca la finestra.

## Versioni
- **0.7.0** Malpasso ricostruito come borgo di pietra abruzzese, monti all'orizzonte, ora e tempo che cambiano, schermata iniziale in piazza, scollo delle vesti più sottile, telecamera che non entra nelle scale.
- **0.6.0** Dungeon rifatto: venti forme di stanza con parti di altezza diversa, arcate e volte vere, dislivelli dentro le stanze, quattro zone con pietre e arredi propri, rientranze nei passaggi, stanze nascoste dietro archi murati, circa cinquanta arredi nuovi, lumini rossi al posto delle crepe, mappa con la forma delle stanze. Aria più limpida e buio tinto dalla zona.
- **0.5.1** Movimenti: inerzia a molla su busto, braccia e armi (`MOLLE` in `rig.js`, più lenta per le armi pesanti), frenata dallo scatto, salto con caduta più decisa, un istante di grazia oltre il bordo, passo verso il bersaglio (`accosta`), chi è colpito si ferma e cede dal lato giusto, scie delle armi nemiche, contraccolpi e rollio della telecamera.
- **0.5.0** Grafica rifatta. Trenta materie nuove a 1024 punti, dipinte da `tools/trame` (colore, altezza, rilievo, ruvidità, ombra nelle fughe); parallasse su muri e pavimenti; luce che si vede nell'aria, riflessi sul bagnato, ombre proiettate dal fuoco più vicino; fiamme, scie, fulmini, nastri dietro ai proiettili, macchie a terra (`js/luci.js`), onde d'urto che piegano l'immagine; i morti si consumano in brace.
- **0.4.2** Armi e scudi impugnati bene: ogni arma ha la sua postura a riposo, in guardia e di corsa (`js/porta.js`); la sinistra lascia l'asta passando a un'arma a una mano; gesti d'attesa fatti per chi è armato; creazione del personaggio che sta sempre nello schermo.
- **0.4.1** Scudo che assorbe più discreto, raccolta fino a quattro metri, nomi dei posti per intero.
- **0.4.0** Creazione del personaggio, venti famiglie d'arma con 62 abilità, altre 17 dagli oggetti indossati, sei elementi, oggetti con sei colori e livelli, zaino e borse, due corredi, bottino a terra, forzieri, campioni, esperienza, mercanti, riforgia, forziere personale, pozioni, sacco a pelo, otto suoni nuovi.
- **0.3.1** Non ci si perde più: la mappa segna il guardiano e le porte ancora da aprire, e lungo la strada giusta il pavimento è crepato e fa luce. La scritta del livello non ricompare più uscendo dalla pausa.
- **0.3.0** La grata si apre. Dieci livelli di cripte casuali, otto tipi di nemici, guardiani generati, vita, cura, quattro abilità dello spadone, mappa, rifugi con salvataggio, morte.
- **0.2.0** Scatto, suoni, musica, volumi nelle opzioni. Villaggio rifatto: locanda, case a graticcio, casa abbandonata e casa bruciata, orto, cimitero con mausoleo, edera, pozze, nebbia, corvi, un cane, due abitanti in più.
- **0.1.0** Motore copiato e pulito, Malpasso, telecamera, comandi, schivata, catena dello spadone sui fantocci, quattro abitanti.
