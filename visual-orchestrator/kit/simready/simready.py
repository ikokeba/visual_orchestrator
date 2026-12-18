#!/usr/bin/env python3
"""simready.py — NVIDIA SimReady の 3D モデルを、図に置ける軽い GLB として取り込む（visual-orchestrator の kit）。

  python3 simready.py search 椅子|chair [--use 車両|オフィス|FA|家庭] [--license cc-by-4.0]   # 索引（index.csv）から探す
  python3 simready.py plan   <配置.json>|<語…>  [--use 車両] [--fetch]                                  # 置く物ごとに、使える候補を探す（--fetch で許可の通る第 1 候補を全部取り込む）
  python3 simready.py info   <名前>                                                           # 許可・出どころ・大きさを確かめる（取得しない）
  python3 simready.py fetch  <名前> [--dest assets/simready] [--tris 60000] [--yes]            # 取得 → 形だけ GLB に → <名前>.glb と <名前>.json
  python3 simready.py import <フォルダか .usd> --name <名前> --license <許可> --source <URL> [--local-only] [--dest …]   # 自分で落としたものを取り込む
  python3 simready.py import <.glb・.gltf・.obj・.stl・.ply・.zip か、それを入れたフォルダ> --name <名前> --license cc-by-4.0 \
          --author <作者> --title <題名> --source <URL> [--unit mm] [--up z]          # SimReady 以外の CC BY 4.0 など（Sketchfab・NIH 3D・Khronos のサンプル）
  python3 simready.py credits [--dest assets/simready]                                        # 出典の文をまとめて出す

決まり（許可の扱い。詳しくは README.md）：
  cc-by-4.0・apache-2.0・bsd-3-clause   取り込める。公開するページに入れてよい。出典の文（<名前>.json の credit）がページに自動で出る。
  other・索引に無い・確かめられない       fetch は止まる。利用者が規約を読み、自分で落として import --local-only で取り込む。公開するページには入らない。
  どの場合も、スキルの zip には 3D モデルを入れない（その都度、取り込む）。元のファイル（数十〜数百 MB）は取り込みのあと消す。
取り込むのは形（メッシュ）だけ。テクスチャ・物理の設定・変種は取り込まない。色は抜き、明るさの段（3 段）だけを残す。図では、置く先のスキルの材質で描く。
要るもの：pip install usd-core trimesh fast-simplification numpy（USD を使わないなら usd-core は要らない）
"""
import argparse, csv, json, os, re, shutil, subprocess, sys, tempfile, urllib.request, urllib.error, datetime
H = os.path.dirname(os.path.abspath(__file__)); HF = "https://huggingface.co"
OK = {"cc-by-4.0": ("CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"), "apache-2.0": ("Apache License 2.0", "https://www.apache.org/licenses/LICENSE-2.0"), "bsd-3-clause": ("BSD 3-Clause License", "https://opensource.org/license/bsd-3-clause")}
CHANGES = "形だけを取り出し、三角形を減らし、色を抜いて使用"
def index():
    return list(csv.DictReader(open(os.path.join(H, "index.csv"), encoding="utf-8")))
def find(name):
    r = [x for x in index() if x["name"] == name]
    if not r: sys.exit(f"「{name}」は索引に無い。search で名前を確かめる。索引に無いものは、自分で落として import で取り込む。")
    if len(r) > 1: print(f"注意：「{name}」は {len(r)} 件ある。最初の {r[0]['dataset']} を使う。", file=sys.stderr)
    return r[0]
