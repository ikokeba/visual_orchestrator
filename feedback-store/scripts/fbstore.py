#!/usr/bin/env python3
"""fbstore.py — feedback-store の決まり（rules/rules.json）を足す・一覧する・退ける・SKILL.md を作り直す・zip にする

  python3 scripts/fbstore.py work  [--from /mnt/skills/user/feedback-store] [--to /home/claude/fb-work]   入っている最新の保管庫を作業の場所へ写す（ここに足す）
  python3 scripts/fbstore.py list  [--root DIR] [--skill motion-visual-handbook] [--output slides] [--all]
  python3 scripts/fbstore.py add   [--root DIR] --json new_rules.json        了承を得た決まりを足す（id と日付を振る）
  python3 scripts/fbstore.py retire [--root DIR] --id F-0003 [--by F-0007]   退ける（ほかの決まりで置き換えたとき）
  python3 scripts/fbstore.py render [--root DIR]                             SKILL.md の「決まり」と RULES.md を作り直す
  python3 scripts/fbstore.py pack  [--root DIR] [--out /home/claude/dist]    feedback-store.zip を作る（版は決まりの中身から決まる）
  python3 scripts/fbstore.py check [--root DIR]                              決まりの形・重複・生成物が最新かを検査する
  python3 scripts/fbstore.py import <zip か フォルダ> [--root DIR]            別の保管庫（claude.ai の zip・導入先）の決まりを、内容で重複を除いて足す
  python3 scripts/fbstore.py sync  [--install]                               リモートの最新を取り込む（衝突は自動で解く）。--install で ~/.claude/skills へも
  python3 scripts/fbstore.py push  [--yes]                                   足した決まりをブランチに切って push し、PR を作る（main には入れない）

保存の形：決まり 1 件 = rules/<id>.json の 1 ファイル（同時に足しても衝突しない）。id は F-<日付>-<本文のハッシュ 6 桁>（昔の F-0001 形式も読める）。
版（VERSION）は決まりの中身から決まるので、どの端末で作り直しても同じになる。

決まり 1 件の形（new_rules.json は、この形の配列。id・added・status は自動）
  {"rule": "1 文の決まり", "why": "なぜ（利用者の直しから）", "strength": "必ず|できれば",
   "scope": {"skills": ["*"] か ["motion-visual-handbook", "kit/slides"], "outputs": ["*"] か ["slides","doc","figure","3d","illust","plot"], "profiles": ["*"] か ["report"]},
   "examples": [{"where": "どの資料のどこ", "before": "直す前", "after": "直した後"}], "source": {"doc": "資料の題", "date": "2026-11-27", "how": "編集モードで直した版"},
   "examples": は「場所の型」と「直し方の型」だけを書く（具体値・固有名詞は書かない）。
   撮影などの証拠は保存しない（attach は無視して捨てる）。

社外秘の検査：共有する文字（rule・why・source.doc・examples）に、小数・測定の単位つきの数値があれば入れない。
禁止語は、利用者の端末の ~/.claude/feedback-denylist.txt（git の外。1 行 1 語、# で始まる行は注釈）に書いたものを見る。
add・import は検出した決まりを足さず、check と push は検出があれば失敗させる。
"""
import argparse, datetime, glob, hashlib, json, os, re, shutil, subprocess, sys, tempfile, zipfile
for _s in (sys.stdout, sys.stderr):
    try: _s.reconfigure(encoding="utf-8", errors="replace")
    except Exception: pass
HERE = os.path.dirname(os.path.abspath(__file__)); DEF_ROOT = os.path.dirname(HERE)
OUT_NAMES = {"slides": "スライド", "doc": "資料（handbook）", "figure": "図", "3d": "3D のページ", "illust": "挿絵", "plot": "グラフ", "*": "すべて"}
GENERATED = ("SKILL.md", "RULES.md", "VERSION")
def rdir(root): return os.path.join(root, "rules")
def dump(o): return json.dumps(o, ensure_ascii=False, indent=1) + "\n"
def tkey(r): return hashlib.sha256(re.sub(r"\s+", "", r.get("rule", "")).encode("utf-8")).hexdigest()
# 社外秘の検査：共有する文字だけを見る。小数、または測定の単位つきの数値は、実験の値とみなす。
SENS_NUM = re.compile(r"\d+\.\d+|\d+\s*(?:%|％|mmHg|mm|cm|kg|Hz|ms|秒)")
DENY = os.path.expanduser("~/.claude/feedback-denylist.txt")
def shared_text(r):
    """共有ファイルに入る文字の一覧 [(場所, 文字)]。"""
    out = [("rule", r.get("rule", "")), ("why", r.get("why", "")), ("source.doc", (r.get("source") or {}).get("doc", ""))]
    for e in r.get("examples", []) or []: out += [("examples.where", e.get("where", "")), ("examples.before", e.get("before", "")), ("examples.after", e.get("after", ""))]
    return out
