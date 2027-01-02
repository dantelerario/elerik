# Note di progetto

Aggiornate alla versione 0.9.5, 2 gennaio 2027.

## Scelte di Dante
- **Multigiocatore:** un server Node, fino a 20 persone. Il gioco da soli gira tutto nel browser, e i suoi personaggi si usano solo da soli.
- **Discesa:** si parte dal livello 1. Con un sacco a pelo, o in un rifugio, si esce salvando: al rientro si riparte da lì e il livello è lo stesso. In ogni altro caso si torna al livello 1, si tengono oggetti e progressi, e i livelli si rigenerano.
- **PvP:** ovunque sotto il paese.
- **Morte:** si perde anche ciò che si indossa.
- **Elerik:** è il boss finale, al centesimo livello. Ogni livello ha un boss generato a caso, con la difficoltà giusta per quel livello.
- **Dalla descrizione:** niente classi. Le abilità vengono dalle armi (5 dalla due mani; 3 dalla una mano più 2 dalla mano sinistra), più 3 da altri oggetti. Colori e livelli degli oggetti come negli MMO. Solo umani, uomo o donna, personalizzabili. Azione come in Guild Wars 2. 100 livelli enormi, tutti sotterranei e casuali, un bioma nuovo ogni 10.
- **Aiuti:** la strada segnata e l'indicatore della sala del guardiano sono solo per chi sviluppa.
- **Portale:** pergamene che si comprano o si trovano, per tornare in paese a vendere o a staccare.
- **Caratteristiche:** forza, destrezza, intelligenza, vita, con punti da mettere a ogni livello; il gioco segue quell'impostazione, come nei vari Diablo.
- **Paese:** niente attacchi né magie, tranne accanto ai fantocci, dove si prova tutto.
- **Passo:** ci si muove camminando; si corre solo con lo scatto, che va veloce quanto la corsa di prima (6,6 m/s) e consuma più stamina.
- **Stamina** per scatto e abilità delle armi; **mana** per le abilità delle armi che lanciano magie.
- **Combattimenti** più tattici e difficili, **bottino** più raro.
- **Fasi approvate:** 1 motore pulito; 2 gioco minimo da soli con 10 livelli; 3 multigiocatore e PvP; 4 gli altri 90 livelli.

