#!/bin/bash
# 使い方: bash make_final.sh <k2|k5|k10> <作業フォルダ（three/ がある。無ければ npm pack three@0.160.0 を展開して three/ に）>
# 出力: entry-v5/<k>/<k>_s1.png（1400×800）と <k>_s1n.png（600×1060）。データは <k>/ の *data.py で作った JSON（<作業>/<k>.json）。
set -e
H=$(cd "$(dirname "$0")" && pwd); K=$1; W=$2; O=$H/../$K
bash $H/build_site.sh $O $W $W/$K.json >/dev/null
DSF=2 node $H/shoot.mjs $W/site_$K $W/${K}_w2.png wide; DSF=2 node $H/shoot.mjs $W/site_$K $W/${K}_n2.png narrow
python3 -c "
from PIL import Image
Image.open('$W/${K}_w2.png').convert('RGB').resize((1400,800),Image.LANCZOS).save('$O/${K}_s1.png')
Image.open('$W/${K}_n2.png').convert('RGB').resize((600,1060),Image.LANCZOS).save('$O/${K}_s1n.png')"
echo ok $O
