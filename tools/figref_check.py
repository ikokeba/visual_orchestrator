#!/usr/bin/env python3
"""kit/figref の検査（通信しない）：CC BY と確かめた図だけが出るか、対象外の図の住所を出さないか、画像が残らないか・混ざらないか。
使い方：python3 tools/figref_check.py　　問題があれば終了 1"""
import contextlib, csv, io, json, re, subprocess, sys, tempfile
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
KIT = ROOT / "visual-orchestrator/kit"
sys.path.insert(0, str(KIT / "figref"))
import figref  # noqa: E402

# ギャラリーでは CC BY 4.0 だが、PMC の記録では違う物・はじめから対象外の物（索引にあってはいけない）
BANNED = ["cell-2024-pmc12055030", "science-2024-pmc11542606", "patterns-2026-pmc12873903", "nature-genetics-2026-pmc12485989", "science-advances-2024-pmc11397496",
          "cell-2026-pmc13014018", "cell-2026-pmc13094722", "cell-2026-10-1016-j-cell-2026-03-006"]
bad = []


def ok(cond, name):
    print(("○ " if cond else "× ") + name)
    if not cond: bad.append(name)


def call(*args):
    """figref を中で呼ぶ。(終了コード, 出力)"""
    buf, old = io.StringIO(), sys.argv
    sys.argv = ["figref.py", *args]
    try:
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf): figref.main()
        code = 0
    except SystemExit as e: code = e.code or 0
    finally: sys.argv = old
    return code, buf.getvalue()


rows = figref.load()
meta = json.loads((KIT / "figref/index.meta.json").read_text(encoding="utf-8"))
ids = {r["id"] for r in rows}
ok(len(rows) == len(ids) == meta["rows"] > 2000, f"索引 {len(rows)} 件：重なりなし・記録の件数と同じ")
ok(set(rows[0]) == {"id", "title", "authors", "journal", "year", "doi", "pmcid", "label", "kind", "field", "w", "h", "image", "words"}, "列は決めた物だけ（5 色の抽出や要旨の文は無い）")
ok(all(urlparse(r["image"]).scheme == "https" and urlparse(r["image"]).netloc in figref.HOSTS for r in rows), "画像の住所は決めた置き場だけ")
ok(all(re.fullmatch(r"PMC\d+", r["pmcid"]) and r["doi"].startswith("10.") and r["title"] and r["authors"] for r in rows), "全件に PMC の番号・doi・題・著者がある（出典を書ける）")
ok(all(r["words"].split() == sorted(set(r["words"].split())) for r in rows), "説明は、並べ替えた語だけ（文になっていない）")
ok(not ids & set(BANNED), "PMC で CC BY ではない図・対象外の図が入っていない")
for b in BANNED[:2] + ["no-such-id"]:
    for c in ("show", "look", "credit"):
        code, out = call(c, b)
        if code != 2 or "http" in out: ok(False, f"{c} {b} が止まらない、または住所が出る"); break
ok(True, "索引に無い図は、詳しい情報も画像も出典も出さない")

code, out = call("find", "脈波", "センサー", "-n", "5")
ok(code == 0 and "science-advances-2025-pmc12571053" in out, "日本語の語でも、装着センサーの図が見つかる")
code, out = call("find", "zzzz")
ok(code == 0 and "samples/core" in out, "見つからないときの進み方を出す")

pmc = [r for r in rows if urlparse(r["image"]).netloc == figref.PMC][:7]
with tempfile.TemporaryDirectory() as t:
    figref.TMP = Path(t) / "vo-figref"; real, asked = figref.get, []
    state = {"license": "CC BY", "body": b"\xff\xd8\xff" + b"0" * 50}

    def fake(url, limit):
        asked.append(url)
        return json.dumps({"license_code": state["license"]}).encode() if url.endswith(".json") else state["body"]
    figref.get = fake
    code, out = call("look", pmc[0]["id"])
    ok(code == 0 and len(list(figref.TMP.iterdir())) == 1, "CC BY の図は一時フォルダに 1 枚だけ置く")
    call("clear"); ok(not list(figref.TMP.iterdir()), "clear で画像が消える")
    state["license"] = "CC BY-NC"; asked.clear(); code, out = call("look", pmc[0]["id"])
    ok(code == 1 and pmc[0]["image"] not in asked and not list(figref.TMP.iterdir()), "見る直前に CC BY でなくなっていたら、画像を取りに行かない")
    state.update(license="CC BY", body=b"<html>"); code, out = call("look", pmc[0]["id"])
    ok(code == 1 and not list(figref.TMP.iterdir()), "画像でない物は置かない")
    code, out = call("look", *[r["id"] for r in pmc]); ok(code == 2, "7 枚は多すぎると止まる")
    figref.get = real
try: figref.get("https://example.com/a.png", 10); ok(False, "決めた置き場の外に行かない")
except SystemExit: ok(True, "決めた置き場の外に行かない")
ok(figref.NoRedirect().redirect_request(None, None, 302, "", {}, "https://example.com/") is None, "転送された先には行かない")

ok(figref.audit_text('{"src":"' + rows[0]["image"].replace("/", "\\/") + '"}') and figref.audit_text("![x](/tmp/vo-figref/a.png)"), "成果物に見本の画像が混ざると分かる")
ok(not figref.audit_text("https://doi.org/" + rows[0]["doi"] + " https://media.springernature.com/other.png"), "出典の doi や、材料の別の図では止めない")
with tempfile.TemporaryDirectory() as t:
    md = Path(t) / "x.slides.md"; src = (KIT / "slides/examples/onepic.slides.md").read_text(encoding="utf-8")
    md.write_text(src + f"\n\n<!-- image#ref: {rows[0]['image']} | 見本 | 100,100,400,300 | kind=illust -->\n", encoding="utf-8")
    r = subprocess.run([sys.executable, str(KIT / "slides/make.py"), str(md), "--no-brief", "--no-check", "--no-pptx", "--no-poster", "--draft"], capture_output=True, text=True, encoding="utf-8")
    ok(r.returncode != 0 and "配置の見本の画像が原稿に入っています" in r.stderr, "make.py は、原稿に見本の画像があると始めに止まる")
print(f"問題：{len(bad)} 件"); sys.exit(1 if bad else 0)
