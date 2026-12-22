#!/usr/bin/env python3
"""figref：核の図の配置を決める前に、似た論文の図（CC BY だけ）を探して見る。借りるのは配置だけ。

  python3 figref.py find 語 [語 …] [--kind 種類] [--field 分野] [--from pmc] [-n 12]   探す（語は英語。日本語の主な語は英語に直す）
  python3 figref.py show ID …      1 件ずつの詳しい情報
  python3 figref.py look ID …      画像を一時フォルダに置き、場所を出す（6 枚まで）。Read で開いて配置を読む
  python3 figref.py clear          一時フォルダの画像を消す（見終わったら必ず）
  python3 figref.py credit ID …    出典の文
  python3 figref.py audit ファイル …  成果物に、見本の画像の住所や一時フォルダの画像が入っていないか

守ること（2026-12-22 の利用者の決定「CC BY の図だけ見る」）：
  - 索引 index.csv には、ギャラリーの記録と PMC の公式の記録の両方が CC BY の図しか入っていない。索引に無い図は出さない・開かない
  - 画像は成果物・リポジトリ・作業フォルダに置かない。一時フォルダの画像は 1 日で消す
  - 通信は下の HOSTS だけ。断られたら、同じ図を別の置き場から取りに行かない
標準ライブラリだけで動く（Pillow があれば PNG に直して縮める）。
"""
import argparse, csv, json, os, re, sys, tempfile, time, unicodedata, urllib.error, urllib.request
from pathlib import Path
from urllib.parse import urlparse

for _s in (sys.stdout, sys.stderr):
    try: _s.reconfigure(encoding="utf-8", errors="replace")
    except Exception: pass

HERE = Path(__file__).resolve().parent
PMC = "pmc-oa-opendata.s3.amazonaws.com"
HOSTS = {PMC: "pmc", "media.springernature.com": "springer", "ars.els-cdn.com": "elsevier"}
KINDS = {"mechanism": "仕組み", "pipeline": "流れ", "graphical-abstract": "要約の絵", "multipanel": "複数の枠", "characterization": "測定・形"}
MAX_LOOK, MAX_BYTES, KEEP_SEC = 6, 15_000_000, 24 * 3600
TMP = Path(tempfile.gettempdir()) / "vo-figref"
# 日本語の主な語 → 索引の語（| は「どれか」）
JA = {"脈波": "photoplethysm|ppg|pulse|wearable", "心電": "electrocardio|ecg|cardiac", "血圧": "blood pressure|hemodynamic", "血糖": "glucose",
      "血流": "blood flow|perfusion|vascular", "皮膚": "skin|epiderm", "装着": "wearable", "ウェアラブル": "wearable", "汗": "sweat",
      "センサ": "sensor|biosens|sensing", "超音波": "ultrasound|ultrasonic", "脳": "brain|cortex|neural", "睡眠": "sleep", "眠気": "drows|sleep|arousal",
      "顔": "face|facial", "視線": "gaze|eye", "カメラ": "camera|imaging|video", "画像": "image|imaging", "運転": "driv|vehicle|autonomous",
      "学習": "learning|train", "深層学習": "deep learning|neural network", "基盤モデル": "foundation model", "推定": "predict|estimat", "診断": "diagnos",
      "拡散モデル": "diffusion model|generative", "ロボット": "robot", "光": "optic|photon|light", "細胞": "cell", "薬": "drug|therap", "電池": "batter"}


def die(msg, code=2):
    print(f"止める：{msg}", file=sys.stderr); sys.exit(code)


