import sys; sys.path.insert(0,'/tmp/wvs')
from sq import sparql; from queries import Q
from concurrent.futures import ThreadPoolExecutor
names = sys.argv[1:] or list(Q)
def run(n):
    try: r = sparql(Q[n], n); return n, len(r)
    except SystemExit as e: return n, str(e)
with ThreadPoolExecutor(4) as ex:
    for n, c in ex.map(run, names): print(n, c, flush=True)
