#!/usr/bin/env python3
"""色と文字の検査（make.py の 2d）。deck.json を読み、撮影なしで次の 5 つを数える（references/figure-craft.md §6）。

- コントラスト：文字と下地（自分の箱の塗り、無ければ下に重なる箱の塗り、それも無ければ背景）の明るさの比が 4.5 未満（24 px 以上か 19 px 以上の太字は 3 未満）。
- 組の外の色：資料の色（deck.css の役目の色・核の図の色・front matter の palette）から色相が 25° 以上離れた、彩りのある色。
- 派手すぎ：彩度の高い色の塊（塗った箱）が本文域の 25% を超える。画像（挿絵・写真・3D）で彩度の高い画素が 35% を超える。
- 字の大きさの種類：1 枚の中の字の大きさが 5 種類以上。
- つながらない箱：結ぶ線（link）が 2 本以上ある枚で、どの線にもつながらない枠つきの箱（流れ・構造の図の取り残し）。

使い方：python3 figlint.py deck.json [--strict] [--dark] [--json]
  --strict：新しい資料（聞き取りシートの plan.rules が 2026-12-20 以降。make.py が付ける）。指摘を「止める:」にする。
            画像の派手さは見た目の推し量りなので、--strict でも「注意:」のまま。
  付けないとき（作りかけの資料）はどれも「注意:」だけ。
確かめたうえで残す所は、要素に "lintOk": "コントラスト,組の外の色" のように書くと外れる（理由は報告に書く）。
終了コード：「止める:」があれば 2、それ以外は 0。
"""
import base64, colorsys, io, json, pathlib, re, sys

LIGHT = dict(bg='#ffffff', fg='#18212d', mute='#5a6677', line='#cfd7e2', surface='#eef2f7', acc='#1f4e8c', **{'acc-weak': '#dce7f5'}, acc2='#0f7b6c', warn='#b4541a', ok='#2e7d4f')
DARK = dict(bg='#161c26', fg='#e8edf4', mute='#9aa6b6', line='#334055', surface='#1f2836', acc='#7db0f0', **{'acc-weak': '#22344d'}, acc2='#4fc2ad', warn='#f0a36b', ok='#7fcf9c')
COREFIG = ['#c8571b', '#1f4e8c', '#b0343c', '#2e9e57']   # 核の図・dataplots の役目の色（主＝橙・補助＝青・注意＝赤・当てはめ＝緑）
BODY = (64, 164, 1216, 648)
PX = dict(title=56, h=36, lead=30, body=26, small=20, note=16, mini=14, tiny=12)   # deck.js の SIZES と同じ


def big(e):
    """大きな字（比 3 でよい）：24 px 以上か、19 px 以上の太字（WCAG の大きな字と同じ考え）"""
    px = PX.get(e.get('size'), 20)
    return px >= 24 or (e.get('bold') and px >= 19)
COVER = {'cover', 'section'}


def hexrgb(h):
    h = h.lstrip('#')
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)) if re.fullmatch(r'[0-9a-fA-F]{6}', h) else None


def color(c, th):
    if not c or c in ('none', 'transparent'): return None
    if c.startswith('#'): return hexrgb(c)
    return hexrgb(th.get(c, '')) if th.get(c) else None


