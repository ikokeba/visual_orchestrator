#!/usr/bin/env python3
"""release.py — 配下のスキルを配布用の zip にまとめる（visual-orchestrator）。

  python3 scripts/release.py --root <スキルの並ぶフォルダ> --version 2026.11.14 [--out dist] [--note "変更の要約"] [--base 既存のフルセットの中身]

やること：
  1. 共通の部品（kit）を、使うスキルの scripts/ に配る。kit が唯一の元。スキルの側の写しは直さない。
  2. 各スキルに VERSION を書き、visual-orchestrator/CHANGELOG.md に版と要約を足す（--note を渡したとき）。
  3. 作業中のごみ（node_modules・__pycache__・site・out・shots・.hb-*・shot-*.png・*.zip）を除いて、スキルごとの zip と、フルセットの zip を作る。
     --base に、手を入れていないスキル（anatomy・diagram-design など）を含む既存のフルセットの中身を渡すと、それも入れる。
"""
import argparse, os, shutil, sys, zipfile, datetime, fnmatch
ap = argparse.ArgumentParser(); ap.add_argument("--root", required=True); ap.add_argument("--version", required=True); ap.add_argument("--out", default="dist"); ap.add_argument("--note"); ap.add_argument("--base")
a = ap.parse_args(); ROOT = os.path.abspath(a.root); KIT = os.path.join(ROOT, "visual-orchestrator", "kit")
# 共通の部品 → 配る先。表はリポジトリの tools/sync_copies.py が正（CI もそれで写しのずれを止める）。
# リポジトリの外（zip から）動かすときだけ、下の同じ表を使う。表を変えたら両方を同じに（check_skill_docs.py が見る）。
SHARE = {
    "fit.js": ["nn-arch", "anatomy-bio", "bio-micro"], "stage/stage.js": ["nn-arch", "anatomy-bio", "bio-micro"], "stage/stage.css": ["nn-arch", "anatomy-bio", "bio-micro"],
    "props3d/props3d.js": ["nn-arch", "anatomy-bio"], "svgzoom.js": ["nn-arch", "anatomy-bio", "bio-micro"], "record_page.js": ["nn-arch", "anatomy-bio", "bio-micro"], "still.js": ["nn-arch", "anatomy-bio", "bio-micro"],
    "textlint.mjs": ["motion-visual-handbook"], "terms.json": ["motion-visual-handbook"], "glyphs.js": ["motion-visual-handbook"], "biosig.js": ["motion-visual-handbook"],
    "brief.mjs": ["motion-visual-handbook"], "dbsave/overwrite.js": ["motion-visual-handbook"],
}
if os.path.exists(os.path.join(ROOT, "tools", "sync_copies.py")):
    sys.path.insert(0, os.path.join(ROOT, "tools")); import sync_copies; SHARE = sync_copies.SHARE
OWN = ["visual-orchestrator", "motion-visual-handbook", "nn-arch", "anatomy-bio", "bio-micro", "brain-bio"]
if "sync_copies" in sys.modules: OWN = sys.modules["sync_copies"].OWN
SKIP_DIR = {"node_modules", "__pycache__", "site", "out", "shots", ".git"}; SKIP_PAT = [".hb-*", "shot-*.png", "*.zip", "*.pyc", ".DS_Store"]
n = 0
for src, skills in SHARE.items():
    for s in skills:
        d = os.path.join(ROOT, s, "scripts", os.path.basename(src))
        if os.path.isdir(os.path.dirname(d)):
            b = open(os.path.join(KIT, src), "rb").read()
            if not os.path.exists(d) or open(d, "rb").read() != b: open(d, "wb").write(b); n += 1
print(f"共通の部品を配った：書き換え {n} 個")
for s in OWN:
    if os.path.isdir(os.path.join(ROOT, s)): open(os.path.join(ROOT, s, "VERSION"), "w").write(a.version + "\n")
if a.note:
    p = os.path.join(ROOT, "visual-orchestrator", "CHANGELOG.md"); old = open(p, encoding="utf-8").read() if os.path.exists(p) else "# 変更履歴\n"
    head, _, rest = old.partition("\n"); open(p, "w", encoding="utf-8").write(f"{head}\n\n## {a.version}\n\n{a.note.strip()}\n{rest}")
def skip(name, isdir): return (isdir and name in SKIP_DIR) or any(fnmatch.fnmatch(name, p) for p in SKIP_PAT)
def add(z, folder, arc):
    for dp, dn, fn in os.walk(folder, followlinks=True):
        dn[:] = [d for d in dn if not skip(d, True)]
        for f in sorted(fn):
            if not skip(f, False): z.write(os.path.join(dp, f), os.path.join(arc, os.path.relpath(os.path.join(dp, f), folder)))
os.makedirs(os.path.join(a.out, "upload"), exist_ok=True); names = []
for s in OWN:
    src = os.path.join(ROOT, s)
    if not os.path.isdir(src): print("無い：", s); continue
    with zipfile.ZipFile(os.path.join(a.out, "upload", s + ".zip"), "w", zipfile.ZIP_DEFLATED) as z: add(z, src, s)
    names.append(s)
full = os.path.join(a.out, f"claude-visual-skills-{a.version}.zip")
with zipfile.ZipFile(full, "w", zipfile.ZIP_DEFLATED) as z:
    for s in names: add(z, os.path.join(ROOT, s), os.path.join("claude-visual-skills", s))
    if a.base:
        for s in sorted(os.listdir(a.base)):
            p = os.path.join(a.base, s)
            if s in names: continue
            if os.path.isdir(p): add(z, p, os.path.join("claude-visual-skills", s)); names.append(s)
            elif s == "README.md": z.write(p, "claude-visual-skills/README.md")
print(f"版 {a.version}：{', '.join(names)}"); print("  個別：", os.path.join(a.out, "upload")); print("  フルセット：", full, f"{os.path.getsize(full) // 1024} KB")
