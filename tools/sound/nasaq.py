import json,sys,urllib.request,urllib.parse
for q in sys.argv[1:]:
    u='https://images-api.nasa.gov/search?'+urllib.parse.urlencode({'q':q,'media_type':'audio','page_size':100})
    d=json.load(urllib.request.urlopen(u,timeout=40))['collection']
    print('==',q,d['metadata']['total_hits'])
    for i in d['items'][:45]:
        x=i['data'][0]; print(' ',x['nasa_id'],'|',x['title'][:90],'|',x.get('center'),x['date_created'][:10],'|',(x.get('description') or '')[:110].replace('\n',' '))
