#!/bin/sh
# 器具の絵を描く。透明の背景の PNG（絵に重ねる）と、three.js の場面に置ける GLB を出す。
# 使い方: sh render.sh devices/cgm.pipe out/cgm [--preview]
set -eu
BOB=${BOB:-$HOME/.local/bin/bob}; SRC=$1; OUT=$2; shift 2
mkdir -p "$(dirname "$OUT")"
"$BOB" eval --json --scene --out "$OUT.glb" --render "$OUT.png" "$@" "$SRC" > "$OUT.json"
python3 - "$OUT.json" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
if not d.get("ok"): sys.exit("bob が止まりました: " + str(d.get("error")))
for w in d.get("warnings", []): print("注意:", w)
print("書いた:", ", ".join(d.get("written", [])))
PY
