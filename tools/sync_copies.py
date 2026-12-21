#!/usr/bin/env python3
"""kit の共通の部品を、各スキルの scripts/ の写しに配る（正は visual-orchestrator/kit/）。
claude.ai ではスキルを 1 つずつ入れるので、兄弟の kit が無いときのために写しを置く。写しは手で直さない。

  python3 tools/sync_copies.py          写しを kit と同じにする（書き換えた数を出す）
  python3 tools/sync_copies.py --check  写しと kit が違えば一覧を出し、終了コード 1（CI・check_skill_docs.py）

release.py と build_zips.py が、配ってから版を付け・zip を作る。表 SHARE に足せば、配る先と検査の両方に効く。
"""
import argparse, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
KIT = ROOT / "visual-orchestrator" / "kit"
# 自分たちで作っているスキル。版（VERSION）を 1 つにそろえる（tools/bump_version.py が書き、check_skill_docs.py が見る）
OWN = ["visual-orchestrator", "motion-visual-handbook", "nn-arch", "anatomy-bio", "bio-micro", "brain-bio"]
# kit の中の場所 → 写しを置くスキル（<スキル>/scripts/<名前>）
SHARE = {
    "fit.js": ["nn-arch", "anatomy-bio", "bio-micro"], "stage/stage.js": ["nn-arch", "anatomy-bio", "bio-micro"], "stage/stage.css": ["nn-arch", "anatomy-bio", "bio-micro"],
    "props3d/props3d.js": ["nn-arch", "anatomy-bio"], "svgzoom.js": ["nn-arch", "anatomy-bio", "bio-micro"], "record_page.js": ["nn-arch", "anatomy-bio", "bio-micro"], "still.js": ["nn-arch", "anatomy-bio", "bio-micro"],
    "textlint.mjs": ["motion-visual-handbook"], "terms.json": ["motion-visual-handbook"], "glyphs.js": ["motion-visual-handbook"], "biosig.js": ["motion-visual-handbook"],
    "brief.mjs": ["motion-visual-handbook"], "dbsave/overwrite.js": ["motion-visual-handbook"],
}


def pairs():
    for src, skills in SHARE.items():
        for s in skills:
            yield KIT / src, ROOT / s / "scripts" / pathlib.Path(src).name


def check():
    bad = []
    for a, b in pairs():
        if not b.parent.is_dir(): continue
        if not b.exists(): bad.append((a, b, "写しが無い"))
        elif a.read_bytes() != b.read_bytes(): bad.append((a, b, "中身が違う"))
    return bad


def sync():
    n = 0
    for a, b in pairs():
        if not b.parent.is_dir(): continue
        if not b.exists() or a.read_bytes() != b.read_bytes(): b.write_bytes(a.read_bytes()); n += 1
    return n


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--check", action="store_true"); a = ap.parse_args()
    if a.check:
        bad = check()
        for x, y, why in bad: print(f"  [写し] {y.relative_to(ROOT)}：{why}（正は {x.relative_to(ROOT)}。python3 tools/sync_copies.py で配る）")
        print(f"写しの検査：{sum(1 for _ in pairs())} 組・ずれ {len(bad)} 件"); return 1 if bad else 0
    print(f"共通の部品を配った：書き換え {sync()} 個"); return 0


if __name__ == "__main__": sys.exit(main())
