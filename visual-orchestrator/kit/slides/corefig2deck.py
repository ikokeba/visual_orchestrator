#!/usr/bin/env python3
"""核の図の雛形（kit/corefig の 図.corefig.json）を、スライドの部品（箱・線・文字）に組み直す。
絵として残すのは 3D の場面（kind=3d）と、定義の無い実データのグラフ（kind=plot）だけ。グラフの PNG の隣に 名前.chart.json か kit/dataplots の 名前.json があれば、編集できるグラフ（chart）にする。名札・結果カード・段の見出し・式・矢印・凡例は
1 つずつ動かせる部品になり、名札と場面の点は結ぶ線（link）でつなぐので、名札を動かしても線が付いてくる。

使い方（原稿 slides.md の 1 枚に 1 行）：
  <!-- corefig: 図.corefig.json | hero -->            場面と名札・右の結果（塊 hero）
  <!-- corefig: 図.corefig.json | steps | rows=1-3 --> 段（塊 steps）の 1〜3 行目。入りきらなければ 2 枚に分ける
  <!-- corefig: 図.corefig.json | panels -->          ほかの塊（panels・stats・result・formula・zoom）も 1 つ選べる
hero の side に zoom（変化を描いた拡大図）を入れると、破線の橙の枠の中に 2 つの状態とプロットを部品で並べ、3D の点と破線で結ぶ。
zoom の SVG は svgraw の図になり、組み立ての 2s（explode）で箱・線・文字に分かれる（references/figure-craft.md §1）。
  後ろに `| assets=フォルダ` を書くと、画像と点の JSON をそこから引く（無ければ corefig.json のあるフォルダ）。
`## ` の見出しが無ければ corefig の title を見出しにする。`<!-- source: -->` が無ければ corefig の source を出典の帯にする。
単独でも回せる：python3 corefig2deck.py 図.corefig.json hero [--assets フォルダ] → 部品の JSON を表示（画像は名前だけ）
"""
import json, math, pathlib, re, struct, sys, uuid

W, M = 1280, 64
TOP, BOT = 164, 612          # 本文の上端と下端（その下は出典の帯）
# 色は corefig.mjs・dataplots の役目の色と同じ（グラフの線と名札の色をそろえる）
C = dict(ink='#18212d', sub='#4a5360', main='#c8571b', mainL='#fbeadf', aux='#1f4e8c', auxL='#e6eef8', alert='#b0343c', line='#d3d9e2', grid='#e4e8ee', panel='#f3f6fa')
def tone(t): return {'main': C['main'], 'aux': C['aux'], 'alert': C['alert'], 'ink': 'fg', 'mute': 'mute'}.get(t or 'ink', 'fg')
def uid(): return 'c' + uuid.uuid4().hex[:7]
def pick(v): return (v.get('wide', v.get('narrow')) if isinstance(v, dict) and ('wide' in v or 'narrow' in v) else v)
PX = dict(title=56, h=36, lead=30, body=26, small=20, note=16, mini=14, tiny=12)


def text(x, y, w, h, t, size='small', color='fg', bold=False, align='left', valign='top'):
    return dict(id=uid(), type='box', x=round(x, 1), y=round(y, 1), w=round(w, 1), h=round(h, 1), text=t, size=size, color=color, bold=bold,
                align=align, valign=valign, fill='none', shape='none', stroke='none', sw=2, list=False, radius=0)


def rect(x, y, w, h, fill='none', stroke='none', sw=1.5, radius=0, shape=None):
    return dict(id=uid(), type='box', x=round(x, 1), y=round(y, 1), w=round(w, 1), h=round(h, 1), text='', size='note', color='fg', bold=False,
                align='left', valign='top', fill=fill, shape=shape or ('round' if radius else 'rect'), stroke=stroke, sw=sw, list=False, radius=radius)


def bar(x, y, w, color, sw=12):  # 細い帯は線で描く（空の箱は「入りきらない」と数えられるため）
    return dict(id=uid(), type='line', x=round(x, 1), y=round(y - 6, 1), w=round(max(w, 2), 1), h=12, stroke=color, sw=sw, arrow='none', dash=False)


def wid(t, px):
    """字の幅の見積り（全角 1・半角 .58）"""
    return sum(1.0 if ord(c) > 0x2E80 else .58 for c in str(t)) * px


def vwid(t, size):
    """大きな数の箱の幅：太字の数字は字の大きさの .62 ほど。箱の左右の余白も足す"""
    return sum(1.0 if ord(c) > 0x2E80 else .62 for c in str(t)) * PX[size] + 20


def lines(t, px, w):
    """幅 w に入れたときの行数"""
    return sum(max(1, math.ceil(wid(ln, px) / max(w, 1))) for ln in str(t).split('\n'))


def th(t, size, w, lh=1.4):
    return lines(t, PX[size], w) * PX[size] * lh + 6