def leaks(r):
    """共有してはいけない文字（数値・禁止語）を見つけて、場所つきの説明の一覧で返す。空なら安全。"""
    words = [l.strip() for l in open(DENY, encoding="utf-8") if l.strip() and not l.startswith("#")] if os.path.exists(DENY) else []
    out = []
    for where, t in shared_text(r):
        out += [f"{where}：数値「{m.group()}」" for m in SENS_NUM.finditer(t)]
        out += [f"{where}：禁止語「{w}」" for w in words if w in t]
    return out
def read_rules(root):
    """rules/F-*.json と、昔の rules/rules.json（配列）から決まりを読む。"""
    out = []; d = rdir(root)
    leg = os.path.join(d, "rules.json")
    if os.path.exists(leg): out += json.load(open(leg, encoding="utf-8")).get("rules", [])
    for f in sorted(glob.glob(os.path.join(d, "F-*.json"))): out.append(json.load(open(f, encoding="utf-8")))
    return out
def load(root):
    rs = {r["id"]: r for r in read_rules(root)}
    return {"rules": [rs[k] for k in sorted(rs)]}
def save(root, d):
    os.makedirs(rdir(root), exist_ok=True); want = set()
    for r in d["rules"]:
        want.add(r["id"] + ".json"); open(os.path.join(rdir(root), r["id"] + ".json"), "w", encoding="utf-8", newline="\n").write(dump(r))
    for f in glob.glob(os.path.join(rdir(root), "F-*.json")):
        if os.path.basename(f) not in want: os.remove(f)
    leg = os.path.join(rdir(root), "rules.json")
    if os.path.exists(leg): os.remove(leg)
def version(d):
    ds = [x for r in d["rules"] for x in (r.get("added"), r.get("retired")) if x]
    day = (max(ds) if ds else "1970-01-01").replace("-", ".")
    h = hashlib.sha256(dump(sorted(d["rules"], key=lambda r: r["id"])).encode("utf-8")).hexdigest()[:6]
    return f"{day}-{h}"
def new_id(rule):
    return "F-" + datetime.date.today().strftime("%Y%m%d") + "-" + tkey(rule)[:6]
def match(r, skill=None, output=None):
    sc = r.get("scope", {}); sk = sc.get("skills", ["*"]); ou = sc.get("outputs", ["*"])
    return (not skill or "*" in sk or skill in sk) and (not output or "*" in ou or output in ou)
def scope_txt(r):
    sc = r.get("scope", {}); sk = sc.get("skills", ["*"]); ou = sc.get("outputs", ["*"]); pr = sc.get("profiles", ["*"])
    a = "・".join(OUT_NAMES.get(x, x) for x in ou); b = "" if "*" in sk else "（" + "・".join(sk) + "）"; c = "" if "*" in pr else "〔型：" + "・".join(pr) + "〕"
    return a + b + c
def cmd_work(a):
    src = a.src or next((p for p in ["/mnt/skills/user/feedback-store", "/mnt/skills/private/feedback-store", "/mnt/skills/organization/feedback-store", os.path.expanduser("~/.claude/skills/feedback-store")] if os.path.exists(p)), None)
    if not src: src = DEF_ROOT; print("入っている保管庫が見つからないので、このスキルの中身から始める：", src)
    if os.path.exists(a.to): shutil.rmtree(a.to)
    shutil.copytree(src, a.to); print("作業の場所：", a.to, "（ここに足して pack する）"); print("決まり：", len(load(a.to)["rules"]), "件")
def cmd_list(a):
    d = load(a.root); n = 0
    for r in d["rules"]:
        if r.get("status") != "active" and not a.all: continue
        if not match(r, a.skill, a.output): continue
        n += 1; print(f"{r['id']} [{r.get('strength','できれば')}] {scope_txt(r)}：{r['rule']}" + ("" if r.get("status") == "active" else f"（{r.get('status')}）"))
    print(f"— {n} 件")
