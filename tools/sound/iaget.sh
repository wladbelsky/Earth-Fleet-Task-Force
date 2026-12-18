#!/bin/bash
# item/file<TAB>name per line, through the proxy
while IFS=$'\t' read -r p n; do
 want=$(bash /d/ace_step/ia.sh -sIL -m 60 "https://archive.org/download/$p" | tr -d '\r' | awk 'tolower($1)=="content-length:"{x=$2}END{print x}')
 for k in 1 2 3 4 5 6 7 8; do have=$(stat -c %s "src/ia/$n" 2>/dev/null || echo 0); [ -n "$want" ] && [ "$have" -ge "$want" ] && break
 bash /d/ace_step/ia.sh -sL -C - --speed-limit 3000 --speed-time 60 -m 2500 -o "src/ia/$n" "https://archive.org/download/$p"; done; echo "$n $(stat -c %s "src/ia/$n") want=$want"; done < "$1"
