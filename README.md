# Elerik

Dungeon crawler d'azione nel browser. Un borgo di pietra, una chiesa in rovina, cento piani sotto terra. In fondo c'è Elerik.

**Gioca:** https://dantelerario.github.io/elerik/

Serve un computer con tastiera, mouse e accelerazione grafica attiva. Dopo un aggiornamento ricarica con Ctrl+F5.

## A che punto è

Si gioca da soli, dall'inizio alla fine del primo bioma. Si crea un personaggio, si sceglie la prima arma e si scende dalla chiesa fuori dalle mura di Malpasso: in fondo alla scala F alza la grata. Sotto ci sono dieci piani di cripte grandi 400 metri per lato, diversi a ogni discesa. In ogni piano un guardiano generato a caso tiene chiusa la scala successiva e bisogna trovarlo: la mappa mostra le stanze viste e le porte ancora da aprire.

Non ci sono classi: le abilità vengono da ciò che si impugna e si indossa. Venti famiglie di armi, dagli spadoni ai bastoni magici, dagli archi alle bacchette; oggetti con sei colori e un livello; zaino, mercanti, un forziere personale. Chi cade perde ciò che ha addosso e nello zaino, e riparte dal primo piano. Chi dorme in un rifugio o nel sacco a pelo riprende da lì; chi legge una pergamena del portale torna in paese a vendere, e poi riprende da dov'era.

A ogni livello si hanno cinque punti da mettere in forza, destrezza, intelligenza e vitalità: ogni arma cresce con una di loro. Scatto, schivata e abilità fisiche consumano stamina, le magie mana. I nemici grossi hanno una seconda barra, la saldezza: finché non la si spezza non si stordiscono. Ogni nemico teme qualcosa, e sta scritto sotto il suo nome.

Mancano il multigiocatore e gli altri 90 piani.

## Comandi

| Tasto | Azione |
| --- | --- |
| W A S D | Muoviti |
| Mouse | Guarda e mira |
| Clic sinistro, 1 | Attacca, anche tenendo premuto |
| Maiusc | Scatta, finché c'è stamina. Senza, si cammina |
| V, clic destro | Schiva, 30 di stamina. Senza una direzione si rotola all'indietro |
| Spazio | Salta |
| 2 3 4 5, oppure Q E R T | Abilità delle armi |
| 7 8 9, oppure Z X G | Abilità degli oggetti indossati |
| 6, C | Cura |
| 0, H | Pozione di vita |
| J | Pozione di mana |
| P | Leggi una pergamena del portale |
| Tab, clic centrale | Cambia corredo d'armi |
| I, B | Zaino, corredo e caratteristiche |
| K | Le tue abilità |
| M | Mappa grande |
| F | Raccogli, parla, usa |
| Rotella | Distanza della visuale |
| Esc | Pausa e opzioni |
| F9 | FPS e ping: nascosti, mostrati, con i dettagli. Anche nelle opzioni |

## Avvio in locale

Non c'è nessuna compilazione. I moduli JavaScript richiedono un server web:

```sh
python3 -m http.server 8000
```

Poi apri http://localhost:8000. Three.js 0.180 arriva da jsDelivr, quindi serve la rete.

## Struttura

