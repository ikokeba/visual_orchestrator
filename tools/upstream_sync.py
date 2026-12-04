#!/usr/bin/env python3
"""他者作スキルの新しい版を、検査して問題が無ければ自動で台帳に取り込む（週 1 の Actions が呼ぶ）。

流れ（スキルごと）：
  1. 元に新しい版があるか調べる（tools/setup.py --check と同じ）
  2. 台帳の版（旧）と最新（新）を取り、差分を機械で検査する
       - 隠し文字（ゼロ幅・方向制御・タグ文字）が増えていないか
       - 通信・実行の呼び出し（urlopen・subprocess・eval・curl など）がスクリプトで増えていないか
       - 実行ファイル（.exe・.dll・.so・.jar・.wasm など）が増えていないか
       - LICENSE と帰属ファイルが変わっていないか
       - 容量が急に増えていないか
       - 入口の SKILL.md・README が参照する upstream/ のファイルが、新しい版にも残っているか
  3. 全部通れば、台帳（upstreams.json）の commit・指紋を新しい版に更新し、UPSTREAM_LOG.md に記録する
     1 つでも引っかかれば、取り込まず（台帳は変えない）、理由を結果に出す。人が見て決める

結果は sync-result.json（取り込んだ物・保留した物・移動の疑い）と、UPSTREAM_LOG.md に出る。
このスクリプトは git commit や push はしない（Actions 側がする）。取ってきたコードは実行しない。

使い方：python3 tools/upstream_sync.py [--dry-run] [--only 名前 ...] [--out sync-result.json]
"""
import argparse, datetime, importlib.util, json, re, shutil, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("vo_setup", HERE / "setup.py")
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)
ROOT = S.ROOT
LOG = ROOT / "UPSTREAM_LOG.md"

CODE_SUFFIX = {".py", ".js", ".mjs", ".cjs", ".ts", ".sh", ".bash", ".ps1", ".bat", ".cmd"}
BIN_SUFFIX = {".exe", ".dll", ".so", ".dylib", ".bin", ".jar", ".wasm", ".pyc", ".msi", ".apk", ".node"}
RISK = re.compile(
    r"urlopen|urllib\.request|http\.client|requests\.(get|post|put)|socket\.|ftplib|smtplib|paramiko"
    r"|subprocess\.|os\.system|os\.popen|os\.exec|\beval\(|\bexec\(|__import__|child_process|\bspawn\(|execSync"
    r"|\bfetch\(|XMLHttpRequest|\bcurl\b|\bwget\b|pip install|npm install|npx |Invoke-WebRequest|\.ssh\b|id_rsa"
)
HIDDEN = re.compile("[​-‏‪-‮⁠-⁤﻿\U000e0000-\U000e007f]")
REF_UPSTREAM = re.compile(r"upstream/([A-Za-z0-9_./-]+)")
REF_SCRIPT = re.compile(r"\b(scripts/[A-Za-z0-9_.-]+\.(?:py|mjs|js|sh))")


def read_text(p):
    try:
        return p.read_text(encoding="utf-8")
    except Exception:
        return None


def snapshot(entry, ref):
    """元の ref を取って、置くファイルの {相対パス: 一時の実ファイル} と commit・指紋を返す。"""
    tmp = Path(tempfile.mkdtemp(prefix="vo-sync-"))
    got = S.fetch(entry["repo"], ref, tmp)
    files = S.collect(tmp, tmp, entry)
    return tmp, files, got, S.tree_hash(files)


def risk_count(files):
    n = 0
    for rel, p in files.items():
        if Path(rel).suffix.lower() in CODE_SUFFIX:
            t = read_text(p)
            if t:
                n += len(RISK.findall(t))
    return n


def referenced_paths(skill):
    """入口の SKILL.md・README が upstream/ 配下として参照するファイル（相対パス）を集める。"""
    refs = set()
    for name in ("SKILL.md", "README.md"):
        t = read_text(ROOT / skill / name) or ""
        for m in REF_UPSTREAM.findall(t):
            m = m.rstrip(".,;:)、。」`")
            if m and "*" not in m and not m.endswith("…"):
                refs.add("SKILL.md" if m == "PROCEDURE.md" else m.rstrip("/"))   # 置くとき SKILL.md → PROCEDURE.md に改名している
        for m in REF_SCRIPT.findall(t):
            refs.add(m)
    return refs