## Scelte mie, da cambiare con una parola
- Il paese si chiama Malpasso. Dalla 0.7 è un borgo di pietra ricalcato sui centri storici dell'Abruzzo, Santo Stefano di Sessanio per primo: anello di case-mura con due porte, vicoli coperti, scale esterne, tetti di coppi con i sassi, piazza lastricata con portico e fontana, torre rotonda merlata su uno spiazzo rialzato. La chiesa in rovina sta fuori dalle mura, dietro la porta nord. Il borgo è stato scelto da me; Dante può indicarne un altro.
- **Ora del paese:** il tempo passa (un giorno dura 48 minuti, con sole, velature, nebbia e pioggia), e sotto terra si ferma; risalendo è un'altra ora. Nelle opzioni si può tenere sempre notte (`orario()` in `gioco.js`). Fino alla 0.6 era sempre notte. Scelta mia.
- La luce che sale da sotto è giallo zolfo, diversa dal blu della notte e dall'arancio dei fuochi.
- Telecamera alle spalle, un poco a destra, con il mouse preso dal gioco. A riposo il corpo guarda dove corre; con l'arma in uso guarda dove si mira.
- Cammino 2,4 m/s, anche con l'arma alta; all'indietro, in guardia, 1,9. Scatto 6,6. Fino alla 0.9.1 erano 6,6, 5,6, 3,9 e 9,6. I 2,4 metri al secondo sono una scelta mia (`cammina` in `moto.js`): sono un passo svelto, e sopra i 3 circa non sembra più cammino. Alternando scatto e cammino si tengono 4,6 m/s di media. Salto di circa un metro. Capriola: 0,74 s, circa 6 m, colpi a vuoto per 0,5 s, 30 di stamina.
- **Stamina:** una sola riserva per scatto (12 al secondo, 22 in combattimento: otto secondi o quattro e mezzo con la riserva piena; fino alla 0.9.1 erano 8 e 15), schivata (30) e abilità fisiche (9 più 1,1 per secondo di ricarica). Torna a 14 al secondo, dopo tre quarti di secondo di quiete. Parte da 100. La schivata non era nella richiesta: l'ho messa nella stessa riserva perché spendere tutto in attacchi lasci scoperti.
- **Mana:** parte da 100, torna a 3,4 al secondo (due volte e mezza tanto fuori dal combattimento), e ogni colpo di base con un'arma magica ne rende 2. Un'abilità costa 8 più 1,3 per secondo di ricarica. L'attacco di base e la cura (6) non costano niente.
- **Caratteristiche** (`doti.js`): si parte da 10 in tutte, 5 punti a livello, primo livello compreso. Forza: +1% di danno con spadone, maglio, ascia, mazza, scudo e +2 di difesa. Destrezza: +1% con lancia, archi, balestre, pugnali, +0,15% di critici, stamina più svelta. Intelligenza: +1% con bastoni, scettri, bacchette, tomi, reliquie, +4 di mana e ripresa. Vitalità: +16 di vita, +1 di stamina. Spada, falce e torcia usano la più alta fra quelle che accettano. Il livello da solo dà 22 di vita.
- **Requisiti:** armi e vesti chiedono una caratteristica (ferro forza, cuoio destrezza, tela intelligenza). Se manca non vietano: rendono il 3% in meno per punto, fino al 60%. Nei Diablo è un divieto; qui no, perché dopo una morte ci si veste con quello che si trova.
- **Tela, cuoio, ferro:** la tela dà mana, il cuoio fa tornare prima la stamina, il ferro difende di più e la rallenta.
- **Ricominciare:** la guaritrice ridà tutti i punti per 40 monete più 30 a livello. I personaggi nati prima della 0.8 hanno tutti i loro punti da mettere.
- Paese dopo la pioggia: pozze, fango, nebbia bassa. Le finestre e i fuochi illuminano da lontano grazie alla mappa di luce, usata anche all'aperto.
- Musica: chitarra a dodici corde in sei ottavi lenti, re minore con il mi acuto fermo sotto tutto il giro; flauto, tamburi lontani, voci. Fra un ascolto e l'altro restano undici secondi di solo ambiente.
- **Livelli:** 400 metri per lato, circa 40 stanze di venti forme (chiesa con navate e transetto, chiostro, voragine con il ponte, prigione, biblioteca, laboratorio, mausoleo, grotta e altre), più arrivo, sala del guardiano, due rifugi e da una a tre stanze nascoste. Dall'arrivo alla scala ci sono da 330 a 1070 metri di strada.
- **Zone:** ogni piano mescola tre zone su quattro: sacro, ossa, acqua, frana. Cambiano pietre, pavimenti, arredi, passaggi, nemici e colore del buio.
- **Dislivelli dentro le stanze:** palchi, fosse, cori rialzati, voragini. Dal basso un salto di 1,2 metri si scala saltando; i nemici passano solo dalle scale.
- **Stanze nascoste:** dietro un arco murato da cui filtra luce. F lo sfonda. Dentro c'è un forziere ricco e un campione. Non servono mai per scendere.
- **Orientarsi:** la mappa mostra la forma delle stanze viste e le porte da cui non si è ancora passati. Il guardiano compare sulla mappa solo quando si trova la sua sala. Con `?dev` nell'indirizzo (e `?dev=0` per tornare indietro) le opzioni mostrano una sezione «Solo per chi sviluppa»: lumini rossi lungo la strada giusta, freccia e distanza del guardiano.
- **Portale:** la pergamena si legge in tre secondi fermi e senza essere colpiti, poi il passaggio resta aperto. In paese si arriva interi, accanto alla fontana. Il piano resta com'era (nemici feriti, bottino a terra) finché non si torna; uscendo dal gioco in paese il piano si ricostruisce dal seme, con chi è già caduto. Una pergamena vale un'andata e un ritorno. Scendere dalla chiesa chiude il portale. Costa 120 monete dall'ostessa e dalla guaritrice; una si ha alla nascita.
- **Guardiani:** un corpo fra sette, un nome composto, due colpi di base e tre mosse pescate da undici. Sotto i tre quinti di vita vanno più in fretta e ne usano una quarta; sotto i tre decimi pronunciano anche la sentenza, che toglie quasi tre quarti della vita: la si ferma spezzandoli, o mettendosi dietro un pilastro. I pericoli si leggono a terra; gli anelli si saltano o si schivano.
- **Saldezza** (`sal` in `nemici.js`): guardiani, campioni, guardie e portascudi non si stordiscono finché la seconda barra non è vuota. La consumano i colpi pesanti e soprattutto ciò che stordirebbe, gelerebbe, spingerebbe o spaventerebbe un altro; quando cede restano fermi tre o quattro secondi e subiscono il 35% in più.
- **Debolezze:** ogni nemico teme certi elementi o urti (tagli, punte, botte) e ne sopporta altri: 30% in più, 28% in meno. Si leggono sotto il suo nome. Alle spalle si fa il 15% in più.
- **Schivata perfetta:** nel primo quinto di secondo della capriola. Rende 24 di stamina e 12 di mana, e il colpo dopo è critico. Lo stesso per chi alza lo scudo all'ultimo istante, che in più scopre chi ha colpito. Lo scudo ferma i colpi finché c'è stamina.
- **Nemici nuovi:** portascudo (para tutto ciò che arriva da davanti), salmodiante (canta: gli altri colpiscono più forte e sentono meno), gonfio (scoppia, e travolge anche i suoi). Nel branco attaccano in tre alla volta, gli altri si allargano sui fianchi; dopo un colpo può arrivarne subito un altro; gli arcieri mirano dove si sta andando; i più agili scartano.
- **Campioni:** sei vizi, due insieme dal quarto piano in poi, e una scorta.
- **Armi:** venti famiglie. Dieci a due mani (spadone, maglio, lancia, falce, arco, balestra e quattro bastoni: brace, brina, tuono, ossa), sei a una mano (spada, ascia, mazza, pugnale, scettro, bacchetta), quattro per la sinistra (scudo, tomo, reliquia, torcia); il pugnale sta anche nella sinistra. Ogni bastone ha le sue quattro abilità.
- **Elementi:** fuoco brucia, gelo rallenta e al quarto colpo congela, fulmine salta, veleno si somma, ombra ruba vita e indebolisce, luce marchia. Scettri, bacchette, tomi e reliquie hanno sempre un elemento; le altre armi lo hanno se sono magiche.
- **Due corredi d'armi:** si passa dall'uno all'altro con Tab. In combattimento serve un respiro di quattro secondi.
- **Colori:** misero grigio, comune bianco, buono verde, raro blu, epico viola, leggendario arancio. Le armi rare migliorano una loro abilità (incanto), le epiche due. Le leggendarie hanno un nome fisso (sessantadue) e un potere fra diciassette che nessun altro oggetto ha.
- **Quanto è raro:** un nemico comune lascia un oggetto 5 volte su 100; di quelli, 14 su 1000 sono blu, 1 su 1000 viola, 1 su 10.000 arancio. Forzieri e campioni ne danno uno, blu 4 volte su 100. Il guardiano ne dà tre. Ripulendo un piano intero escono in media due blu; un viola ogni quattro piani, un arancio ogni trenta circa.
- **Livello degli oggetti:** quello del piano in cui cadono.
- **Livello di chi scende:** da 1 a 100, con l'esperienza: ripulire un piano intero vale circa due livelli. Morendo si tiene, con i suoi punti.
- **Morte:** si perdono corredo, zaino e monete. Restano livello, esperienza, borse e forziere. Il fabbro presta il corredo di partenza.
- **Uscire dal gioco senza dormire:** gli oggetti restano, la discesa ricomincia dal primo piano.
- **Quanti:** circa 150 nemici per piano, e da sei a nove campioni, a guardia dei forzieri più ricchi.
- **Mercanti:** il fabbro vende armi e vesti e riforgia un oggetto portandolo al livello del piano più profondo raggiunto; la guaritrice vende pozioni, pergamene e gioie, e ridà i punti; l'ostessa pergamene, sacchi a pelo e borse. La merce cambia a ogni ritorno. Si vende a un quarto del prezzo.
- **Fuori dal combattimento** la vita torna dell'1,2% al secondo, dopo cinque secondi di quiete.
- **Parole:** «livello» è di chi scende e degli oggetti, «piano» è del dungeon.
- La cura è il sesto tasto e rende il 33% della vita ogni 24 secondi.
- **Rifugi e sacco a pelo:** nei rifugi il fuoco cura il 7% al secondo e chi insegue torna indietro. Il sacco si stende ovunque, se nessuno insegue. Dormire salva ed esce. Il salvataggio si consuma quando si riprende: per salvare di nuovo serve un altro rifugio o un altro sacco.
- **Scala per il paese:** si può risalire in ogni momento dall'arrivo del livello, ma la discesa ricomincia dal primo.
- Dopo il decimo livello la scala è crollata: è il confine di questa versione.
- **Forziere personale** accanto al fuoco del paese, sessanta posti più le monete: ciò che sta lì non si perde. Era una mia proposta; Dante non si è ancora espresso.

