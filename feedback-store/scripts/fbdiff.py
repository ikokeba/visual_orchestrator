#!/usr/bin/env python3
"""fbdiff.py — 利用者が直した版から「ずれ」（作ったものと期待の違い）を取り出し、決まりの案を作る材料にする

  python3 scripts/fbdiff.py <直した版> [--json ずれ.json]

読めるもの
  - スライド（kit/slides）：保存した HTML（中の deck.edits）、「変更の記録（JSON）」、チャットに貼られた記録を写したファイル
  - 資料（motion-visual-handbook）：「変更の記録（JSON）」（changes）、保存した HTML（中の #hb-edits）
出力：種類ごとのまとめ（Markdown）と、似た直しの集まり（同じ種類・同じ値の直しが何度も出たら、決まりの候補）
"""
import argparse, html, json, re, sys, collections
def strip(h): return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", h or ""))).strip()
def from_text(t):
    m = re.search(r'<script type="application/json" id="vk-deck">(.*?)</script>', t, re.S)
    if m: d = json.loads(m.group(1)); return "slides", d.get("title", ""), [c for s in d.get("edits", []) for c in s.get("changes", [])]
    m = re.search(r'<script type="application/json" id="hb-edits">(.*?)</script>', t, re.S)
    if m:
        ops = json.loads(m.group(1)); title = (re.search(r"<title>(.*?)</title>", t) or [None, ""])[1]; out = []
        def one(o):
            if o["t"] == "multi": [one(x) for x in o["ops"]]; return
            if o["t"] == "html": out.append({"kind": "文章を直す", "before": o.get("pv", ""), "after": strip(o["v"])})
            elif o["t"] == "badd": out.append({"kind": "足す", "what": (re.match(r"<(\w+)", o["html"]) or [None, ""])[1], "text": strip(o["html"])[:200]})
            elif o["t"] == "bdel": out.append({"kind": "消す", "text": o.get("txt", "")})
            elif o["t"] == "bmove": out.append({"kind": "上へ動かす" if o["d"] < 0 else "下へ動かす"})
            elif o["t"] == "stxt": out.append({"kind": "図の文字を直す", "before": o.get("pv", ""), "after": o["v"]})
            elif o["t"] == "sattr": out.append({"kind": "図の色を変える", "attr": o["k"], "value": o["v"]})
            else: out.append({"kind": {"sxf": "図の部品を動かす・大きさを変える", "sline": "線の端を動かす", "sdel": "図の部品を消す", "sdup": "図の部品を複製", "sadd": "図に部品を足す", "sorder": "図の重ね順"}.get(o["t"], o["t"])})
        [one(o) for o in ops]; return "doc", title, out
    i = t.find("{"); d = json.loads(t[i:])
    if d.get("kind") == "slides" or "sessions" in d: return "slides", d.get("doc", ""), [c for s in d.get("sessions", []) for c in s.get("changes", [])]
    return "doc", d.get("doc", ""), d.get("changes", [])
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("src"); ap.add_argument("--json"); a = ap.parse_args()
    kind, title, ch = from_text(open(a.src, encoding="utf-8").read())
    print(f"# ずれの一覧：{title}（{ {'slides':'スライド','doc':'資料'}[kind] }・{len(ch)} 件）\n")
    by = collections.defaultdict(list)
    for c in ch: by[c["kind"]].append(c)
    for k, lst in sorted(by.items(), key=lambda x: -len(x[1])):
        print(f"## {k}（{len(lst)}）")
        for c in lst[:30]:
            where = (f"{c['slide']} 枚目「{c.get('title','')}」" if "slide" in c else c.get("section", "")) + (f" 図{c['inFig']}の中" if c.get("inFig") else "")
            el = c.get("el", {}); what = el.get("type", "") + (f"（{el.get('ph')}）" if el.get("ph") else "")
            detail = ""
            if "before" in c or "after" in c: detail = f"「{str(c.get('before',''))[:60]}」→「{str(c.get('after',''))[:60]}」"
            elif "dx" in c: detail = f"dx={c['dx']} dy={c['dy']}"
            elif "changes" in c: detail = "、".join(f"{k2}: {v[0]}→{v[1]}" for k2, v in c["changes"].items())
            elif c.get("text") or c.get("el", {}).get("text"): detail = "「" + str(c.get("text") or c["el"].get("text"))[:60] + "」"
            elif c.get("attr"): detail = f"{c['attr']}→{c['value']}"
            print(f"- {where} {what} {detail}".rstrip())
        if len(lst) > 30: print(f"- ほか {len(lst)-30} 件")
        print()
    # 似た直しの集まり：同じ種類で、同じ見た目の値・同じ方向の直しが 2 回以上
    pat = collections.Counter()
    for c in ch:
        if c["kind"] == "見た目を変える":
            for k2, v in c["changes"].items(): pat[(c["kind"], (c.get("el") or {}).get("type"), k2, json.dumps(v[1], ensure_ascii=False))] += 1
        elif c["kind"] in ("要素を消す", "消す", "図の部品を消す"): pat[(c["kind"], (c.get("el") or {}).get("type") or c.get("what"), (c.get("el") or {}).get("ph"), "")] += 1
        elif c["kind"] == "文字を直す" and (c.get("el") or {}).get("ph") == "title": pat[("表題を直す", "", "", "")] += 1
        elif c["kind"] == "大きさを変える": pat[(c["kind"], (c.get("el") or {}).get("type"), "大きく" if c["after"][0] * c["after"][1] > c["before"][0] * c["before"][1] else "小さく", "")] += 1
    rep = [(k, n) for k, n in pat.most_common() if n >= 2]
    print("## くり返し出た直し（決まりの候補）")
    print("\n".join(f"- {' / '.join(x for x in k if x)}：{n} 回" for k, n in rep) if rep else "- なし（1 回ずつの直しは、その資料だけの事情かもしれない。利用者に聞く）")
    if a.json: json.dump({"doc": title, "kind": kind, "changes": ch, "repeats": [[list(k), n] for k, n in rep]}, open(a.json, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
if __name__ == "__main__": main()
