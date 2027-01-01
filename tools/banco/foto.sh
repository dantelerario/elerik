#!/bin/bash
# foto.sh CARTELLA [nomi...]: le inquadrature di foto.js, una per file. CTL sceglie il banco, come in e.sh
Q="$(cd "$(dirname "$0")" && pwd)"; D=$1; shift; mkdir -p "$D"; "$Q/e.sh" evalf "$Q/foto.js" > /tmp/foto_nomi.txt; N=${*:-$(tr -d '[]"' < /tmp/foto_nomi.txt | tr ',' ' ')}
for n in $N; do printf "return F.scatta('%s')" "$n" > /tmp/foto_$$.js; echo "$n $("$Q/e.sh" save "$D/$n.jpg" /tmp/foto_$$.js | head -1 | cut -c1-160)"; done; rm -f /tmp/foto_$$.js
