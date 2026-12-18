import json,sys,re
for f in sys.argv[1:]:
    d=json.load(open(f,encoding='utf-8')); L=[x for x in d.get('files',[]) if x['name'].lower().endswith('.mp3')]
    print('=====',d['metadata']['identifier'],len(L),'mp3',d['metadata'].get('licenseurl','')[-28:],'|',str(d['metadata'].get('description'))[:160].encode('ascii','replace').decode())
    n=0
    for x in L:
        t=(x.get('title') or ''); 
        if re.fullmatch(r'[\dA-Z]+-[\w-]{3,9}\.mp3',x['name']) and not t: continue
        n+=1
        if n<=45: print('   ',x['name'].encode('ascii','replace').decode()[:100],'|',round(int(x.get('size',0))/1e6,1),'MB |',x.get('length'),'|',t[:60])