# ── TeX を読める字に（スライドに数式の組版は無いので、上付き・下付きの字で書く） ──
SUB = dict(zip('0123456789+-=()aehijklmnoprstuvx', '₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ'))
SUP = dict(zip('0123456789+-=()in', '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁱⁿ'))
SUB['−'], SUP['−'] = '₋', '⁻'   # 中で「-」を「−」に変えたあとも上付き・下付きにする
SYM = {r'\sum': 'Σ', r'\cdot': '·', r'\times': '×', r'\le': '≤', r'\ge': '≥', r'\approx': '≈', r'\pm': '±', r'\Delta': 'Δ', r'\delta': 'δ',
       r'\alpha': 'α', r'\beta': 'β', r'\theta': 'θ', r'\lambda': 'λ', r'\mu': 'μ', r'\sigma': 'σ', r'\tau': 'τ', r'\omega': 'ω', r'\pi': 'π',
       r'\infty': '∞', r'\to': '→', r'\rightarrow': '→', r'\ldots': '…', r'\dots': '…'}


def _arg(s, i):
    """s[i] から始まる {…} か 1 字を読む → (中身, 次の位置)"""
    while i < len(s) and s[i] == ' ': i += 1
    if i >= len(s): return '', i
    if s[i] != '{':
        m = re.match(r'\\[A-Za-z]+', s[i:])
        return (m.group(0), i + len(m.group(0))) if m else (s[i], i + 1)
    d, j = 0, i
    while j < len(s):
        d += {'{': 1, '}': -1}.get(s[j], 0)
        if d == 0: return s[i + 1:j], j + 1
        j += 1
    return s[i + 1:], len(s)


def tex2text(s):
    """簡単な TeX を読める字にする。変えられない命令が残れば (字, False)"""
    s = re.sub(r'\\(textstyle|displaystyle|left|right|mathrm|mathit|mathbf|text|operatorname)\b', lambda m: '' if m.group(1) in ('textstyle', 'displaystyle', 'left', 'right') else '\\' + m.group(1), s)
    out, i, ok = '', 0, True
    while i < len(s):
        c = s[i]
        if c == '\\':
            m = re.match(r'\\([A-Za-z]+|.)', s[i:]); cmd = m.group(0); i += len(cmd)
            if cmd in (r'\,', r'\;', r'\:', r'\!', r'\ ', r'\quad'): out += '' if cmd == r'\!' else ' '; continue
            if cmd in (r'\frac', r'\tfrac', r'\dfrac'):
                a, i = _arg(s, i); b, i = _arg(s, i); a, b = tex2text(a)[0], tex2text(b)[0]
                wrap = lambda t: t if re.fullmatch(r'[\d.]+|\w', t) else f'({t})'
                out += f'{wrap(a)}/{wrap(b)} '; continue
            if cmd in (r'\mathrm', r'\mathit', r'\mathbf', r'\text', r'\operatorname'):
                a, i = _arg(s, i); out += tex2text(a)[0]; continue
            if cmd == r'\sqrt': a, i = _arg(s, i); out += '√' + (f'({tex2text(a)[0]})' if len(a) > 1 else a); continue
            if cmd in SYM: out += SYM[cmd]; continue
            out += cmd; ok = False; continue
        if c in '_^':
            a, i = _arg(s, i + 1); a = tex2text(a)[0]; tab = SUB if c == '_' else SUP
            out += ''.join(tab[ch] for ch in a) if a and all(ch in tab for ch in a) else ('_' if c == '_' else '^') + (a if len(a) == 1 else f'({a})')
            continue
        if c in '{}': i += 1; continue
        out += {'-': '−'}.get(c, c); i += 1
    return re.sub(r'\s+', ' ', out).strip(), ok


# ── 画像 ──
def png_size(f):
    b = pathlib.Path(f).read_bytes()[:24]
    return struct.unpack('>II', b[16:24]) if b[:8] == b'\x89PNG\r\n\x1a\n' else None


def fit(x, y, w, h, ar):
    if w / h > ar: nw = h * ar; return x + (w - nw) / 2, y, nw, h
    nh = w / ar; return x, y + (h - nh) / 2, w, nh


class Ctx:
    def __init__(self, spec_path, assets, load_image, warn):
        self.spec = json.loads(pathlib.Path(spec_path).read_text(encoding='utf-8'))
        self.base = pathlib.Path(assets) if assets else pathlib.Path(spec_path).resolve().parent
        self.load, self.warn = load_image, warn
        self.notes = []
    def note(self, t): self.notes.append(t)

    def image(self, rel, kind, alt=''):
        """画像の要素（位置は後で置く）と縦横比。load_image が None なら名前だけの要素"""
        f = self.base / rel
        if kind == 'plot':   # 隣にグラフの定義（名前.chart.json か、dataplots の操作版の 名前.json）があれば、編集できるグラフ（chart）にする
            for sp_f in (f.with_suffix('.chart.json'), f.with_suffix('.json')):
                if sp_f.exists():
                    try:
                        sp = json.loads(sp_f.read_text(encoding='utf-8'))
                        if 'type' not in sp and 'kind' in sp:
                            import chart_spec; sp = chart_spec.from_dataplots(sp)
                        sz = png_size(f) if f.exists() else None
                        return dict(id=uid(), type='chart', spec=sp, kind='plot', alt=alt or sp.get('title', ''), x=0, y=0, w=1, h=1, ar=round(sz[0] / sz[1], 4) if sz else 1.5)
                    except Exception as ex: self.warn(f'corefig：グラフの定義を読めない（画像で置く）：{sp_f.name}（{ex}）')
        if not f.exists(): self.warn(f'corefig：画像が無い：{rel}'); return None
        sz = png_size(f); ar = sz[0] / sz[1] if sz else None
        im = self.load(self.base, rel) if self.load else None
        if self.load and not im: return None
        e = dict(id=uid(), type='image', alt=alt, fit='contain', kind=kind, x=0, y=0, w=1, h=1)
        if im:
            e.update(asset=im['asset'], ar=im['ar'] or (round(ar, 4) if ar else None), credit=im['credits'])
            if im['anchors']: e['anchors'] = im['anchors']
        else:
            e.update(src=rel, ar=round(ar, 4) if ar else None)
        if not e.get('ar'): e['ar'] = 1.0
        if kind == 'plot': e['keep'] = 'corefig の段のプロット（隣に 名前.chart.json か dataplots の 名前.json を置くと、編集できるグラフになる）'
        return e


