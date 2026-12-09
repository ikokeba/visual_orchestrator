#!/usr/bin/env python3
"""他者作スキルを、台帳 upstreams.json から元の GitHub に取りに行き、<スキル>/upstream/ に置く。

clone した直後に 1 回：  python3 tools/setup.py          （Windows は py -3 tools\\setup.py）

  既定           台帳の版（commit）で固定して取る。取ったあと内容の指紋（tree_sha256）を確かめる
  --latest       元の最新（既定のブランチの先頭）を取る。指紋は確かめない。台帳は書き換えない
  --update-lock  --latest と併せると、取った版と指紋を台帳に書く（差分を見てから commit する）
  --lock         台帳の版を取り直して、指紋だけ台帳に書く（初回用）
  --check        取らずに、元に新しい版があるかだけ調べる（週 1 の確認が使う）。--json で機械向けの出力
  --zip          できたスキルを dist/<スキル>.zip にし、登録できる形か検査する（tools/build_zips.py）
  --only 名前    指定したスキルだけ（複数可）
  --dry-run      何をするかだけ表示する
  --no-install   取るだけで、標準のスキル置き場（~/.claude/skills）への導入はしない
  --yes          導入の確認（y/N）を省く
  --skills-dir   導入先を変える（既定 ~/.claude/skills）
  --install-only 取得せずに、導入だけする（feedback-store の sync が使う）

取ったあと、既定では ~/.claude/skills に導入するか聞く（一覧と差分を見せて y/N）。
  - 対象は、このリポジトリの <スキル>/SKILL.md があるフォルダ全部（自作＋他者作）
  - 置き換える前に、今ある物を ~/.claude/skills-backup/<日時>/ に退避する
  - 導入先にあるほかのスキルには触らない

安全のための決まり：
  - 取得元は https://github.com/ だけ。ほかの URL・ssh・file は台帳にあっても拒否する
  - 取ってきたコードは実行しない（コピーするだけ）。シンボリックリンクは拒否する
  - 置き先は <リポジトリ>/<スキル>/upstream/ に限る（外へ出る道は拒否する）
  - Python 3.8 以上の標準ライブラリと git だけで動く（pip install は要らない）
"""
import argparse, fnmatch, hashlib, json, os, shutil, subprocess, sys, tempfile, time
from pathlib import Path

# Windows の cp932 の出力でも「▶」などで落ちないようにする
for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

ROOT = Path(__file__).resolve().parent.parent
LEDGER = ROOT / "upstreams.json"
ALLOWED_PREFIX = "https://github.com/"


def die(msg):
    print(f"エラー：{msg}", file=sys.stderr)
    sys.exit(1)


def git(args, cwd, check=True, capture=True):
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0", GIT_LFS_SKIP_SMUDGE="1")
    # 改行は変換しない（Windows の autocrlf=true で指紋が変わるのを防ぐ）
    cmd = ["git", "-c", "protocol.allow=never", "-c", "protocol.https.allow=always",
           "-c", "core.symlinks=false", "-c", "core.autocrlf=false", "-c", "core.eol=lf"] + args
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


def rel_installed(rel):
    """置くときの名前。本体の SKILL.md は PROCEDURE.md にする（claude.ai は zip 内の SKILL.md が 2 個だと断る。
    指紋は元の名前で数えるので、台帳は変わらない）。"""
    p = Path(rel)
    return (p.with_name("PROCEDURE.md") if p.name == "SKILL.md" else p).as_posix()


def install(entry, files, dest):
    dest_resolved = dest.resolve()
    if dest_resolved.parent.parent != ROOT.resolve() or dest_resolved.name != "upstream":
        die(f"置き先が <リポジトリ>/<スキル>/upstream ではない：{dest}")
    if dest.exists():
        shutil.rmtree(dest)
    for rel, src in files.items():
        out = dest / rel_installed(rel)
        out.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, out)


def run_vendored(entry, args):
    """リポジトリに同梱した物（元が削除済み）。取らずに、指紋だけ確かめる。"""
    name, dest = entry["skill"], ROOT / entry["skill"] / "upstream"
    print(f"▶ {name}：同梱版（{entry['commit'][:7]}）。元からは取らない")
    if not dest.is_dir():
        die(f"{name}：同梱の {dest.relative_to(ROOT)} が無い。git checkout で戻す")
    # 同梱も置いたときの名前（本体の SKILL.md は PROCEDURE.md）。指紋は元の名前で数える
    files = {Path(p.relative_to(dest).as_posix()).with_name("SKILL.md").as_posix() if p.name == "PROCEDURE.md" else p.relative_to(dest).as_posix(): p
             for p in sorted(dest.rglob("*")) if p.is_file()}
    digest = tree_hash(files)
    if entry.get("tree_sha256") and digest != entry["tree_sha256"]:
        die(f"{name}：同梱の指紋が台帳と合わない。改行の変換（autocrlf）か書き換えの可能性。\n  台帳 {entry['tree_sha256']}\n  実際 {digest}")
    print(f"  同梱を確認：{dest.relative_to(ROOT)}（{len(files)} ファイル、指紋 {digest[:12]}…）")


def run_get(entry, args, ledger_dirty):
    if entry.get("vendored"):
        return run_vendored(entry, args)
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
              "このフォルダは自分用。公開しない（zip には入れない）。")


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


INSTALL_SKIP = {".git", "node_modules", "__pycache__", ".DS_Store"}


