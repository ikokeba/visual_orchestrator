#!/bin/bash
# 入口の絵 k14（脳・認知科学）を brain-bio の脳で作り直す。作業は /tmp/b14、three.js は npm pack でローカルに置く（CDN は使えない環境）。
set -e
H=$(cd "$(dirname "$0")" && pwd); D=/tmp/b14; BB=${BB:?brain-bio のフォルダを BB で渡す}
mkdir -p $D && cd $D
[ -d package ] || { npm pack three@0.160.0 >/dev/null && tar xzf three-0.160.0.tgz; }
python3 $BB/scripts/build_page.py $H/scene14.json --out $D/site2 >/dev/null
cp -r $D/package $D/site2/three
python3 - <<'P'
p='/tmp/b14/site2/index.html'; s=open(p).read()
s=s.replace("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js","./three/build/three.module.js").replace("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/","./three/examples/jsm/")
s=s.replace("Math.min(2,devicePixelRatio)","Math.min(10,devicePixelRatio)").replace('window.__brain={','window.__THREE=THREE;window.__brain={cam,R,')
open(p,'w').write(s)
P
cp $H/render.mjs $D/render.mjs
node $D/render.mjs $D/full.png 90 80 1.5 2400 1100 2 0 45
python3 $H/crop.py ${OUT:-$D/k14_s1}
