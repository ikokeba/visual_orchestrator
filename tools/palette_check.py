#!/usr/bin/env python3
"""役目の色（FIGURE_RULES C2：真値＝墨・推定＝橙・補助＝青・当てはめ＝緑・基準＝灰）が、
静止画（kit/dataplots/dataplots.py）と操作版（kit/mathplot.js の明るい面）でそろっているかを見る。
2026-12-21 の総点検で、同じ役目の色が静止画と操作版で違っていた（橙 #c8571b と #eb6834 など）。
使い方：python3 tools/palette_check.py   終了コード：ずれがあれば 1。"""
import pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
K = ROOT / "visual-orchestrator" / "kit"
py = (K / "dataplots" / "dataplots.py").read_text(encoding="utf-8")
m = re.search(r'^INK, MUTE, EST, BASE, AUX, FIT, BAND, HIST = (.+)$', py, re.M)
v = [x.strip().strip('"') for x in m.group(1).split(",")]
st = dict(zip(["ink", "mute", "est", "base", "aux", "fit", "band", "hist"], v))
st["grid"] = re.search(r'^GRID = "([^"]+)"', py, re.M).group(1)
js = (K / "mathplot.js").read_text(encoding="utf-8")
light = re.search(r'\.vz\{([^}]+)\}', js).group(1)
var = dict(re.findall(r'--viz-([\w]+):(#[0-9a-fA-F]+)', light))
pairs = [("墨（真値・主）", st["ink"], var["ink"]), ("推定（橙）", st["est"], var["s2"]), ("補助（青）", st["aux"], var["s1"]),
         ("当てはめ（緑）", st["fit"], var["s3"]), ("基準（灰）", st["base"], var["muted"]), ("格子", st["grid"], var["grid"])]
bad = [(n, a, b) for n, a, b in pairs if a.lower() != b.lower()]
for n, a, b in bad: print(f"  [色のずれ] {n}：静止画 {a} ／ 操作版 {b}")
print(f"役目の色の検査：{len(pairs)} 組・ずれ {len(bad)} 件")
sys.exit(1 if bad else 0)
