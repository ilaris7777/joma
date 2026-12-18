import sys; sys.path.insert(0,'/tmp/wvs')
from sq import sparql; from queries2 import Q2
from concurrent.futures import ThreadPoolExecutor
names = sys.argv[1:] or list(Q2)
def run(n):
    try: r = sparql(Q2[n], n); return n, len(r)
    except SystemExit as e: return n, str(e)
with ThreadPoolExecutor(3) as ex:
    for n, c in ex.map(run, names): print(n, c, flush=True)