def cmd_add(a):
    d = load(a.root); new = json.load(open(a.json, encoding="utf-8")); new = new if isinstance(new, list) else [new]
    have = {tkey(r) for r in d["rules"]}
    for r in new:
        if not r.get("rule"): raise SystemExit("rule が空の決まりがある")
        if tkey(r) in have: print("同じ決まりが既にある（足さない）：", r["rule"][:40]); continue
        if r.get("strength") not in ("必ず", "できれば"): r["strength"] = "できれば"
        r.setdefault("scope", {}).setdefault("skills", ["*"]); r["scope"].setdefault("outputs", ["*"]); r["scope"].setdefault("profiles", ["*"])
        if r.pop("attach", None): print("添付は保存しない（証拠は残さない方針）：", r["rule"][:40])
        hit = leaks(r)
        if hit: raise SystemExit("社外秘のおそれがあるので足さない。決まりを一般化して直す：\n  " + "\n  ".join(hit))
        r["id"] = new_id(r); r["added"] = datetime.date.today().isoformat(); r["status"] = "active"; have.add(tkey(r))
        r.pop("files", None)
        d["rules"].append(r); print("足した：", r["id"], r["rule"])
    save(a.root, d); cmd_render(a)
def cmd_retire(a):
    d = load(a.root)
    for r in d["rules"]:
        if r["id"] == a.id: r["status"] = "retired"; r["retired"] = datetime.date.today().isoformat(); r["replaced_by"] = a.by; print("退けた：", a.id)
    save(a.root, d); cmd_render(a)
BEGIN, END = "<!-- RULES:BEGIN（fbstore.py render が書く。手で直さない） -->", "<!-- RULES:END -->"
def build(root):
    """生成物 {ファイル名: 内容} を作る（書かない）。"""
    d = load(root); act = [r for r in d["rules"] if r.get("status") == "active"]; ver = version(d)
    order = ["*", "doc", "slides", "figure", "plot", "3d", "illust"]
    def key(r): ou = r.get("scope", {}).get("outputs", ["*"]); return (min(order.index(x) if x in order else 9 for x in ou), 0 if r.get("strength") == "必ず" else 1, r["id"])
    lines = [BEGIN, "", f"有効な決まり：{len(act)} 件（版 {ver}）。範囲が合うものだけを使う。「必ず」は守る。「できれば」は、依頼や資料の都合と合わないときは外してよい（外したら報告で一言）。", ""]
    if not act: lines += ["まだ無い。", ""]
    cur = None
    for r in sorted(act, key=key):
        ou = r.get("scope", {}).get("outputs", ["*"]); g = "・".join(OUT_NAMES.get(x, x) for x in ou)
        if g != cur: lines += ["", f"### {g}", ""]; cur = g
        ex = (r.get("examples") or [{}])[0]; exs = f"（例：「{ex.get('before','')[:40]}」→「{ex.get('after','')[:40]}」）" if ex.get("before") or ex.get("after") else ""
        lines.append(f"- **{r['id']}**［{r['strength']}・{scope_txt(r)}］{r['rule']}{exs}")
    lines += ["", END]
    s = open(os.path.join(root, "SKILL.md"), encoding="utf-8").read()
    s = re.sub(re.escape(BEGIN) + r".*?" + re.escape(END), lambda m: "\n".join(lines), s, flags=re.S) if BEGIN in s else s + "\n" + "\n".join(lines) + "\n"
    md = ["# 決まりの全部（理由・例・出どころつき）", "", "fbstore.py render が作る。手で直さない。", ""]
    for r in d["rules"]:
        md += [f"## {r['id']}（{r.get('status')}・{r['strength']}・{scope_txt(r)}）", "", r["rule"], "", f"- なぜ：{r.get('why','')}", f"- 出どころ：{r.get('source',{}).get('doc','')}（{r.get('source',{}).get('date','')}、{r.get('source',{}).get('how','')}）", f"- 足した日：{r.get('added','')}"]
        for ex in r.get("examples", []): md.append(f"- 例（{ex.get('where','')}）：「{ex.get('before','')}」→「{ex.get('after','')}」")
        for f in r.get("files", []): md.append(f"- 写し：{f}")
        if r.get("replaced_by"): md.append(f"- 置き換え：{r['replaced_by']}")
        md.append("")
    return {"SKILL.md": s, "RULES.md": "\n".join(md), "VERSION": ver + "\n"}, len(act), ver
