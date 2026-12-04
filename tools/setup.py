#!/usr/bin/env python3
"""他者作スキルを、台帳 upstreams.json から元の GitHub に取りに行き、<スキル>/upstream/ に置く。

clone した直後に 1 回：  python3 tools/setup.py          （Windows は py -3 tools\\setup.py）

  既定           台帳の版（commit）で固定して取る。取ったあと内容の指紋（tree_sha256）を確かめる
  --latest       元の最新（既定のブランチの先頭）を取る。指紋は確かめない。台帳は書き換えない
  --update-lock  --latest と併せると、取った版と指紋を台帳に書く（差分を見てから commit する）
  --lock         台帳の版を取り直して、指紋だけ台帳に書く（初回用）
  --check        取らずに、元に新しい版があるかだけ調べる（週 1 の確認が使う）。--json で機械向けの出力
  --zip          できたスキルを dist/<スキル>.zip にする（自分用。公開しない）
  --only 名前    指定したスキルだけ（複数可）
  --dry-run      何をするかだけ表示する

安全のための決まり：
  - 取得元は https://github.com/ だけ。ほかの URL・ssh・file は台帳にあっても拒否する
  - 取ってきたコードは実行しない（コピーするだけ）。シンボリックリンクは拒否する
  - 置き先は <リポジトリ>/<スキル>/upstream/ に限る（外へ出る道は拒否する）
  - Python 3.8 以上の標準ライブラリと git だけで動く（pip install は要らない）
"""
import argparse, fnmatch, hashlib, json, os, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LEDGER = ROOT / "upstreams.json"
ALLOWED_PREFIX = "https://github.com/"
ZIP_SKIP = {".git", "node_modules", "__pycache__", ".DS_Store"}


def die(msg):
    print(f"エラー：{msg}", file=sys.stderr)
    sys.exit(1)


def git(args, cwd, check=True, capture=True):
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0", GIT_LFS_SKIP_SMUDGE="1")
    cmd = ["git", "-c", "protocol.allow=never", "-c", "protocol.https.allow=always",
           "-c", "core.symlinks=false"] + args
    r = subprocess.run(cmd, cwd=cwd, env=env, text=True,
                       stdout=subprocess.PIPE if capture else None,
                       stderr=subprocess.PIPE if capture else None)
    if check and r.returncode != 0:
        die(f"git {' '.join(args[:2])} が失敗：{(r.stderr or '').strip()[:300]}")
    return r


def load():
    try:
        data = json.loads(LEDGER.read_text(encoding="utf-8"))
    except Exception as e:
        die(f"台帳 upstreams.json を読めない：{e}")
    for s in data["skills"]:
        if not s["repo"].startswith(ALLOWED_PREFIX) or not s["repo"].endswith(".git"):
            die(f"{s['skill']}：取得元は {ALLOWED_PREFIX}…….git だけ（{s['repo']}）")
        if len(s["commit"]) != 40 or any(c not in "0123456789abcdef" for c in s["commit"]):
            die(f"{s['skill']}：commit は 40 桁の小文字 16 進で書く")
        if "/" in s["skill"] or s["skill"] in ("", ".", ".."):
            die(f"{s['skill']}：スキル名が不正")
        sub = s.get("subdir", "")
        if sub.startswith("/") or ".." in Path(sub).parts:
            die(f"{s['skill']}：subdir が不正")
    return data


def fetch(repo, ref, workdir):
    """repo の ref（40 桁の commit か HEAD）を 1 世代だけ取って checkout する。commit を返す。"""
    git(["init", "-q"], workdir)
    git(["remote", "add", "origin", repo], workdir)
    git(["fetch", "-q", "--depth", "1", "origin", ref], workdir)
    git(["checkout", "-q", "--detach", "FETCH_HEAD"], workdir)
    return git(["rev-parse", "HEAD"], workdir).stdout.strip()


def excluded(rel, patterns):
    return any(fnmatch.fnmatch(rel, p) for p in patterns)


