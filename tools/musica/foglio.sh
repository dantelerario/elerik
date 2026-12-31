#!/bin/bash
# Rifà tutto l'audio del gioco: compila il sintetizzatore, suona i brani, genera gli effetti e li mette in un foglio solo.
#   ./foglio.sh          tutto
#   ./foglio.sh suoni    solo gli effetti
#   ./foglio.sh brani    solo la musica
set -e; cd "$(dirname "$0")"; A=../../audio; L=${LAVORO:-/tmp/elerik-audio}; mkdir -p "$A" "$L"
cp lib.py brani.py suoni.py foglio.py fonti/*.py "$L"; gcc -O3 -ffast-math -o "$L/syn" syn.c -lm; cd "$L"; QUI=$OLDPWD
if [ "$1" != suoni ]; then python3 brani.py; for b in malpasso cripte guardiano; do ffmpeg -v error -y -i out/$b.wav -c:a libmp3lame -b:a 112k "$QUI/$A/$b.mp3"; done; fi
if [ "$1" != brani ]; then for s in sfx ambienti battaglia suoni; do python3 $s.py; done; python3 foglio.py; ffmpeg -v error -y -i foglio.wav -c:a libmp3lame -b:a 96k "$QUI/$A/suoni.mp3"; python3 -c "print('// Il foglio degli effetti: per ogni suono le sue varianti, [inizio, durata] in secondi. Lo scrive tools/musica/foglio.sh\nexport const FOGLIO = ' + open('foglio.json').read() + ';')" > "$QUI/../../js/foglio.js"; fi
ls -la "$QUI/$A"