def skill_files(d):
    """導入するファイル {相対パス: パス}。シンボリックリンクと不要物は入れない。"""
    out = {}
    for p in sorted(d.rglob("*")):
        rel = p.relative_to(d)
        if any(part in INSTALL_SKIP for part in rel.parts) or p.is_symlink() or not p.is_file():
            continue
        out[rel.as_posix()] = p
    return out


def file_digest(p):
    return hashlib.sha256(p.read_bytes()).digest()


def plan_install(skill_dirs, dest_root):
    """各スキルの導入計画：(名前, 状態, 追加, 変更, 削除, ファイル)。"""
    plan = []
    for d in skill_dirs:
        src = skill_files(d)
        target = dest_root / d.name
        if not target.exists():
            plan.append((d.name, "新規", len(src), 0, 0, src))
            continue
        cur = skill_files(target)
        add = [r for r in src if r not in cur]
        rm = [r for r in cur if r not in src]
        chg = [r for r in src if r in cur and file_digest(src[r]) != file_digest(cur[r])]
        state = "変更なし" if not (add or rm or chg) else "更新"
        plan.append((d.name, state, len(add), len(chg), len(rm), src))
    return plan


def rule_texts(d):
    """保管庫（feedback-store）の決まりの本文の集合。昔の rules.json も読む。"""
    out = set()
    files = list((d / "rules").glob("F-*.json")) if (d / "rules").is_dir() else []
    leg = d / "rules" / "rules.json"
    try:
        for f in files:
            out.add("".join(json.loads(f.read_text(encoding="utf-8")).get("rule", "").split()))
        if leg.exists():
            for r in json.loads(leg.read_text(encoding="utf-8")).get("rules", []):
                out.add("".join(r.get("rule", "").split()))
    except Exception:
        pass
    return out


def feedback_safe(name, dest_root, args):
    """導入先にだけある決まりを、上書きで消さない。"""
    if name != "feedback-store" or args.force_feedback:
        return True
    cur = dest_root / name
    if not cur.exists():
        return True
    lost = rule_texts(cur) - rule_texts(ROOT / name)
    if not lost:
        return True
    print(f"  ⚠ feedback-store：導入先にだけある決まりが {len(lost)} 件ある。上書きすると消えるので、導入しない。\n"
          f"    先に取り込む：python3 feedback-store/scripts/fbstore.py import \"{cur}\"\n"
          f"    捨ててよいときは --force-feedback")
    return False


def install_skills(args):
    dest_root = Path(args.skills_dir).expanduser() if args.skills_dir else Path.home() / ".claude" / "skills"
    skill_dirs = sorted(p.parent for p in ROOT.glob("*/SKILL.md")
                        if not args.only or p.parent.name in args.only)
    missing = [d.name for d in skill_dirs
               if (ROOT / d.name / "upstream").exists() is False
               and d.name in {e["skill"] for e in load()["skills"]}]
    if missing:
        die(f"他者作スキルがまだ取れていない：{', '.join(missing)}。先に取得を成功させる")
    plan = plan_install(skill_dirs, dest_root)
    print(f"\n導入先：{dest_root}")
    for name, state, a, c, r, _ in plan:
        detail = "" if state == "変更なし" else f"（+{a} ~{c} -{r} ファイル）" if state == "更新" else f"（{a} ファイル）"
        print(f"  {state:6} {name}{detail}")
    todo = [x for x in plan if x[1] != "変更なし"]
    blocked = len(todo)
    todo = [x for x in todo if feedback_safe(x[0], dest_root, args)]
    blocked -= len(todo)
    if not todo:
        print("導入するものはない（すべて同じ）。" if not blocked else "導入するものは、上の警告のため止めた。")
        return
    if args.dry_run:
        print("--dry-run のため導入しない。")
        return
    if not args.yes:
        if not sys.stdin.isatty():
            print("対話できない環境なので導入しない。入れるときは --yes を付けて、もう一度実行する。")
            return
        ans = input(f"{len(todo)} スキルを導入先に置く。今ある物は退避してから置き換える。進めますか？ [y/N] ")
        if ans.strip().lower() not in ("y", "yes"):
            print("導入しなかった。")
            return
    backup = dest_root.parent / "skills-backup" / time.strftime("%Y%m%d-%H%M%S")
    dest_root.mkdir(parents=True, exist_ok=True)
    for name, state, _, _, _, src in todo:
        target = dest_root / name
        if "/" in name or name in ("", ".", ".."):
            die(f"スキル名が不正：{name}")
        if target.exists():
            backup.mkdir(parents=True, exist_ok=True)
            shutil.copytree(target, backup / name, symlinks=True)
            shutil.rmtree(target)
        for rel, p in src.items():
            out = target / rel
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, out)
        print(f"  置いた：{name}")
    if backup.exists():
        print(f"退避先：{backup}")
    print("導入した。Claude Code を開き直すと反映される。")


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
    ap.add_argument("--no-install", action="store_true")
    ap.add_argument("--yes", action="store_true")
    ap.add_argument("--skills-dir")
    ap.add_argument("--install-only", action="store_true")
    ap.add_argument("--force-feedback", action="store_true")
    args = ap.parse_args()
    if shutil.which("git") is None:
        die("git が見つからない。git を入れてからもう一度")
    if args.install_only:
        install_skills(args)
        return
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
        sys.path.insert(0, str(Path(__file__).resolve().parent))
        import build_zips
        print("zip を作る（claude.ai に登録できる形。規則は tools/zip_rules.json）")
        sys.exit(build_zips.main(args.only))
    if not args.dry_run:
        print("取得は完了。")
    if not args.no_install:
        install_skills(args)


if __name__ == "__main__":
    main()
