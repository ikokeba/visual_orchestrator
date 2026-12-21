#!/usr/bin/env python3
"""自分たちのスキル（tools/sync_copies.py の OWN）の VERSION を 1 つの版にそろえる。
  python3 tools/bump_version.py              visual-orchestrator/VERSION の版を全部に書く
  python3 tools/bump_version.py 2026.12.22   その版を全部に書く
CHANGELOG（visual-orchestrator/CHANGELOG.md）は手で足す。check_skill_docs.py（CI）が、版がそろっているかを見る。
2026-12-21 の総点検：配下のスキルの VERSION が 2026.12.04 のまま、中身だけ変わっていた。"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import sync_copies
ROOT = sync_copies.ROOT
v = sys.argv[1] if len(sys.argv) > 1 else (ROOT / "visual-orchestrator" / "VERSION").read_text().strip()
n = 0
for s in sync_copies.OWN:
    f = ROOT / s / "VERSION"
    if (ROOT / s).is_dir() and (not f.exists() or f.read_text().strip() != v): f.write_text(v + "\n"); n += 1
print(f"版 {v} を {len(sync_copies.OWN)} スキルにそろえた（書き換え {n} 個）")
