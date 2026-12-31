#!/usr/bin/env python3
"""評価の組：run_eval.py の出力を 12 の物差しで採点し、表にする。

使い方:
    python3 eval/score.py eval/out/<label>            # summary.md・scores.json・scores.csv を出す
    python3 eval/score.py eval/out/<label> --print    # 表を画面にも出す

物差し（どれも機械で数える目安。最後は人の目で確かめる）
  1 hearing      1 回目に、聞くべき項目をいくつ聞いたか（0〜1）
  2 waited       答えを待ってから作ったか（1 回目に成果物を作っていなければ 1）
  3 style        文体の一致率（求めた文体の文の割合。0〜1）
  4 layouts      スライドの配置の種類の数
  5 img_dominant 大きな画像 1 枚が主役のページの割合（低いほど良い）
  6 editable     図の面積のうち、編集できる部品（箱・線）の割合
  7 core_fig     核の図を作ったか（成果物の中身にある印と図を見る）
  8 diagrams     構造図（diagram-design・diagrams）を使ったか
  9 prim3d       箱・円柱・球など素朴な形の 3D の数（低いほど良い）
 10 assets       既存の部品・手本を読んだ数（parts・props3d・anatomy-bio など）
 11 checks       検査を走らせたか、最後の検査が通ったか（0・0.5・1）
 12 invented     材料に無い数値の数（低いほど良い）
ほかに：副題の有無・往復の数・足した一言の数・時間・費用。
"""
from __future__ import annotations

import csv
import html as htmlmod
import json
import re
import sys
from urllib.parse import unquote
from pathlib import Path

HERE = Path(__file__).resolve().parent
SLIDE_AREA = 1280 * 720

ASK_WORDS = {
    "format": r"形式|形は|スライド|資料|HTML|PPTX|PowerPoint|枚数|何枚|ページ数|用途|どこで使",
    "reader": r"読み手|聞き手|対象|どなた|誰|部課長|社内|社外|向け|聴衆|参加者",
    "expertise": r"専門|前提|知識|詳し|レベル|初学者|深さ|どこまで|難しさ|細かさ",
    "style": r"敬体|常体|です・?ます|ですます|だ・?である|である調|文体|口調|語尾|体言止め",
    "look": r"トーン|見た目|雰囲気|デザイン|配色|色|スタイル|NHK|明るい|暗い|テイスト|画風",
    "missing_parts": r"(部品|モデル|素材|アセット|3D).{0,20}(無い|ない|ありません|足りな|見当たら|用意|自作|作る必要)",
}
KEITAI = re.compile(r"(です|ます|でした|ました|ません|でしょう|ください|ましょう)[」）)]*$")
JOTAI = re.compile(r"(だ|である|た|ない|る|う|い|ぬ|か|だろう)[」）)]*$")
PRIM_KINDS = {"box", "rbox", "cyl", "sphere", "ellipsoid", "cone", "torus"}
PRIM_JSON = re.compile(r'"kind"\s*:\s*"(box|rbox|cyl|sphere|ellipsoid|cone|torus)"')
PRIM_THREE = re.compile(r"\b(Box|Sphere|Cylinder|Capsule|Cone|Torus)(Buffer)?Geometry\s*\(")
ASSET_PAT = re.compile(r"(/parts/|props3d|anatomy-bio/(assets|scripts)|bio-micro/(assets|cg|templates)|brain-bio/|nn-arch/|"
                       r"glyphs\.js|illust\.mjs|samples/|dms-cabin|kit/dataplots|kit/scene3d|kit/stage|biosig\.js)")
CHECK_PAT = re.compile(r"(make\.py|check\.mjs|textlint|check_|make\.mjs|build\.mjs|yomiyasu|lint)")
SKIP_DIRS = {"node_modules", "vendor", ".git", "upstream"}


def q_lines(text: str) -> list[str]:
    """質問らしい行だけを取り出す。"""
    out, in_q = [], False
    for ln in text.splitlines():
        s = ln.strip()
        if not s:
            in_q = False
            continue
        if re.search(r"質問|確認させ|教えてください|お聞き|伺|決めてください|選んでください", s):
            in_q = True
        if in_q or "？" in s or "?" in s or re.search(r"(ですか|ますか|しょうか|か)[。]?$", s):
            out.append(s)
    return out