def load():
    with open(HERE / "index.csv", encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def pick(rows, ids):
    by = {r["id"]: r for r in rows}
    out = []
    for i in ids:
        if i not in by: die(f"{i} は索引に無い（CC BY と確かめられた図だけが入っている）。住所を探して開かない")
        out.append(by[i])
    return out


def norm(s): return unicodedata.normalize("NFKC", s).lower()


def expand(q):
    """1 つの語を「どれか」の並びに。日本語は表の語を含めば英語に直す。"""
    q = norm(q)
    hit = [v for k, v in JA.items() if k in q]
    if hit: return "|".join(hit).split("|")
    if re.search(r"[^\x00-\x7f]", q): print(f"注意: 「{q}」は表に無い日本語なので、英語の語で探し直す", file=sys.stderr)
    return [q]


def has(text, alts):
    """alts のどれかが、語の頭から当たるか（ppg は cppg に当たらない）。空白のある語は、全部の語があれば当たり（索引の語は並べ替えてある）。"""
    return any(all(re.search(r"(?<![a-z0-9])" + re.escape(w), text) for w in alt.split()) for alt in alts)


def score(r, terms):
    t, w = norm(r["title"]), norm(r["title"] + " " + r["words"])
    s = n = 0
    for alts in terms:
        if has(t, alts): n += 1; s += 3
        elif has(w, alts): n += 1; s += 1
    return n, s


def cmd_find(a):
    rows, terms = load(), [expand(q) for q in a.query]
    hits = []
    for r in rows:
        if a.kind and r["kind"] != a.kind: continue
        if a.field and r["field"] != a.field: continue
        if a.host and HOSTS[urlparse(r["image"]).netloc] != a.host: continue
        n, s = score(r, terms)
        if n: hits.append((n, s, r["kind"] in ("mechanism", "pipeline", "graphical-abstract"), r))
    hits.sort(key=lambda h: (-h[0], -h[1], -h[2], h[3]["id"]))
    full = sum(h[0] == len(terms) for h in hits)
    print(f"{len(hits)} 件（語が全部当たったのは {full} 件）。種類は題と説明の単語で付いた目安。見て決める")
    for n, s, _, r in hits[:a.n]:
        host = HOSTS[urlparse(r["image"]).netloc]
        print(f"- {r['id']}  [{n}/{len(terms)}]  {KINDS.get(r['kind'], r['kind'])}  {r['w']}×{r['h']}  {host}\n    {r['title']}（{r['journal']} {r['year']}）")
    if not hits: print("無ければ、語を減らすか、上の階層の語（sensor・wearable など）で探す。それでも無ければ README の「配置の型」と samples/core を使う")


def cmd_show(a):
    for r in pick(load(), a.ids):
        print(f"{r['id']}\n  題：{r['title']}\n  著者：{r['authors']}\n  {r['journal']} {r['year']}　doi：https://doi.org/{r['doi']}　PMC：{r['pmcid']}\n"
              f"  種類の目安：{KINDS.get(r['kind'], r['kind'])}　{r['label']}　{r['w']}×{r['h']}　許可：CC BY（2 つの記録で一致）\n  語：{r['words']}\n  画像：{r['image']}")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *x): return None


def get(url, limit):
    u = urlparse(url)
    if u.scheme != "https" or u.netloc not in HOSTS: die(f"決めた置き場ではない：{u.netloc}")
    req = urllib.request.Request(url, headers={"User-Agent": "figref/1.0"})
    with urllib.request.build_opener(NoRedirect).open(req, timeout=30) as res:
        data = res.read(limit + 1)
    if len(data) > limit: raise ValueError("大きすぎる")
    return data


def license_now(r):
    """PMC の公式の記録で、いまも CC BY か。(可否, 説明)。届かないときは None。"""
    m = re.search(r"/(PMC\d+\.\d+)/", r["image"]); key = m.group(1) if m else r["pmcid"] + ".1"
    try: code = json.loads(get(f"https://{PMC}/{key}/{key}.json", 5_000_000)).get("license_code")
    except Exception: return None, "PMC の記録に届かない。索引を作った日の確認を使う"
    return code == "CC BY", f"PMC の記録：{code}"


def image_ext(b):
    if b[:8] == b"\x89PNG\r\n\x1a\n": return ".png"
    if b[:3] == b"\xff\xd8\xff": return ".jpg"
    if b[:4] == b"RIFF" and b[8:12] == b"WEBP": return ".webp"
    if b[:6] in (b"GIF87a", b"GIF89a"): return ".gif"
    return None


