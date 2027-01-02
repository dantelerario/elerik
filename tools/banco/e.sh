#!/bin/bash
# e.sh eval 'js' | evalf file.js | save uscita.jpg file.js | shot uscita.jpg (con interfaccia) | mano file.js (tastiera e mouse veri) | errs | reload | avvio (attende il titolo e carica gli aiuti)
Q="$(cd "$(dirname "$0")" && pwd)"; U=http://localhost:${CTL:-8101}; c() { curl -s --max-time 1100 "$@"; echo; }
case $1 in eval) c --data-binary "$2" $U/eval;; evalf) c --data-binary @"$2" $U/eval;; save) c --data-binary @"$3" "$U/save?o=$(realpath -m "$2")";; shot) c "$U/shot?o=$(realpath -m "$2")";; mano) c --data-binary @"$2" $U/mano;; errs) c $U/errs;; reload) c $U/reload;;
  avvio) for i in $(seq 1 90); do r=$(curl -s --max-time 20 --data-binary "return window.G&&G.stato" $U/eval); [ "$r" = '"titolo"' ] && break; sleep 2; done; echo "$r"; curl -s --data-binary @"$Q/lib.js" $U/eval; echo;; esac
