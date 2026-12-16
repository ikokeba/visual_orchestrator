#!/bin/bash
# k1 の核の図を最初から作る。使い方：bash build.sh [作業フォルダ]（既定 ./work）→ <作業>/out/k1_core.png（横 1400）・k1_core_n.png（横 600）
# 要る物：python3（numpy・scipy・matplotlib）、node と playwright と Chromium、ネット（three と KaTeX を CDN から読む。閉じた環境は THREE・KATEX を渡す）
set -e
H=$(cd "$(dirname "$0")" && pwd); K=$(cd "$H/../../.." && pwd); W=$(mkdir -p "${1:-$H/work}" && cd "${1:-$H/work}" && pwd)

python3 "$H/gen_data.py" "$W"                                   # 数値（見本の値と違えば止まる）
python3 "$K/corefig/stackplot.py" "$W/stack.json" "$W/parts"     # 段ごとの波形（平面）
rm -rf "$W/site"; python3 "$K/scene3d/build_page.py" --def "$H/scene.json" ${BIO:+--bio "$BIO"} --out "$W/site" ${THREE:+--three "$THREE"} >/dev/null
node "$K/illust.mjs" "$W/site/index.html" --out "$W/scene" --set '{"view":"3d","az":-33,"el":11}' --anchors el1,el2,el3,mon,p.heart --size 1600x1200 --pad 8
node "$K/corefig/corefig.mjs" "$H/k1.corefig.json" --assets "$W" --out "$W/out"
