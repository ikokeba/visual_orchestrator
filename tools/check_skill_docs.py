#!/usr/bin/env python3
"""自作の説明文（md）の検査。CI 風に回して 0 件にする。

検査する項目（upstream/・examples/・node_modules/・.git/ 配下の md は対象外）：
  1. 行数：どの md も 300 行以下
  2. リンク切れ：md のリンク [..](相対パス) の先が存在する（コードの中は見ない）
  3. 索引：visual-orchestrator/references/INDEX.md か INDEX-files.md が全 md へ直接リンクしている
  4. 到達：README.md と INDEX.md から、リンクをたどってどの md にも着く
  5. 分割ファイル：references/ の md（INDEX を除く）は先頭に「このファイルを読むとき」と「関連」がある
  6. 写し：2 つのスキルに同じ中身で置くスクリプト（COPIES）が、1 文字も違わない
  8. SKILL.md の重さ：12,000 バイトまで（feedback-store を除く）
  9. 節の行き先：「[..](先.md) の §3」「`先.md` §3」と書いた節番号が、先のファイルの見出しにある
 10. 欄の名前：了承の欄は `plan.approved` と書く（`approved:` だけでは、どの欄か分からない）
  7. zip の外：スキルのフォルダ（SKILL.md がある最上位のフォルダ）の md から、どのスキルでもない場所（リポジトリ直下の README・CHANGES・samples など）へのリンク。claude.ai に入れた版では先が無い
     （人が GitHub で読む README.md と、全 md を並べる索引 INDEX.md、ライセンスの案内 THIRD_PARTY_NOTICES.md へのリンクは除く）

使い方：python3 tools/check_skill_docs.py [--root リポジトリ] [--max-lines 300]
終了コード：問題が 1 件でもあれば 1。
"""
import argparse, os, re, sys

SKIP_DIRS = {".git", "node_modules", "upstream", "examples", "__pycache__", "eval"}
INDEX_REL = "visual-orchestrator/references/INDEX.md"
FILES_REL = "visual-orchestrator/references/INDEX-files.md"   # 全 md の一覧。作るときに読む索引（INDEX.md）を軽くするため分けた
ROOTS_REL = ["README.md", INDEX_REL]
# 6 の検査：zip はスキルごとに分かれるので、同じスクリプトを両方に置く。直すときは両方を同じに直す
# 組は tools/sync_copies.py の表 SHARE から作る（kit が正。写しは python3 tools/sync_copies.py で配る）
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sync_copies  # noqa: E402
COPIES = [(os.path.relpath(a, sync_copies.ROOT), os.path.relpath(b, sync_copies.ROOT)) for a, b in sync_copies.pairs() if b.parent.is_dir()]

FENCE = re.compile(r"^(```|~~~).*?^\1[ \t]*$", re.S | re.M)
INLINE = re.compile(r"`[^`\n]*`")
LINK = re.compile(r"(?<!!)\[[^\]\n]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")


def collect(root):
    out = []
    for dp, dn, fn in os.walk(root):
        dn[:] = sorted(d for d in dn if d not in SKIP_DIRS)
        for f in sorted(fn):
            if f.endswith(".md"):
                out.append(os.path.join(dp, f))
    return out


def links_of(path):
    text = open(path, encoding="utf-8").read()
    text = FENCE.sub("", text)
    text = INLINE.sub("", text)
    res = []
    for m in LINK.finditer(text):
        t = m.group(1)
        if re.match(r"^[a-z][a-z0-9+.-]*:", t, re.I) or t.startswith("#"):
            continue
        res.append(t.split("#")[0].split("?")[0])
    return [r for r in res if r]


SECREF = re.compile(r"(?:\]\(([^)\s#]+\.md)(?:#[^)]*)?\)|`([^`\s]+\.md)`)(?:\s*の)?\s*((?:§[0-9]+[0-9.a-z]*(?:\s*[・、と]\s*)?)+)")


