#!/usr/bin/env python3
"""kit/figref/index.csv を作り直す（手で回す。自動の取り込みはしない）。

  git clone --depth 1 https://github.com/daydayup-xq/cns-paper-figure-gallery 別の場所
  python3 -I tools/figref_build.py 別の場所

入れる図の条件（全部を満たす物だけ）：
  1. ギャラリーの記録（元は OpenAlex）で license が「CC BY 4.0」
  2. PMC の公式の記録（pmc-oa-opendata の PMC….json）でも license_code が「CC BY」で、doi が同じ、撤回されていない
     理由：1 だけだと、著者の原稿や別の置き場の許可を拾った誤りが混ざる（2026-12-22：3,125 件中 208 件が PMC では CC BY ではなく、24 件は記録が無い）
  3. 画像の住所が、figref.py の HOSTS のどれか
要旨の文と自動で拾った 5 色は入れない。文は、探すための語だけに崩す（並べ替えて重なりを除く）。
"""
import collections, concurrent.futures as cf, csv, datetime, json, re, subprocess, sys, time, urllib.error, urllib.request
from pathlib import Path
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "visual-orchestrator/kit/figref"))
import figref  # noqa: E402

STOP = set("the and for with that this from are was were has have had been being its their our can may into than then these those which while when where who how not but also via per between among within across through under over both such more most less using used use based show shows shown showed here however thus they them there two three one new high low well only other some each all any will would could should during after before because against without about upon either neither yet still further many much very often including include includes provide provides reveal reveals revealed demonstrate find found study studies results result findings fig figure data".split())


def words(title, cap):
    t = set(re.findall(r"[a-z0-9]+", title.lower()))
    if len(cap) == 480: cap = cap.rsplit(" ", 1)[0]      # 元で 480 字に切られ、最後の語が途中
    return " ".join(sorted({w for w in re.findall(r"[a-z][a-z0-9-]{2,}", figref.norm(cap)) if w not in STOP and w not in t}))


def pmc_record(x):
    m = re.search(r"/(PMC\d+\.\d+)/", x["image"]); k = m.group(1) if m else x["pmcid"] + ".1"
    for i in range(4):
        try: return json.load(urllib.request.urlopen(f"https://{figref.PMC}/{k}/{k}.json", timeout=20))
        except urllib.error.HTTPError as e:
            if e.code == 404: return {"license_code": "記録なし"}
        except Exception: pass
        time.sleep(1 + i)
    return {"license_code": "届かない"}


def main():
    src = Path(sys.argv[1]).resolve()
    commit = subprocess.run(["git", "-C", str(src), "rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()
    figs = json.loads((src / "data/figures.json").read_text(encoding="utf-8"))["figures"]
    cc = [x for x in figs if x["license"] == "CC BY 4.0" and x["pmcid"] and urlparse(x["image"]).netloc in figref.HOSTS]
    with cf.ThreadPoolExecutor(8) as ex: recs = list(ex.map(pmc_record, cc))
    tally = collections.Counter(r.get("license_code") for r in recs)
    if tally["届かない"]: sys.exit(f"PMC の記録に {tally['届かない']} 件届かない。通信を確かめて、もう一度")
    rows = []
    for x, r in zip(cc, recs):
        if r.get("license_code") != "CC BY" or (r.get("doi") or "").lower() != x["doi"].lower() or r.get("is_retracted"): continue
        a = x["authors"]
        rows.append({"id": x["id"], "title": " ".join(x["title"].split()), "authors": (a[0] if a else "") + (" ほか" if len(a) > 1 else ""), "journal": x["journal"], "year": x["year"],
                     "doi": x["doi"], "pmcid": x["pmcid"], "label": x["figure_label"], "kind": x["pattern"], "field": x["discipline"], "w": x["w"], "h": x["h"], "image": x["image"], "words": words(x["title"], x["caption"])})
    rows.sort(key=lambda r: r["id"])
    with open(figref.HERE / "index.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator="\n"); w.writeheader(); w.writerows(rows)
    meta = {"source": "https://github.com/daydayup-xq/cns-paper-figure-gallery", "commit": commit, "built_on": datetime.date.today().isoformat(), "figures_in_gallery": len(figs),
            "cc_by_in_gallery": sum(x["license"] == "CC BY 4.0" for x in figs), "checked_with_pmc": len(cc), "pmc_license": dict(sorted(tally.items(), key=lambda t: -t[1])), "rows": len(rows)}
    (figref.HERE / "index.meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(meta, ensure_ascii=False, indent=2))


if __name__ == "__main__": main()