def audit(entry, old, new):
    """問題の一覧（空なら通過）と、変更の数を返す。"""
    problems = []
    added = sorted(set(new) - set(old))
    removed = sorted(set(old) - set(new))
    changed = sorted(r for r in set(new) & set(old) if old[r].read_bytes() != new[r].read_bytes())
    stats = {"added": len(added), "changed": len(changed), "removed": len(removed)}

    # 隠し文字
    hid = []
    for rel in added + changed:
        t = read_text(new[rel])
        if t and HIDDEN.search(t):
            hid.append(rel)
    if hid:
        problems.append(f"隠し文字（ゼロ幅・方向制御・タグ文字）がある：{', '.join(hid[:5])}")

    # 通信・実行
    ro, rn = risk_count(old), risk_count(new)
    if rn > ro:
        problems.append(f"スクリプトの通信・実行の呼び出しが増えた（{ro} → {rn} か所）。中身を人が読む")

    # 実行ファイル
    binaries = [r for r in added if Path(r).suffix.lower() in BIN_SUFFIX]
    if binaries:
        problems.append(f"実行ファイルが増えた：{', '.join(binaries[:5])}")

    # 許可・帰属
    for name in ["LICENSE"] + list(entry.get("root_files", [])) + [r for r in new if "LICENSE" in Path(r).name.upper()]:
        if name in old and name in new and old[name].read_bytes() != new[name].read_bytes():
            problems.append(f"許可・帰属のファイルが変わった：{name}")
        if name in new and name not in old:
            problems.append(f"許可・帰属のファイルが増えた：{name}")
    if "LICENSE" in old and "LICENSE" not in new:
        problems.append("LICENSE が無くなった")

    # 容量
    so, sn = sum(p.stat().st_size for p in old.values()), sum(p.stat().st_size for p in new.values())
    if sn > so * 1.5 and sn - so > 2_000_000:
        problems.append(f"容量が急に増えた（{so/1e6:.1f} MB → {sn/1e6:.1f} MB）")

    # 入口の参照が壊れていないか
    missing = []
    for ref in sorted(referenced_paths(entry["skill"])):
        if ref in new or any(r.startswith(ref + "/") for r in new):
            continue
        if ref in old or any(r.startswith(ref + "/") for r in old):
            missing.append(ref)
    if missing:
        problems.append(f"入口が参照するファイルが新しい版に無い：{', '.join(missing[:6])}")
    return problems, stats


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true", help="検査だけして、台帳・置き場・記録は変えない")
    ap.add_argument("--only", nargs="+")
    ap.add_argument("--out", default="sync-result.json")
    args = ap.parse_args()

    data = S.load()
    entries = [e for e in data["skills"] if not args.only or e["skill"] in args.only]
    today = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    result = {"date": today, "imported": [], "held": [], "moved": [], "latest": [], "pending": []}
    log_rows = []

    for e in entries:
        c = S.run_check(e)
        name = e["skill"]
        if c.get("moved_pending"):
            if c["moved_target_public"]:
                result["moved"].append({"skill": name, "repo": e.get("moved_to", e["repo"]), "head": "-", "subject": "移動先が公開された。台帳の repo・subdir・commit を差し替える"})
                print(f"{name}：移動先が公開された。人が台帳を差し替える")
            else:
                result["pending"].append(name)
                print(f"{name}：移動待ち（移動先は未公開）。スキップ")
            continue
        if c["path_missing_at_head"]:
            result["moved"].append({"skill": name, "repo": e["repo"], "head": c["head"], "subject": c["head_subject"]})
            print(f"{name}：元の置き場から消えた（移動？）。人が確かめる")
            continue
        if not c["skill_changed"]:
            result["latest"].append(name)
            print(f"{name}：最新")
            continue
        print(f"{name}：新しい版 {e['commit'][:7]} → {c['head'][:7]}。検査する")
        t_old, old, _, _ = snapshot(e, e["commit"])
        t_new, new, got, digest = snapshot(e, "HEAD")
        problems, stats = audit(e, old, new)
        row = {"skill": name, "from": e["commit"], "to": got, "stats": stats, "subject": c["head_subject"], "problems": problems}
        if problems:
            result["held"].append(row)
            print("  保留：" + " / ".join(problems))
            log_rows.append(f"| {today} | {name} | {e['commit'][:7]} → {got[:7]} | +{stats['added']} ~{stats['changed']} -{stats['removed']} | **保留** {'；'.join(problems)} | {c['head_subject'][:50]} |")
        else:
            print("  通過。取り込む")
            if not args.dry_run:
                S.install(e, new, ROOT / name / "upstream")
                e["commit"], e["tree_sha256"], e["pinned_on"] = got, digest, today
            result["imported"].append(row)
            log_rows.append(f"| {today} | {name} | {e['commit'][:7] if args.dry_run else row['from'][:7]} → {got[:7]} | +{stats['added']} ~{stats['changed']} -{stats['removed']} | 自動で取り込み（検査 6 項目すべて通過） | {c['head_subject'][:50]} |")
        shutil.rmtree(t_old, ignore_errors=True)
        shutil.rmtree(t_new, ignore_errors=True)

    if not args.dry_run and result["imported"]:
        (ROOT / "upstreams.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if log_rows and not args.dry_run:
        head = ("# 他者作スキルの取り込みの記録\n\n週 1 の Actions（`.github/workflows/upstream-sync.yml`）と手作業の取り込みの記録。"
                "保留の物は、人が確かめるまで台帳の版のまま。\n\n| 日付 | スキル | 版 | ファイル | 結果 | 元の最新の題 |\n|---|---|---|---|---|---|\n")
        old_rows = ""
        if LOG.exists():
            txt = LOG.read_text(encoding="utf-8")
            old_rows = txt.split("|---|---|---|---|---|---|\n", 1)[1] if "|---|---|---|---|---|---|\n" in txt else ""
        LOG.write_text(head + "\n".join(log_rows) + "\n" + old_rows, encoding="utf-8")
    Path(args.out).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"取り込み {len(result['imported'])} 件、移動待ち {len(result['pending'])} 件、保留 {len(result['held'])} 件、移動の疑い {len(result['moved'])} 件、最新 {len(result['latest'])} 件")


if __name__ == "__main__":
    main()
