import json, time, urllib.request, urllib.parse, os, hashlib
C='/tmp/tr/cache'; os.makedirs(C,exist_ok=True)
def get(path, **q):
    url='https://api.deezer.com/'+path+('?'+urllib.parse.urlencode(q) if q else '')
    fn=C+'/'+hashlib.md5(url.encode()).hexdigest()
    if os.path.exists(fn): return json.load(open(fn))
    for i in range(5):
        try:
            with urllib.request.urlopen(url, timeout=30) as r: d=json.load(r)
            if 'error' in d:
                if d['error'].get('code')==4: time.sleep(2+i); continue
                d={}
            json.dump(d,open(fn,'w')); return d
        except Exception as e: time.sleep(1+i)
    return {}