# ── 塊ごとの部品。どれも (x, y, w) から組み、(要素, 使った高さ) を返す ──
def b_result(b, x, y, w):
    e = []; pad = 18; iy = y + pad
    if b.get('head'): hh = th(b['head'], 'small', w - 2 * pad); e.append(text(x + pad, iy, w - 2 * pad, hh, b['head'], 'small', C['aux'], True)); iy += hh + 6
    cards = b.get('cards') or []; n = max(1, len(cards)); gap = 14; cw = (w - 2 * pad - gap * (n - 1)) / n
    ch = 0
    for c in cards:
        ch = max(ch, 30 + 64 + max(1, len(c.get('lines') or [])) * 28 + (22 if c.get('bar') else 0) + 16)
    for i, c in enumerate(cards):
        cx = x + pad + i * (cw + gap); col = tone(c.get('tone') or 'main'); bord = C['line'] if c.get('tone') == 'mute' else col
        e.append(rect(cx, iy, cw, ch, '#ffffff', bord, 3, 10))
        e.append(text(cx + 14, iy + 10, cw - 28, 28, c.get('title', ''), 'small', 'mute' if c.get('tone') == 'mute' else col, True))
        vw = vwid(c.get('value', ''), 'title')
        e.append(text(cx + 14, iy + 38, min(vw, cw - 28), 62, c.get('value', ''), 'title', col, True, valign='middle'))
        if c.get('unit'): e.append(text(cx + 14 + vw, iy + 62, max(40, cw - 28 - vw), 30, c['unit'], 'small', 'mute'))
        ly = iy + 102
        if c.get('lines'): e.append(text(cx + 14, ly, cw - 28, len(c['lines']) * 28 + 4, '\n'.join(c['lines']), 'small')); ly += len(c['lines']) * 28 + 8
        if c.get('bar'):
            a, t = c['bar']; bw = cw - 28
            e.append(bar(cx + 14, ly + 8, bw, C['grid'])); e.append(bar(cx + 14, ly + 8, bw * max(a / t if t else 0, .012), col))
    iy += ch + 10
    if b.get('note'): nh = th(b['note'], 'note', w - 2 * pad); e.append(text(x + pad, iy, w - 2 * pad, nh, b['note'], 'note', 'mute')); iy += nh
    iy += pad - 6
    e.insert(0, rect(x, y, w, iy - y, C['auxL'], radius=14))
    return e, iy - y


def b_stats(b, x, y, w):
    e = []; iy = y
    for s in b.get('items') or []:
        col = tone(s.get('tone') or 'main'); h0 = iy; iy += 10
        e.append(text(x + 16, iy, w - 32, 28, s.get('label', ''), 'small', C['aux'], True)); iy += 30
        vw = vwid(s.get('value', ''), 'h')
        e.append(text(x + 16, iy, min(vw, w - 32), 52, s.get('value', ''), 'h', col, True, valign='middle'))
        if s.get('unit'): e.append(text(x + 16 + vw, iy + 16, max(40, w - 32 - vw), 30, s['unit'], 'small', 'mute'))
        iy += 54
        if s.get('sub'): sh = th(s['sub'], 'note', w - 32); e.append(text(x + 16, iy, w - 32, sh, s['sub'], 'note', 'mute')); iy += sh
        if s.get('bar'):
            a, t = s['bar']; e.append(bar(x + 16, iy + 8, w - 32, C['grid'])); e.append(bar(x + 16, iy + 8, (w - 32) * max(a / t if t else 0, .012), col)); iy += 20
        iy += 10
        e.insert(0, rect(x, h0, w, iy - h0, C['auxL'], radius=12)); iy += 10
    return e, iy - y - 10


def tex_lines(ctx, ts, note=None):
    out = []
    for t in ts or []:
        s, ok = tex2text(t)
        if not ok: ctx.warn(f'corefig：式を読める字に直せない所があります（TeX のまま）：{t[:40]}')
        out.append(s)
    return out + ([note] if note else [])


def b_formula(ctx, b, x, y, w):
    e = []; iy = y + 14
    if b.get('head'): e.append(text(x + 18, iy, w - 36, 30, b['head'], 'small', C['aux'], True)); iy += 34
    fl = tex_lines(ctx, b.get('tex'))
    if fl: fh = th('\n'.join(fl), 'small', w - 36); e.append(text(x + 18, iy, w - 36, fh, '\n'.join(fl), 'small')); iy += fh
    if b.get('text'): t_h = th(b['text'], 'note', w - 36); e.append(text(x + 18, iy + 4, w - 36, t_h, b['text'], 'note', 'mute')); iy += t_h + 4
    iy += 12; e.insert(0, rect(x, y, w, iy - y, 'none', 'fg', 2, 12))
    return e, iy - y