def sections_of(path):
    """見出しの節番号。「## 3.5 推敲」「## §3.5 …」「（§3.0・§3）」のどれでも拾う"""
    out = set()
    for line in FENCE.sub("", open(path, encoding="utf-8").read()).splitlines():
        m = re.match(r"^#{1,6}\s+(.*)", line)
        if m:
            h = m.group(1)
            out |= {x.rstrip(".") for x in re.findall(r"§([0-9]+[0-9.a-z]*)", h)}
            n = re.match(r"(?:手順\s*)?([0-9]+(?:\.[0-9]+)*[a-z]?)[\s.．、：:）)]", h + " ")
            if n:
                out.add(n.group(1).rstrip("."))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    ap.add_argument("--max-lines", type=int, default=300)
    a = ap.parse_args()
    root = os.path.abspath(a.root)
    files = collect(root)
    rel = lambda p: os.path.relpath(p, root)
    problems = []

    # 1 行数
    for p in files:
        n = len(open(p, encoding="utf-8").read().splitlines())
        if n > a.max_lines:
            problems.append(("行数", rel(p), f"{n} 行（上限 {a.max_lines}）"))

    # 2 リンク切れ + グラフ
    graph = {}
    for p in files:
        outs = set()
        for t in links_of(p):
            tp = os.path.normpath(os.path.join(os.path.dirname(p), t))
            if not os.path.exists(tp):
                problems.append(("リンク切れ", rel(p), t))
                continue
            if tp.endswith(".md"):
                outs.add(tp)
        graph[p] = outs

    # 3 索引が全 md へ直接リンク
    index = os.path.normpath(os.path.join(root, INDEX_REL))   # Windows でも一覧の道（\ 区切り）と同じ形に
    files_index = os.path.normpath(os.path.join(root, FILES_REL))
    if not os.path.exists(index):
        problems.append(("索引", INDEX_REL, "索引が無い"))
    else:
        listed = graph.get(index, set()) | graph.get(files_index, set())
        for p in files:
            if p not in (index, files_index) and p not in listed:
                problems.append(("索引に無い", rel(p), f"{FILES_REL} からリンクされていない"))

    # 4 到達
    seen, stack = set(), [os.path.normpath(os.path.join(root, r)) for r in ROOTS_REL if os.path.exists(os.path.join(root, r))]
    while stack:
        x = stack.pop()
        if x in seen:
            continue
        seen.add(x)
        stack.extend(graph.get(x, ()))
    for p in files:
        if p not in seen:
            problems.append(("到達不能", rel(p), "README・INDEX からリンクをたどって着けない"))

    # 5 分割ファイルの先頭
    for p in files:
        parts = rel(p).split(os.sep)
        if "references" in parts[:-1] and parts[-1] != "INDEX.md":
            head = "\n".join(open(p, encoding="utf-8").read().splitlines()[:15])
            for k in ("このファイルを読むとき", "関連"):
                if k not in head:
                    problems.append(("先頭の案内", rel(p), f"先頭 15 行に「{k}」が無い"))

    # 7 zip の外へのリンク
    skills = {d for d in os.listdir(root) if os.path.isfile(os.path.join(root, d, "SKILL.md"))}
    for p in files:
        top = rel(p).split(os.sep)[0]
        if top not in skills or os.path.basename(p) == "README.md" or os.path.normpath(p) in (index, files_index):
            continue
        for t in links_of(p):
            if os.path.basename(t) == "THIRD_PARTY_NOTICES.md":
                continue
            tp = os.path.normpath(os.path.join(os.path.dirname(p), t))
            r = os.path.relpath(tp, root).split(os.sep)
            if r[0] == ".." or (r[0] not in skills):
                problems.append(("zip の外", rel(p), f"{t}（どのスキルの zip にも入らない）"))

    # 9 節の行き先・10 欄の名前
    by_name = {}
    for p in files:
        by_name.setdefault(os.path.basename(p), []).append(p)
    for p in files:
        if os.path.basename(p) == "CHANGELOG.md":
            continue   # 昔の記録は、そのときの節番号のまま残す
        text = FENCE.sub("", open(p, encoding="utf-8").read())
        for m in SECREF.finditer(text):
            t = m.group(1) or m.group(2)
            tp = os.path.normpath(os.path.join(os.path.dirname(p), t))
            if not os.path.exists(tp):
                same = by_name.get(os.path.basename(t), [])
                if m.group(1) or len(same) != 1:
                    continue   # リンク切れは 2 で見る。`名前.md` だけで 2 つ以上当たるものは決められない
                tp = same[0]
            have = sections_of(tp)
            for n in re.findall(r"§([0-9]+[0-9.a-z]*)", m.group(3)):
                n = n.rstrip(".")
                if n not in have:
                    problems.append(("節の行き先", rel(p), f"{t} に §{n} の見出しが無い"))
        if re.search(r"`approved:", text):
            problems.append(("欄の名前", rel(p), "`approved:` は `plan.approved:` と書く"))

    # 6 写し
    for x, y in COPIES:
        px, py = os.path.join(root, x), os.path.join(root, y)
        if not (os.path.exists(px) and os.path.exists(py)):
            problems.append(("写し", f"{x} / {y}", "片方が無い"))
        elif open(px, "rb").read() != open(py, "rb").read():
            problems.append(("写し", f"{x} / {y}", "中身が違う。kit が正なので python3 tools/sync_copies.py で配る"))
    # 8. SKILL.md の重さ：スキルが動くたびに全部読まれるので 12,000 バイトまで。細部は references/ に分ける（2026-12-21 の総点検）。feedback-store は生成物なので除く
    for k in sorted(os.listdir(root)):
        sk = os.path.join(root, k, "SKILL.md")
        if k != "feedback-store" and os.path.isfile(sk) and os.path.getsize(sk) > 12000:
            problems.append(("重さ", f"{k}/SKILL.md", f"{os.path.getsize(sk)} バイト（上限 12000）。細部を {k}/references/ に分け、SKILL.md には 1 行の案内を残す"))
    vers = {k: (open(os.path.join(root, k, "VERSION")).read().strip() if os.path.exists(os.path.join(root, k, "VERSION")) else "") for k in sync_copies.OWN if os.path.isdir(os.path.join(root, k))}
    if len(set(vers.values())) > 1:
        problems.append(("版", "VERSION", "自分たちのスキルの版がそろっていない（" + "・".join(f"{k} {v or '無し'}" for k, v in vers.items()) + "）。python3 tools/bump_version.py でそろえる"))
    rel = open(os.path.join(root, "visual-orchestrator/scripts/release.py"), encoding="utf-8").read()
    m = re.search(r"^SHARE = (\{.*?^\})", rel, re.S | re.M)
    if not m or eval(m.group(1)) != sync_copies.SHARE:
        problems.append(("写し", "visual-orchestrator/scripts/release.py", "SHARE の表が tools/sync_copies.py と違う。同じに直す"))

    print(f"検査した md：{len(files)} 件（上限 {a.max_lines} 行）")
    for kind, f, msg in problems:
        print(f"  [{kind}] {f}：{msg}")
    print(f"問題：{len(problems)} 件")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