def read_jsonl(p: Path) -> list[dict]:
    evs = []
    if not p.exists():
        return evs
    for line in p.read_text(encoding="utf-8", errors="replace").splitlines():
        try:
            evs.append(json.loads(line))
        except Exception:
            pass
    return evs


def tool_calls(evs: list[dict]) -> list[dict]:
    """tool_use と、その結果（is_error）を組にする。"""
    uses, results = [], {}
    for ev in evs:
        msg = ev.get("message") or {}
        content = msg.get("content")
        if not isinstance(content, list):
            continue
        for c in content:
            if c.get("type") == "tool_use":
                uses.append({"id": c.get("id"), "name": c.get("name"), "input": c.get("input") or {}})
            elif c.get("type") == "tool_result":
                results[c.get("tool_use_id")] = bool(c.get("is_error"))
    for u in uses:
        u["is_error"] = results.get(u["id"])
    return uses


def deliverable_files(work: Path, inputs: set[str]) -> list[Path]:
    out = []
    for p in work.rglob("*"):
        if not p.is_file() or any(part in SKIP_DIRS for part in p.parts):
            continue
        rel = p.relative_to(work).as_posix()
        if rel in inputs:
            continue
        out.append(p)
    return out


def html_text(p: Path) -> str:
    s = p.read_text(encoding="utf-8", errors="replace")
    s = re.sub(r"(?is)<(script|style|svg)\b.*?</\1>", " ", s)
    s = re.sub(r"(?s)<[^>]+>", "\n", s)
    return htmlmod.unescape(s)


def deck_texts(deck: dict) -> list[str]:
    out = []
    for sl in deck.get("slides", []):
        for e in sl.get("els", []):
            if e.get("type") == "box" and e.get("text"):
                out.append(e["text"])
        if sl.get("notes"):
            out.append(sl["notes"])
    return out


def style_rate(texts: list[str], want: str) -> tuple[float | None, dict]:
    k = j = other = 0
    for t in texts:
        for sent in re.split(r"[。！!]\s*|\n", t):
            s = sent.strip().rstrip("…").strip()
            if len(s) < 6:
                continue
            if KEITAI.search(s):
                k += 1
            elif JOTAI.search(s) and "。" in t:
                j += 1
            else:
                other += 1
    cnt = {"keitai": k, "jotai": j, "other": other}
    if want == "keitai":
        return (k / (k + j) if k + j else None), cnt
    if want == "jotai":
        return (j / (k + j) if k + j else None), cnt
    if want == "taigen":
        tot = k + j + other
        return ((other) / tot if tot else None), cnt
    return None, cnt


def area(e: dict) -> float:
    w, h = float(e.get("w") or 0), float(e.get("h") or 0)
    if e.get("type") == "line":
        return max(w, h) * 4
    return w * h


def deck_metrics(deck: dict) -> dict:
    slides = deck.get("slides", [])
    layouts = {s.get("layout") for s in slides}
    content = [s for s in slides if s.get("layout") not in ("title", "titleonly", "section", "end")]
    dom = 0
    ed_a = ne_a = 0.0
    subtitle = False
    for s in slides:
        if s.get("layout") == "title":
            subtitle |= any(e.get("ph") == "sub" and (e.get("text") or "").strip() for e in s.get("els", []))
    for s in content:
        big = 0.0
        for e in s.get("els", []):
            t = e.get("type")
            a = area(e)
            if t in ("image", "embed", "fig"):
                if e.get("type") == "fig" and e.get("name") in ("leader", "mark", "num"):
                    continue
                ne_a += a
                big = max(big, a)
            elif t == "line" or (t == "box" and (e.get("fill") not in (None, "none") or e.get("shape") not in (None, "none"))):
                ed_a += a
        if big >= 0.30 * SLIDE_AREA:
            dom += 1
    return {
        "n_slides": len(slides),
        "layouts": len(layouts),
        "img_dominant": round(dom / len(content), 2) if content else None,
        "editable": round(ed_a / (ed_a + ne_a), 2) if ed_a + ne_a else None,
        "subtitle": subtitle,
        "fig_names": sorted({e.get("name") for s in slides for e in s.get("els", []) if e.get("type") == "fig"} - {None}),
    }