def cmd_render(a):
    if os.path.exists(os.path.join(rdir(a.root), "rules.json")): save(a.root, load(a.root)); print("昔の rules.json を 1 件 1 ファイルに移した")
    out, n, ver = build(a.root)
    for name, txt in out.items(): open(os.path.join(a.root, name), "w", encoding="utf-8", newline="\n").write(txt)
    print("作り直した：SKILL.md・RULES.md・VERSION（有効", n, "件、版", ver + "）")
def problems(root):
    ps = []; d = rdir(root); ids = set(); texts = {}
    for f in sorted(glob.glob(os.path.join(d, "F-*.json"))):
        try: r = json.load(open(f, encoding="utf-8"))
        except Exception as e: ps.append(f"{os.path.basename(f)}：読めない（{e}）"); continue
        if r.get("id") != os.path.basename(f)[:-5]: ps.append(f"{os.path.basename(f)}：id とファイル名が違う")
        for k in ("rule", "strength", "status"):
            if not r.get(k): ps.append(f"{os.path.basename(f)}：{k} が空")
        if r.get("id") in ids: ps.append(f"{r.get('id')}：id が重複")
        ids.add(r.get("id"))
        if r.get("status") == "active":
            if tkey(r) in texts: ps.append(f"{r.get('id')}：{texts[tkey(r)]} と同じ決まり")
            texts[tkey(r)] = r.get("id")
        ps += [f"{r.get('id')}：社外秘のおそれ（{h}）。決まりを一般化して直す" for h in leaks(r)]
    if os.path.exists(os.path.join(d, "rules.json")): ps.append("昔の rules/rules.json が残っている（render か add で 1 件 1 ファイルに移る）")
    out, _, _ = build(root)
    for name, txt in out.items():
        cur = open(os.path.join(root, name), encoding="utf-8").read() if os.path.exists(os.path.join(root, name)) else ""
        if cur != txt: ps.append(f"{name}：最新でない（python3 scripts/fbstore.py render）")
    return ps
def cmd_check(a):
    ps = problems(a.root)
    for x in ps: print("問題：", x)
    print(f"— 問題 {len(ps)} 件"); sys.exit(1 if ps else 0)
def cmd_pack(a):
    cmd_render(a); d = load(a.root); n = len([r for r in d["rules"] if r.get("status") == "active"])
    os.makedirs(a.out, exist_ok=True); z = os.path.join(a.out, "feedback-store.zip")
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as f:
        for dp, dn, fn in os.walk(a.root):
            dn[:] = [x for x in dn if x not in ("__pycache__", ".git")]
            for x in fn: p = os.path.join(dp, x); f.write(p, os.path.join("feedback-store", os.path.relpath(p, a.root)).replace(os.sep, "/"))
    print("zip：", z, f"（版 {version(d)}・有効な決まり {n} 件）")
def cmd_import(a):
    """別の保管庫（zip か フォルダ）の決まりを、本文の同じ物は飛ばして足す。"""
    tmp = None; src = a.src
    if os.path.isfile(src):
        tmp = tempfile.mkdtemp(prefix="fb-imp-")
        with zipfile.ZipFile(src) as z:
            for m in z.namelist():
                if m.startswith("/") or ".." in m.split("/"): raise SystemExit("zip の中に不正な道がある：" + m)
            z.extractall(tmp)
        c = [os.path.join(tmp, x) for x in os.listdir(tmp)]
        src = os.path.join(tmp, "feedback-store") if os.path.isdir(os.path.join(tmp, "feedback-store")) else (c[0] if len(c) == 1 and os.path.isdir(c[0]) else tmp)
    if not os.path.isdir(rdir(src)): raise SystemExit("rules/ が見つからない：" + src)
    d = load(a.root); have = {tkey(r): r for r in d["rules"]}; ids = {r["id"] for r in d["rules"]}; add = skip = 0
    for r in read_rules(src):
        if tkey(r) in have:
            skip += 1
            if r.get("status") != have[tkey(r)].get("status"): print(f"  状態が違う（{r['id']}：相手 {r.get('status')}／こちら {have[tkey(r)].get('status')}）。こちらを残す")
            continue
        hit = leaks(r)
        if hit: print("  飛ばす（社外秘のおそれ）：", r["id"], "／".join(hit)); skip += 1; continue
        if r["id"] in ids or not re.match(r"F-\d{8}-[0-9a-f]{6}$", r["id"]): r["id"] = "F-" + (r.get("added", "") or datetime.date.today().isoformat()).replace("-", "") + "-" + tkey(r)[:6]
        r.pop("files", None)  # 証拠（撮影・HTML）は取り込まない
        d["rules"].append(r); ids.add(r["id"]); have[tkey(r)] = r; add += 1; print("  取り込む：", r["id"], r["rule"][:40])
    save(a.root, d); cmd_render(a); print(f"取り込み {add} 件、同じ本文のため飛ばした {skip} 件")
    if tmp: shutil.rmtree(tmp, ignore_errors=True)