## Struttura
- Le regole avanzano a passi fissi di 1/60 di secondo; il disegno interpola fra due passi. `doti.js`, `ostacoli.js`, `moto.js`, `armi.js`, `mosse.js`, `poteri.js`, `oggetti.js`, `livello.js` e `nemici.js` non toccano né grafica né pagina: lo controlla `tools/controlla.py`.
- Un luogo (`mondo.js`) tiene geometrie, luci, fuochi e ostacoli. Chi costruisce usa `Geo` di `build.js`, poi `posa`.
- L'aspetto di un personaggio è un abito di partenza (`abiti.js`) più i pezzi indossati: `ar` busto, `pal` tinte, `hel` testa, `sho` spalle, `ck` mantello, `wp` armi.
- Audio: `suoni.js` parte al primo clic o tasto (i browser non permettono altro). Un foglio solo di effetti, `audio/suoni.mp3`, e tre brani. `VERSIONE` in `suoni.js` cambia solo se cambiano i file in `audio/`.
- `case.js`: ogni casa nasce da misure e un seme; il tetto è di scandole singole. `rileva()` in `mondo.js` ricava dagli ostacoli la pianta per la luce.
- **Armi e abilità.** `armi.js` è la tabella: ogni mossa è un oggetto con i suoi numeri (arco, tiro, zona, raggio, lampo, salto, scudo...). `mosse.js` fa avanzare catena e ricariche. `poteri.js` decide che cosa succede all'impatto: sono metodi della mischia. `effetti.js` traduce gli eventi in luce e suoni. Per aggiungere un'arma basta una voce in `ARMI`, un modello in `arsenale.js` e un'icona in `icone.js`.
- **Oggetti.** `oggetti.js` li genera, li pesa e li nomina: di ogni oggetto si salvano solo pochi numeri. `kitDi()` ricava le nove abilità, `conta()` le statistiche. `pezzi3d.js` ne fa il modello, usato a terra, in mano, in aria e fotografato per l'icona.
- **Personaggi.** `eroi.js`: elenco in `elerik:eroi`, con zaino, forziere, corredo e l'eventuale discesa in pausa. `aspettoDi()` veste il corpo con ciò che si indossa. Il campo `solo` segna quelli che non potranno giocare in rete.
- **Portale.** `passaggio.js` disegna l'arco e ciò che si vede dentro. In `gioco.js`: `legge`, `attraversa`, `ritorna`; `sospeso` tiene in memoria il piano lasciato, `h.disc.portale` lo segna nel salvataggio.
- **Finestre.** `finestre.js`: zaino, abilità, mercanti, forziere, creazione. Aprendole il gioco da soli si ferma.
- **Il borgo:** `borgo.js` ha gli edifici (muri con intonaco caduto, finestre, porte, tetti, scale, passaggi coperti, torre, portico) e ogni pezzo porta con sé i suoi ostacoli; `paese.js` li mette in pianta. Ciò che è minuto e non fa ombra va in `g.fini`, che sulle schede deboli si nasconde da lontano. `orizzonte.js` disegna i monti.
- In paese gira la stessa mischia di sotto, ma fuori dal cortile dei fantocci (`W.cortile` in `paese.js`, segnato da una riga di pietra chiara) c'è tregua: `inTregua()` in `mosse.js` dice dove, `tregua()` toglie attacchi e abilità a ciò che chiede chi gioca. Restano Fiato, schivata, salto, pozioni. La tregua sta su chi gioca (`s.tregua`), così in rete varrà persona per persona.
- **Un livello** nasce da seme e numero. `piante.js` descrive le forme delle stanze (parti, scale, quote), `livello.js` le posa, le collega, le arreda e dà ostacoli e gruppi; alla fine cammina tutto il livello e toglie gli arredi che chiudono una porta o un forziere (`sgombra`). `cripta.js` disegna muri, volte e arcate, `arredi.js` gli arredi. Lo stesso seme dà lo stesso livello, quindi per salvarlo basta il seme più l'elenco di chi è caduto. `GEN` in `livello.js` cambia quando un seme vecchio non darebbe più lo stesso livello: chi dormiva riparte dall'inizio del piano.
- **Aggiungere una forma:** una voce in `FORME` e un caso in `arreda()`. Le costole delle volte scendono agli incroci delle campate: lì serve un muro, una colonna o la spalla di un'arcata. `tools/prove/dungeon.mjs` lo controlla.
- **Cammino** (`lento` in `rig.js`): chi gioca, finché non scatta, usa solo il ciclo del cammino, con un piede sempre a terra, fino a circa 3 m/s. Nemici e abitanti passano al trotto già da 1,8, come prima.
- **Mischia** (`nemici.js`): si avanza con `passo` e si leggono gli eventi in `ev`. `creature.js` li trasforma in gesti e suoni, `gioco.js` in interfaccia. In rete gli stessi eventi arriveranno dal server.
- **Mappa di luce** (`luce.js`): fino a 1024 punti per lato, con la quota del pavimento nel canale alfa. Un livello intero sta in una sola mappa a 40 centimetri per punto.
- **Materie** (`tools/trame`, `js/gfx.js`): `fonti.py` scarica le 39 scansioni (elenco e autori nel README), `materie.py` le riduce a grigi neutri con altezza, rilievo, ruvidità e ombra, `fai.py` le scrive nei fogli di `tex/`: 35 strati da 1024 punti (i primi trenta hanno il significato di prima; 30 intonaco scrostato, 31 pietrame a secco, 32 conci consumati, 33 lastra, 34 pellaccia) e dieci grane da 512. Il colore viene sempre dai vertici. Per rifare tutto: `python3 tools/trame/fonti.py` una volta, poi `python3 tools/trame/fai.py`.
- **Tabella `STRATI` in `gfx.js`**, una riga per materia: ripetizioni al metro, rilievo, profondità della parallasse, sfalsamento dei corsi, materia con cui si mescola a chiazze, grana da vicino e sua forza. Contro la ripetizione: ogni corso di pietre è spostato a caso, una seconda copia della trama si mescola secondo l'altezza, e sopra passano macchie larghe, colature, sporco e muschio alla base dei muri.
- **Trame compresse** (`js/comprime.js`): al caricamento, in lavoratori a parte, le materie diventano BC3 (colore e altezza), BC5 (rilievo) e BC5 a metà lato (ruvidità e ombra): un byte per punto invece di quattro. Dove la scheda le accetta si carica sempre il lato da 1024, a ogni qualità; altrove, o con `?grezze` nell'indirizzo, si torna alle trame intere (512 a Bassa e Media).
- **Tabelle negli shader:** mai come costanti indicizzate da un numero che cambia per ogni punto. Direct3D le ricopia per ogni punto disegnato. Si passano come uniformi (`TAB` in `gfx.js`).
- **Più chat insieme:** `pubblica.sh` si ferma se in linea c'è una versione che qui manca, o lo stesso numero.
- **FPS e ping** (`misura.js`): `opt.fps` vale 0, 1 o 2. Il ping è l'andata e ritorno verso il sito del gioco (una richiesta HEAD ogni quattro secondi, solo a riquadro acceso); quando ci sarà il server di partita andrà misurato verso quello.
- **Qualità automatica** (`andatura` in `gioco.js`): scende sotto i 44 fotogrammi al secondo, in 1,2 o 2,5 secondi secondo quanto è lento, e di due gradini sotto i 22. Risale dopo 25 secondi a pieno ritmo; se ricade entro 40 secondi non ritenta quel gradino fino alla versione dopo. Se due discese non cambiano niente (risparmio di batteria, schermo a 30) torna dov'era.
- **Usura dei personaggi** (`USURA` in `models.js`): lo scultore (`sdf.js`) scrive in ogni vertice quanto è sporgente o incavato; da lì vengono spigoli consumati, unto negli incavi, ruggine, lividi. Pieghe, cuciture, fango agli orli, rossori e lentiggini sono calcolati sul corpo fermo, quindi non scivolano quando si muove. A qualità Bassa grana e usura sono spente.
- **Foto di confronto** (`tools/banco/foto.sh`): circa sessanta inquadrature con lo stesso seme, la stessa ora e la stessa posa. Si scattano prima e dopo una modifica. Le luci vicine dipendono anche dall'ordine degli scatti: si confrontano solo serie fatte nello stesso ordine.
- Chiavi del browser: `elerik:opzioni`, `elerik:eroi`, `elerik:v`. Nessun'altra.