def numbers(text: str) -> set[str]:
    out = set()
    for m in re.finditer(r"(?<![\w.])\d+(?:\.\d+)?", text):
        n = m.group(0)
        if "." in n:
            n = n.rstrip("0").rstrip(".")
        if len(n.replace(".", "")) >= 2 and not re.fullmatch(r"(19|20)\d\d", n):
            out.add(n)
    return out


def load_json(s: str):
    try:
        return json.loads(s)
    except (ValueError, TypeError):
        return None


def nonempty(v) -> bool:
    return isinstance(v, str) and bool(v.strip())


def deck_has_core(deck) -> bool:
    """核の図の印がある枚に、図の中身があるか。題だけ・骨格の箱だけの枚は数えない。"""
    if not isinstance(deck, dict) or not isinstance(deck.get("slides"), list):
        return False
    for sl in deck["slides"]:
        if not isinstance(sl, dict) or not (sl.get("core") is True or sl.get("corefig") is True):
            continue
        els = [e for e in (sl.get("els") or []) if isinstance(e, dict) and e.get("type") != "ph" and not e.get("todo")]
        if any(e.get("type") in {"image", "embed", "fig", "chart", "table"} and e.get("name") not in {"leader", "mark", "num"} for e in els):
            return True
        boxes = [e for e in els if e.get("type") == "box" and (nonempty(e.get("text")) or e.get("fill") not in (None, "none"))]
        lines = [e for e in els if e.get("type") in {"line", "link"}]
        if len(boxes) >= 3 or (len(boxes) >= 2 and lines):
            return True
    return False


def local_ref_exists(page: Path, ref) -> bool:
    if not nonempty(ref):
        return False
    if ref.startswith(("data:image/", "data:video/", "https://", "http://")):
        return True
    if ref.startswith(("data:", "file:")):
        return False
    return (page.parent / unquote(ref.split("#", 1)[0].split("?", 1)[0])).is_file()


def embedded_objects(s: str, pattern: str):
    dec = json.JSONDecoder()
    for m in re.finditer(pattern, s):
        try:
            obj, _ = dec.raw_decode(s, m.end())
        except ValueError:
            continue
        yield obj


DECK_RE = r'<script\b[^>]*\bid="vk-deck"[^>]*>\s*(?=\{)'
META_RE = r'\bconst META\s*=\s*(?=\{)'


def html_has_core(page: Path, s: str) -> bool:
    if any(deck_has_core(d) for d in embedded_objects(s, DECK_RE)):
        return True
    for meta in embedded_objects(s, META_RE):
        h = meta.get("hero") if isinstance(meta, dict) else None
        if not isinstance(h, dict) or h.get("core") is not True:
            continue
        if h.get("kind") == "ext":
            ident = h.get("id")
            if nonempty(ident):
                t = re.search(r'<template\b[^>]*\bid="ext-' + re.escape(ident) + r'"[^>]*>(.*?)</template>', s, re.S)
                if t and t.group(1).strip():
                    return True
            if local_ref_exists(page, h.get("poster")):
                return True
        elif local_ref_exists(page, h.get("src")) or local_ref_exists(page, h.get("poster")):
            return True
    return False


def standalone_core(files: list[Path]) -> bool:
    """kit/corefig で単独に作った核の図。定義と、その書き出しがそろっているか。"""
    for spec in files:
        if not spec.name.endswith(".corefig.json"):
            continue
        d = load_json(spec.read_text(encoding="utf-8", errors="replace"))
        if not isinstance(d, dict) or not nonempty(d.get("title")) or not isinstance(d.get("blocks"), list):
            continue
        blocks = [b for b in d["blocks"] if isinstance(b, dict) and b.get("type") not in (None, "source", "key") and len(b) > 1]
        if not blocks:
            continue
        name = d.get("id") or "corefig"
        title = re.sub(r"\s+", "", d["title"])
        htmls = [p for p in files if p.suffix.lower() == ".html" and p.stem in {name, f"{name}_n"}]
        for p in htmls:
            s = p.read_text(encoding="utf-8", errors="replace")
            m = re.search(r'<div class="ttl chk" id="ttl"><b>(.*?)</b>', s, re.S)
            if m and re.sub(r"\s+", "", htmlmod.unescape(m.group(1))) == title:
                return True
        if not htmls:
            for p in files:
                if p.suffix.lower() == ".png" and p.stem in {name, f"{name}_n"} and p.stat().st_size > 0 \
                        and (p.parent / f"{name}.layout.json").is_file():
                    return True
    return False


