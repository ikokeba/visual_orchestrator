#!/usr/bin/env python3
"""ブルーム（光のにじみ）の既定の強さの検査。

利用者の直し（2026-12-03 入口の絵、2026-12-19 anatomy-bio の映像用）：「ブルームが強すぎる」。
決まり：映像用の 3D のブルームは弱め、強さ 0.25 前後（上限 0.3）。feedback-store にも同じ決まりがある。

テンプレートやスクリプトにある UnrealBloomPass( 解像度, 強さ, … ) の「強さ」と、
`CFG.bloom??x`・`bloom = x`（関数の既定値）の x を読み、0.3 を超えたら失敗にする。
数字でなく変数（例：bloom）を渡している所は、その変数の既定値の行で見る。
2026-12-21 の総点検で足した所：Python の後処理（`BLOOM = x`）と定義の JSON（`"bloom": x`）も読む。
ページの引数（?bloom=）や定義で上書きされても、各ページの側で 0.3 を上限に丸める。

使い方：python3 tools/check_bloom.py [--root リポジトリ] [--max 0.3]
終了コード：強すぎる所が 1 件でもあれば 1。
"""
import argparse, os, re, sys

SKIP_DIRS = {".git", "node_modules", "upstream", "__pycache__", "eval"}
EXTS = (".html", ".js", ".mjs", ".py", ".json")
PASS = re.compile(r"new\s+UnrealBloomPass\(\s*new\s+THREE\.Vector2\([^)]*\)\s*,\s*(Math\.min\([^)]*\)|[^,]+?)\s*,")
NUM = re.compile(r"^\+?\(?\s*(?:[A-Za-z_.]+\s*\?\?\s*)?(\d*\.?\d+)\s*\)?$")
DEFAULTS = re.compile(r"(?:CFG\.bloom\s*\?\?\s*|\bbloom\s*=\s*|\bBLOOM\s*=\s*|\"bloom\"\s*:\s*)(\d*\.\d+|\d+)")


def strength(expr):
    """UnrealBloomPass の強さの式から数値を取る（`.25`・`CFG.bloom??.25`・`Math.min(.3, CFG.bloom??.25)` など）。数でなければ None。"""
    e = expr.strip()
    mm = re.match(r"^Math\.min\((.*)\)$", e)
    if mm:
        vs = [strength(x) for x in mm.group(1).split(",")]
        vs = [v for v in vs if v is not None]
        return min(vs) if vs else None
    m = NUM.match(e)
    return float(m.group(1)) if m else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ap.add_argument("--max", type=float, default=0.3)
    a = ap.parse_args()
    bad, seen = [], 0
    for d, dirs, files in os.walk(a.root):
        dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
        for f in files:
            if not f.endswith(EXTS):
                continue
            p = os.path.join(d, f)
            try:
                lines = open(p, encoding="utf-8").read().splitlines()
            except (UnicodeDecodeError, OSError):
                continue
            if f.endswith(".py") and os.path.basename(f) == "check_bloom.py": continue
            for i, line in enumerate(lines, 1):
                vals = []
                for m in PASS.finditer(line):
                    v = strength(m.group(1))
                    if v is not None:
                        vals.append(v)
                if "bloom" in line.lower():
                    vals += [float(x) for x in DEFAULTS.findall(line)]
                for v in vals:
                    seen += 1
                    if v > a.max + 1e-9:
                        bad.append(f"{os.path.relpath(p, a.root)}:{i}: ブルームの強さ {v:g} が上限 {a.max:g} を超えている")
    for b in bad:
        print(b)
    print(f"ブルームの強さを {seen} か所読んだ。強すぎる所 {len(bad)} 件")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