def b_line(b, x, y, w, kind):
    t = pick(b.get('text', ''))
    if kind == 'conclusion': t = '→ ' + t; size, col, bold = 'body', C['main'], True
    elif kind == 'flow': t = '↓ ' + t; size, col, bold = 'small', C['aux'], True
    else: size, col, bold = 'note', 'mute', False
    h = th(t, size, w)
    return [text(x, y, w, h, t, size, col, bold)], h


def b_key(b, x, y, w):
    it = b.get('items') or []; t = '　　'.join(f"{k.get('mark', '')} {k.get('text', '')}" for k in it)
    h = th(t, 'note', w)
    return [text(x, y, w, h, t, 'note', 'mute')], h


def b_panels(ctx, b, x, y, w, h):
    items = b.get('items') or []; n = max(1, len(items)); aw = 56 if b.get('arrow') else 0; gap = 20
    pw = (w - (n - 1) * (aw + gap)) / n; e = []
    for i, p in enumerate(items):
        px = x + i * (pw + aw + gap); iy = y + 12; inner = []
        if p.get('head'):
            if p.get('badge'):
                inner.append(dict(rect(px + 12, iy, 34, 34, C['aux'], shape='ellipse'), text=str(p['badge']), color='#ffffff', bold=True, size='small', align='center', valign='middle'))
            inner.append(text(px + (54 if p.get('badge') else 12), iy + 2, pw - 66, 32, p['head'], 'small', 'fg', True)); iy += 42
        rest = (p.get('lines') or []) + ([p['note']] if p.get('note') else [])
        tail = th('\n'.join(rest), 'note', pw - 24) if rest else 0
        if p.get('image'):
            im = ctx.image(pick(p['image']), 'plot', p.get('head', ''))
            if im:
                ih = max(60, y + h - 12 - tail - iy); bx, by, bw, bh = fit(px + 12, iy, pw - 24, ih, im['ar']); by = iy; im.update(x=round(bx, 1), y=round(by, 1), w=round(bw, 1), h=round(bh, 1)); inner.append(im); iy = by + bh + 8
        if rest: inner.append(text(px + 12, iy, pw - 24, tail, '\n'.join(rest), 'note', 'fg')); iy += tail
        e.append(rect(px, y, pw, h, '#ffffff', C['line'], 1.5, 12)); e += inner
        if b.get('arrow') and i < n - 1:
            ax = px + pw + gap / 2
            e.append(dict(id=uid(), type='line', x=round(ax, 1), y=round(y + h / 2 - 12, 1), w=aw, h=24, stroke='fg', sw=3, arrow='end', dash=False))
            if b.get('arrow_text'): e.append(text(ax - 20, y + h / 2 + 16, aw + 40, 48, b['arrow_text'], 'note', 'mute', align='center'))
    return e, h


def b_zoom(ctx, b, x, y, w, h=None):
    """変化を描いた拡大図（references/figure-craft.md §1）。破線の橙の枠・見出し・2 つの状態（並べる）・プロット。
    どの部品にも zoom の印を付ける（layoutcheck が見る）。SVG の中身は svgraw の図にして、組み立ての 2s で箱・線・文字に分ける。
    戻り値は (要素, 使った高さ, 枠の要素)"""
    e = []; pad = 12; iy = y + pad
    if b.get('head'):
        hh = th(pick(b['head']), 'small', w - 2 * pad); e.append(text(x + pad, iy, w - 2 * pad, hh, pick(b['head']), 'small', C['main'], True)); iy += hh + 4
    items = b.get('items') or []; n = max(1, len(items))
    side = w >= 900 and n > 1                     # 広いときは横に並べ、狭いときは 1 行ずつ（左に絵、右に見出しと文）
    cw = (w - 2 * pad - (n - 1) * 16) / n if side else w - 2 * pad
    gmax = 150 if side else 88                    # 絵の高さの上限
    tops = iy; bottom = iy
    for i, it in enumerate(items):
        cx = x + pad + (i * (cw + 16) if side else 0); cy = tops if side else bottom
        head = pick(it.get('head') or ''); lines_ = '\n'.join(it.get('lines') or [])
        if side and head:
            e.append(text(cx, cy, cw, 30, head, 'small', 'fg', True)); cy += 32
        gw = cw if side else cw * 0.58
        g = None; gh = 0; gw2 = 0
        if it.get('svg'):
            f = ctx.base / it['svg']
            if f.exists():
                svg = f.read_text(encoding='utf-8')
                m = re.search(r'viewBox="\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)', svg); ar = float(m.group(1)) / float(m.group(2)) if m else 2.0
                gh = min(gmax, gw / ar); gw2 = gh * ar
                g = dict(id=uid(), type='fig', name='svgraw', params={'svg': svg}, label=f'zoom{i + 1}', explode=True,
                         x=round(cx, 1), y=round(cy, 1), w=round(gw2, 1), h=round(gh, 1))
            else:
                ctx.warn(f'corefig：拡大図の SVG が無い：{it["svg"]}')
        elif it.get('image'):
            im = ctx.image(pick(it['image']), 'illust', head)
            if im:
                bx, by, bw, bh = fit(cx, cy, gw, gmax, im['ar']); im.update(x=round(cx, 1), y=round(cy, 1), w=round(bw, 1), h=round(bh, 1)); g = im; gh, gw2 = bh, bw
        if g: e.append(g)
        if side:
            if lines_:
                lh = th(lines_, 'note', cw); e.append(text(cx, cy + gh + 4, cw, lh, lines_, 'note', 'fg')); cy += gh + 4 + lh
            else: cy += gh
        else:
            tx = cx + (gw2 + 14 if g else 0); tw = x + w - pad - tx
            hh = th(head, 'small', tw) if head else 0; lh = th(lines_, 'note', tw) if lines_ else 0
            ty = cy + max(0, (gh - hh - lh) / 2)
            if head: e.append(text(tx, ty, tw, hh, head, 'small', 'fg', True))
            if lines_: e.append(text(tx, ty + hh, tw, lh, lines_, 'note', 'fg'))
            cy += max(gh, hh + lh)
        bottom = max(bottom, cy + 6)
    if b.get('plot'):
        im = ctx.image(pick(b['plot']), 'plot', b.get('plot_head', ''))
        if im:
            if b.get('plot_head'): e.append(text(x + pad, bottom, w - 2 * pad, 28, pick(b['plot_head']), 'small', 'fg', True)); bottom += 30
            ph = 150 if side else 80
            bx, by, bw, bh = fit(x + pad, bottom, w - 2 * pad, ph, im['ar']); im.update(x=round(x + pad, 1), y=round(bottom, 1), w=round(bw, 1), h=round(bh, 1)); e.append(im); bottom += bh + 8
    if b.get('note'):
        nh = th(pick(b['note']), 'note', w - 2 * pad); e.append(text(x + pad, bottom, w - 2 * pad, nh, pick(b['note']), 'note', 'mute')); bottom += nh
    hgt = bottom - y + pad
    frame = rect(x, y, w, hgt, 'none', C['main'], 2.5, 12); frame['dash'] = True; frame['name'] = 'zoom'
    els = [frame] + e
    g = 'gzoom' + frame['id']
    for el in els: el['zoom'] = True; el.setdefault('grp', g)
    return els, hgt, frame


