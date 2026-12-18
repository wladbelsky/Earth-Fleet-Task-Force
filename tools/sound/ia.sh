#!/bin/bash
# curl through the user's socks5 proxy, for archive.org only; the credentials go in by stdin, never on a command line
F=/d/ace_step/proxy.env
v(){ sed -n "s/^[[:space:]]*$1[[:space:]]*[:=][[:space:]]*//p" "$F" | head -1 | tr -d '\r' | sed 's/^"\(.*\)"$/\1/; s/[[:space:]]*$//'; }
for a in "$@"; do case "$a" in http*://archive.org/*|http*://*.archive.org/*) ok=1;; http*) echo "not archive.org: refused" >&2; exit 2;; esac; done
[ -n "$ok" ] || exit 2
esc(){ printf '%s' "$1" | sed 's/[\\"]/\\&/g'; }
{ printf 'proxy = "socks5h://%s:%s"\n' "$(v ADDR)" "$(v PORT)"; u=$(v USER); [ -n "$u" ] && printf 'proxy-user = "%s:%s"\n' "$(esc "$u")" "$(esc "$(v PASS)")"; } | curl -K - "$@"
