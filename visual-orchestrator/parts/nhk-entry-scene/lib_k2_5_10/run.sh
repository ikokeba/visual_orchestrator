#!/bin/bash
# 使い方: bash run.sh <k2|k5|k10> <作業フォルダ> [wide|narrow ...]   build してから撮る（作業フォルダ/<k>_w.png, _n.png）
H=$(cd "$(dirname "$0")" && pwd); K=$1; W=$2; shift 2; bash $H/build_site.sh $H/../$K $W $W/$K.json >/dev/null
for m in ${@:-wide narrow}; do node $H/shoot.mjs $W/site_$K $W/${K}_${m:0:1}.png $m; done