## Che cosa è cambiato rispetto al motore
- `char.js`: un solo corpo umano in tre corporature (`umano`, `snello`, `robusto`); via regni e classi; abiti a pezzi; occhi a scelta (`d.occhi`).
- `rig.js`, `models.js`: gesto `capriola`, che gira attorno al corpo raccolto.
- `day.js`: solo il cielo del paese. `terrain.js`: lastre delle strade più piccole. `build.js`: fuochi meno rossi, stili delle case rinominati.
- `volto.js`: sopracciglia meno aggrottate per gli umani.

## Misure
Browser senza scheda grafica: valgono calcolo, triangoli e confronti fra versioni, non i fotogrammi al secondo.
- Regole, pose ed effetti in combattimento nel dungeon: 0,6 ms per fotogramma.
- Dalla 0.8.0 alla 0.9.0, stesse inquadrature, millisecondi per fotogramma disegnato dal processore:

| | Triangoli | Chiamate | Bassa | Media | Alta | Massima |
| --- | --- | --- | --- | --- | --- | --- |
| Paese, prima | 1,97 milioni | 538 | 1111 | 4972 | 5404 | 5726 |
| Paese, dopo | 1,90 milioni | 541 | 1131 | 5542 | 5931 | 6619 |
| Cripta, prima | 629 mila | 48 | 1046 | 2457 | 2663 | 3051 |
| Cripta, dopo | 629 mila | 48 | 1094 | 2800 | 2980 | 3073 |