def lum(rgb):
    f = lambda v: v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (f(v) for v in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def hls(rgb): return colorsys.rgb_to_hls(*rgb)


def chroma(rgb):
    h, l, s = hls(rgb)
    return s * (1 - abs(2 * l - 1))   # 彩りの強さ（灰・白・黒は 0 に近い）


def huedist(a, b):
    d = abs(hls(a)[0] - hls(b)[0]) * 360
    return min(d, 360 - d)


def ok(e, what): return what in str(e.get('lintOk', ''))


def painted(e, th):
    """箱が自分で塗っている色（塗らない箱は None）"""
    return color(e.get('fill'), th) if e.get('type') == 'box' and e.get('shape', 'none') != 'none' else None


def ground(els, k, th):
    """els[k] の文字の下地の色。図を部品に分けると箱と文字が別の要素になるので、自分が塗っていなければ、
    下に重なる箱（els は後ろの要素ほど手前）を手前から見て、文字の枠の半分以上を覆う最初の箱の塗りを返す。無ければ None（背景）"""
    e = els[k]; own = painted(e, th)
    if own: return own
    x, y, w, h = (float(e.get(a) or 0) for a in 'xywh')
    if w <= 0 or h <= 0: return None
    for b in reversed(els[:k]):
        fill = painted(b, th)
        if not fill: continue
        bx, by, bw, bh = (float(b.get(a) or 0) for a in 'xywh')
        iw, ih = min(x + w, bx + bw) - max(x, bx), min(y + h, by + bh) - max(y, by)
        if iw > 0 and ih > 0 and iw * ih >= 0.5 * w * h: return fill
    return None


def clip_area(e):
    x1, y1 = max(e.get('x', 0), BODY[0]), max(e.get('y', 0), BODY[1])
    x2, y2 = min(e.get('x', 0) + e.get('w', 0), BODY[2]), min(e.get('y', 0) + e.get('h', 0), BODY[3])
    return max(0, x2 - x1) * max(0, y2 - y1)


def image_loud(uri):
    """データ URI の画像で、彩度の高い画素の割合（Pillow が無ければ None）"""
    try:
        from PIL import Image
    except ImportError:
        return None
    m = re.match(r'data:image/[\w+.-]+;base64,(.*)', uri or '', re.S)
    if not m: return None
    try:
        im = Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGB'); im.thumbnail((160, 160))
    except Exception:
        return None
    px = list(im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata()); n = 0
    for r, g, b in px:
        mx, mn = max(r, g, b), min(r, g, b)
        if mx > 60 and (mx - mn) / mx > 0.45: n += 1
    return n / max(1, len(px))


def lint(deck, dark=False):
    th = DARK if dark else LIGHT
    pal = [hexrgb(v) for v in list(th.values()) + COREFIG + list(deck.get('palette') or [])]
    pal = [p for p in pal if p and chroma(p) > 0.12]
    bg = hexrgb(th['bg']); body = (BODY[2] - BODY[0]) * (BODY[3] - BODY[1])
    assets = deck.get('assets') or {}
    hard, soft = [], []
    for i, s in enumerate(deck.get('slides', []), 1):
        if (s.get('layout') or '') in COVER: continue
        els = s.get('els', [])
        # 1. コントラスト
        low = []
        for k, e in enumerate(els):
            if e.get('type') != 'box' or not str(e.get('text') or '').strip() or ok(e, 'コントラスト'): continue
            fg = color(e.get('color') or 'fg', th) or color('fg', th)
            r = ratio(fg, ground(els, k, th) or bg); need = 3.0 if big(e) else 4.5
            if r < need: low.append(f'「{str(e["text"])[:10]}」{r:.1f}')
        if low: hard.append(f'{i} 枚目：文字と下地の明るさの比が足りない {len(low)} 個（{"・".join(low[:3])}。4.5 以上、大きな字は 3 以上）')
        # 2. 組の外の色
        off = set()
        for e in els:
            if ok(e, '組の外の色'): continue
            for k in ('fill', 'stroke', 'color'):
                v = e.get(k)
                if not (isinstance(v, str) and v.startswith('#')): continue
                c = hexrgb(v)
                if c and chroma(c) > 0.18 and pal and min(huedist(c, p) for p in pal) > 25: off.add(v.lower())
        if off: hard.append(f'{i} 枚目：資料の色の組に無い色 {len(off)} 種類（{"・".join(sorted(off)[:4])}）。役目の色に寄せるか、front matter の palette に足す')
        # 3. 派手すぎ（塗りの塊）
        loud = sum(clip_area(e) for e in els if e.get('type') == 'box' and e.get('shape', 'none') != 'none' and not ok(e, '派手')
                   and (lambda c: c and chroma(c) > 0.35)(color(e.get('fill'), th)))
        if loud / body > 0.25: hard.append(f'{i} 枚目：彩りの強い塗りの箱が本文域の {loud / body:.0%}（25% まで）。塗りは淡くし、強い色は鍵の部品だけに')
        for e in els:
            if e.get('type') == 'image' and e.get('kind') in ('illust', 'photo', '3d') and not ok(e, '派手'):
                v = image_loud(assets.get(e.get('asset')) or e.get('src'))
                if v is not None and v > 0.35:
                    soft.append(f'{i} 枚目：画像「{e.get("name") or e.get("alt") or e.get("id")}」の彩度の高い所が {v:.0%}（35% まで）。強い色は鍵の部品だけに（ブルームは 0.3 以下）')
        # 4. 字の大きさの種類
        sizes = {e.get('size') for e in els if e.get('type') == 'box' and str(e.get('text') or '').strip() and not e.get('ph')}
        sizes.discard(None)
        if len(sizes) >= 5 and not any(ok(e, '字の大きさ') for e in els):
            hard.append(f'{i} 枚目：字の大きさが {len(sizes)} 種類（{"・".join(sorted(sizes))}）。4 種類までにそろえる')
        # 5. つながらない箱
        links = [e for e in els if e.get('type') == 'link']
        if len(links) >= 2:
            ends = {str(t).split('.')[0] for l in links for t in (l.get('from'), l.get('to')) if t}
            names = {}
            for e in els: names.setdefault(e.get('id'), e); names.setdefault(e.get('name') or e.get('label'), e)
            alone = [e for e in els if e.get('type') == 'box' and e.get('stroke', 'none') != 'none' and str(e.get('text') or '').strip()
                     and not e.get('ph') and not e.get('zoom') and not ok(e, 'つながらない')
                     and e.get('id') not in ends and (e.get('name') or e.get('label')) not in ends
                     and e.get('grp') not in {names[k].get('grp') for k in ends if k in names and names[k].get('grp')}]
            if alone: hard.append(f'{i} 枚目：結ぶ線にどこもつながらない枠つきの箱 {len(alone)} 個（{"・".join("「" + str(e["text"])[:8] + "」" for e in alone[:3])}）。線でつなぐか、枠を外す')
    return hard, soft


def main():
    a = sys.argv[1:]
    if not a: sys.exit(__doc__)
    deck = json.loads(pathlib.Path(a[0]).read_text(encoding='utf-8'))
    hard, soft = lint(deck, '--dark' in a)
    strict = '--strict' in a
    stops = hard if strict else []; notes = ([] if strict else hard) + soft
    if '--json' in a:
        print(json.dumps({'stops': stops, 'notes': notes, 'strict': strict}, ensure_ascii=False, indent=1))
    else:
        print(f'色と文字：{"新しい資料（指摘で止まる）" if strict else "作りかけの資料（注意だけ）"} ・ 指摘 {len(hard) + len(soft)} 件')
        for m in notes: print('注意:', m)
        for m in stops: print('止める:', m)
    if stops: sys.exit(2)


if __name__ == '__main__': main()