def get(url, dest=None, timeout=60):
    req = urllib.request.Request(url, headers={"User-Agent": "visual-skills-simready/1"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        if dest is None: return r.read()
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest, "wb") as f: shutil.copyfileobj(r, f)
def manual(x, why):
    b = f"{HF}/datasets/{x['dataset']}/tree/{x['commit']}/{x['name']}"
    print(f"""
{why}
（取り込めない物は、自作の形で黙って埋めず、利用者に確認する。kit/illust.md「足りない部品は確認する」）
自分で取得して取り込む手順：
  1. ブラウザで開く：{b}
  2. .metadata/LICENSE.txt（または提供元の規約）を読み、使い方が許可に合うか確かめる。
  3. simready_usd/ の中の、ルートの .usd と payloads/ フォルダを、同じ並びのまま 1 つのフォルダに保存する（Textures と source_assets は要らない）。
  4. python3 simready.py import <保存したフォルダ> --name {x['name']} --license <確かめた許可> --author {x['dataset'].split('/')[0]} --title {x['name']} --source {b}
     再配布できない許可のときは --local-only を付ける（公開するページには入らない）。
""", file=sys.stderr)
def credit(name, dataset, lic, src):
    owner = dataset.split("/")[0]; ln, lu = OK.get(lic, (lic, ""))
    return f"3D モデル「{name}」：{owner}（{dataset}）、{ln}{'（' + lu + '）' if lu else ''}。{CHANGES}。出どころ {src}"
def convert(root_usd, name, dest, tris, meta, extra=()):
    os.makedirs(dest, exist_ok=True); out = os.path.join(dest, name + ".glb")
    r = subprocess.run([sys.executable, os.path.join(H, "usd2glb.py"), root_usd, out, "--tris", str(tris), *extra], capture_output=True, text=True)
    if r.returncode: sys.exit("GLB にできなかった：" + (r.stderr or r.stdout)[-500:] + "\n（pip install usd-core trimesh fast-simplification numpy が要る）")
    info = json.loads(r.stdout.strip().splitlines()[-1]); meta.update(info)
    ch = CHANGES if info.get("tris", 0) < info.get("tris_src", 0) else CHANGES.replace("三角形を減らし、", "")   # 減らしていないのに「減らした」と書かない
    meta["changes"] = ch
    if meta.get("credit"): meta["credit"] = meta["credit"].replace(CHANGES, ch)
    meta["imported_at"] = datetime.date.today().isoformat()
    json.dump(meta, open(os.path.join(dest, name + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    if info.get("unit_guess"): print("  注意：この USD には " + "・".join(info["unit_guess"]) + " が書かれていない。USD の決まり（単位 cm・y が上）で読んだ。大きさが 100 倍違う・寝ているときは、配布元の説明で確かめる", file=sys.stderr)
    print(f"取り込んだ：{out}（{info['bytes'] // 1024} KB、三角形 {info['tris']}、大きさ {' × '.join(str(round(v * 1000)) for v in info['size_m'])} mm〔幅・高さ・奥行〕）")
    ROT = {"-x": "[0, -90, 0]", "+x": "[0, 90, 0]", "+z": "[0, 180, 0]", "-z": "[0, 0, 0]"}
    if info.get("tall_side"): print(f"  向き：背の高い部分（背もたれ・支柱など）は {info['tall_side']} 側。座席のように背の反対が正面なら、正面を +z に向けるには rot {ROT[info['tall_side']]}。置いたら上面図で向きを確かめる")
    else: print("  向き：手がかりが無い。置いたら上面図で、正面が +z を向いているか確かめる")
    print("  許可：" + meta["license"] + ("（公開するページに入れてよい。出典の文は自動で出る）" if meta["publish"] else "（再配布できない。手元で見るだけ。build_page.py --local-only）"))
MESH = (".glb", ".gltf", ".obj", ".stl", ".ply")
USD = (".usd", ".usda", ".usdc", ".usdz")
def lic_key(x):
    """許可の書き方をそろえる（CC-BY-4.0・CC Attribution 4.0 など → cc-by-4.0）。そろえられないものはそのまま返す（公開できない側に倒す）。"""
    t = re.sub(r"[\s_\-]+", " ", (x or "").lower().replace("creative commons", "cc").replace("attribution", "by")).strip()
    t = re.sub(r"\(.*?\)|https?://\S+", "", t).strip()
    if re.search(r"\b(nc|nd|sa|non ?commercial|no ?deriv|share ?alike)\b", t) or "cc0" in t or "public domain" in t: return t   # 非営利・改変禁止・継承・CC0 は、公開してよい許可ではない
    if re.fullmatch(r"cc by( 4(\.0)?)?( international)?( license)?", t) and ("4" in t): return "cc-by-4.0"
    if re.fullmatch(r"apache( license)?( 2(\.0)?)?", t) and "2" in t: return "apache-2.0"
    if re.fullmatch(r"bsd 3 clause( license)?|bsd( 3)?( clause)?( new| revised)?", t) and "3" in t: return "bsd-3-clause"
    return t
def sketchfab_info(folder):
    """Sketchfab などが添える license.txt（「* title:」「* author:」「* source:」「* license type:」の行）を読む。無ければ {}。"""
    for f in sorted(os.listdir(folder)):
        if f.lower() in ("license.txt", "license.md", "readme.txt"):
            info = {}
            for ln in open(os.path.join(folder, f), encoding="utf-8", errors="replace"):
                m = re.match(r"\s*\*?\s*(title|author|source|license type|license)\s*:\s*(.+)", ln, re.I)
                if m and m.group(1).lower().replace("license type", "license") not in info: info[m.group(1).lower().replace("license type", "license")] = m.group(2).strip()
            if info: info["_file"] = os.path.join(folder, f); return info
    return {}
def model_of(folder):
    """フォルダの中から、取り込む形のファイルを 1 つ選ぶ（USD のルート → glb → gltf → obj → stl → ply）。"""
    have = []
    for dp, dn, fn in os.walk(folder):
        dn[:] = [d for d in dn if d not in ("textures", "Textures", "payloads", "source_assets", ".thumbs", ".metadata", "__MACOSX")]
        have += [os.path.join(dp, f) for f in fn]
    if any(f.lower().endswith(USD) for f in have): return root_of(folder)
    for ext in MESH:
        c = sorted((f for f in have if f.lower().endswith(ext)), key=lambda f: (f.count(os.sep), f))
        if len(c) > 1 and ext in (".glb", ".gltf"): print(f"注意：{ext} が {len(c)} 個ある。最初の {os.path.relpath(c[0], folder)} を使う。違うときはファイルを直接渡す。", file=sys.stderr)
        if c: return c[0]
    sys.exit("形のファイル（.glb・.gltf・.obj・.stl・.ply・.usd）が見つからない：" + folder)
def root_of(folder):
    j = os.path.join(folder, ".metadata", "com.nvidia.simready.root_usds.json")
    if os.path.exists(j):
        d = json.load(open(j)); c = (d if isinstance(d, list) else d.get("entries") or d.get("root_usds") or d.get("roots") or [])   # いまの SimReady は "entries"
        for p in c:
            p = p if isinstance(p, str) else p.get("path", "")
            if os.path.exists(os.path.join(folder, p)): return os.path.join(folder, p)
    for exts in ((".usd", ".usda", ".usdc"), (".usdz",)):   # .usdz は 1 つにまとめた USD（Apple などの配布）。ばらの USD が無いときだけ使う
        for dp, dn, fn in os.walk(folder):
            dn[:] = [d for d in dn if d not in ("payloads", "Textures", "source_assets", ".thumbs", ".metadata")]
            for f in sorted(fn):
                if f.lower().endswith(exts): return os.path.join(dp, f)
    sys.exit("ルートの USD が見つからない：" + folder)
ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="cmd", required=True)
p = sp.add_parser("search"); p.add_argument("word"); p.add_argument("--use"); p.add_argument("--license"); p.add_argument("--limit", type=int, default=40)
p = sp.add_parser("plan"); p.add_argument("target", nargs="+"); p.add_argument("--use"); p.add_argument("--fetch", action="store_true"); p.add_argument("--dest", default="assets/simready"); p.add_argument("--per", type=int, default=3)
p = sp.add_parser("info"); p.add_argument("name")
p = sp.add_parser("fetch"); p.add_argument("name"); p.add_argument("--dest", default="assets/simready"); p.add_argument("--tris", type=int, default=60000); p.add_argument("--yes", action="store_true"); p.add_argument("--keep-raw", action="store_true"); p.add_argument("--max-mb", type=int, default=150)
p = sp.add_parser("import"); p.add_argument("path"); p.add_argument("--name", required=True); p.add_argument("--license"); p.add_argument("--source"); p.add_argument("--author"); p.add_argument("--title"); p.add_argument("--unit", choices=["m", "cm", "mm", "in"]); p.add_argument("--up", choices=["y", "z"]); p.add_argument("--local-only", action="store_true"); p.add_argument("--dest", default="assets/simready"); p.add_argument("--tris", type=int, default=60000)
p = sp.add_parser("credits"); p.add_argument("--dest", default="assets/simready")
a = ap.parse_args()
if a.cmd == "search":
    w = a.word.lower(); JA = {"椅子": "chair", "机": "desk", "座席": "seat", "シート": "seat", "モニター": "monitor", "棚": "shelf", "箱": "box", "パレット": "pallet", "コンベア": "conveyor", "照明": "light", "ランプ": "lamp", "ダッシュボード": "dashboard", "ミラー": "mirror", "ハンドル": "steering", "冷蔵庫": "refrigerator", "作業台": "workbench", "ロボット": "robot", "カメラ": "camera", "ソファ": "sofa", "テーブル": "table", "ノート": "laptop", "キーボード": "keyboard"}
    w = JA.get(a.word, w); rows = [x for x in index() if w in x["name"].lower() and (not a.use or a.use in x["use"]) and (not a.license or x["license"] == a.license.lower())]
    print(f"{len(rows)} 件（{a.word}{' → ' + w if w != a.word.lower() else ''}）。許可が cc-by-4.0・apache-2.0・bsd-3-clause のものは fetch で取り込める。")
    for x in rows[:a.limit]: print(f"  {x['name']:<48} {x['license']:<13} {x['use'] or '—':<10} {x['dataset']}")
    if len(rows) > a.limit: print(f"  …ほか {len(rows) - a.limit} 件（--limit で増やす）")
elif a.cmd == "plan":
    # 置く物ごとに索引から候補を探す。定義（JSON）なら props の kind と label_ja から、語なら語そのものから。
    KIND = {"desk": ["desk", "table"], "chair": ["chair"], "monitor": ["monitor"], "pc": ["computer_desktop_tower", "computer"], "laptop": ["laptop"], "phone": ["phone"], "server": ["rack", "server"], "router": ["router"], "gpu": ["gpu"], "wheel": ["steering"], "seat": ["seat"], "dash": ["dashboard"], "mirror": ["mirror"]}
    JA2 = {"椅子": "chair", "机": "desk", "座席": "seat", "シート": "seat", "モニター": "monitor", "画面": "monitor", "ディスプレイ": "monitor", "インパネ": "dashboard", "ダッシュボード": "dashboard", "ハンドル": "steering", "ミラー": "mirror", "キーボード": "keyboard", "ノート": "laptop", "PC": "computer", "ソファ": "sofa", "棚": "shelf", "ラック": "rack", "ロボット": "robot", "コンベア": "conveyor", "ドア": "door", "三脚": "tripod", "ライト": "lamp", "照明": "lamp"}
    ABSTRACT = {"person", "camera", "lens", "led", "photodiode", "box", "rbox", "cyl", "sphere", "torus", "cone", "plane", "arrow", "asset", "text", "line"}
    want = []   # (表示名, 検索語の並び, 組み込みの小道具の kind か None)
    unplaced = []   # 置けない物（名前・理由）。自作の形で黙って埋めず、利用者に確認する
    _p3 = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "props3d", "props3d.js"), encoding="utf-8").read(); _cat = _p3[_p3.index("const CATALOG = {"):_p3.index("/* ---------- 寸法")]
    BUILTIN = set(re.findall(r'\["(\w+)", "', _cat)) | {"cable", "tube"}
    t0 = a.target[0]
    if len(a.target) == 1 and t0.endswith(".json") and os.path.exists(t0):
        d = json.load(open(t0, encoding="utf-8"))
        for pr in d.get("props", []):
            words = list(KIND.get(pr.get("kind"), [])) if pr.get("kind") not in ABSTRACT or pr.get("kind") in ("box", "rbox", "cyl") else []
            lab = pr.get("label_ja") or ""
            words += [v for k, v in JA2.items() if k in lab and v not in words]
            nm = f"{pr.get('id') or pr.get('kind')}（{lab or pr.get('kind')}）"
            if words: want.append((nm, words, pr.get("kind") if pr.get("kind") in BUILTIN else None))
            elif pr.get("kind") not in BUILTIN | ABSTRACT: unplaced.append((nm, f"部品の種類「{pr.get('kind')}」が組み込みの小道具に無く、SimReady の検索語にも当たらない"))
        if not want: print("置き換えられそうな物は、定義の中に見当たらない（箱・円柱などの抽象の部品と人・カメラは対象外）。語で探すなら: plan 椅子 机")
    else:
        for w in a.target: want.append((w, [JA2.get(w, w.lower())], w if w in BUILTIN else None))
    PUB = ("cc-by-4.0", "apache-2.0", "bsd-3-clause"); rows = index(); pick = []
    for label, words, builtin in want:
        hit = []
        for w in words:
            for x in rows:
                if re.search(r"(?<![a-z0-9])" + re.escape(w), re.sub(r"([a-z0-9])([A-Z])", r"\1_\2", x["name"]).lower()) and (not a.use or a.use in x["use"]) and x not in hit: hit.append(x)
        # 名前が短い・「_a01」型の整った名前を先に。同じ名前の重複は 1 つに
        seen, uniq = set(), []
        for x in sorted(hit, key=lambda x: (x["license"] not in PUB, len(x["name"]))):
            if x["name"] not in seen: seen.add(x["name"]); uniq.append(x)
        print(f"\n■ {label}  （検索語：{'・'.join(words)}）  候補 {len(uniq)} 件")
        for x in uniq[:a.per]: print(f"    {x['name']:<46} {x['license']:<12} {x['use'] or '—':<8} {x['dataset']}")
        if not uniq:
            if builtin: print(f"    索引に無い → 組み込みの小道具「{builtin}」がある。使ってよいか、形が足りるかを利用者に確かめる")
            else: print("    索引にも組み込みの小道具にも無い → 置けない物（下の一覧）。自作で埋めず、利用者に確認する"); unplaced.append((label, "SimReady の索引にも組み込みの小道具にも無い"))
        elif uniq[0]["license"] in PUB: pick.append(uniq[0]["name"])
        else: print("    許可が自動で取り込めない → 利用者に確認する"); unplaced.append((label, f"第 1 候補の許可が {uniq[0]['license']}（自動では取り込まない）。別の候補・組み込みの小道具・絵から外す、のどれかを利用者に確認する"))
    print("\n取り込む：" + ("".join(f"\n  python3 simready.py fetch {n}" for n in pick) if pick else "（なし）"))
    print("候補は名前だけで選んでいる。fetch のあと、大きさと向きの案内（rot）を確かめ、側面図で正面を確かめる。")
    if unplaced:
        print("\n置けない物（名前・理由）：")
        for n, r in unplaced: print(f"  ・{n}：{r}")
        print("自作の形で黙って埋めない。物ごとに利用者へ、選択肢つきで確認する（何が不足か／候補：SimReady の別の物・組み込み小道具で代用・自作で設計して足す・絵から外す／推奨）。自作で足したら、完成の報告と絵の出典の帯に、自作であることと見た目の違いを書く（kit/illust.md）。")
    if a.fetch:
        for n in pick: subprocess.run([sys.executable, os.path.abspath(__file__), "fetch", n, "--dest", a.dest])
elif a.cmd in ("info", "fetch"):
    x = find(a.name); base = f"{HF}/datasets/{x['dataset']}/resolve/{x['commit']}/{x['name']}"; src = f"{HF}/datasets/{x['dataset']}/tree/{x['commit']}/{x['name']}"
    try:
        pkg = json.loads(get(base + "/com.nvidia.simready.packaging.json")); tree = json.loads(get(f"{HF}/api/datasets/{x['dataset']}/tree/{x['commit']}/{x['name']}?recursive=true"))
    except (urllib.error.URLError, OSError, ValueError) as e:
        manual(x, f"配布元（huggingface.co）に届かない：{e}"); sys.exit(4)
    lic = str(pkg.get("license", "")).lower() or x["license"]
    if lic != x["license"]: print(f"注意：索引の許可（{x['license']}）と、いまのパッケージ定義（{lic}）が違う。パッケージ定義に従う。", file=sys.stderr)
    files = [t for t in tree if t["type"] == "file"]; skip = lambda q: any(s in q for s in ("/Textures/", "/source_assets/", "/.thumbs/")); need = [t for t in files if not skip(t["path"])]
    tot, geo = sum(t.get("size", 0) for t in files), sum(t.get("size", 0) for t in need)
    print(f"{x['name']}（{x['dataset']} @ {x['commit'][:10]}）\n  許可：{lic}{' → 取り込める' if lic in OK else ' → 自動では取り込まない'}\n  配布の全体：{tot // 1000000} MB ／ 取り込みに要る分（形と定義）：{geo // 1000000} MB・{len(need)} ファイル\n  出どころ：{src}")
    if a.cmd == "info": sys.exit(0)
    if lic not in OK: manual(x, f"許可が「{lic}」。再配布や商用の条件を自動では判断できないので、取り込みを止めた。"); sys.exit(3)
    if geo > a.max_mb * 1e6 and not a.yes: sys.exit(f"取り込みに要る分が {geo // 1000000} MB ある（上限 {a.max_mb} MB）。利用者に確かめてから --yes を付けて実行する。")
    raw = tempfile.mkdtemp(prefix="simready-") if not a.keep_raw else os.path.join(a.dest, "_raw", x["name"])
    try:
        for t in need: get(f"{HF}/datasets/{x['dataset']}/resolve/{x['commit']}/{t['path']}", os.path.join(raw, os.path.relpath(t["path"], x["name"])), timeout=600)
        meta = {"name": x["name"], "dataset": x["dataset"], "commit": x["commit"], "license": lic, "license_url": OK[lic][1], "source": src, "publish": True, "package_id": pkg.get("package_id"), "credit": credit(x["name"], x["dataset"], lic, src)}
        lt = os.path.join(raw, ".metadata", "LICENSE.txt")
        if os.path.exists(lt): os.makedirs(a.dest, exist_ok=True); shutil.copy(lt, os.path.join(a.dest, x["name"] + ".LICENSE.txt"))
        convert(root_of(raw), x["name"], a.dest, a.tris, meta)
    finally:
        if not a.keep_raw: shutil.rmtree(raw, ignore_errors=True)
elif a.cmd == "import":
    if not re.fullmatch(r"[A-Za-z0-9_\-]+", a.name): sys.exit("--name は英数字・_・- だけにする（ファイル名と定義の src に使う）：" + a.name)
    tmp = None; path = a.path
    if os.path.isfile(path) and path.lower().endswith(".zip"):   # Sketchfab などの zip は、そのまま渡せる
        import zipfile; tmp = tempfile.mkdtemp(prefix="import-")
        with zipfile.ZipFile(path) as z:
            for m in z.namelist():
                if m.startswith("/") or ".." in m.split("/"): sys.exit("zip の中に、外へ出るパスがある：" + m)
            z.extractall(tmp)
        path = tmp
    try:
        folder = path if os.path.isdir(path) else os.path.dirname(os.path.abspath(path))
        src_path = path if os.path.isfile(path) else model_of(path)
        sf = sketchfab_info(folder) if os.path.isdir(path) or tmp else {}
        if sf: print("添付の許可の文を読んだ：" + os.path.basename(sf["_file"]) + "（" + "・".join(k for k in ("title", "author", "source", "license") if k in sf) + "）")
        given = {"license": a.license, "author": a.author, "title": a.title, "source": a.source}
        for k in ("license", "author", "title", "source"):   # 引数と添付の文が食い違うときは止める（どちらが正しいか、利用者が確かめる）
            if given[k] and sf.get(k):
                same = lic_key(given[k]) == lic_key(sf[k]) if k == "license" else re.sub(r"\s+", "", given[k].lower()) in re.sub(r"\s+", "", sf[k].lower())
                if not same: sys.exit(f"--{k}「{given[k]}」と、添付の文の「{sf[k]}」が合わない。配布元のページで確かめてから、合うほうで取り込む。")
        lic_raw = given["license"] or sf.get("license"); author = given["author"] or sf.get("author"); title = given["title"] or sf.get("title"); source = given["source"] or sf.get("source")
        if not lic_raw: sys.exit("許可が分からない。配布元のページで確かめて --license で渡す（cc-by-4.0・apache-2.0・bsd-3-clause なら公開するページに入れてよい）。")
        if not source: sys.exit("出どころが分からない。配布元のページの URL を --source で渡す（出典の文に載せる）。")
        lic = lic_key(lic_raw); pub = lic in OK and not a.local_only
        if lic not in OK and not a.local_only:
            sys.exit(f"許可「{lic_raw}」は、公開してよい許可（CC BY 4.0・Apache-2.0・BSD-3-Clause）ではない。非営利（NC）・改変禁止（ND）・継承（SA）・CC0 も含む。"
                     "手元で見るだけなら --local-only を付けて取り込む（公開するページには入らない）。")
        is_mesh = src_path.lower().endswith(MESH)
        hf = re.match(r"https://huggingface\.co/datasets/([^/]+)/[^/]+/(?:tree|resolve)/[^/]+/([^/?#]+)", source)
        if lic == "cc-by-4.0" and not is_mesh and hf and not (author and title):   # SimReady を自分で落としたとき：fetch と同じく、提供元と名前を出典に使う
            author = author or hf.group(1); title = title or hf.group(2); print(f"出典の作者・題名を出どころの URL から補った：{author}・{title}（違うときは --author・--title で渡す）")
        if lic == "cc-by-4.0" and not (author and title):   # CC BY は、作者・題名・出どころ・許可・変えた点を表示する決まり（USD も同じ）
            sys.exit("CC BY 4.0 の素材は、出典の文に作者と題名が要る。配布元のページで確かめて --author と --title で渡す。")
        if is_mesh and src_path.lower().endswith((".obj", ".stl", ".ply")) and not a.unit:
            sys.exit("この形式（.obj・.stl・.ply）は単位が決まっていない。配布元の説明か、大きさの見当から --unit（m・cm・mm・in）を渡す。")
        who = (f"「{title}」（作者 {author}）" if title and author else f"「{title}」" if title else f"（作者 {author}）" if author else "")
        meta = {"name": a.name, "dataset": "（利用者が取得）", "license": lic, "license_url": OK.get(lic, ("", ""))[1], "source": source, "publish": pub, "author": author, "title": title,
                "credit": (f"3D モデル「{a.name}」：{who + '、' if who else ''}{OK[lic][0]}（{OK[lic][1]}）。{CHANGES}。出どころ {source}" if lic in OK else f"3D モデル「{a.name}」：{who + '、' if who else ''}提供元の規約による（{source}）。再配布不可")}
        extra = (["--unit", a.unit] if a.unit else []) + (["--up", a.up] if a.up else [])
        convert(src_path, a.name, a.dest, a.tris, meta, extra)
        if lic in ("apache-2.0", "bsd-3-clause"):   # 再配布するときに添える LICENSE を写す
            lt = next((os.path.join(folder, f) for f in sorted(os.listdir(folder)) if f.upper().startswith(("LICENSE", "COPYING"))), None)
            if lt: shutil.copy(lt, os.path.join(a.dest, a.name + ".LICENSE.txt"))
            else: print(f"  注意：{OK[lic][0]} は再配布のときに許可の全文を添える。配布元の LICENSE を {a.name}.LICENSE.txt として {a.dest} に置く。", file=sys.stderr)
        if sf: shutil.copy(sf["_file"], os.path.join(a.dest, a.name + ".source-license.txt"))
    finally:
        if tmp: shutil.rmtree(tmp, ignore_errors=True)
elif a.cmd == "credits":
    ms = [json.load(open(os.path.join(a.dest, f), encoding="utf-8")) for f in sorted(os.listdir(a.dest)) if f.endswith(".json")] if os.path.isdir(a.dest) else []
    if not ms: sys.exit("取り込んだモデルが無い：" + a.dest)
    for m in ms: print(("" if m.get("publish") else "【公開不可】") + m["credit"])