def collect(src_root, repo_root, entry):
    """置くファイルの一覧 {相対パス: 元ファイル} を作る。危ない物は拒否する。"""
    files = {}
    base = (repo_root / entry.get("subdir", "")).resolve()
    if not base.is_dir() or not str(base).startswith(str(repo_root.resolve())):
        die(f"{entry['skill']}：subdir {entry.get('subdir')!r} が元に無い")
    for p in sorted(base.rglob("*")):
        if ".git" in p.relative_to(base).parts:
            continue
        if p.is_symlink():
            die(f"{entry['skill']}：シンボリックリンクがある（{p.relative_to(base)}）。拒否する")
        if p.is_file():
            rel = p.relative_to(base).as_posix()
            if not excluded(rel, entry.get("exclude", [])):
                files[rel] = p
    for name in entry.get("root_files", []):
        if "/" in name:
            die(f"{entry['skill']}：root_files は直下のファイル名だけ（{name}）")
        p = repo_root / name
        if p.is_symlink() or not p.is_file():
            die(f"{entry['skill']}：元のルートに {name} が無い")
        if name not in files:        # 本体のフォルダにあればそちらを優先
            files[name] = p
    return files


def tree_hash(files):
    h = hashlib.sha256()
    for rel in sorted(files):
        h.update(rel.encode("utf-8") + b"\0")
        h.update(hashlib.sha256(files[rel].read_bytes()).digest())
    return h.hexdigest()


def install(entry, files, dest):
    dest_resolved = dest.resolve()
    if dest_resolved.parent.parent != ROOT.resolve() or dest_resolved.name != "upstream":
        die(f"置き先が <リポジトリ>/<スキル>/upstream ではない：{dest}")
    if dest.exists():
        shutil.rmtree(dest)
    for rel, src in files.items():
        out = dest / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, out)


def run_get(entry, args, ledger_dirty):
    name, dest = entry["skill"], ROOT / entry["skill"] / "upstream"
    ref = "HEAD" if args.latest else entry["commit"]
    print(f"▶ {name}：{entry['repo']} の {'最新' if args.latest else entry['commit'][:7]}")
    if args.dry_run:
        return
    with tempfile.TemporaryDirectory(prefix="vo-up-") as tmp:
        tmp = Path(tmp)
        got = fetch(entry["repo"], ref, tmp)
        files = collect(tmp, tmp, entry)
        digest = tree_hash(files)
        if not args.latest and entry.get("tree_sha256") and digest != entry["tree_sha256"]:
            die(f"{name}：指紋が台帳と合わない（元が書き換わった可能性）。\n  台帳 {entry['tree_sha256']}\n  実際 {digest}")
        install(entry, files, dest)
    print(f"  置いた：{dest.relative_to(ROOT)}（{len(files)} ファイル、commit {got[:7]}、指紋 {digest[:12]}…）")
    if args.latest and got != entry["commit"]:
        print(f"  台帳の版 {entry['commit'][:7]} から {got[:7]} に変わった。入口の SKILL.md の参照を確かめる")
    if (args.lock or args.update_lock):
        if args.latest and not args.update_lock:
            pass
        else:
            entry["tree_sha256"] = digest
            if args.latest:
                entry["commit"] = got
            ledger_dirty[0] = True
    if entry.get("redistribute") is False:
        print(f"  ⚠ {name} は再配布できない物を含む（{', '.join(entry.get('restricted_paths', []))}）。"
              "このフォルダと zip は自分用。公開しない。")


def moved_target_public(entry):
    """移動先（moved_to）が匿名で読めるか（公開されたか）。"""
    url = entry.get("moved_to", "")
    if not url.startswith(ALLOWED_PREFIX) or not url.endswith(".git"):
        return False
    with tempfile.TemporaryDirectory(prefix="vo-mv-") as tmp:
        r = git(["ls-remote", "--exit-code", url, "HEAD"], tmp, check=False)
    return r.returncode == 0


