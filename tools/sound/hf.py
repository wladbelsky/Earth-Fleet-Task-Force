"""list the files of a HuggingFace repo as name<TAB>url for get.sh: hf.py repo destprefix [skip...]"""
import json,sys,urllib.request
r=sys.argv[1]; skip=sys.argv[2:]
d=json.load(urllib.request.urlopen(f'https://huggingface.co/api/models/{r}?blobs=true',timeout=40))
for s in d['siblings']:
    n=s['rfilename']
    if any(k in n for k in skip): continue
    sys.stdout.write(f"{n}\thttps://huggingface.co/{r}/resolve/main/{n}\n")