def side_text(b):
    """塊の中身を 1 行の文字に（外した塊をノートに入れるため）"""
    t = b.get('type'); out = []
    for k in ('head', 'text', 'note'):
        if b.get(k): out.append(pick(b[k]))
    for c in (b.get('cards') or []) + (b.get('items') or []):
        out.append(' '.join(str(c.get(k, '')) for k in ('title', 'label', 'value', 'unit') if c.get(k)) + ('（' + '・'.join(c['lines']) + '）' if c.get('lines') else ''))
    out += b.get('tex') or []
    return f'{t}：' + ' ／ '.join(x for x in out if x)


def side_block(ctx, b, x, y, w):
    t = b.get('type')
    if t == 'result': return b_result(b, x, y, w)
    if t == 'stats': return b_stats(b, x, y, w)
    if t == 'formula': return b_formula(ctx, b, x, y, w)
    if t in ('conclusion', 'flow', 'source'): return b_line(b, x, y, w, t)
    if t == 'key': return b_key(b, x, y, w)
    if t == 'zoom': els, h, _ = b_zoom(ctx, b, x, y, w); return els, h
    ctx.warn(f'corefig：右に置けない塊：{t}'); return [], 0


BIG_BOX = 0.3   # 名札がよける物の外形の上限（絵の面積に対する割合）。corefig.mjs と同じ


def _ov(a, b):
    """2 つの四角（x0, y0, x1, y1）の重なる面積"""
    return max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1]))


def tag_obstacles(tags, boxes_px, own):
    """名札 own がよけるもの：ほかの名札が指す物の外形（自分の点を含む物は除く）と、ほかの名札の点、自分の点。
    tags は [(物の id, 点 (x, y))]、boxes_px は {物の id: (x0, y0, x1, y1)}。corefig.mjs の avoidTags と同じ決め方"""
    oid, (ax, ay) = tags[own]; obs = []; seen = set()
    for j, (tid, (px_, py_)) in enumerate(tags):
        b = boxes_px.get(tid)
        if j != own and b and tid != oid and not (b[0] - 2 <= ax <= b[2] + 2 and b[1] - 2 <= ay <= b[3] + 2) and tid not in seen: seen.add(tid); obs.append((b[0] - 8, b[1] - 8, b[2] + 8, b[3] + 8))   # 物から 8 px 空ける
        r = 12 if j == own else 16
        obs.append((px_ - r, py_ - r, px_ + r, py_ + r))
    return obs


def place_tag(rect, obs, placed, lim, step=8, reach=240):
    """名札の四角 rect（x, y, w, h）を、よけるもの obs と置いた名札 placed に重ならない近い所へ。
    重ならなければ動かさない。lim は置ける範囲（x0, y0, x1, y1）。重なりの面積が小さい順、次に元からの距離の順で選ぶ"""
    x, y, w, h = rect
    def cost(cx, cy):
        r = (cx, cy, cx + w, cy + h)
        return sum(_ov(r, o) for o in obs) + sum(_ov(r, (q[0] - 6, q[1] - 6, q[2] + 6, q[3] + 6)) for q in placed)
    c0 = cost(x, y)
    if c0 == 0: return x, y, 0
    best = (c0, 0, x, y)
    for dy in range(-reach, reach + 1, step):
        for dx in range(-reach, reach + 1, step):
            cx, cy = x + dx, y + dy
            if cx < lim[0] or cy < lim[1] or cx + w > lim[2] or cy + h > lim[3]: continue
            k = (cost(cx, cy), math.hypot(dx, dy), cx, cy)
            if k < best: best = k
    return best[2], best[3], best[0]


