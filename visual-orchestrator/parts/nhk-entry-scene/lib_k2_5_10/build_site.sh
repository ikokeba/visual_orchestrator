#!/bin/bash
# 使い方: bash build_site.sh <論文フォルダ（k2 など。page.tpl.html がある）> <作業フォルダ（three/ がある）> [追加でコピーするファイル...]
# three@0.160.0 は `npm pack three@0.160.0 && tar xzf three-0.160.0.tgz` で作った package/ を <作業>/three に置く。出力：<作業>/site_<名前>/
set -e
H=$(cd "$(dirname "$0")" && pwd); K=$(cd "$1" && pwd); D=$(cd "$2" && pwd); N=$(basename $K); S=$D/site_$N; shift 2
BIO=/home/user/visual_orchestrator/anatomy-bio; P3=/mnt/project-files/skill-fixes/work/visual-orchestrator/kit/props3d/props3d.js
mkdir -p $S/data; cp $K/page.tpl.html $S/index.html; cp $H/nhk_lib.js $H/nhk.css $S/; cp $P3 $S/props3d.js
[ -e $S/three ] || ln -s $D/three $S/three
if grep -q biobody $K/page.tpl.html; then cp $BIO/scripts/biobody.js $BIO/assets/scene_meta.json $S/; [ -f $S/data/body.glb.txt ] || base64 -w0 $BIO/assets/body.glb > $S/data/body.glb.txt; fi
for f in "$@"; do cp $f $S/; done
echo $S