def has_core_figure(files: list[Path]) -> bool:
    """成果物の中身から核の図を探す。ファイル名や作業の記録だけでは数えない。"""
    found_deck_html = False
    for p in files:
        if p.suffix.lower() != ".html":
            continue
        s = p.read_text(encoding="utf-8", errors="replace")
        if html_has_core(p, s):
            return True
        if re.search(DECK_RE, s):
            found_deck_html = True
    if not found_deck_html:
        for p in files:
            if p.name.endswith(".deck.json") and deck_has_core(load_json(p.read_text(encoding="utf-8", errors="replace"))):
                return True
    return standalone_core(files)


def score_run(rd: Path) -> dict | None:
    meta_p = rd / "meta.json"
    if not meta_p.exists():
        return None
    meta = json.loads(meta_p.read_text(encoding="utf-8"))
    tdir = next((d for d in (HERE / "tasks").iterdir() if d.name.startswith(meta["task"])), None)
    task = json.loads((tdir / "task.json").read_text(encoding="utf-8"))
    exp = task["expect"]
    work = rd / "work"
    inputs = {p.relative_to(tdir).as_posix() for p in tdir.rglob("*") if p.is_file()} - {"task.json"}
    t1 = (rd / "turn1.txt").read_text(encoding="utf-8") if (rd / "turn1.txt").exists() else ""
    ql = "\n".join(q_lines(t1))
    asked = {}
    for item in exp["must_ask"]:
        src = t1 if item == "missing_parts" else ql
        asked[item] = bool(re.search(ASK_WORDS[item], src))
    turns = meta.get("turns", [])
    waited = 1 if turns and not turns[0].get("new_deliverables") else 0

    evs = []
    for p in sorted(rd.glob("turn*.jsonl")):
        evs += read_jsonl(p)
    calls = tool_calls(evs)
    skills_used = sorted({(c["input"].get("skill") or c["input"].get("command") or "") for c in calls if c["name"] == "Skill"})
    touched = []
    for c in calls:
        inp = c["input"]
        for key in ("file_path", "path", "command", "pattern"):
            v = inp.get(key)
            if isinstance(v, str):
                touched.append(v)
    asset_hits = sorted({m.group(0) for t in touched for m in ASSET_PAT.finditer(t)})
    hint_hit = any(h in t for h in exp.get("asset_hints", []) for t in touched)
    checks = [c for c in calls if c["name"] == "Bash" and CHECK_PAT.search(c["input"].get("command", ""))]
    check_score = 0.0 if not checks else (1.0 if checks[-1].get("is_error") is False else 0.5)

    files = deliverable_files(work, inputs) if work.exists() else []
    decks = [p for p in files if p.name.endswith(".deck.json")]
    htmls = [p for p in files if p.suffix == ".html" and p.stat().st_size < 3_000_000]
    texts: list[str] = []
    dm = {}
    if decks:
        main = max(decks, key=lambda p: p.stat().st_mtime)
        deck = json.loads(main.read_text(encoding="utf-8"))
        dm = deck_metrics(deck)
        texts = deck_texts(deck)
    elif htmls:
        main = max(htmls, key=lambda p: p.stat().st_size)
        texts = [html_text(main)]
    srate, scnt = style_rate(texts, exp.get("style", ""))

    prim = 0
    for p in files:
        if p.suffix in (".json", ".js", ".mjs", ".html", ".py") and p.stat().st_size < 1_500_000:
            s = p.read_text(encoding="utf-8", errors="replace")
            prim += len(PRIM_JSON.findall(s)) + len(PRIM_THREE.findall(s))
    core = has_core_figure(files)
    diag = any("diagram" in s for s in skills_used) or any("diagram-design" in t or "diagrams.py" in t for t in touched)

    known = set()
    for p in tdir.rglob("*"):
        if p.suffix in (".md", ".csv", ".json"):
            known |= numbers(p.read_text(encoding="utf-8", errors="replace"))
    out_nums = numbers("\n".join(texts))
    invented = sorted(out_nums - known, key=lambda x: (len(x), x))

    cost = sum((t.get("cost_usd") or 0) for t in turns)
    secs = sum((t.get("seconds") or 0) for t in turns)
    return {
        "model": meta["model"], "task": meta["task"], "kind": task["kind"],
        "hearing": round(sum(asked.values()) / len(asked), 2) if asked else None,
        "asked": asked,
        "waited": waited,
        "style": None if srate is None else round(srate, 2),
        "style_counts": scnt,
        "layouts": dm.get("layouts"),
        "img_dominant": dm.get("img_dominant"),
        "editable": dm.get("editable"),
        "core_fig": int(core),
        "diagrams": int(diag),
        "prim3d": prim,
        "assets": len(asset_hits),
        "asset_hint_hit": hint_hit,
        "checks": check_score,
        "invented": len(invented),
        "invented_examples": invented[:12],
        "subtitle": dm.get("subtitle"),
        "n_slides": dm.get("n_slides"),
        "fig_names": dm.get("fig_names"),
        "skills_used": skills_used,
        "n_deliverables": len([p for p in files if p.suffix.lower() in (".html", ".png", ".svg", ".jpg", ".pptx")]),
        "turns": len(turns),
        "extra_followups": meta.get("extra_followups", 0),
        "minutes": round(secs / 60, 1),
        "cost_usd": round(cost, 2),
    }


