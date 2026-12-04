#!/usr/bin/env python3
"""fbstore.py — feedback-store の決まり（rules/rules.json）を足す・一覧する・退ける・SKILL.md を作り直す・zip にする

  python3 scripts/fbstore.py work  [--from /mnt/skills/user/feedback-store] [--to /home/claude/fb-work]   入っている最新の保管庫を作業の場所へ写す（ここに足す）
  python3 scripts/fbstore.py list  [--root DIR] [--skill motion-visual-handbook] [--output slides] [--all]
  python3 scripts/fbstore.py add   [--root DIR] --json new_rules.json        了承を得た決まりを足す（id と日付を振る）
  python3 scripts/fbstore.py retire [--root DIR] --id F-0003 [--by F-0007]   退ける（ほかの決まりで置き換えたとき）
  python3 scripts/fbstore.py render [--root DIR]                             SKILL.md の「決まり」と RULES.md を作り直す
  python3 scripts/fbstore.py pack  [--root DIR] [--out /home/claude/dist]    版を上げて feedback-store.zip を作る

決まり 1 件の形（new_rules.json は、この形の配列。id・added・status は自動）
  {"rule": "1 文の決まり", "why": "なぜ（利用者の直しから）", "strength": "必ず|できれば",
   "scope": {"skills": ["*"] か ["motion-visual-handbook", "kit/slides"], "outputs": ["*"] か ["slides","doc","figure","3d","illust","plot"], "profiles": ["*"] か ["report"]},
   "examples": [{"where": "どの資料のどこ", "before": "直す前", "after": "直した後"}], "source": {"doc": "資料の題", "date": "2026-11-27", "how": "編集モードで直した版"},
   "attach": ["写しておくファイル（撮影など）"]}
"""
import argparse, datetime, json, os, re, shutil, sys, zipfile
HERE = os.path.dirname(os.path.abspath(__file__)); DEF_ROOT = os.path.dirname(HERE)
OUT_NAMES = {"slides": "スライド", "doc": "資料（handbook）", "figure": "図", "3d": "3D のページ", "illust": "挿絵", "plot": "グラフ", "*": "すべて"}
def load(root):
    p = os.path.join(root, "rules", "rules.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {"version": "", "rules": []}
def save(root, d): json.dump(d, open(os.path.join(root, "rules", "rules.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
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
    nums = [int(r["id"][2:]) for r in d["rules"]] or [0]; k = max(nums)
    for r in new:
        if not r.get("rule"): raise SystemExit("rule が空の決まりがある")
        if r.get("strength") not in ("必ず", "できれば"): r["strength"] = "できれば"
        r.setdefault("scope", {}).setdefault("skills", ["*"]); r["scope"].setdefault("outputs", ["*"]); r["scope"].setdefault("profiles", ["*"])
        k += 1; r["id"] = f"F-{k:04d}"; r["added"] = datetime.date.today().isoformat(); r["status"] = "active"
        att = r.pop("attach", []) or []; saved = []
        for f in att:
            if not os.path.exists(f): print("写せないファイル：", f, file=sys.stderr); continue
            dst = os.path.join(a.root, "examples", r["id"]); os.makedirs(dst, exist_ok=True); shutil.copy(f, dst); saved.append(f"examples/{r['id']}/{os.path.basename(f)}")
        if saved: r["files"] = saved
        d["rules"].append(r); print("足した：", r["id"], r["rule"])
    save(a.root, d); cmd_render(a)
def cmd_retire(a):
    d = load(a.root)
    for r in d["rules"]:
        if r["id"] == a.id: r["status"] = "retired"; r["retired"] = datetime.date.today().isoformat(); r["replaced_by"] = a.by; print("退けた：", a.id)
    save(a.root, d); cmd_render(a)
BEGIN, END = "<!-- RULES:BEGIN（fbstore.py render が書く。手で直さない） -->", "<!-- RULES:END -->"
def cmd_render(a):
    d = load(a.root); act = [r for r in d["rules"] if r.get("status") == "active"]
    order = ["*", "doc", "slides", "figure", "plot", "3d", "illust"]
    def key(r): ou = r.get("scope", {}).get("outputs", ["*"]); return (min(order.index(x) if x in order else 9 for x in ou), 0 if r.get("strength") == "必ず" else 1, r["id"])
    lines = [BEGIN, "", f"有効な決まり：{len(act)} 件（版 {d.get('version') or 'まだ無い'}）。範囲が合うものだけを使う。「必ず」は守る。「できれば」は、依頼や資料の都合と合わないときは外してよい（外したら報告で一言）。", ""]
    if not act: lines += ["まだ無い。", ""]
    cur = None
    for r in sorted(act, key=key):
        ou = r.get("scope", {}).get("outputs", ["*"]); g = "・".join(OUT_NAMES.get(x, x) for x in ou)
        if g != cur: lines += ["", f"### {g}", ""]; cur = g
        ex = (r.get("examples") or [{}])[0]; exs = f"（例：「{ex.get('before','')[:40]}」→「{ex.get('after','')[:40]}」）" if ex.get("before") or ex.get("after") else ""
        lines.append(f"- **{r['id']}**［{r['strength']}・{scope_txt(r)}］{r['rule']}{exs}")
    lines += ["", END]
    p = os.path.join(a.root, "SKILL.md"); s = open(p, encoding="utf-8").read()
    s = re.sub(re.escape(BEGIN) + r".*?" + re.escape(END), "\n".join(lines).replace("\\", "\\\\"), s, flags=re.S) if BEGIN in s else s + "\n" + "\n".join(lines) + "\n"
    open(p, "w", encoding="utf-8").write(s)
    md = ["# 決まりの全部（理由・例・出どころつき）", "", "fbstore.py render が作る。手で直さない。", ""]
    for r in d["rules"]:
        md += [f"## {r['id']}（{r.get('status')}・{r['strength']}・{scope_txt(r)}）", "", r["rule"], "", f"- なぜ：{r.get('why','')}", f"- 出どころ：{r.get('source',{}).get('doc','')}（{r.get('source',{}).get('date','')}、{r.get('source',{}).get('how','')}）", f"- 足した日：{r.get('added','')}"]
        for ex in r.get("examples", []): md.append(f"- 例（{ex.get('where','')}）：「{ex.get('before','')}」→「{ex.get('after','')}」")
        for f in r.get("files", []): md.append(f"- 写し：{f}")
        if r.get("replaced_by"): md.append(f"- 置き換え：{r['replaced_by']}")
        md.append("")
    open(os.path.join(a.root, "RULES.md"), "w", encoding="utf-8").write("\n".join(md))
    print("作り直した：SKILL.md・RULES.md（有効", len(act), "件）")
def cmd_pack(a):
    d = load(a.root); today = datetime.date.today().strftime("%Y.%m.%d"); n = len([r for r in d["rules"] if r.get("status") == "active"])
    prev = d.get("version", ""); seq = int(prev.rsplit("-", 1)[1]) + 1 if prev.startswith(today + "-") else 1
    d["version"] = f"{today}-{seq}"; save(a.root, d); open(os.path.join(a.root, "VERSION"), "w").write(d["version"] + "\n"); cmd_render(a)
    os.makedirs(a.out, exist_ok=True); z = os.path.join(a.out, "feedback-store.zip")
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as f:
        for dp, dn, fn in os.walk(a.root):
            dn[:] = [x for x in dn if x not in ("__pycache__", ".git")]
            for x in fn: p = os.path.join(dp, x); f.write(p, os.path.join("feedback-store", os.path.relpath(p, a.root)))
    print("zip：", z, f"（版 {d['version']}・有効な決まり {n} 件）")
ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="cmd", required=True)
w = sp.add_parser("work"); w.add_argument("--from", dest="src"); w.add_argument("--to", default="/home/claude/fb-work")
for name in ("list", "add", "retire", "render", "pack"):
    p = sp.add_parser(name); p.add_argument("--root", default=DEF_ROOT)
    if name == "list": p.add_argument("--skill"); p.add_argument("--output"); p.add_argument("--all", action="store_true")
    if name == "add": p.add_argument("--json", required=True)
    if name == "retire": p.add_argument("--id", required=True); p.add_argument("--by")
    if name == "pack": p.add_argument("--out", default="/home/claude/dist")
a = ap.parse_args(); {"work": cmd_work, "list": cmd_list, "add": cmd_add, "retire": cmd_retire, "render": cmd_render, "pack": cmd_pack}[a.cmd](a)
