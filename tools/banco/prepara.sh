#!/bin/bash
# prepara.sh: scarica nel banco three.js e i caratteri. Una volta sola; restano fuori dal repository.
set -e; cd "$(dirname "$0")"
[ -d three ] || { npm pack three@0.180.0 >/dev/null 2>&1; mkdir -p three && tar xzf three-0.180.0.tgz -C three --strip-components=1; }
for k in fira-sans-condensed im-fell-double-pica im-fell-double-pica-sc; do [ -d "$k" ] || { npm pack @fontsource/$k >/dev/null 2>&1; mkdir -p $k && tar xzf fontsource-$k-*.tgz -C $k --strip-components=1; }; done
rm -f *.tgz; echo pronto
