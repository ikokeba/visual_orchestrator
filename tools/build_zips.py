#!/usr/bin/env python3
"""スキルごとに dist/<スキル>.zip を作り、claude.ai に登録できる形か検査する。

  python3 tools/build_zips.py                 全スキル
  python3 tools/build_zips.py --only anatomy  指定だけ
  python3 tools/build_zips.py --check-only    作らずに、dist/ の zip だけ検査

claude.ai の決まり（2026-12 にエラーで確認）：
  - zip の中の SKILL.md はちょうど 1 個（他者作スキルの upstream/SKILL.md は setup.py が PROCEDURE.md に変えて置く）
  - ファイルは 200 個以下
規則（tools/zip_rules.json）：drop＝zip に入れない、bundle＝ファイルの多いフォルダを 1 つの tar.gz にまとめる。
検査に落ちたら、zip は残さず、終了コード 1 で終わる。
"""
import argparse, fnmatch, gzip, io, json, sys, tarfile, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_PARTS = {".git", "node_modules", "__pycache__", ".DS_Store"}
KEEP_PLAIN = lambda name: name.upper().startswith("README")


def listing(skill_dir):
    out = []
    for p in sorted(skill_dir.rglob("*")):
        rel = p.relative_to(skill_dir)
        if any(x in SKIP_PARTS for x in rel.parts) or p.is_symlink() or not p.is_file():
            continue
        out.append(rel.as_posix())
    return out


def make_bundle(skill_dir, d, members):
    """members を d/_bundle.tar.gz にまとめたバイト列（毎回同じ中身になるよう時刻・持ち主を固定）。"""
    buf = io.BytesIO()
    with gzip.GzipFile(fileobj=buf, mode="wb", mtime=0) as gz:
        with tarfile.open(fileobj=gz, mode="w") as tf:
            for rel in members:
                data = (skill_dir / rel).read_bytes()
                ti = tarfile.TarInfo(Path(rel).relative_to(d).as_posix())
                ti.size, ti.mtime, ti.mode, ti.uid, ti.gid = len(data), 0, 0o644, 0, 0
                tf.addfile(ti, io.BytesIO(data))
    return buf.getvalue()


def plan(skill_dir, rules):
    """zip に入れるものを返す：({zip内の道: 元ファイルの相対パス}, {zip内の道: バイト列}, 説明の行)。"""
    files = listing(skill_dir)
    notes = []
    for pat in rules.get("drop", []):
        hit = [f for f in files if fnmatch.fnmatch(f, pat)]
        if hit:
            notes.append(f"入れない：{pat}（{len(hit)} 個）")
        files = [f for f in files if f not in hit]
    extra = {}
    for b in rules.get("bundle", []):
        dirs = sorted({p.relative_to(skill_dir).as_posix() for p in skill_dir.glob(b["dirs"]) if p.is_dir()})
        for d in dirs:
            keep = b.get("keep", [])          # 深い所でも外に残すファイルの名前（README など）
            members = [f for f in files if f.startswith(d + "/") and not (Path(f).parent.as_posix() == d and KEEP_PLAIN(Path(f).name))
                       and not any(fnmatch.fnmatch(Path(f).name, k) for k in keep)]
            total = sum(1 for f in files if f.startswith(d + "/"))
            if total < b["min_files"] or len(members) < 2:
                continue
            extra[d + "/_bundle.tar.gz"] = make_bundle(skill_dir, d, members)
            files = [f for f in files if f not in members]
            notes.append(f"まとめた：{d}（{len(members)} 個 → _bundle.tar.gz）")
    if any(k.endswith("_bundle.tar.gz") for k in extra):
        lines = ["# まとめたフォルダ（zip 版だけ）", "",
                 "claude.ai は 1 つの zip に 200 ファイルまでなので、次のフォルダは中身を `_bundle.tar.gz` に束ねた（README は外に残してある）。",
                 "使うときは、そのフォルダで `tar xzf _bundle.tar.gz` と展開する。", ""]
        lines += [f"- `{k.rsplit('/', 1)[0]}/`" for k in sorted(extra)]
        extra["BUNDLED.md"] = ("\n".join(lines) + "\n").encode("utf-8")
    return files, extra, notes


def inspect_zip(z):
    """zip を検査して、問題の一覧を返す。"""
    problems = []
    with zipfile.ZipFile(z) as zf:
        names = [i.filename for i in zf.infolist() if not i.is_dir()]
    skill_md = [n for n in names if Path(n).name == "SKILL.md"]
    if len(skill_md) != 1:
        problems.append(f"SKILL.md が {len(skill_md)} 個（1 個だけ）：{skill_md}")
    elif skill_md[0].count("/") != 1:
        problems.append(f"SKILL.md が <スキル>/ の直下にない：{skill_md[0]}")
    if len(names) > 200:
        problems.append(f"ファイルが {len(names)} 個（200 個以下）")
    tops = {n.split("/")[0] for n in names}
    if len(tops) != 1:
        problems.append(f"最上位のフォルダが 1 つではない：{sorted(tops)}")
    return problems, len(names), sum(1 for n in names if Path(n).name == "SKILL.md")


def main(only=None, check_only=False):
    if not check_only:  # 共通の部品の写しを kit と同じにしてから zip にする
        import sync_copies
        print(f"共通の部品を配った：書き換え {sync_copies.sync()} 個")
    rules = json.loads((ROOT / "tools" / "zip_rules.json").read_text(encoding="utf-8"))
    out = ROOT / "dist"
    out.mkdir(exist_ok=True)
    ledger = {s["skill"] for s in json.loads((ROOT / "upstreams.json").read_text(encoding="utf-8"))["skills"]}
    dirs = sorted(p.parent for p in ROOT.glob("*/SKILL.md"))
    if only:
        dirs = [d for d in dirs if d.name in only]
    bad = 0
    print(f"{'スキル':26}{'ファイル':>8}{'SKILL.md':>10}{'容量':>9}  結果")
    for d in dirs:
        z = out / f"{d.name}.zip"
        r = rules["skills"].get(d.name, {})
        if not check_only:
            if d.name in ledger and not (d / "upstream").is_dir():
                print(f"{d.name:26} upstream/ が無い。先に python3 tools/setup.py --only {d.name}")
                bad += 1
                continue
            files, extra, notes = plan(d, r)
            tmp = z.with_suffix(".zip.tmp")
            with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zf:
                for rel in files:
                    zf.write(d / rel, f"{d.name}/{rel}")
                for rel, data in sorted(extra.items()):
                    zf.writestr(zipfile.ZipInfo(f"{d.name}/{rel}", (2020, 1, 1, 0, 0, 0)), data, zipfile.ZIP_DEFLATED)
            problems, n, nsk = inspect_zip(tmp)
            if problems:
                tmp.unlink()
                if z.exists():
                    z.unlink()
            else:
                tmp.replace(z)
        else:
            if not z.exists():
                continue
            notes = []
            problems, n, nsk = inspect_zip(z)
        size = z.stat().st_size / 1e6 if z.exists() else 0
        print(f"{d.name:26}{n:>8}{nsk:>10}{size:>7.1f}MB  {'NG ' + '; '.join(problems) if problems else 'OK'}")
        for line in notes:
            print(f"{'':26}  └ {line}")
        bad += bool(problems)
    print("\n全部 OK（claude.ai の 2 つの決まりを満たす）" if not bad else f"\n{bad} 個が NG")
    return 1 if bad else 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", nargs="+")
    ap.add_argument("--check-only", action="store_true")
    a = ap.parse_args()
    sys.exit(main(a.only, a.check_only))
