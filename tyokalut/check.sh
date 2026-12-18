#!/bin/sh
# rakennus + skriptien syntaksitarkistus
set -e
cd /tmp/bvscripts && python3 baari70.py && python3 build.py /tmp/bv/songs3.json /tmp/bv/template7.html | tail -1
python3 - <<'PY'
import re,subprocess,sys
s=open('/tmp/bv/out/biisivisa.html').read()
for i,sc in enumerate(re.findall(r'<script>(.*?)</script>',s,re.S)):
    open(f'/tmp/sc{i}.js','w').write(sc); r=subprocess.run(['node','--check',f'/tmp/sc{i}.js'],capture_output=True,text=True)
    if r.returncode: print('SYNTAX ERROR script',i,r.stderr[:400]); sys.exit(1)
print('syntax ok')
PY
