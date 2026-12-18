#!/bin/bash
for q in "$@"; do echo "== $q"; e=$(python -c "import urllib.parse,sys;print(urllib.parse.quote_plus(sys.argv[1]))" "$q")
bash /d/ace_step/ia.sh -s -m 50 -g "https://archive.org/advancedsearch.php?q=$e&fl[]=identifier&fl[]=title&fl[]=item_size&fl[]=licenseurl&fl[]=creator&rows=25&output=json&sort[]=downloads+desc" | python -I -c "
import json,sys
try: d=json.loads(sys.stdin.buffer.read())['response']
except Exception as e: print('  fail',type(e).__name__); sys.exit()
print(' ',d['numFound'])
for x in d['docs']: print('  ',x['identifier'][:55],'|',str(x.get('title'))[:70].encode('ascii','replace').decode(),'|',round(x.get('item_size',0)/1e6),'MB |',str(x.get('licenseurl',''))[-28:],'|',str(x.get('creator',''))[:30].encode('ascii','replace').decode())"; done
