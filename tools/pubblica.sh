#!/bin/bash
# tools/pubblica.sh VERSIONE "messaggio": versione nuova, controlli, commit, prova in un browser su una copia pulita del commit, push
[[ "$1" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ && -n "$2" ]] || { echo 'uso: tools/pubblica.sh 0.9.0 "messaggio"'; exit 1; } # senza versione non si pubblica niente
set -e; R="$(cd "$(dirname "$0")/.." && pwd)"; B=$R/tools/banco; cd "$R"
# più chat lavorano su questo repository: chi non parte dall'ultima versione in linea si ferma, prima delle prove e di nuovo prima dell'invio
aggiornato() { git fetch -q origin main; git merge-base --is-ancestor origin/main HEAD || { echo "FERMO: in linea c'è «$(git log -1 --format=%s origin/main)», che qui manca. Unire e riprovare"; exit 1; }; }
aggiornato; [ "$(git show origin/main:index.html | sed -n "s/^window.V = '\(.*\)';/\1/p")" != "$1" ] || { echo "FERMO: la $1 è già in linea"; exit 1; }
sed -i "s/^window.V = '.*';/window.V = '$1';/" index.html; for f in js/*.js; do node --check --input-type=module < "$f"; done; python3 tools/controlla.py && node tools/prove/regole.mjs | tail -1 && node tools/prove/dungeon.mjs 20 solo | tail -1
git add -A; git commit -q -m "$1: $2" -m "Co-Authored-By: Claude <noreply@anthropic.com>" || echo "niente da registrare"
rm -rf $B/pulita; mkdir $B/pulita; git archive HEAD | tar x -C $B/pulita; cd $B; ./serv.sh spegni pulita || true; ./serv.sh accendi pulita $B/pulita 8300; sleep 5; export CTL=8301; timeout 300 ./e.sh avvio
r=$(timeout 1100 ./e.sh evalf prova.js); echo "$r"; ./e.sh reload; timeout 300 ./e.sh avvio; d=$(timeout 1100 ./e.sh evalf discesa.js); echo "$d"; e=$(./e.sh errs); echo "errori: $e"; ./serv.sh spegni pulita
for q in "$r" "$d"; do case "$q" in '{"ok":true'*) ;; *) echo "PROVA NON RIUSCITA"; exit 1;; esac; done; [ "$(echo $e | tr -d ' \n')" = "[]" ] || { echo "CI SONO ERRORI"; exit 1; }
cd "$R"; aggiornato; git push origin HEAD:main 2>&1 | tail -2
