#!/usr/bin/env python3
"""評価の組：結果を持ち運べる形にまとめる（公開リポジトリに置く前提）。

使い方:
    python3 eval/pack.py eval/out/<label>        # → eval/results/<label>/

- 自分のホームフォルダの場所とユーザー名は「~」「USER」に置き換える。
- 記録（turnN.jsonl）は gzip で縮める。
- 成果物は deck.json・HTML（3 MB 未満）・画像（2 MB 未満）だけ入れる。
- 入れなかったファイルは skipped.txt に名前だけ書く。
"""
from __future__ import annotations

import getpass
import gzip
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
TEXT_EXT = {".txt", ".json", ".md", ".csv", ".html", ".jsonl"}
KEEP = {".html": 3_000_000, ".png": 2_000_000, ".jpg": 2_000_000, ".jpeg": 2_000_000, ".svg": 1_000_000,
        ".json": 2_000_000, ".md": 500_000}
SKIP_DIRS = {"node_modules", "vendor", ".git", "upstream"}


def redact(s: str) -> str:
    home = str(Path.home())
    user = getpass.getuser()
    for h in {home, home.replace("\\", "/"), home.replace("\\", "\\\\")}:
        s = s.replace(h, "~")
    if len(user) >= 3:
        s = s.replace(user, "USER")
    return s


def copy_text(src: Path, dst: Path, gz: bool = False) -> None:
    s = redact(src.read_text(encoding="utf-8", errors="replace"))
    dst.parent.mkdir(parents=True, exist_ok=True)
    if gz:
        with gzip.open(str(dst) + ".gz", "wt", encoding="utf-8") as f:
            f.write(s)
    else:
        dst.write_text(s, encoding="utf-8")


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1]).resolve()
    dst = HERE / "results" / src.name
    if dst.exists():
        shutil.rmtree(dst)
    skipped = []
    for p in sorted(src.rglob("*")):
        if not p.is_file() or any(part in SKIP_DIRS for part in p.parts):
            continue
        rel = p.relative_to(src)
        out = dst / rel
        in_work = "work" in rel.parts
        if not in_work:
            if p.suffix == ".jsonl":
                copy_text(p, out, gz=True)
            elif p.suffix in TEXT_EXT:
                copy_text(p, out)
            continue
        lim = KEEP.get(p.suffix.lower())
        if lim is None or p.stat().st_size >= lim:
            skipped.append(f"{rel.as_posix()}\t{p.stat().st_size}")
            continue
        if p.suffix in TEXT_EXT:
            copy_text(p, out)
        else:
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, out)
    (dst / "skipped.txt").write_text("\n".join(skipped) + "\n", encoding="utf-8")
    total = sum(f.stat().st_size for f in dst.rglob("*") if f.is_file())
    print(f"まとめました: {dst}（{total/1e6:.1f} MB、入れなかったファイル {len(skipped)} 個）")
    if total > 80e6:
        print("注意：80 MB を超えています。push の前に画像を減らしてください。")


if __name__ == "__main__":
    main()
