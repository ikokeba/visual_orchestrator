#!/usr/bin/env python3
"""スライドの並び方の検査：「真ん中に図 1 枚」の枚が続いていないか、部品で直せる枚がどれだけあるかを数える。
使い方: python3 layoutcheck.py deck.json [--json] [--strict]   （make.py が patterns のあとに回す。撮影は要らない）

見るもの（表紙と章扉は数えない）：
- 絵 1 枚の枚：画像・図・embed（中を編集できない要素）が本文域の 60% 以上を占め、部品（箱・線・表）が 1 個以下の枚。
  中身のある枚の 3 割を超えると注意。構造・流れ・比較は slide-patterns の型（部品）で組み直す。大きく置く画像・embed は写真・3D・軸のあるグラフだけ（kind を付ける）。
- 同じレイアウトが 3 枚続くと注意（自由に置く titleonly は除く）。full（図だけの枚）が 2 枚以上でも注意。
- 中身のある枚が 6 枚以上で、レイアウトが 3 種類未満なら注意。
- 大きな 1 枚絵（止める）：本文域の 4 割以上を占める画像・図・embed に種類（kind）が無い枚。
  核の図の枚（<!-- core -->）と構造の型の枚（flow・matrix・roadmap・org など）では、種類が挿絵（illust）でも止める。
  大きく置いてよいのは写真（photo）・3D（3d）・軸のあるグラフ（plot：波形・散布・棒など）だけ。構造・流れ・比べる図は型の部品で組む。
- 画像のグラフ：軸のあるグラフ（kind=plot）を画像・embed で置いた枚。グラフは `<!-- chart: … -->`（編集できるグラフ）で置く。
  --rules（聞き取りシートの plan.rules。make.py が渡す）が 2026-12-21 以降なら止め、無ければ注意だけ。材料の図をそのまま使うときは `| keep=理由`。
- 3D の絵 1 枚だけの核の図（止める）：核の図の枚で、3D（kind=3d）が本文域の 4 割以上を占め、部品（名札・式・結果の箱・線）が 2 個未満の枚。
  3D は名札・式・グラフと結んで初めて意味が伝わる（parts/AVOID.md 2）。
- 拡大図の無い核の図：核の図の枚に 3D（kind=3d）があるのに、変化を描いた拡大図（zoom の印の付いた部品）が無い枚。
  --strict（聞き取りシートの plan.rules が 2026-12-20 以降＝新しい資料。make.py が付ける）では止める。無ければ注意だけ（references/figure-craft.md §1）。
「注意:」の行の数を make.py が数える。「止める:」の行があると終了コード 2（make.py は --draft・--skeleton でも止まる）。それ以外は 0。
"""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
try:
    import diagrams
    DIAGRAM_NAMES = set(diagrams.PATTERNS)
except Exception:          # 単独で回すとき（diagrams が読めない）も、主な型の名前で見分ける
    DIAGRAM_NAMES = set()

BODY = (64, 164, 1216, 648)            # 本文域（deck.js の content の body と同じ）
OPAQUE = ('image', 'fig', 'embed')     # 中を編集できない要素（PPTX でも 1 枚の絵になる）
SKIP_PH = ('title', 'source', 'kicker', 'sub', 'num')
COVER = ('title', 'section')
BIG = 0.40                             # 本文域に占める割合。これ以上の 1 枚絵は種類が要る
FREE_KINDS = ('photo', '3d', 'plot')   # 大きく置いてよい種類
STRUCT = {'flow', 'matrix', 'roadmap', 'swimlane', 'layers', 'asistobe', 'org', 'squads', 'kpitree', 'portfolio'} | DIAGRAM_NAMES
NAMES = {'image': '画像', 'fig': '図', 'embed': '3D・動く図'}


def clip_area(e):
    x1, y1 = max(e.get('x', 0), BODY[0]), max(e.get('y', 0), BODY[1])
    x2, y2 = min(e.get('x', 0) + e.get('w', 0), BODY[2]), min(e.get('y', 0) + e.get('h', 0), BODY[3])
    return max(0, x2 - x1) * max(0, y2 - y1)


def measure(s):
    els = s.get('els', [])
    body = (BODY[2] - BODY[0]) * (BODY[3] - BODY[1])
    opaque = min(1.0, sum(clip_area(e) for e in els if e.get('type') in OPAQUE) / body)
    parts = [e for e in els if (e.get('type') == 'box' and e.get('ph') not in SKIP_PH and (e.get('text') or e.get('shape', 'none') != 'none'))
             or e.get('type') in ('line', 'table', 'link', 'chart')]
    return {'layout': s.get('layout') or 'content', 'opaque': round(opaque, 2), 'parts': len(parts),
            'picture': opaque >= 0.6 and len(parts) <= 1}