- `index.html`: contiene `V`, la versione dei file, e l'elenco dei moduli. `V` cambia a ogni pubblicazione.
- **Regole**, solo numeri, senza grafica né pagina: `js/ostacoli.js` (muri, scale, raggi), `js/doti.js` (caratteristiche, stamina, mana), `js/moto.js` (corsa, scatto, salto, schivata), `js/mosse.js` (colpi e abilità), `js/livello.js` (la pianta di un livello da un seme), `js/nemici.js` (chi lo abita, i guardiani, la mischia). Gireranno identiche sul server.
- **Gioco**: `js/gioco.js` (partita e ciclo), `js/giocatore.js`, `js/telecamera.js`, `js/comandi.js`, `js/hud.js`, `js/mondo.js` (un luogo), `js/paese.js` (la pianta di Malpasso), `js/borgo.js` (gli edifici del borgo), `js/orizzonte.js` (i monti), `js/case.js` (tombe e arredi del paese), `js/cripta.js` (l'aspetto delle cripte), `js/arredi.js` (gli arredi dei sotterranei), `js/creature.js` (l'aspetto dei nemici), `js/segni.js` (pericoli a terra e proiettili), `js/mappa.js`, `js/partita.js` (salvataggio della discesa), `js/passaggio.js` (il portale), `js/icone.js`, `js/nebbia.js`, `js/fauna.js` (corvi e cane), `js/suoni.js` (effetti, ambiente, musica; `js/foglio.js` è la sua tabella), `js/abiti.js` (abiti e corpi).
- **Motore**, copiato da Brumaferro e ripulito: `gfx env luce day terrain flora build fx sdf models rig char volto capelli forme gesti marcia arms arsenale corpi mostri beast cavallo andature drago testa mano algebra util nav worker`. `lingua` e `misura` sono versioni ridotte.
- `tools/prove/regole.mjs` e `tools/prove/dungeon.mjs`: prove in Node delle regole, dei livelli (si percorrono davvero dall'arrivo alla discesa) e del bilanciamento. `tools/controlla.py`: moduli collegati, chiavi e nomi. `tools/banco/`: il gioco in un browser vero, a comando e con le foto. `tools/pubblica.sh`: tutto insieme, poi il push.
- `tools/trame/`: le materie del gioco. `fonti.py` scarica le scansioni, `materie.py` le adatta (tinta neutra, piano, fughe, usura), `fai.py` scrive i fogli in `tex/`. `tools/banco/foto.sh` scatta sempre le stesse inquadrature, per confrontare due versioni.
- `tools/musica/`: il sintetizzatore, gli spartiti e gli effetti. `foglio.sh` rifà tutto ciò che sta in `audio/`.
- `docs/NOTE.md`: scelte, stato, che cosa resta da verificare.

## Ringraziamenti e licenze

Il motore viene da [Brumaferro](https://github.com/dantelerario/brumaferro), dello stesso autore, al commit `8e8d9c4` (versione 6.8.6).

Cammino, trotto e corsa vengono dalla banca di movimenti della Carnegie Mellon University: The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

Testa e mani partono dal corpo di base di [MakeHuman](https://github.com/makehumancommunity/makehuman), di pubblico dominio (CC0 1.0), rimodellato e dipinto per il gioco.

Musica ed effetti sono sintetizzati e scritti apposta per il gioco: nessun campione e nessun tema viene da altri giochi. Una parte degli effetti viene dal foglio di Brumaferro.

Caratteri: IM Fell Double Pica, di Igino Marini, e Fira Sans Condensed, entrambi con licenza SIL Open Font License.

### Materiali

Pietra, intonaco, legno, metallo, terreno, stoffa, cuoio, maglia e pelle nascono da 39 materiali presi da [Poly Haven](https://polyhaven.com) e [ambientCG](https://ambientcg.com), tutti di pubblico dominio ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)). Nel gioco arrivano ridotti a 1024 punti, resi grigi, spianati e ritoccati da `tools/trame/materie.py`.

I materiali di Poly Haven vengono da fotografie e scansioni. Fra quelli di ambientCG, maglia, acciaio, graffi, ferro arrugginito, marmo, muschio e paglia sono indicati dal sito come procedurali, cioè creati al computer. Per la pelle umana manca una scansione libera adatta: i pori vengono da un cuoio finissimo; macchie, rossori e lentiggini li dipinge il gioco. La pelliccia è ancora dipinta da codice.

| Materiale | Fonte | Autore | Nel gioco |
| --- | --- | --- | --- |
| [sandstone_blocks_05](https://polyhaven.com/a/sandstone_blocks_05) | Poly Haven | Rob Tuytel | conci |
| [white_sandstone_blocks_02](https://polyhaven.com/a/white_sandstone_blocks_02) | Poly Haven | Rob Tuytel | conci consumati |
| [medieval_blocks_05](https://polyhaven.com/a/medieval_blocks_05) | Poly Haven | Rob Tuytel | pietrame |
| [stone_wall](https://polyhaven.com/a/stone_wall) | Poly Haven | Dario Barresi, Charlotte Baglioni | pietrame a secco |
| [castle_brick_02_red](https://polyhaven.com/a/castle_brick_02_red) | Poly Haven | Rob Tuytel | mattoni |
| [rock_tile_floor](https://polyhaven.com/a/rock_tile_floor) | Poly Haven | Charlotte Baglioni | basole |
| [rock_boulder_dry](https://polyhaven.com/a/rock_boulder_dry) | Poly Haven | Dimitrios Savva, Rico Cilliers | lastre della piazza |
| [monastery_stone_floor](https://polyhaven.com/a/monastery_stone_floor) | Poly Haven | Amal Kumar | lastre irregolari |
| [cobblestone_floor_08](https://polyhaven.com/a/cobblestone_floor_08) | Poly Haven | Rob Tuytel | acciottolato |
| [grey_plaster_02](https://polyhaven.com/a/grey_plaster_02) | Poly Haven | Rob Tuytel | intonaco |
| [rough_plaster_broken](https://polyhaven.com/a/rough_plaster_broken) | Poly Haven | Rob Tuytel | intonaco che si stacca |
| [brown_planks_03](https://polyhaven.com/a/brown_planks_03) | Poly Haven | Rob Tuytel | assi |
| [rough_wood](https://polyhaven.com/a/rough_wood) | Poly Haven | Rob Tuytel | travi |
| [fine_grained_wood](https://polyhaven.com/a/fine_grained_wood) | Poly Haven | Rob Tuytel | fibra del legno |
| [roof_slates_02](https://polyhaven.com/a/roof_slates_02) | Poly Haven | Rob Tuytel | scandole |
| [bark_brown_02](https://polyhaven.com/a/bark_brown_02) | Poly Haven | Rob Tuytel | corteccia |
| [clay_roof_tiles_02](https://polyhaven.com/a/clay_roof_tiles_02) | Poly Haven | Amal Kumar | coppi |
| [dry_ground_rocks](https://polyhaven.com/a/dry_ground_rocks) | Poly Haven | Rob Tuytel | terra |
| [brown_mud_03](https://polyhaven.com/a/brown_mud_03) | Poly Haven | Rob Tuytel | fango |
| [ganges_river_pebbles](https://polyhaven.com/a/ganges_river_pebbles) | Poly Haven | Amal Kumar | ghiaia |
| [forrest_ground_01](https://polyhaven.com/a/forrest_ground_01) | Poly Haven | Rob Tuytel | prato |
| [rock_face_03](https://polyhaven.com/a/rock_face_03) | Poly Haven | Dario Barresi, Rico Cilliers | roccia |
| [sandstone_cracks](https://polyhaven.com/a/sandstone_cracks) | Poly Haven | Rob Tuytel | pietra lavorata |
| [medieval_wall_01](https://polyhaven.com/a/medieval_wall_01) | Poly Haven | Rob Tuytel | osso |
| [rock_surface](https://polyhaven.com/a/rock_surface) | Poly Haven | Amal Kumar | grana della pietra |
| [dirt_floor](https://polyhaven.com/a/dirt_floor) | Poly Haven | eye-candy.xyz | grana della terra |
| [hessian_380](https://polyhaven.com/a/hessian_380) | Poly Haven | colormass, Rico Cilliers | panno |
| [caban](https://polyhaven.com/a/caban) | Poly Haven | colormass, Rico Cilliers | lana |
| [leather_white](https://polyhaven.com/a/leather_white) | Poly Haven | Rob Tuytel | pori della pelle |
| [brown_leather](https://polyhaven.com/a/brown_leather) | Poly Haven | Rob Tuytel | grana del cuoio, pellaccia delle bestie |
| [fabric_leather_02](https://polyhaven.com/a/fabric_leather_02) | Poly Haven | Rob Tuytel | cuoio |
| [Chainmail004](https://ambientcg.com/view?id=Chainmail004) | ambientCG | Lennart Demes | maglia di ferro |
| [Metal003](https://ambientcg.com/view?id=Metal003) | ambientCG | Lennart Demes | acciaio |
| [Scratches003](https://ambientcg.com/view?id=Scratches003) | ambientCG | Lennart Demes | graffi |
| [Metal022](https://ambientcg.com/view?id=Metal022) | ambientCG | Lennart Demes | ferro arrugginito |
| [Marble020](https://ambientcg.com/view?id=Marble020) | ambientCG | Lennart Demes | marmo |
| [Moss002](https://ambientcg.com/view?id=Moss002) | ambientCG | Lennart Demes | muschio |
| [Snow006](https://ambientcg.com/view?id=Snow006) | ambientCG | Lennart Demes | neve |
| [ThatchedRoof001A](https://ambientcg.com/view?id=ThatchedRoof001A) | ambientCG | Lennart Demes | paglia |