def run_check(entry):
    """元に新しい版があるか。skill の中身（subdir）が変わったかまで見る。"""
    if entry.get("status") == "moved-pending":
        public = moved_target_public(entry)
        return {"skill": entry["skill"], "pinned": entry["commit"], "head": entry["commit"],
                "pinned_fetchable": True, "path_missing_at_head": False, "skill_changed": False,
                "moved_pending": True, "moved_target_public": public,
                "head_subject": "移動先が公開された。台帳を差し替える" if public else "移動待ち（移動先は未公開）",
                "repo": entry["repo"]}
    with tempfile.TemporaryDirectory(prefix="vo-chk-") as tmp:
        tmp = Path(tmp)
        git(["init", "-q"], tmp)
        git(["remote", "add", "origin", entry["repo"]], tmp)
        r = git(["fetch", "-q", "--depth", "1", "origin", entry["commit"]], tmp, check=False)
        pinned_ok = r.returncode == 0
        git(["fetch", "-q", "--depth", "1", "origin", "HEAD"], tmp)
        head = git(["rev-parse", "FETCH_HEAD"], tmp).stdout.strip()
        sub = entry.get("subdir", "")
        spec = (lambda c: f"{c}:{sub}" if sub else f"{c}^{{tree}}")
        def tree_of(c):
            r = git(["rev-parse", "--verify", "-q", spec(c)], tmp, check=False)
            return r.stdout.strip() if r.returncode == 0 else ""
        head_tree = tree_of("FETCH_HEAD")
        pin_tree = tree_of(entry["commit"]) if pinned_ok else ""
        moved = (not head_tree)
        changed = moved or (head_tree != pin_tree)
        subj = git(["log", "-1", "--format=%cs %s", "FETCH_HEAD"], tmp).stdout.strip()
    return {"skill": entry["skill"], "pinned": entry["commit"], "head": head,
            "pinned_fetchable": pinned_ok, "path_missing_at_head": moved,
            "skill_changed": changed, "head_subject": subj, "repo": entry["repo"]}


def build_zips(skills_dirs):
    out = ROOT / "dist"
    out.mkdir(exist_ok=True)
    for d in skills_dirs:
        z = out / f"{d.name}.zip"
        with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
            for p in sorted(d.rglob("*")):
                rel = p.relative_to(d.parent)
                if any(part in ZIP_SKIP for part in rel.parts) or p.is_symlink() or not p.is_file():
                    continue
                zf.write(p, rel.as_posix())
        print(f"  zip：{z.relative_to(ROOT)}（{z.stat().st_size/1e6:.1f} MB）")


def main():
    ap = argparse.ArgumentParser(description="台帳から他者作スキルを取り、スキルセットを組む")
    ap.add_argument("--latest", action="store_true")
    ap.add_argument("--update-lock", action="store_true")
    ap.add_argument("--lock", action="store_true")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--zip", action="store_true")
    ap.add_argument("--only", nargs="+")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    if shutil.which("git") is None:
        die("git が見つからない。git を入れてからもう一度")
    data = load()
    entries = [e for e in data["skills"] if not args.only or e["skill"] in args.only]
    if args.only and len(entries) != len(args.only):
        die(f"台帳にない名前がある：{set(args.only) - {e['skill'] for e in entries}}")

    if args.check:
        res = [run_check(e) for e in entries]
        if args.json:
            print(json.dumps(res, ensure_ascii=False, indent=2))
        else:
            for r in res:
                mark = ("移動先が公開された！差し替える" if r.get("moved_target_public")
                        else "移動待ち（スキップ）" if r.get("moved_pending")
                        else "元の置き場から消えた（移動？）" if r["path_missing_at_head"]
                        else "新しい版あり" if r["skill_changed"] else "最新")
                print(f"{r['skill']:26} {mark}  台帳 {r['pinned'][:7]} → 元 {r['head'][:7]}  {r['head_subject'][:60]}")
        return

    ledger_dirty = [False]
    for e in entries:
        run_get(e, args, ledger_dirty)
    if ledger_dirty[0]:
        LEDGER.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("台帳 upstreams.json を更新した。差分を見てから commit する。")
    if args.zip and not args.dry_run:
        print("zip を作る（自分用。MotionSites の examples・media を含むので公開しない）")
        build_zips(sorted(p.parent for p in ROOT.glob("*/SKILL.md")))
    if not args.dry_run:
        print("完了。")


if __name__ == "__main__":
    main()