def big_pictures(s):
    """止める 1 枚絵：(要素の説明, 割合, 理由) の列"""
    body = (BODY[2] - BODY[0]) * (BODY[3] - BODY[1])
    strict = bool(s.get('core')) or s.get('pattern') in STRUCT
    out = []
    for e in s.get('els', []):
        if e.get('type') not in OPAQUE: continue
        r = clip_area(e) / body
        if r < BIG: continue
        k = e.get('kind')
        rest = str(e.get('name') or '').startswith('_')   # 図を部品に分けた残りの線画（explode.js）
        what = f"{NAMES[e['type']]}「{(e.get('label') if rest else None) or e.get('name') or e.get('alt') or e.get('title') or e.get('src') or e.get('label') or e.get('id')}」"
        if not k and rest: out.append((what, r, '部品に分けても残る線画（曲線・波形など）が大きい。軸のあるグラフなら `<!-- chart: … -->` で置き直すか、元の図に kind=plot を付ける'))
        elif not k: out.append((what, r, '種類（kind）が無い'))
        elif strict and k not in FREE_KINDS: out.append((what, r, f'{"核の図" if s.get("core") else "構造の型"}の枚に挿絵（kind={k}）の 1 枚絵'))
    return out


def lone_3d(s):
    """核の図の枚で、大きな 3D が部品なしに 1 枚だけ置かれていたら (説明, 割合)。そうでなければ None"""
    if not s.get('core') or measure(s)['parts'] >= 2: return None
    body = (BODY[2] - BODY[0]) * (BODY[3] - BODY[1])
    for e in s.get('els', []):
        if e.get('type') in OPAQUE and e.get('kind') == '3d':
            r = clip_area(e) / body
            if r >= BIG:
                return f"{NAMES[e['type']]}「{e.get('name') or e.get('alt') or e.get('src') or e.get('id')}」", r
    return None


def missing_zoom(s):
    """核の図の枚に 3D があるのに、変化を描いた拡大図（zoom の印の付いた部品）が無ければ 3D の説明。あれば None
    （references/figure-craft.md §1。拡大図は corefig の zoom 塊か、原稿の `| zoom=1` で印を付けた部品）"""
    if not s.get('core'): return None
    els = s.get('els', [])
    if any(e.get('zoom') for e in els): return None
    for e in els:
        if e.get('type') in OPAQUE and e.get('kind') == '3d':
            return f"{NAMES[e['type']]}「{e.get('name') or e.get('alt') or e.get('src') or e.get('id')}」"
    return None


PLOT_SINCE = '2026-12-21'   # この日付以降の聞き取りシート（plan.rules）なら、画像のグラフで止める


def plot_images(s):
    """軸のあるグラフ（kind=plot）を画像・embed で置いた要素の説明の列（編集できない）。`| keep=理由` を書いた材料の図は除く。
    登録した SVG の図（fig）は値をパネルで直せるので数えない。グラフは `<!-- chart: … -->`（kit/slides/README「編集できるグラフ」）"""
    body = (BODY[2] - BODY[0]) * (BODY[3] - BODY[1]); out = []
    for e in s.get('els', []):
        if e.get('type') in ('image', 'embed') and e.get('kind') == 'plot' and not e.get('keep') and clip_area(e) / body >= 0.15:
            out.append(f"{NAMES[e['type']]}「{e.get('name') or e.get('alt') or e.get('title') or e.get('src') or e.get('id')}」")
    return out