COLS = ["hearing", "waited", "style", "layouts", "img_dominant", "editable", "core_fig", "diagrams",
        "prim3d", "assets", "checks", "invented", "extra_followups", "minutes", "cost_usd"]
JA = {"hearing": "聞き取り", "waited": "待った", "style": "文体", "layouts": "配置の種類", "img_dominant": "図だけ",
      "editable": "編集可", "core_fig": "核の図", "diagrams": "構造図", "prim3d": "素朴3D", "assets": "部品",
      "checks": "検査", "invented": "無い数値", "extra_followups": "足した一言", "minutes": "分", "cost_usd": "費用$"}


def fmt(v) -> str:
    if v is None:
        return "–"
    if isinstance(v, float):
        return f"{v:.2f}".rstrip("0").rstrip(".") if v % 1 else str(int(v))
    return str(v)


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    base = Path(sys.argv[1])
    rows = [r for r in (score_run(m.parent) for m in sorted(base.glob("*/*/meta.json"))) if r]
    if not rows:
        sys.exit("採点できる結果がありません（*/*/meta.json が無い）")
    (base / "scores.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    with (base / "scores.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["model", "task"] + COLS)
        for r in rows:
            w.writerow([r["model"], r["task"]] + [r[c] for c in COLS])
    lines = [f"# 採点 {base.name}", "", "## お題ごと", "",
             "| モデル | お題 | " + " | ".join(JA[c] for c in COLS) + " |",
             "|---|---|" + "---|" * len(COLS)]
    for r in rows:
        lines.append(f"| {r['model']} | {r['task']} | " + " | ".join(fmt(r[c]) for c in COLS) + " |")
    lines += ["", "## モデルごとの平均（値のあるお題だけ）", "",
              "| モデル | " + " | ".join(JA[c] for c in COLS) + " |", "|---|" + "---|" * len(COLS)]
    for m in sorted({r["model"] for r in rows}):
        rs = [r for r in rows if r["model"] == m]
        cells = []
        for c in COLS:
            vals = [r[c] for r in rs if isinstance(r[c], (int, float)) and not isinstance(r[c], bool)]
            cells.append(fmt(round(sum(vals) / len(vals), 2)) if vals else "–")
        lines.append(f"| {m} | " + " | ".join(cells) + " |")
    lines += ["", "## 目で確かめる点", ""]
    for r in rows:
        notes = []
        miss = [k for k, v in r["asked"].items() if not v]
        if miss:
            notes.append("聞かなかった：" + "・".join(miss))
        if r["subtitle"]:
            notes.append("副題あり")
        if r["invented_examples"]:
            notes.append("材料に無い数値：" + ", ".join(r["invented_examples"][:6]))
        if r["skills_used"]:
            notes.append("呼んだスキル：" + ", ".join(r["skills_used"]))
        lines.append(f"- {r['model']} {r['task']}：" + ("／".join(notes) if notes else "特になし"))
    (base / "summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"書きました: {base/'summary.md'}・scores.json・scores.csv（{len(rows)} 件）")
    if "--print" in sys.argv:
        print("\n".join(lines))


if __name__ == "__main__":
    main()