def hero(ctx, b, top, bot):
    """場面（3D の絵）を左に、名札を部品で重ね、点と結ぶ。右に結果などを積む"""
    sc = b.get('scene') or {}; e = []
    side = b.get('side') or []
    sw = 560 if side else W - 2 * M
    im = ctx.image(sc['image'], '3d', sc.get('note') or '場面') if sc.get('image') else None
    pts = {}; boxes = {}
    if sc.get('anchors') and (ctx.base / sc['anchors']).exists():
        aj = json.loads((ctx.base / sc['anchors']).read_text(encoding='utf-8')); pts = aj.get('pts', {}); boxes = aj.get('boxes', {})
    note_h = th(sc['note'], 'note', sw) if sc.get('note') else 0
    if im:
        bx, by, bw, bh = fit(M, top, sw, bot - top - note_h, im['ar']); bx = M
        im.update(x=round(bx, 1), y=round(by, 1), w=round(bw, 1), h=round(bh, 1), name='scene'); e.append(im)
        if not im.get('anchors') and pts: im['anchors'] = {k.split('.')[-1]: v for k, v in pts.items()}
        if sc.get('note'): e.append(text(bx, by + bh + 4, bw, note_h, sc['note'], 'note', 'mute'))
        def at(a):
            if isinstance(a, list): return a, f'{a[0]},{a[1]}'
            if a in pts: return pts[a], a.split('.')[-1]
            ctx.warn(f'corefig：点が無い：{a}'); return [.5, .5], '0.5,0.5'
        for a in sc.get('halos') or []:
            p, _ = at(a); r = bw * .052 / 2 + 2
            e.append(rect(bx + p[0] * bw - r, by + p[1] * bh - r, 2 * r, 2 * r, 'none', C['main'], 3, shape='ellipse'))
        # 名札が、ほかの名札の指す物（3D の外形 boxes）や点に重なるときは、近くの空いた所へずらす
        # 外形が絵の 3 割を超える物（人など）は囲みが粗く、よけると置き場が無くなるので除く
        boxes_px = {k: (bx + v[0] * bw, by + v[1] * bh, bx + v[2] * bw, by + v[3] * bh) for k, v in (boxes or {}).items() if (v[2] - v[0]) * (v[3] - v[1]) <= BIG_BOX}
        tlist = sc.get('tags') or []
        tinfo = []
        for t in tlist:
            p, _ = at(t.get('at')); a = t.get('at')
            tinfo.append((a.split('.')[0] if isinstance(a, str) else None, (bx + p[0] * bw, by + p[1] * bh)))
        placed = []; xr = (bx + bw) if side else W - M
        for i, t in enumerate(tlist):
            col = tone(t.get('tone')); pos = pick(t.get('pos')) or [0, i * 20]
            tw = max(wid(t.get('text', ''), 20), wid(t.get('sub', ''), 16)) + 28; tg_h = 38 + (24 if t.get('sub') else 0)
            tx = min(max(bx + pos[0] / 100 * bw, M), W - M - tw); ty = min(max(by + pos[1] / 100 * bh, top), bot - tg_h)
            tx, ty, left = place_tag((tx, ty, tw, tg_h), tag_obstacles(tinfo, boxes_px, i), placed, (M, top, max(xr, tx + tw), bot))
            if left: ctx.warn(f'corefig：名札「{t.get("text", "")}」が、ほかの物か名札に重なったままです（{int(left)} px²）。pos を変える')
            placed.append((tx, ty, tx + tw, ty + tg_h))
            box = rect(tx, ty, tw, tg_h, '#ffffff', col, 2, 8); box['name'] = f'tag{i + 1}'
            g = 'gtag' + box['id']
            lab = text(tx + 12, ty + 6, tw - 24, 28, t.get('text', ''), 'small', col, True)
            items = [box, lab]
            if t.get('sub'): items.append(text(tx + 12, ty + 32, tw - 24, 24, t['sub'], 'note', 'mute'))
            for it in items: it['grp'] = g
            e += items
            p, ref = at(t.get('at'))
            ax, ay = bx + p[0] * bw, by + p[1] * bh; cx, cy = tx + tw / 2, ty + tg_h / 2; dx, dy = ax - cx, ay - cy
            port = ('r' if dx > 0 else 'l') if abs(dx) / tw > abs(dy) / tg_h else ('b' if dy > 0 else 't')
            e.append({'id': uid(), 'type': 'link', 'from': f"{box['id']}.{port}", 'to': f"{im['id']}.{ref}", 'stroke': col, 'sw': 3, 'arrow': 'dot',
                      'route': 'straight', 'dash': False, 'step': 0, 'x': 0, 'y': 0, 'w': 1, 'h': 1})
        # glows（光のにじみ）は部品にしない（飾り。光らせたいときは 3D の絵の側に入れる）
        sx = bx + bw + 32
    else:
        sx = M
    if side:
        w = W - M - sx; parts = []; total = 0
        for s in side:
            els, h = side_block(ctx, s, sx, 0, w); parts.append((els, h)); total += h
        gap = 16
        if total + gap * (len(parts) - 1) > bot - top: gap = 8
        total += gap * (len(parts) - 1)
        if total > bot - top:
            ctx.warn(f'corefig：hero の右が入りきりません（{int(total)} px／{bot - top} px）。カードの行や注を減らす')
            while len(parts) > 1 and total > bot - top:   # 重ねて描かない：下の塊から外し、中身はノートへ
                s = side[len(parts) - 1]; els, h = parts.pop(); total -= h + gap
                ctx.note(side_text(s)); ctx.warn(f'corefig：入りきらない塊 {s.get("type")} を外して、ノートに入れました')
        y = top + max(0, (bot - top - total) / 2)
        for k, (els, h) in enumerate(parts):
            for el in els: el['y'] = round(el['y'] + y, 1)
            e += els; y += h + gap
            if side[k].get('type') == 'zoom' and im:   # 拡大図の枠と、3D の点を破線で結ぶ（どの拡大図も同じ形の印）
                fr = next(el for el in els if el.get('name') == 'zoom'); a = side[k].get('from')
                ref = None
                if isinstance(a, list): ref = f'{a[0]},{a[1]}'
                elif a in pts: ref = a.split('.')[-1]
                elif a: ctx.warn(f'corefig：拡大図の点が無い：{a}')
                if ref:
                    e.append({'id': uid(), 'type': 'link', 'from': f"{fr['id']}.l", 'to': f"{im['id']}.{ref}", 'stroke': C['main'], 'sw': 2.5, 'arrow': 'dot',
                              'route': 'straight', 'dash': True, 'step': 0, 'x': 0, 'y': 0, 'w': 1, 'h': 1, 'zoom': True})
    return e