- Triangoli e chiamate sono quelli di Alta; in paese cambiano un poco da soli, secondo chi è in scena. A Bassa il costo sale del 2-5%, a Media e Alta del 10-14%.
- Memoria delle trame a 1024 punti (Alta e Massima): da 325 a 391 MB. A Bassa e Media si caricano a 512 punti. Peso di `tex/`: da 20 a 27 MB.
- 0.9.1: memoria delle trame 123 MB a ogni qualità. Ad Alta la levigatura dei bordi scende da 4 a 2 campioni, come a Media, la parallasse fa al massimo 12 passi invece di 16 e si ferma a 13 metri invece di 17, l'erba è del 12% più rada, i personaggi passano prima al modello leggero, e la scena non supera 3,2 milioni di punti (Bassa 2,1, Media 2,8, Massima 9). A parità di trame intere, da vicino e senza levigatura, il fotogramma costa il 2-4% in meno della 0.9.0. Le trame compresse in questo banco sembrano più lente (+20%) perché le apre il processore: una scheda grafica le legge da sé, quindi il guadagno vero va misurato su un computer vero.
- 0.9.4, sul computer di Dante: Chrome su Windows, Intel UHD Graphics (integrata), Media a 1920 × 1080, millisecondi per fotogramma letti con `readPixels`. Paese da 65 a 43, cripta da 78 a 43: tutto il guadagno viene dalle tabelle tolte dallo shader, che c'erano dalla 0.9.0 (e in forma minore già nella 0.8.0). Al 75% di risoluzione la cripta scende a 31, e a 28 con le stanze divise in riquadri da dieci metri (`spezza` in `gfx.js`): si disegnano 470-510 mila triangoli invece di 690. Del fotogramma in cripta: effetti finali 17, triangoli 8, trame 4, luci dirette 8, ambiente e resto 7. Trame compresse o intere: stesso tempo. Il banco senza scheda grafica non vedeva niente di tutto questo.
- Costruire un piano richiede da tre a quattro secondi nel browser di prova.
- Bilanciamento, con un combattente automatico che schiva un colpo su tre e beve due pozioni: un gruppo di cinque nemici si vince nel 92-98% dei casi perdendo un terzo della vita, un campione con la scorta nel 96%; i guardiani nel 58% ai piani 1, 5 e 10, in poco più di 40 secondi. Schivandone due su tre, i guardiani si vincono tre volte su quattro. Fino alla 0.7 il combattente distratto vinceva dal 50% al 100%. Tabella intera: `node tools/prove/dungeon.mjs 10 tutto 12 - .35` (l'ultimo numero è la prontezza).
- 0.9.2, con il cammino, 256 duelli per colonna: gruppi vinti nel 95-96% dei casi (prima 97-98%), campione 95% (93%), guardiani 56, 54 e 48% ai piani 1, 5 e 10 (61, 61 e 53%). Il combattente automatico ora scatta verso chi è lontano. Non esce a piedi dai cerchi a terra, quindi questo non lo misura: partendo dal centro un terzo di secondo dopo l'avviso, camminando non se ne evita nessuno, scattando tutti tranne i cerchi che inseguono (mancano dieci centimetri a chi parte da fermo), con la capriola tutti. Fino alla 0.9.1 bastava spostarsi.
- Scudo e mazza restano i corredi più deboli nella prova, perché il combattente automatico non usa la parata perfetta.

## Da verificare
- Fotogrammi al secondo su una scheda grafica vera (F9 li mostra).
- Alta della 0.9.1 sul computer di Dante, con F9: era a scatti nella 0.9.0. Trame compresse su schede vere, soprattutto Mac e schede integrate: qui le ha provate solo un disegnatore via software.
- Presa del mouse e ritorno da Esc in Firefox e Safari. In Chrome la presa funziona.
- Il passo nuovo con una persona vera: se 2,4 m/s è troppo lento nei piani da 400 metri, se lo scatto dura abbastanza in combattimento.
- Difficoltà con una persona vera: finora l'ha misurata solo il combattente automatico. Da guardare: se stamina e mana stringono troppo o troppo poco, se con il bottino più raro le monete bastano, se senza la strada segnata il guardiano si trova in un tempo ragionevole.
- Volumi relativi di musica ed effetti: tarati sulle misure, non a orecchio.

## Che cosa manca
- Movimenti dal vero, poi suoni dal vero. Una scansione libera di pelle umana; la pelliccia è ancora dipinta da codice.
- Terza fase: server Node fino a venti persone e PvP ovunque sotto il paese.
- Quarta fase: gli altri novanta piani, nove biomi, Elerik.
- Tasti riassegnabili: la tabella `AZIONI` in `comandi.js` è pronta, manca la finestra.

## Versioni
- **0.9.5** Accanto ai fantocci, e solo lì, in paese si provano armi e magie: il cortile ai piedi della torre ha una riga di pietra chiara a terra, entrando si accende la barra e un avviso lo dice.
- **0.9.4** Fotogramma molto più leggero sulle schede integrate, misurato sul computer di Dante: le tabelle delle materie escono dallo shader, la risoluzione ridotta si riprende alla riapertura, effetti finali più leggeri a Media. FPS e ping a schermo (F9 o opzioni).
- **0.9.3** In paese non si attacca e non si lanciano magie: un avviso lo dice, le caselle delle abilità sono spente. Restano Fiato, pozioni, schivata e salto. I fantocci ora sono solo arredo.
- **0.9.2** Si cammina: 2,4 m/s invece di 6,6, con un cammino vero al posto del trotto. Lo scatto scende da 9,6 a 6,6 m/s e consuma metà stamina in più. Chi smette di correre rallenta in qualche passo; telecamera e frenata tarate sulle velocità nuove. Arcieri, adepti e salmodianti indietreggiano più piano (metà del loro passo invece di sette decimi), altrimenti camminando non si raggiungevano.
- **0.9.1** Alleggerimento, dopo che Dante ha trovato Alta a scatti e Media fluida: trame compresse, Alta più leggera a parità d'aspetto, qualità automatica che scende in tempo e non torna su a vuoto.
- **0.9.0** Materie rifatte da scansioni vere, grana da vicino, muri e pavimenti che non si ripetono, personaggi e nemici con trama, pieghe, cuciture, graffi, sporco e usura. I dieci difetti da cui si è partiti: bordi delle pietre che parevano pelo; facce impastate, tutte con la stessa grana; intonaco con striature da pelliccia; ciottoli e lastre cerosi, col contorno; ripetizione visibile su torri, muri e pavimenti; legno piatto e rossiccio; pelle arancione di plastica; vesti uniformi, senza cuciture né sporco; metallo lilla; mostri lisci come creta. Corretti anche teschi, carta e funghi, che usavano la materia del fango.
- **0.8.0** Caratteristiche con punti a ogni livello, requisiti, stamina e mana; saldezza, debolezze, schivata e parata perfette, tre nemici nuovi, quattro mosse nuove dei guardiani più la sentenza, doppi vizi; bottino molto più raro, trenta opere uniche nuove, incanto che dimezza il costo; pergamene del portale; strada segnata e freccia del guardiano solo per chi sviluppa.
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
