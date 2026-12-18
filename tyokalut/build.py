import json,sys
songs=sys.argv[1] if len(sys.argv)>1 else '/tmp/bv/songs2.json'
t=open(sys.argv[2] if len(sys.argv)>2 else '/tmp/bv/template6.html',encoding='utf-8').read()
s=json.load(open(songs,encoding='utf-8'))
out=t.replace('/*SONGS*/[]','/*SONGS*/'+json.dumps(s,ensure_ascii=False,separators=(',',':')))
assert out!=t
open('/tmp/bv/out/biisivisa.html','w',encoding='utf-8').write(out)
print('built',len(s),'songs',len(out)//1024,'KB')