# ---- git でリモートとやりとりする（リポジトリの中の feedback-store を使うとき） ----
def git(args, cwd=None, check=True):
    r = subprocess.run(["git"] + args, cwd=cwd or REPO, text=True, encoding="utf-8", stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=dict(os.environ, GIT_TERMINAL_PROMPT="0", GIT_EDITOR="true"))
    if check and r.returncode != 0: raise SystemExit(f"git {' '.join(args[:2])} が失敗：{(r.stderr or r.stdout).strip()[:400]}")
    return r
def repo_root():
    r = subprocess.run(["git", "rev-parse", "--show-toplevel"], cwd=DEF_ROOT, text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    return os.path.normpath(r.stdout.strip()) if r.returncode == 0 else None
REPO = repo_root(); REL = os.path.relpath(DEF_ROOT, REPO).replace(os.sep, "/") if REPO else None
def need_repo():
    if not REPO: raise SystemExit("git のリポジトリの中にない。clone した visual_orchestrator の feedback-store で実行する")
def unmerged(): return [x for x in git(["diff", "--name-only", "--diff-filter=U"]).stdout.split("\n") if x]
def rebasing(): return any(os.path.exists(os.path.join(REPO, git(["rev-parse", "--git-path", n]).stdout.strip())) for n in ("rebase-merge", "rebase-apply"))
def drop_same_as_remote():
    """手元の変更のうち、リモートの main と中身が同じ物（PR がマージされた物）を捨てる。pull を止めないため。"""
    for line in git(["status", "--porcelain", "-uall", "--", REL]).stdout.splitlines():
        path = line[3:].strip().strip('"')
        full = os.path.join(REPO, path); show = git(["show", "origin/main:" + path], check=False)
        if show.returncode != 0 or not os.path.isfile(full): continue
        if open(full, "rb").read().replace(b"\r\n", b"\n") == show.stdout.encode("utf-8").replace(b"\r\n", b"\n"):
            if line.startswith("??"): os.remove(full)
            else: git(["checkout", "--", path])
def cmd_sync(a):
    need_repo(); br = git(["rev-parse", "--abbrev-ref", "HEAD"]).stdout.strip()
    if br != "main": raise SystemExit(f"main にいない（今は {br}）。main に切り替えてから実行する")
    git(["fetch", "-q", "origin", "main"])
    if git(["rev-list", "--count", "HEAD..origin/main"]).stdout.strip() == "0": print("リモートに新しい物はない。")
    else:
        drop_same_as_remote()
        r = git(["pull", "--rebase", "--autostash", "-q", "origin", "main"], check=False)
        gen = {f"{REL}/{n}" for n in GENERATED}
        for _ in range(20):
            bad = unmerged()
            if not bad and not rebasing(): break
            other = [f for f in bad if f not in gen]
            if other:
                if rebasing(): git(["rebase", "--abort"], check=False)
                raise SystemExit("自動で解けない衝突がある（生成物以外）：" + "、".join(other) + "\n手で直してから、もう一度 sync する。")
            for f in bad: git(["checkout", "--ours", "--", f]); git(["add", "--", f])
            if rebasing(): git(["rebase", "--continue"], check=False)
            elif not bad: break
        if bad_left := unmerged(): raise SystemExit("衝突が残っている：" + "、".join(bad_left))
        if git(["rev-list", "--count", "HEAD..origin/main"]).stdout.strip() != "0": raise SystemExit("取り込めなかった。git の出力：" + ((r.stderr or r.stdout).strip()[:500] or "（なし）"))
        print("リモートの最新を取り込んだ（生成物の衝突は作り直しで解いた）。")
    cmd_render(argparse.Namespace(root=DEF_ROOT)); ps = problems(DEF_ROOT)
    for x in ps: print("問題：", x)
    inst = os.path.expanduser("~/.claude/skills/feedback-store")
    if os.path.isdir(rdir(inst)):
        mine = {tkey(r) for r in read_rules(DEF_ROOT)}; only = [r for r in read_rules(inst) if tkey(r) not in mine]
        if only: print(f"⚠ 導入先 {inst} にだけある決まりが {len(only)} 件ある。導入で消えないよう、先に取り込む：\n  python3 {os.path.relpath(__file__)} import {inst}")
        elif version(load(DEF_ROOT)) != version(load(inst)) and not a.install: print("導入先の保管庫は古い。反映するには、sync に --install を付ける。")
    if a.install:
        subprocess.run([sys.executable, os.path.join(REPO, "tools", "setup.py"), "--install-only", "--only", "feedback-store"] + (["--yes"] if a.yes else []), cwd=REPO)
def cmd_push(a):
    need_repo(); ps = problems(DEF_ROOT)
    if ps:
        for x in ps: print("問題：", x)
        raise SystemExit("検査に通らない。直してから push する（生成物だけなら render）")
    st = git(["status", "--porcelain", "--", REL]).stdout.strip()
    if not st: print("feedback-store に変更がない。"); return
    print("push する変更（feedback-store だけ）：\n" + st)
    if not a.yes:
        if not sys.stdin.isatty(): raise SystemExit("対話できない環境なので push しない。--yes を付けて、もう一度実行する")
        if input("ブランチを切って push し、PR を作る（main には入れない）。進めますか？ [y/N] ").strip().lower() not in ("y", "yes"): print("push しなかった。"); return
    import socket
    orig = git(["rev-parse", "--abbrev-ref", "HEAD"]).stdout.strip()
    name = "fb/" + datetime.datetime.now().strftime("%Y%m%d-%H%M") + "-" + re.sub(r"[^A-Za-z0-9]+", "-", socket.gethostname()).strip("-").lower()
    git(["switch", "-q", "-c", name]); git(["add", "--", REL])
    git(["commit", "-q", "-m", "feedback-store：決まりを足す（" + name + "）\n\n" + st[:500]])
    try:
        git(["push", "-q", "-u", "origin", name])
    finally:
        git(["switch", "-q", orig]); git(["checkout", name, "--", REL]); git(["reset", "-q", "--", REL])
    print("push した：", name)
    gh = shutil.which("gh") or ("C:/Program Files/GitHub CLI/gh.exe" if os.path.exists("C:/Program Files/GitHub CLI/gh.exe") else None)
    if gh:
        r = subprocess.run([gh, "pr", "create", "--base", "main", "--head", name, "--title", "feedback-store：決まりを足す", "--body", "feedback-store の決まりを足した。変更は feedback-store/ だけ。マージ後は、ほかの端末で `python3 feedback-store/scripts/fbstore.py sync` で取り込む。\n\n```\n" + st[:800] + "\n```"], cwd=REPO, text=True, encoding="utf-8", stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        print(r.stdout.strip() or r.stderr.strip())
    else: print("gh が無いので PR は作っていない。GitHub で", name, "から PR を作る")
    print("PR をマージしたら、sync で手元を最新にする。（手元の変更は残してある）")
ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="cmd", required=True)
w = sp.add_parser("work"); w.add_argument("--from", dest="src"); w.add_argument("--to", default="/home/claude/fb-work")
for name in ("list", "add", "retire", "render", "pack", "check", "import"):
    p = sp.add_parser(name); p.add_argument("--root", default=DEF_ROOT)
    if name == "list": p.add_argument("--skill"); p.add_argument("--output"); p.add_argument("--all", action="store_true")
    if name == "add": p.add_argument("--json", required=True)
    if name == "retire": p.add_argument("--id", required=True); p.add_argument("--by")
    if name == "pack": p.add_argument("--out", default="/home/claude/dist")
    if name == "import": p.add_argument("src")
sy = sp.add_parser("sync"); sy.add_argument("--install", action="store_true"); sy.add_argument("--yes", action="store_true")
pu = sp.add_parser("push"); pu.add_argument("--yes", action="store_true")
a = ap.parse_args(); {"work": cmd_work, "list": cmd_list, "add": cmd_add, "retire": cmd_retire, "render": cmd_render, "pack": cmd_pack, "check": cmd_check, "import": cmd_import, "sync": cmd_sync, "push": cmd_push}[a.cmd](a)