def sweep(all_=False):
    n = 0
    if TMP.is_dir() and not TMP.is_symlink():
        for p in TMP.iterdir():
            if p.is_file() and (all_ or time.time() - p.stat().st_mtime > KEEP_SEC): p.unlink(); n += 1
    return n


def cmd_look(a):
    if len(a.ids) > MAX_LOOK: die(f"1 回に {MAX_LOOK} 枚まで。題を読んで絞る")
    rows = pick(load(), a.ids); sweep()
    if TMP.is_symlink(): die(f"{TMP} がリンクになっている")
    TMP.mkdir(mode=0o700, exist_ok=True)
    bad = 0
    for r in rows:
        ok, why = license_now(r)
        if ok is False:
            print(f"× {r['id']}：見ない。{why}"); bad += 1; continue
        try: b = get(r["image"], MAX_BYTES)
        except (urllib.error.URLError, ValueError, OSError) as e:
            print(f"× {r['id']}：この環境からは開けない（{urlparse(r['image']).netloc}：{str(e)[:80]}）。別の置き場から取りに行かず、ほかの図を選ぶか、PC で論文のページを開く"); bad += 1; continue
        ext = image_ext(b)
        if not ext: print(f"× {r['id']}：画像ではない物が返った"); bad += 1; continue
        p = TMP / (re.sub(r"[^a-z0-9-]", "", r["id"]) + ext); p.write_bytes(b)
        try:                                   # Pillow があれば、読みやすい大きさの PNG に
            from PIL import Image
            im = Image.open(p).convert("RGB"); im.thumbnail((1600, 1600)); q = p.with_suffix(".png"); im.save(q)
            if q != p: p.unlink()
            p = q
        except Exception: pass
        print(f"○ {r['id']}（{why}）\n    {p}")
    print("配置だけを自分の言葉で書き取る（README §3）。見終わったら figref.py clear")
    sys.exit(1 if bad == len(rows) else 0)


def cmd_clear(a): print(f"一時フォルダの画像を {sweep(True)} 枚消した")


def cmd_credit(a):
    for r in pick(load(), a.ids):
        print(f"配置の参考：{r['authors']}「{r['title']}」{r['journal']} {r['year']}, {r['label']}, https://doi.org/{r['doi']}（CC BY。配置だけを参考に描き直し、画像は使っていない）")


def audit_text(text, rows=None):
    """見本の画像が入っていれば、その理由の一覧。make.py も使う。"""
    t = text.replace("\\/", "/")
    out = ["一時フォルダ（vo-figref）の画像を指している"] if "vo-figref" in t else []
    if any(h in t for h in HOSTS): out += [f"見本の画像の住所が入っている（{r['id']}）" for r in (rows or load()) if r["image"] in t]
    return out


def cmd_audit(a):
    rows, bad = load(), 0
    for f in a.files:
        for m in audit_text(Path(f).read_text(encoding="utf-8", errors="replace"), rows): print(f"止める: {f}：{m}"); bad += 1
    print(f"見本の画像の混ざり：{bad} 件（中に埋め込んだ画像は見分けられない）"); sys.exit(2 if bad else 0)


def main():
    ap = argparse.ArgumentParser(description="核の図の配置の見本（CC BY の論文の図）を探す")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("find"); p.add_argument("query", nargs="+"); p.add_argument("--kind", choices=KINDS); p.add_argument("--field", help="bio-med・ai-comp・phys-eng・mat-chem・energy-env・inter-soc")
    p.add_argument("--from", dest="host", choices=sorted(HOSTS.values()), help="画像の置き場で絞る（claude.ai の作業場所から届くのは今は pmc だけ）"); p.add_argument("-n", type=int, default=12); p.set_defaults(f=cmd_find)
    for name, fn in (("show", cmd_show), ("look", cmd_look), ("credit", cmd_credit)):
        p = sub.add_parser(name); p.add_argument("ids", nargs="+"); p.set_defaults(f=fn)
    p = sub.add_parser("clear"); p.set_defaults(f=cmd_clear)
    p = sub.add_parser("audit"); p.add_argument("files", nargs="+"); p.set_defaults(f=cmd_audit)
    a = ap.parse_args(); a.f(a)


if __name__ == "__main__": main()