def check(deck, strict=False, rules=''):
    rows = [(i + 1, measure(s)) for i, s in enumerate(deck.get('slides', [])) if (s.get('layout') or '') not in COVER]
    notes = []; stops = []
    for i, s in enumerate(deck.get('slides', []), 1):
        if (s.get('layout') or '') in COVER: continue
        lone = lone_3d(s)
        if lone:
            stops.append(f'{i} 枚目：核の図が 3D の絵 1 枚だけ（{lone[0]} が本文域の {lone[1]:.0%}、部品 {measure(s)["parts"]} 個）。'
                         '名札・式・結果の箱・グラフを部品で置いて 3D と結ぶ（parts/AVOID.md 2、雛形は kit/corefig）')
        mz = missing_zoom(s)
        if mz:
            m = (f'{i} 枚目：核の図に 3D（{mz}）があるのに、変化そのものを描いた拡大図が無い。'
                 '2 つの状態を並べた拡大図を部品で置き、3D の点と破線で結ぶ（corefig の zoom 塊か、部品に `| zoom=1`。references/figure-craft.md §1）')
            (stops if strict else notes).append(m + ('' if strict else '（作りかけの資料なので注意だけ。新しい資料では止まる）'))
        for what in plot_images(s):
            m = (f'{i} 枚目：グラフ（{what}）が画像で、編集画面でも PPTX でも値・色・軸を直せない。数値があるなら `<!-- chart: 名前.chart.json -->` で置く'
                 '（kit/dataplots の操作版の JSON もそのまま読める。kit/slides/README「編集できるグラフ」）。論文の図など材料の図をそのまま使うときは `| keep=理由` を書く')
            (stops if rules >= PLOT_SINCE else notes).append(m + ('' if rules >= PLOT_SINCE else '（作りかけの資料なので注意だけ。plan.rules が ' + PLOT_SINCE + ' 以降の資料では止まる）'))
        for what, r, why in big_pictures(s):
            stops.append(f'{i} 枚目：{what} が本文域の {r:.0%} を占め、{why}。構造・流れ・比べる図なら型の部品（箱・線・表）で組み直す。'
                         '写真・3D なら `| kind=photo` `| kind=3d`、軸のあるグラフは画像にせず `<!-- chart: … -->` で置く（材料の図をそのまま使うときだけ `| kind=plot`）')
    n = len(rows)
    pics = [i for i, r in rows if r['picture']]
    if n >= 3 and len(pics) > 0.3 * n:
        notes.append(f'絵 1 枚の枚が {len(pics)}/{n} 枚（{"・".join(map(str, pics))} 枚目）。構造・流れ・比較は slide-patterns の型（部品）で組み直す。大きく置く画像・embed は写真・3D・軸のあるグラフだけ（kind を付ける）')
    run = 1
    for k in range(1, n):
        same = rows[k][1]['layout'] == rows[k - 1][1]['layout'] != 'titleonly' and rows[k][0] == rows[k - 1][0] + 1   # titleonly は自由に置く枠なので続いても数えない
        run = run + 1 if same else 1
        if run == 3:
            notes.append(f'同じレイアウト（{rows[k][1]["layout"]}）が {rows[k][0] - 2}〜{rows[k][0]} 枚目で 3 枚続く。言いたいことに合わせて型を変える')
    full = [i for i, r in rows if r['layout'] == 'full']
    if len(full) >= 2:
        notes.append(f'図だけの枚（full）が {len(full)} 枚（{"・".join(map(str, full))} 枚目）。図＋読み取り（evidence など）か部品の型にする')
    kinds = {r['layout'] for _, r in rows}
    if n >= 6 and len(kinds) < 3:
        notes.append(f'レイアウトが {len(kinds)} 種類だけ（{"・".join(sorted(kinds))}）。比べる表・流れ・要約などの型を混ぜる')
    parts = sum(r['parts'] for _, r in rows)
    mean_opaque = sum(r['opaque'] for _, r in rows) / n if n else 0
    summary = f'並び方：中身の枚 {n} ・ 絵 1 枚の枚 {len(pics)} ・ レイアウト {len(kinds)} 種類 ・ 部品 {parts} 個 ・ 絵の面積の平均 {mean_opaque:.0%}'
    return summary, notes, rows, stops


def main():
    a = sys.argv[1:]
    if not a:
        sys.exit('usage: python3 layoutcheck.py deck.json [--json] [--strict] [--rules YYYY-MM-DD]')
    deck = json.loads(pathlib.Path(a[0]).read_text(encoding='utf-8'))
    rules = a[a.index('--rules') + 1] if '--rules' in a else ''
    summary, notes, rows, stops = check(deck, strict='--strict' in a, rules=rules)
    if '--json' in a:
        print(json.dumps({'summary': summary, 'notes': notes, 'stops': stops, 'slides': [dict(page=i, **r) for i, r in rows]}, ensure_ascii=False, indent=1))
    else:
        print(summary)
        for m in notes:
            print('注意:', m)
        for m in stops:
            print('止める:', m)
    if stops:
        sys.exit(2)


if __name__ == '__main__':
    main()
