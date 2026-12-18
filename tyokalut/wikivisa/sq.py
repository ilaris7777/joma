import json, sys, time, urllib.request, urllib.parse, hashlib, os
UA = 'JomaQuizBuilder/1.0 (offline question bank builder)'
def sparql(q, name=None, timeout=70):
    h = hashlib.md5(q.encode()).hexdigest()[:10]
    fn = f'/tmp/wv/raw/{name or h}.json'
    if os.path.exists(fn):
        return json.load(open(fn))
    data = urllib.parse.urlencode({'query': q, 'format': 'json'}).encode()
    for k in range(4):
        try:
            req = urllib.request.Request('https://query.wikidata.org/sparql', data=data, headers={'User-Agent': UA, 'Accept': 'application/sparql-results+json'})
            r = json.load(urllib.request.urlopen(req, timeout=timeout))
            rows = [{k2: v['value'] for k2, v in b.items()} for b in r['results']['bindings']]
            json.dump(rows, open(fn, 'w'), ensure_ascii=False)
            return rows
        except Exception as e:
            print('retry', name, e, file=sys.stderr); time.sleep(5 * (k + 1))
    raise SystemExit('failed ' + str(name))
qid = lambda u: u.rsplit('/', 1)[-1]
