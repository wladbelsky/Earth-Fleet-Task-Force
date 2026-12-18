import json,sys
for f in sys.argv[1:]:
    d=json.load(open(f,encoding='utf-8')); m=d.get('metadata',{})
    print('=====',m.get('identifier'),'|',m.get('title'),'| rights:',m.get('rights'),m.get('licenseurl'),'| by',m.get('uploader','?')[-12:],'|',str(m.get('description'))[:300].encode('ascii','replace').decode())
    L=[x for x in d.get('files',[]) if x['name'].lower().endswith('.mp3')]
    print(len(d.get('files',[])),'files,',len(L),'mp3')
    for x in L[:28]: print('   ',x['name'].encode('ascii','replace').decode()[:90],'|',round(int(x.get('size',0))/1e6,1),'MB |',x.get('length'),'|',(x.get('title') or '')[:50])
