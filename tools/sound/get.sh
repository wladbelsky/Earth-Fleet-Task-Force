#!/bin/bash
# resumable: name<TAB>url per line
cd "$2" || exit 1
mkdir -p $(cut -f1 "$1" | xargs -d "\n" -n1 dirname | sort -u | tr "\n" " ")
while IFS=$'\t' read -r f u; do
  want=$(curl -sIL -m 40 "$u" | tr -d '\r' | awk 'tolower($1)=="content-length:"{n=$2}END{print n}')
  for k in $(seq 1 12); do
    have=$(stat -c %s "$f" 2>/dev/null || echo 0)
    [ -n "$want" ] && [ "$have" -ge "$want" ] && break
    curl -sL -C - --speed-limit 2000 --speed-time 40 -m 1500 -o "$f" "$u"
    [ -z "$want" ] && break
  done
  echo "$f have=$(stat -c %s "$f") want=$want"
done < "$1"