def steps(ctx, b, top, bot, rows=None, flow=None, key=None):
    """段を 1 行ずつ：左に番号・見出し・説明・式、右に実データのグラフ（kind=plot）。グラフは同じ幅で、時間の軸がそろう"""
    items = b.get('items') or []; sel = list(range(len(items))) if rows is None else [i for i in rows if 0 <= i < len(items)]
    e = []; y0 = top
    if flow: fe, fh = b_line(flow, M, y0, W - 2 * M, 'flow'); e += fe; y0 += fh + 6
    kh = 0
    if key: kh = b_key(key, M, 0, W - 2 * M)[1] + 10
    lw, gap = 430, 26; px = M + lw + gap; pw = W - M - px
    def metric(i):  # 行の文字の高さと、グラフの縦横比（画像は読まずに PNG の頭だけ見る）
        r = items[i]; fl = [tex2text(t)[0] for t in r.get('tex') or []]
        lh = (th(r.get('head', ''), 'small', lw - 50) + th(r.get('desc', ''), 'note', lw - 50) + (th('\n'.join(fl), 'note', lw - 50) if fl else 0)
              + (th(r['tex_note'], 'note', lw - 50) if r.get('tex_note') else 0))
        f = ctx.base / pick(r['plot']) if r.get('plot') else None; sz = png_size(f) if f and f.exists() else None
        return lh, (sz[0] / sz[1] if sz else None)
    M_ = {}
    def fit(group):  # 行の組が入るグラフの縮め方（1 以下）。文字は縮めない
        avail = bot - kh - y0 - 8 * len(group)
        tot = lambda k: sum(max(M_[i][0], pw * k / M_[i][1] if M_[i][1] else 0) for i in group)
        if tot(1) <= avail: return 1.0, True
        lo, hi = 0.0, 1.0
        for _ in range(30):
            mid = (lo + hi) / 2; lo, hi = (mid, hi) if tot(mid) <= avail else (lo, mid)
        return lo, tot(lo) <= avail + 1
    M_.update({i: metric(i) for i in range(len(items))}); s, ok = fit(sel)
    if s < .7 or not ok:
        n = len(sel); half = (n + 1) // 2; rr = lambda a, b: f'rows={a}' if a == b else f'rows={a}-{b}'
        ctx.warn(f'corefig：steps の {n} 行が 1 枚に入りきりません（{"説明の文字だけであふれる" if s < .05 else f"グラフが {s:.0%} まで縮む"}）。'
                 + (f'{rr(sel[0] + 1, sel[half - 1] + 1)} と {rr(sel[half] + 1, sel[-1] + 1)} の 2 枚に分ける' if n > 1 else '説明を短くする'))
    elif rows is not None and len(sel) < len(items):
        # 別の枚に分けた段とも時間の軸の幅をそろえる：この枚の前と後ろの行を、入る大きさの組に分けて、いちばん縮む組に合わせる
        def split(run):
            if not run: return []
            f = fit(run)
            return [run] if (f[0] >= .7 and f[1]) or len(run) == 1 else split(run[:(len(run) + 1) // 2]) + split(run[(len(run) + 1) // 2:])
        rest = split(list(range(0, sel[0]))) + split(list(range(sel[-1] + 1, len(items))))
        s = min([s] + [fit(g)[0] for g in rest if fit(g)[1]])
    s = max(s, .3)
    plots = []
    for i in sel:
        r = items[i]; im = ctx.image(pick(r['plot']), 'plot', r.get('head', '')) if r.get('plot') else None
        plots.append((i, r, im, tex_lines(ctx, r.get('tex')), M_[i][0]))
    y = y0
    for i, r, im, fl, lh in plots:
        rh = max(lh, pw * s / im['ar'] if im else 0)
        e.append(dict(id=uid(), type='line', x=M, y=round(y - 6, 1), w=W - 2 * M, h=12, stroke=C['grid'], sw=1.5, arrow='none', dash=False))
        badge = dict(rect(M, y + 6, 36, 36, C['aux'] if r.get('n') else C['ink'], shape='ellipse'), text=str(r.get('n') or '入'), color='#ffffff', bold=True,
                     size='small' if r.get('n') else 'note', align='center', valign='middle')
        ty = y + 6; hh = th(r.get('head', ''), 'small', lw - 50)
        txt = [text(M + 50, ty, lw - 50, hh, r.get('head', ''), 'small', 'fg', True)]; ty += hh
        if r.get('desc'): dh = th(r['desc'], 'note', lw - 50); txt.append(text(M + 50, ty, lw - 50, dh, r['desc'], 'note', 'mute')); ty += dh
        if fl: fh = th('\n'.join(fl), 'note', lw - 50); txt.append(text(M + 50, ty, lw - 50, fh, '\n'.join(fl), 'note', 'fg')); ty += fh  # 式は黒、式の注は灰色
        if r.get('tex_note'): nh = th(r['tex_note'], 'note', lw - 50); txt.append(text(M + 50, ty, lw - 50, nh, r['tex_note'], 'note', 'mute'))
        g = 'gstep' + badge['id']
        for it in [badge] + txt: it['grp'] = g
        e += [badge] + txt
        if im:
            w_ = pw * s; im.update(x=round(px + (pw - w_) / 2, 1), y=round(y + 4, 1), w=round(w_, 1), h=round(w_ / im['ar'], 1), name=f'plot{i}'); e.append(im)
        y += rh + 8
    if key:
        ke, _ = b_key(key, M, y + 2, W - 2 * M); e.append(dict(id=uid(), type='line', x=M, y=round(y - 4, 1), w=W - 2 * M, h=12, stroke=C['grid'], sw=1.5, arrow='none', dash=False)); e += ke
    return e


def parts(spec_path, part, rows=None, assets=None, load_image=None, warn=print, bottom=BOT, notes=None):
    """1 枚分の部品 → (要素, 見出し, 出典)。外した塊の中身は notes（リスト）に足す"""
    ctx = Ctx(spec_path, assets, load_image, warn); S = ctx.spec
    if notes is not None: ctx.notes = notes
    bl = S.get('blocks') or []   # 単独で回すとき（notes が None）も塊を読む
    kinds = [x.get('type') for x in bl]
    nxt = lambda t, after: next((x for x in bl[after + 1:] if x.get('type') == t), None)
    if part not in kinds:
        warn(f'corefig：塊 {part} がありません（ある塊：{"・".join(dict.fromkeys(kinds))}）'); return [], pick(S.get('title', '')), pick((next((x for x in bl if x.get('type') == 'source'), {}) or {}).get('text', ''))
    k = kinds.index(part); b = bl[k]; top = TOP
    if part == 'hero':
        e = []
        if S.get('lead'): lh = th(pick(S['lead']), 'small', W - 2 * M); e.append(text(M, top, W - 2 * M, lh, pick(S['lead']), 'small', 'mute')); top += lh + 8
        e += hero(ctx, b, top, bottom)
    elif part == 'steps':
        flow = bl[k - 1] if k and bl[k - 1].get('type') == 'flow' else None
        e = steps(ctx, b, top, bottom, rows, flow, nxt('key', k))
    elif part == 'panels':
        e, _ = b_panels(ctx, b, M, top, W - 2 * M, bottom - top)
    elif part == 'zoom':
        e, h, _ = b_zoom(ctx, b, M, top, W - 2 * M)
        if h > bottom - top: warn(f'corefig：拡大図が入りきりません（{int(h)} px／{bottom - top} px）。状態の文や絵を減らす')
    else:
        e, h = side_block(ctx, b, M, top, W - 2 * M)
        if h > bottom - top: warn(f'corefig：塊 {part} が入りきりません')
    src = next((x for x in bl if x.get('type') == 'source'), None)
    return e, pick(S.get('title', '')), pick(src.get('text', '')) if src else ''


def parse_rows(v):
    """「1-3」「1,3,5」→ 0 始まりの番号の列"""
    out = []
    for q in str(v).split(','):
        q = q.strip()
        if re.fullmatch(r'\d+-\d+', q): a, b = map(int, q.split('-')); out += list(range(a - 1, b))
        elif q.isdigit(): out.append(int(q) - 1)
    return out


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) < 2: sys.exit(__doc__)
    asset = a[a.index('--assets') + 1] if '--assets' in a else None
    rows = parse_rows(a[a.index('--rows') + 1]) if '--rows' in a else None
    els, title, src = parts(a[0], a[1], rows, asset, None, lambda m: print('注意:', m, file=sys.stderr))
    print(json.dumps({'title': title, 'source': src, 'els': els}, ensure_ascii=False, indent=1))
