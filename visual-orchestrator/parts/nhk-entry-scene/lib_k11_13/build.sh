#!/bin/bash
# 使い方: bash build.sh <k11|k12|k13>   → ../<k>/site を作り、wide と narrow を撮って ../<k>/<k>_s1.png と <k>_s1n.png に出す
set -e
H=$(cd "$(dirname "$0")" && pwd); K=$1; D=$H/../$K; S=$D/site
THREE=/mnt/project-files/famous-papers/entry-v4/proposals/k4/three_pkg
KIT=/home/user/visual_orchestrator/visual-orchestrator/kit
mkdir -p $S/three/build $S/three/examples
[ -f $S/three/build/three.module.js ] || { cp $THREE/build/three.module.js $S/three/build/; cp -r $THREE/examples/jsm $S/three/examples/; }
cp $H/index.tpl.html $S/index.html; cp $H/nhk_lib.js $S/; cp $KIT/props3d/props3d.js $S/; cp $D/scene_$K.js $S/scene.js; [ -f $D/data.json ] && cp $D/data.json $S/
export NODE_PATH=/opt/node22/lib/node_modules
for L in ${2:-wide narrow}; do
  if [ $L = wide ]; then O=$D/${K}_s1.png; else O=$D/${K}_s1n.png; fi
  node $H/shoot.mjs $S $O $L
done
