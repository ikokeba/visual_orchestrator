#!/bin/sh
# 器具の絵を描く。透明の背景の PNG（絵に重ねる）と、three.js の場面に置ける GLB を出す。
# 使い方: sh render.sh devices/cgm.pipe out/cgm [--preview]
# 形の手がかり：器具の隣に <名前>.ref.json（実物の写真など。README「形の手がかり」）が無いと止まる。推測で形を作らない。
#   devices/PENDING.txt に名前がある器具（前から置いてある物）は、写真待ちの注意だけ出して描く。
set -eu
BOB=${BOB:-$HOME/.local/bin/bob}; SRC=$1; OUT=$2; shift 2
python3 - "$SRC" <<'PY'
import json, pathlib, sys
src = pathlib.Path(sys.argv[1]); name = src.stem; ref = src.with_name(name + ".ref.json")
pend = src.with_name("PENDING.txt")
pending = {l.split("#")[0].strip() for l in pend.read_text(encoding="utf-8").splitlines()} if pend.exists() else set()
if ref.exists():
    r = json.loads(ref.read_text(encoding="utf-8")); photo = r.get("photo", "")
    if not photo or not r.get("from"): sys.exit(f"形の手がかり {ref.name} に photo（写真のパス）と from（出どころ）を書く")
    if not (ref.parent / photo).exists() and not pathlib.Path(photo).exists(): print(f"注意: 形の手がかりの写真が手元に無い：{photo}（{ref.name} の出どころ：{r['from']}）")
    print(f"形の手がかり：{photo}（{r['from']}）")
elif name in pending:
    print(f"注意: {name} は形の手がかり（実物の写真）が無い。写真待ちの器具として描くが、資料に使う前に利用者に写真を頼み、{ref.name} を書いて形を直す")
else:
    sys.exit(f"形の手がかりが無いので止めました：{ref.name} が無い。推測で形を作らず、利用者に実物の写真（サンプル画像）を 1 問で頼み、"
             f"写真を置いて {ref.name} に {{\"photo\": \"写真のパス\", \"from\": \"利用者の写真\", \"note\": \"どこを写したか\"}} を書く（references/figure-craft.md §5）")
PY
mkdir -p "$(dirname "$OUT")"
"$BOB" eval --json --scene --out "$OUT.glb" --render "$OUT.png" "$@" "$SRC" > "$OUT.json"
python3 - "$OUT.json" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
if not d.get("ok"): sys.exit("bob が止まりました: " + str(d.get("error")))
for w in d.get("warnings", []): print("注意:", w)
print("書いた:", ", ".join(d.get("written", [])))
PY
