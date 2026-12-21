#!/usr/bin/env python3
"""根拠を主にした配置の型（slide-patterns）を deck.json に当てる。
使い方: python3 patterns.py slides.md deck.json   （md2deck.py のあと、build.py の前）

原稿の書き方（md2deck は下のコメント行を読み飛ばす）
- `<!-- pattern: 型 -->` … そのスライドの要素を型で組み直す
- `<!-- source: 出典 ／ n ／ 期間・条件 -->` … 下に出典の帯を置く（型を使わないスライドにも付く）
- `<!-- key -->` … 資料の結論を支える大事な 1 枚。**番号の丸（`@u,v`）はこの印のある枚だけに出す**。
  印のない枚の `@u,v` は無視し、読み取りは丸なしの文で並べる。
  グラフ（chart）や anchors のある図では `@点の名前` でもよい（`@v50_200`＝グラフの値、`@pt`＝強調の点の id）。丸は描くたびにその点へ置き直す（pin）印は内容の枚の 2 割まで（少なくとも 1 枚）、続けて置かない
- `<!-- core -->` … 核の図（資料の全体像）の枚。どの資料にも 1 枚、表紙の次に置く（rich-defaults.md §0）
- `<!-- style: 書き方 -->` … 図の型（scene・evidence・case）の読み取りの書き方を手で決める（ふだんは書かない。下の自動に任せる）
- 項目は `- 欄 | 欄 | …`。図（image・fig・embed）は md2deck が作ったものを置き直す

図の型（scene・evidence・case）の読み取りは、帯に並べず、中身で 8 つの書き方を自動で使い分ける（slide-patterns 決まり 3）
  A tags     名札を絵の上に   scene で `- 名札 | @u,v`（20 字まで）。名札は絵の左右の余白に置き、引き出し線で点を指す
  B caption  図だけ＋1 行     項目が 1 つ（@ なし）。図を大きく、下に読み方を 1 行
  C callout  図に直接の注記   `- 注記 | @u,v` が 1〜3 つ（key でない枚）。注記は図の上に並べ、引き出し線で点を指す
  D bignum   大きな数字＋図   数値の項目が 1 つ：`- 数値 | 単位 | 何の値か | 条件`
  E contrast 2 つの対比       数値の項目が 2 つ（同じ書き方）。図の下に 2 つを並べる
  F side     横に一言         項目が 2 つ（@ なし）：`- 一言` `- 小さな注`。図を左に大きく
  G kpis     数字の列＋図     数値の項目が 3 つ。図の上に横並び
  H numbered 番号つき         `<!-- key -->` の枚だけ。番号の丸と読み取りの列（いままでの形）
  同じ書き方は 2 枚まで続ける。3 枚目は自動で代わりに替える（A→B、B→F、C→B、D→F、E→D、F→B、G→D）

型と項目の欄
- evidence  図＋読み取り：上の 8 つの書き方の項目（u,v は図の中の位置 0〜1。key の枚だけ番号の丸）
- figures   数値と条件＋図：`- 数値 | 単位 | 何の値か | 条件`
- flow      段と条件：`- 段の名前 | 見るもの | 弱いところ | *`（* は要の段）
- matrix    比べる表：1 行目が見出し `- 項目 | 観点 | 観点 …`、2 行目から中身。行末の欄が `*` なら推す行
- summary   要約：`- 結論 | 根拠の数値 | 参照（p.4 など）`
- limits    分かっていること／確かめていないこと：`- 済 | 文` または `- 未 | 文`
- pair      同じ目盛りの 2 つの図：`<!-- image#a: 図.png -->` と `<!-- image#b: 図.png -->`、
            項目は `- 図の名前 | 読み取り | @u,v` を図の数だけ（上から a・b の順）
- zoom      図の一部の拡大：`<!-- zoom: x,y,w,h -->`（図の中の割合 0〜1）、項目は `- 読み取り | @u,v`（u,v は拡大した図の中）
- table     条件と n の結果表：Markdown の表（1 行目が見出し）。最後の列が `*` の行を推す行にする。数値の欄は右に揃える
- scene     入口の図（対象の人・物・場所の絵）＋名札：`- 名札 | @u,v`（書き方 A。key の枚は H で、見出しは「見どころ」）。
            データではないので出典の n は問わない（帯には絵の出どころ：anatomy-bio・scene3d・bio-micro の出典の文を書く）
- case      個別の例（良い例・中央・悪い例など）の図＋読み取り：evidence と同じ書き方。出典の帯に**選び方**
            （パーセンタイル・順位・中央値・無作為など）と n を書く。kit/dataplots の fig_cases・pick_cases で作った図を載せる

型を当てたスライドのレイアウト名は `p-型`（figs_patterns.js が編集画面のレイアウトの一覧に足す）
"""
import base64, io, json, re, sys, uuid, pathlib
FIGTYPES = ('image', 'fig', 'embed', 'chart')   # 型が図として扱う要素（chart は編集できるグラフ）

W, H, M = 1280, 720, 64
BODY_Y, BODY_B = 164, 612          # 本文の上端と下端（その下は出典の帯）
def uid(): return 'p' + uuid.uuid4().hex[:7]
def box(x, y, w, h, text='', size='body', color='fg', bold=False, align='left', valign='top', lst=False):
    return dict(id=uid(), type='box', x=x, y=y, w=w, h=h, text=text, size=size, color=color, bold=bold, align=align, valign=valign,
                fill='none', shape='none', stroke='none', sw=2, list=lst, radius=0)
def rect(x, y, w, h, fill, stroke='none', radius=0):
    if h < 24:  # 細い帯・罫は線で描く（空の箱は余白の分だけ「入りきらない」と数えられるため）
        eh = max(12, h); return dict(id=uid(), type='line', x=x, y=y - (eh - h) / 2, w=w, h=eh, stroke=fill, sw=h, arrow='none', dash=False)
    return dict(id=uid(), type='box', x=x, y=y, w=w, h=h, text='', size='note', color='fg', bold=False, align='left', valign='top',
                fill=fill, shape='round' if radius else 'rect', stroke=stroke, sw=1.5, list=False, radius=radius)
def rule(x, y, w, color='line', sw=1.5): return dict(id=uid(), type='line', x=x, y=y - 6, w=w, h=12, stroke=color, sw=sw, arrow='none', dash=False)
def arrow(x, y, w, color='mute'): return dict(id=uid(), type='line', x=x, y=y - 12, w=w, h=24, stroke=color, sw=2.5, arrow='end', dash=False)
def mark(cx, cy, n, r=15, color='acc'): return dict(id=uid(), type='fig', name='mark', params=dict(text=str(n), color=color), x=cx - r, y=cy - r, w=2 * r, h=2 * r)
def num(x, y, w, h, text, unit='', color='fg'): return dict(id=uid(), type='fig', name='num', params=dict(text=text, unit=unit, color=color, align='left'), x=x, y=y, w=w, h=h)
def g(it, i, dv=''): return it[i] if len(it) > i else dv
def fitbox(fig):  # 縦横比を保って枠に収めたときの、図の実際の位置
    x, y, w, h, ar = fig['x'], fig['y'], fig['w'], fig['h'], fig.get('ar')
    if not ar: return x, y, w, h
    if w / h > ar: nw = h * ar; return x + (w - nw) / 2, y, nw, h
    nh = w / ar; return x, y + (h - nh) / 2, w, nh

def parse(chunk):
    d = dict(pattern=None, source='', zoom='', style='', items=[])
    for ln in chunk.split('\n'):
        if ln.startswith('Note:'): break
        m = re.match(r'^\s*<!--\s*(pattern|source|zoom|style)\s*:\s*(.*?)\s*-->', ln)
        if m: d[m.group(1)] = m.group(2); continue
        if re.match(r'^\s*<!--\s*key\s*-->', ln): d['key'] = True; continue
        if re.match(r'^\s*<!--\s*core\s*-->', ln): d['core'] = True; continue
        mb = re.match(r'^\s*[-*]\s+(.*)$', ln)
        if mb: d['items'].append([q.strip() for q in mb.group(1).split('|')])
    return d

# 番号の丸の位置：`@u,v`（図の中の割合 0〜1）か、`@点の名前`（グラフの値 v50_200・強調の点の id・図や画像の anchors）。
# 点の名前は描くたびに置き直す（pin）ので、図の大きさや軸が変わってもずれない
ANC = re.compile(r'@\s*(?:([\d.]+)\s*,\s*([\d.]+)|([A-Za-z][\w.\-]*))')
def anc(t):
    m = ANC.match(t or '')
    if not m: return None
    return ('uv', float(m.group(1)), float(m.group(2))) if m.group(1) else ('ref', m.group(3))
def evidence(d, fig, els):
    e = []; its = d['items']; wide = bool(fig and (fig.get('ar') or 0) > 2.2)
    nomark = not d.get('key') or not any(g(it, 1).startswith('@') for it in its); head = d.get('head') or '読み取り'  # 丸は key の枚だけ
    if fig:
        if wide: fh = min(300, (W - 2 * M) / fig['ar']); fig.update(x=M, y=BODY_Y, w=W - 2 * M, h=fh)
        else: fig.update(x=M, y=BODY_Y, w=760, h=BODY_B - BODY_Y)
        e.append(fig); bx, by, bw, bh = fitbox(fig)
    for i, it in enumerate(its):
        mm = anc(g(it, 1))
        if fig and mm and not nomark:
            if mm[0] == 'uv': e.append(mark(bx + mm[1] * bw, by + mm[2] * bh, i + 1))
            else: mk = mark(bx + bw / 2, by + bh / 2, i + 1); mk['pin'] = f"{fig.get('id')}.{mm[1]}"; e.append(mk)
    if wide:  # 横に長い図：読み取りは図の下に横並び
        y0 = fig['y'] + fig['h'] + 24; n = max(1, len(its)); cw = (W - 2 * M - 32 * (n - 1)) / n
        e += [box(M, y0, 300, 30, head, size='small', color='mute', bold=True), rule(M, y0 + 36, W - 2 * M, 'fg', 2)]
        for i, it in enumerate(its):
            x = M + i * (cw + 32); dx = 0 if nomark else 42
            if not nomark: e.append(mark(x + 15, y0 + 66, i + 1))
            e.append(box(x + dx, y0 + 50, cw - dx, BODY_B - y0 - 50, g(it, 0), size='small'))
        return e
    x0 = 864; w0 = W - M - x0; e.append(box(x0, BODY_Y, w0, 30, head, size='small', color='mute', bold=True)); e.append(rule(x0, BODY_Y + 36, w0, 'fg', 2))
    step = min(130 if not nomark else 200, (BODY_B - BODY_Y - 52) / max(1, len(its)))
    for i, it in enumerate(its):
        y = BODY_Y + 52 + i * step; dx = 0 if nomark else 42
        if not nomark: e.append(mark(x0 + 15, y + 17, i + 1))
        e.append(box(x0 + dx, y, w0 - dx, step - 14, g(it, 0), size='small'))
        if i < len(its) - 1: e.append(rule(x0, y + step - 7, w0))
    return e
def scene(d, fig, els): d['head'] = '見どころ'; return evidence(d, fig, els)
def case(d, fig, els): return evidence(d, fig, els)

# ── 読み取りの書き方（A〜H）。図の型（scene・evidence・case）はここを通る ──
STYLES = dict(A='tags', B='caption', C='callout', D='bignum', E='contrast', F='side', G='kpis', H='numbered')
LETTER = {v: k for k, v in STYLES.items()}
ALT = dict(tags='caption', caption='side', callout='caption', bignum='side', contrast='bignum', side='caption', kpis='bignum', numbered='side')
NUMV = re.compile(r'^(約\s*)?[−\-+±]?[\d][\d.,]*$')
def txt(it): return next((q for q in it if q and not q.startswith('@')), '')
def at(it):
    m = next((re.match(r'@\s*([\d.]+)\s*,\s*([\d.]+)', q) for q in it if q.startswith('@')), None)
    return (float(m.group(1)), float(m.group(2))) if m else None
def auto_style(d):
    st = d.get('style', '').strip()
    if st: return STYLES.get(st.upper(), st)
    its = d['items']
    if d.get('key'): return 'numbered'
    if its and all(NUMV.match(g(it, 0)) for it in its): return {1: 'bignum', 2: 'contrast'}.get(len(its), 'kpis')
    if any(at(it) for it in its): return 'tags' if d['pattern'] == 'scene' else 'callout'
    return 'caption' if len(its) <= 1 else 'side'
def convert(d, fig, st):
    """同じ書き方が 3 枚続くとき、代わりの書き方に項目を直す"""
    alt = ALT[st]; its = d['items']
    if alt == 'caption':
        t = (fig or {}).get('alt', '') if st == 'tags' else txt(its[0]) if its else ''
        d['items'] = [[t]] if t else []
    elif alt == 'side':
        if st in ('bignum', 'contrast', 'kpis'): it = its[0]; d['items'] = [[f'{g(it, 2)} {g(it, 0)} {g(it, 1)}'.strip()]] + ([[g(it, 3)]] if g(it, 3) else [])
        else: d['items'] = [[txt(it)] for it in its[:2]]
    elif alt == 'bignum': d['items'] = its[:1]
    return alt
def leader(px, py, lx, ly, color='fg'):
    x0, y0 = min(px, lx) - 8, min(py, ly) - 8; w, h = abs(px - lx) + 16, abs(py - ly) + 16
    return dict(id=uid(), type='fig', name='leader', params=dict(x1=round(px - x0, 1), y1=round(py - y0, 1), x2=round(lx - x0, 1), y2=round(ly - y0, 1), w=round(w, 1), h=round(h, 1), color=color), x=x0, y=y0, w=w, h=h)
def lines_h(t, w, px=20): return max(1, -(-int(emw(t) * px) // max(1, int(w)))) * px * 1.55 + 4  # 行数 × 行の高さ
def st_tags(d, fig):
    e = []; its = d['items']; mg = 250
    if not fig: return st_caption(d, fig)
    fig.update(x=M + mg, y=BODY_Y, w=W - 2 * M - 2 * mg, h=BODY_B - BODY_Y); e.append(fig); bx, by, bw, bh = fitbox(fig)
    for side in ('l', 'r'):
        pts = sorted([(at(it)[1], at(it)[0], txt(it)) for it in its if at(it) and ((at(it)[0] < .5) == (side == 'l'))])
        last = BODY_Y - 99
        for v, u, t in pts:
            px, py = bx + u * bw, by + v * bh
            lw = (bx - 28 - M) if side == 'l' else (W - M - (bx + bw + 28)); lw = max(140, min(260, lw))
            lh = lines_h(t, lw); ly = max(py - lh / 2, last + 16, BODY_Y); ly = min(ly, BODY_B - lh); last = ly + lh
            lx = bx - 28 - lw if side == 'l' else bx + bw + 28
            e.append(box(lx, ly, lw, lh, t, size='small', bold=True, align='right' if side == 'l' else 'left', valign='middle'))
            e.append(leader(px, py, lx + lw + 6 if side == 'l' else lx - 6, ly + lh / 2))
    return e
def st_caption(d, fig):
    e = []; t = txt(d['items'][0]) if d['items'] else ''
    if fig:
        fig.update(x=M, y=BODY_Y, w=W - 2 * M, h=BODY_B - BODY_Y - (52 if t else 0)); e.append(fig); bx, by, bw, bh = fitbox(fig)
        fig.update(y=by, h=bh)
        if t: e.append(box(M, by + bh + 12, W - 2 * M, 36, t, size='small', align='center', valign='middle'))
    elif t: e.append(box(M, BODY_Y, W - 2 * M, 60, t, size='body'))
    return e
def st_callout(d, fig):
    e = []; its = [it for it in d['items'] if at(it)] or d['items']; n = max(1, len(its))
    cw = min(420, (W - 2 * M - 24 * (n - 1)) / n); lh = max(lines_h(txt(it), cw) for it in its) if its else 40
    if not fig: return st_caption(d, fig)
    top = BODY_Y + lh + 28; fig.update(x=M, y=top, w=W - 2 * M, h=BODY_B - top); bx, by, bw, bh = fitbox(fig); fig.update(y=top, h=bh); by = top
    e.append(fig); pts = sorted([(bx + at(it)[0] * bw, by + at(it)[1] * bh, txt(it)) for it in its if at(it)])
    xs = []; nx = M
    for px, py, t in pts: x = max(nx, min(px - cw / 2, W - M - cw)); xs.append(x); nx = x + cw + 24
    for k in range(len(xs) - 1, -1, -1):  # 右にはみ出した分を左へ戻す
        lim = W - M - cw if k == len(xs) - 1 else xs[k + 1] - 24 - cw; xs[k] = min(xs[k], lim)
    for (px, py, t), x in zip(pts, xs):
        e.append(box(x, BODY_Y, cw, lh, t, size='small', bold=True, valign='bottom'))
        e.append(leader(px, py, max(x + 8, min(px, x + cw - 8)), BODY_Y + lh + 6))
    return e
def bigblock(it, x, y, w, nh=96, color='acc'):
    t2, t3 = g(it, 2), g(it, 3); h2 = lines_h(t2, w); e = [num(x, y, w, nh, g(it, 0), g(it, 1), color), box(x, y + nh + 12, w, h2, t2, size='small', bold=True)]
    if t3: e.append(box(x, y + nh + 16 + h2, w, lines_h(t3, w), t3, size='small', color='mute'))
    return e
def st_bignum(d, fig):
    e = []; lw = 330; it = d['items'][0]
    e += bigblock(it, M, BODY_Y + 40, lw)
    if fig: fig.update(x=M + lw + 48, y=BODY_Y, w=W - 2 * M - lw - 48, h=BODY_B - BODY_Y); e.append(fig)
    return e
def st_contrast(d, fig):
    e = []; its = d['items'][:2]; bh = 120
    if fig:
        fig.update(x=M, y=BODY_Y, w=W - 2 * M, h=BODY_B - BODY_Y - bh); e.append(fig); fx, fy, fw, fh = fitbox(fig); fig.update(y=fy, h=fh)
        y0 = fy + fh + 20
    else: y0 = BODY_Y
    cw = (W - 2 * M - 48) / 2; e.append(rule(M, y0 - 6, W - 2 * M))
    for k, it in enumerate(its):
        x = M + k * (cw + 48)
        e += [box(x, y0 + 6, 250, 34, g(it, 2), size='small', bold=True, valign='middle'), box(x, y0 + 42, 250, 34, g(it, 3), size='small', color='mute', valign='middle'),
              num(x + 266, y0 + 8, cw - 266, 64, g(it, 0), g(it, 1), 'acc')]
    return e
def st_side(d, fig):
    e = []; its = d['items']; x0 = M + 840; w0 = W - M - x0
    if fig: fig.update(x=M, y=BODY_Y, w=800, h=BODY_B - BODY_Y); e.append(fig)
    t1 = txt(its[0]) if its else ''; h1 = lines_h(t1, w0, 30)
    e.append(box(x0, BODY_Y + 24, w0, h1, t1, size='lead', bold=True))
    if len(its) > 1: e += [rule(x0, BODY_Y + 24 + h1 + 18, 56, 'acc', 4), box(x0, BODY_Y + 24 + h1 + 36, w0, BODY_B - (BODY_Y + 60 + h1), txt(its[1]), size='small', color='mute')]
    return e
def st_kpis(d, fig):
    e = []; its = d['items'][:3]; n = len(its); cw = (W - 2 * M - 40 * (n - 1)) / n
    lh = max(lines_h(g(it, 2), cw) for it in its)
    for k, it in enumerate(its):
        x = M + k * (cw + 40); e += [num(x, BODY_Y, cw, 64, g(it, 0), g(it, 1), 'acc' if k == 0 else 'fg'), box(x, BODY_Y + 72, cw, lh, g(it, 2), size='small')]
    y = BODY_Y + 72 + lh + 14; e.append(rule(M, y, W - 2 * M))
    if fig: fig.update(x=M, y=y + 16, w=W - 2 * M, h=BODY_B - y - 16); e.append(fig)
    return e
SFN = dict(tags=st_tags, caption=st_caption, callout=st_callout, bignum=st_bignum, contrast=st_contrast, side=st_side, kpis=st_kpis)
def annotated(d, fig, els):
    st = d['_style']
    if st == 'numbered':
        if d['pattern'] == 'scene': d['head'] = '見どころ'
        return evidence(d, fig, els)
    if st not in SFN: print(f'注意: 知らない書き方 {st}（A〜H か tags・caption・callout・bignum・contrast・side・kpis・numbered）'); st = 'caption'
    return SFN[st](d, fig)
def figures(d, fig, els):
    e = []; its = d['items']; lw = 470 if fig else W - 2 * M
    e.append(rule(M, BODY_Y, lw, 'fg', 2)); step = (BODY_B - BODY_Y) / max(1, len(its))
    for i, it in enumerate(its):
        y = BODY_Y + i * step
        e += [num(M, y + 18, 190, step - 40, g(it, 0), g(it, 1), 'acc' if i == 0 else 'fg'),
              box(M + 214, y + 16, lw - 214, 34, g(it, 2), size='small', bold=True), box(M + 214, y + 52, lw - 214, step - 62, g(it, 3), size='note', color='mute'),
              rule(M, y + step, lw)]
    if fig: fig.update(x=M + lw + 40, y=BODY_Y, w=W - 2 * M - lw - 40, h=BODY_B - BODY_Y); e.append(fig)
    return e
def flow(d, fig, els):
    e = []; its = d['items']; n = len(its); gap = 34; lab = 118
    cw = (W - 2 * M - lab - gap * (n - 1)) / n; x0 = M + lab
    for name, y in [('見るもの', 256), ('弱いところ', 400)]: e.append(box(M, y, lab - 12, 40, name, size='small', color='mute', bold=True))
    e += [rule(M, 240, W - 2 * M), rule(M, 384, W - 2 * M), rule(M, 528, W - 2 * M)]
    for i, it in enumerate(its):
        x = x0 + i * (cw + gap); hot = '*' in g(it, 3)
        e += [rect(x, BODY_Y, cw, 64, 'acc-weak' if hot else 'surface', 'acc' if hot else 'none', 6),
              box(x + 6, BODY_Y + 4, cw - 12, 56, g(it, 0), size='small', bold=True, align='center', valign='middle', color='acc' if hot else 'fg'),
              box(x + 4, 256, cw - 8, 120, g(it, 1), size='small'), box(x + 4, 400, cw - 8, 120, g(it, 2) or '—', size='small', color='warn' if g(it, 2) else 'mute')]
        if i < n - 1: e.append(arrow(x + cw + 4, BODY_Y + 32, gap - 8))
    return e
def matrix(d, fig, els):
    e = []; its = d['items']
    if not its: return e
    head, rows = its[0], its[1:]; nc = len(head); first = 300; cw = (W - 2 * M - first) / max(1, nc - 1)
    xs = [M] + [M + first + k * cw for k in range(nc - 1)]; ws = [first] + [cw] * (nc - 1)
    e += [box(xs[k] + 8, BODY_Y, ws[k] - 16, 36, head[k], size='small', color='mute', bold=True, align='left' if k == 0 else 'center') for k in range(nc)]
    e.append(rule(M, BODY_Y + 42, W - 2 * M, 'fg', 2)); rh = min(110, (BODY_B - BODY_Y - 48) / max(1, len(rows)))
    for r, it in enumerate(rows):
        y = BODY_Y + 48 + r * rh; hot = it[-1] == '*'; cells = it[:-1] if hot else it
        if hot: e.append(rect(M, y + 2, W - 2 * M, rh - 4, 'acc-weak'))
        for k in range(nc):
            t = g(cells, k); sym = len(t) <= 2
            e.append(box(xs[k] + 8, y + 8, ws[k] - 16, rh - 16, t, size='lead' if (sym and k) else (('body' if emw(t) <= 11 else 'small') if k == 0 else 'small'),
                         bold=(k == 0), align='left' if k == 0 else 'center', valign='middle', color='acc' if (hot and k == 0) else 'fg'))
        e.append(rule(M, y + rh, W - 2 * M))
    return e
def summary(d, fig, els):
    e = []; its = d['items']; cols = [(M + 48, 560, '結論'), (M + 640, 420, '根拠'), (M + 1072, 80, '参照')]
    e += [box(x, BODY_Y, w, 32, t, size='small', color='mute', bold=True) for x, w, t in cols] + [rule(M, BODY_Y + 38, W - 2 * M, 'fg', 2)]
    rh = min(112, (BODY_B - BODY_Y - 44) / max(1, len(its)))
    for i, it in enumerate(its):
        y = BODY_Y + 44 + i * rh
        e += [mark(M + 16, y + rh / 2, i + 1), box(cols[0][0], y + 6, cols[0][1], rh - 12, g(it, 0), size='body', bold=True, valign='middle'),
              box(cols[1][0], y + 6, cols[1][1], rh - 12, g(it, 1), size='small', valign='middle'),
              box(cols[2][0], y + 6, cols[2][1], rh - 12, g(it, 2), size='small', color='mute', valign='middle'), rule(M, y + rh, W - 2 * M)]
    return e
def limits(d, fig, els):
    e = []; cw = (W - 2 * M - 48) / 2
    for k, (key, head, c) in enumerate([('済', '分かっていること', 'ok'), ('未', 'まだ確かめていないこと', 'warn')]):
        x = M + k * (cw + 48); its = [g(it, 1) for it in d['items'] if g(it, 0) == key]
        e += [box(x, BODY_Y, cw, 40, head, size='body', bold=True, color=c, valign='middle'),
              rule(x, BODY_Y + 50, cw, c, 3), box(x, BODY_Y + 66, cw, BODY_B - BODY_Y - 66, '\n'.join(its), size='body', lst=True)]
    return e

def readings(e, its, x0, y0, w0, h0, marks_on=None, n0=1, key=False, pin_to=None):
    """読み取りの行。key の枚だけ番号の丸＋文にし、marks_on=(図の実際の位置) なら @u,v の丸も図に置く"""
    step = min(112, h0 / max(1, len(its)))
    if step < 40: print('注意: 読み取りの行が狭すぎます。数を減らしてください')
    for i, it in enumerate(its):
        txt = next((q for q in it if q and not q.startswith('@')), '')
        y = y0 + i * step
        if not key: e.append(box(x0, y, w0, step - 8, txt, size='small')); continue
        e += [mark(x0 + 15, y + 17, i + n0), box(x0 + 42, y, w0 - 42, step - 8, txt, size='small')]
        mm = next((anc(q) for q in it if q.startswith('@')), None)
        if marks_on and mm:
            bx, by, bw, bh = marks_on
            if mm[0] == 'uv': e.append(mark(bx + mm[1] * bw, by + mm[2] * bh, i + n0))
            elif pin_to: mk = mark(bx + bw / 2, by + bh / 2, i + n0); mk['pin'] = f"{pin_to}.{mm[1]}"; e.append(mk)
def pair(d, fig, els):
    e = []; figs = [x for x in els if x.get('type') in FIGTYPES][:2]; its = d['items']
    gap = 40; cw = (W - 2 * M - gap) / 2
    ars = [f.get('ar') or 1.6 for f in figs]; fh = min(330, min(cw / a for a in ars))
    for k, f in enumerate(figs):
        x = M + k * (cw + gap); it = its[k] if k < len(its) else []
        e += [box(x, BODY_Y, cw, 34, g(it, 0) or f.get('alt', ''), size='small', bold=True, valign='middle'), rule(x, BODY_Y + 40, cw, 'fg', 2)]
        f.update(x=x, y=BODY_Y + 52, w=cw, h=fh, ph='figure' if k == 0 else 'figure2'); e.append(f)
        readings(e, [[g(it, 1)] + [q for q in it[2:] if q.startswith('@')]] if g(it, 1) else [], x, BODY_Y + 52 + fh + 16, cw, BODY_B - (BODY_Y + 52 + fh + 16), fitbox(f), n0=k + 1, key=d.get('key', False), pin_to=f.get('id'))
    return e
def crop_asset(deck, aid, u, v, w, h):
    from PIL import Image
    hd, b = deck['assets'][aid].split(',', 1); im = Image.open(io.BytesIO(base64.b64decode(b)))
    box_ = (int(u * im.width), int(v * im.height), int((u + w) * im.width), int((v + h) * im.height)); c = im.crop(box_).convert('RGB')
    buf = io.BytesIO(); c.save(buf, 'PNG'); nid = 'a' + uuid.uuid4().hex[:8]
    deck['assets'][nid] = 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode(); return nid, c.width / c.height
def zoom(d, fig, els):
    e = []; its = d['items']
    if not (fig and fig.get('type') == 'image' and d['zoom']): print('注意: zoom には画像と <!-- zoom: x,y,w,h --> が要ります'); return [fig] if fig else []
    u, v, zw, zh = [float(q) for q in d['zoom'].split(',')]
    nid, zar = crop_asset(DECK, fig['asset'], u, v, zw, zh)
    lw = 560; e += [box(M, BODY_Y, lw, 30, '全体', size='small', color='mute', bold=True)]
    fig.update(x=M, y=BODY_Y + 40, w=lw, h=BODY_B - BODY_Y - 40, ph='figure'); fx, fy, fw, fh = fitbox(fig)
    fy = BODY_Y + 40; fig.update(y=fy, h=fh)  # 図の上に寄せる
    e += [fig, dict(id=uid(), type='fig', name='frame', params=dict(color='acc'), x=fx + u * fw - 3, y=fy + v * fh - 3, w=zw * fw + 6, h=zh * fh + 6)]
    x0 = M + lw + 48; w0 = W - M - x0; e.append(box(x0, BODY_Y, w0, 30, '拡大（左の枠の部分）', size='small', color='acc', bold=True))
    zhh = min(300 if zar >= 1 else 10 ** 4, w0 / zar, BODY_B - BODY_Y - 64 - 46 * max(1, len(its))); zww = zhh * zar
    z = dict(id=uid(), type='image', ph='zoom', asset=nid, ar=round(zar, 4), alt=(fig.get('alt', '') + ' の拡大'), fit='contain', credit=fig.get('credit', ''), x=x0, y=BODY_Y + 40, w=zww, h=zhh)
    if fig.get('kind'): z['kind'] = fig['kind']
    e += [z, dict(id=uid(), type='fig', name='frame', params=dict(color='acc'), x=x0 - 3, y=BODY_Y + 37, w=zww + 6, h=zhh + 6)]
    readings(e, its, x0, BODY_Y + 40 + zhh + 24, w0, BODY_B - (BODY_Y + 40 + zhh + 24), (x0, BODY_Y + 40, zww, zhh), key=d.get('key', False))
    return e
NUM = re.compile(r'^(約\s*)?[−\-+±]?[\d.,]+\s*(%|％|倍|×|本|人|件|回)?(\s*[/／]\s*[−\-+]?[\d.,]+)*$')
def emw(t): return sum(1 if ord(c) > 0x2e80 else .55 for c in str(t))
def table(d, fig, els):
    e = []; tb = next((x for x in els if x.get('type') == 'table'), None)
    rows = [list(r) for r in tb['rows']] if tb else [list(it) for it in d['items']]
    if not rows: return e
    head, body = rows[0], rows[1:]
    if head and head[-1].strip() in ('', '*'): head = head[:-1]
    nc = len(head); hot = []; cells = []
    for r in body:
        r = (r + [''] * nc)[:nc + 1]; hot.append(r[nc].strip() == '*' if len(r) > nc else False); cells.append(r[:nc])
    wt = [max([emw(head[k]) * .55] + [emw(r[k]) for r in cells]) + 1.2 for k in range(nc)]
    tot = W - 2 * M; ws = [max(120 if k else 90, tot * w / sum(wt)) for k, w in enumerate(wt)]; ws = [w * tot / sum(ws) for w in ws]
    xs = [M + sum(ws[:k]) for k in range(nc)]
    isnum = [k > 0 and sum(bool(NUM.match(r[k].strip())) for r in cells) >= max(1, len(cells) / 2) for k in range(nc)]
    sz = 'small' if len(cells) <= 8 else 'note'
    # 罫は横の 3 本だけ（最上段 太・見出しの下 細・最下段 太、縦の罫なし）。列の見出しは中央（FIGURE_RULES H1・H2）
    e.append(rule(M, BODY_Y - 4, tot, 'fg', 3))
    e += [box(xs[k] + 8, BODY_Y, ws[k] - 16, 56, head[k], size='note' if sz == 'note' else 'small', color='mute', bold=True,
              align='center', valign='bottom') for k in range(nc)]
    e.append(rule(M, BODY_Y + 62, tot, 'fg', 1.2)); rh = min(60, (BODY_B - BODY_Y - 68) / max(1, len(cells)))
    for r, row in enumerate(cells):
        y = BODY_Y + 68 + r * rh
        if hot[r]: e.append(rect(M, y + 2, tot, rh - 4, 'acc-weak'))
        for k in range(nc):
            e.append(box(xs[k] + 8, y + 2, ws[k] - 16, rh - 4, row[k], size=sz, bold=(k == 0), valign='middle',
                         align='right' if isnum[k] else 'left', color='acc' if (hot[r] and k == 0) else 'fg'))
    e.append(rule(M, BODY_Y + 68 + len(cells) * rh + 4, tot, 'fg', 3))
    return e


# 原稿の検査（見つけても組み立ては止めない。「注意」を 0 にしてから仕上げる）
INFORMAL = json.loads((pathlib.Path(__file__).resolve().parent.parent / 'terms.json').read_text(encoding='utf-8'))['terms']  # kit/terms.json
N_RE = re.compile(r'(n\s*[=＝]\s*\d|\d[\d,]*\s*(人|件|本|枚|回|例|名|台|試行|拍|区間|日)|シミュレーション)')
SEL_RE = re.compile(r'(パーセンタイル|順位|中央値|無作為|ランダム|最も近い|上位|下位|全員|全例)')
ERRBAR_RE = re.compile(r'(±|エラーバー|誤差の棒|誤差の帯|信頼の帯|ひげ)')   # 誤差の棒・帯を示す枚（FIGURE_RULES §9）
ERRKIND_RE = re.compile(r'(SD|SEM|標準偏差|標準誤差|CI|信頼区間|四分位|IQR|範囲|最小.*最大)')
_T = json.loads((pathlib.Path(__file__).resolve().parent.parent / 'terms.json').read_text(encoding='utf-8'))
def _has(words, t): return any(re.search(rf'(?<![A-Za-z]){re.escape(x)}(?![A-Za-z])' if x[0].isascii() else re.escape(x), t) for x in words)
UNITLESS_RE = re.compile(r'相関|(?<![A-Za-z])(r|R²|AUC|ICC|F1|κ|p)(?![A-Za-z])|番号|順位')
def table_rows(chunk):  # Markdown の表の行（区切りの行は除く。推す行の印の列は落とす）
    rows = [[c.strip() for c in r.strip().strip('|').split('|')] for r in chunk.split('\n') if r.strip().startswith('|') and not re.match(r'^\s*\|[\s|:-]+\|\s*$', r)]
    if rows and rows[0] and rows[0][-1] == '': rows = [r[:len(rows[0]) - 1] for r in rows]
    return rows
def lint_bignum(d):  # 大きな数字は、値・単位・指標の名前をそろえる（writing.md §1b）。項目は `数値 | 単位 | 何の値か | 条件`
    w = []
    for it in d['items']:
        if not NUMV.match(g(it, 0)): continue
        unit, what = g(it, 1), f'{g(it, 2)} {g(it, 3)}'
        if not unit and not UNITLESS_RE.search(what): w.append(f'大きな数字「{g(it, 0)}」に単位がありません')
        if _has(_T['quantities'], what) and not _has(_T['eval_metrics'] + _T['other_metrics'], what): w.append(f'大きな数字「{g(it, 0)}」の「何の値か」に指標の名前（MAE・ME・測定値など）がありません')
    return w
def lint(no, d, chunk):
    w = []
    if d['pattern'] == 'figures' or d.get('_style') in ('bignum', 'contrast', 'kpis'): w += lint_bignum(d)
    if d['pattern'] in ('evidence', 'zoom', 'pair', 'scene', 'case'):
        k = 1 if d['pattern'] == 'pair' else 0          # 読み取りの欄
        its = d['items']
        if len(its) > 3: w.append(f'読み取りが {len(its)} 個あります（3 つまで）')
        st = d.get('_style'); lim = 20 if st == 'tags' else 40
        for it in its:
            t = g(it, 2) if st in ('bignum', 'contrast', 'kpis') else txt(it) if st else g(it, k)
            if len(t) > lim: w.append(f'{"名札" if st == "tags" else "読み取り"}が {len(t)} 字です（{lim} 字まで）：{t[:20]}…')
            if d.get('key') and not any(c.startswith('@') for c in it): w.append(f'key の枚の読み取りに @u,v がありません（番号の丸が出ません）：{t[:20]}')
    if d['pattern'] == 'table':
        rows = [[c.strip() for c in r.strip().strip('|').split('|')] for r in chunk.split('\n') if r.strip().startswith('|') and not re.match(r'^\s*\|[\s|:-]+\|\s*$', r)]
        for r in rows[1:]:
            cells = r[:-1] if r and r[-1] in ('', '*') else r
            if any(c == '' for c in cells): w.append('表に空欄があります（「該当せず」「未定」と書く。FIGURE_RULES H4）'); break
        if any(re.search(r'(?<![\d,.])\d{5,}(?![\d])', c) and not re.match(r'^(19|20)\d\d', c) for r in rows[1:] for c in r):
            w.append('5 桁以上の数にカンマがありません（3 桁ごとに。FIGURE_RULES H3）')
        for k in range(1, max((len(r) for r in rows), default=0)):
            dec = {len(m.group(1)) for r in rows[1:] if len(r) > k for m in [re.match(r'^[−\-+]?[\d,]+\.(\d+)$', r[k])] if m}
            ints = [r[k] for r in rows[1:] if len(r) > k and re.match(r'^[−\-+]?[\d,]+$', r[k])]
            if len(dec) > 1 or (dec and ints): w.append(f'表の {k + 1} 列目の小数の桁がそろっていません（FIGURE_RULES H2・R5）'); break
    if d['pattern'] == 'case' and not SEL_RE.search(d['source']): w.append('case の出典の帯に例の選び方（パーセンタイル・順位・中央値など）がありません')
    if d['source'] and d['pattern'] != 'scene' and d['pattern'] not in diagrams.DIAGRAMS and not N_RE.search(d['source']): w.append('出典の帯に n（人数・件数など）がありません。シミュレーションならそう書く')
    text = re.sub(r'<!--.*?-->', '', chunk.split('Note:')[0], flags=re.S)
    if d['pattern'] in ('evidence', 'pair', 'zoom', 'case', 'table') and d['source'] and (ERRBAR_RE.search(text) or ERRBAR_RE.search(d['source'])) and not ERRKIND_RE.search(d['source']):
        w.append('誤差の棒・帯（±）がありますが、出典の帯に誤差の種類（SD・SEM・95% CI など）がありません（FIGURE_RULES E1）')
    for word, alt in INFORMAL.items():
        if word in text and not any(l != word and word in l and l in text for l in INFORMAL): w.append(f'「{word}」は指標の正式な名前で書く（{alt}）。独自の指標なら数式で定義するスライドを入れる')
    for x in w: print(f'注意: {no} 枚目：{x}')
    return len(w)

import diagrams
P = dict(**diagrams.PATTERNS, scene=annotated, case=annotated, evidence=annotated, figures=figures, flow=flow, matrix=matrix, summary=summary, limits=limits, pair=pair, zoom=zoom, table=table)
DECK = None
RULED = {'p-scene', 'p-scene-wide', 'p-case', 'p-case-wide', 'p-evidence', 'p-evidence-wide', 'p-figures', 'p-pair', 'p-zoom', 'p-matrix', 'p-table'}

def main():
    md, dj = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    src = md.read_text(encoding='utf-8'); deck = json.loads(dj.read_text(encoding='utf-8'))
    global DECK; DECK = deck
    body = re.sub(r'^---\n.*?\n---\n', '', src, count=1, flags=re.S)
    chunks = [c for c in re.split(r'\n-{3,}\s*\n', '\n' + body) if c.strip()]
    if len(chunks) != len(deck['slides']): sys.exit(f'スライドの数が合いません：原稿 {len(chunks)}・deck {len(deck["slides"])}')
    for s in deck['slides']:  # md2deck は PNG・SVG 以外の縦横比を持たないので、画像から読む
        for e in s['els']:
            if e.get('type') == 'image' and not e.get('ar') and e.get('asset') in deck['assets']:
                try:
                    from PIL import Image
                    im = Image.open(io.BytesIO(base64.b64decode(deck['assets'][e['asset']].split(',', 1)[1]))); e['ar'] = round(im.width / im.height, 4)
                except Exception as ex: print('注意: 縦横比を読めません', e['asset'], ex)
    n = nw = 0; pats = []; keys = []; seq = []; run = []; cores = []
    for no, (c, s) in enumerate(zip(chunks, deck['slides']), 1):
        d = parse(c); d['_chunk'] = c
        if d.get('core'): s['core'] = True; cores.append(no)
        if d['pattern'] in ('scene', 'evidence', 'case'):
            fig0 = next((e for e in s['els'] if e.get('type') in FIGTYPES), None)
            st = auto_style(d)
            if not d.get('style') and len(run) >= 2 and run[-1] == run[-2] == st and st in ALT: st = convert(d, fig0, st)
            d['_style'] = st; run.append(st); seq.append(f'{no}{LETTER.get(st, "?")}')
        elif d['pattern']: run = []
        if d['pattern'] == 'table': s['table'] = table_rows(c)   # textlint が表の単位と指標を見る
        if not d['pattern'] and not d['source'] and any(e.get('type') == 'chart' or (e.get('kind') == 'plot' and not e.get('keep')) for e in s['els']):
            print(f'注意: {no} 枚目：グラフの枚に出典の帯がありません（<!-- source: 出どころ ／ n ／ 条件 -->。slide-patterns の決まり 2）'); nw += 1
        nw += lint(no, d, c); pats.append(d['pattern']); keys.append(bool(d.get('key')))
        s['els'] = [e for e in s['els'] if not (e.get('ph') == 'sub' and not str(e.get('text', '')).strip())]  # 副題は置かない
        if d['pattern']:
            if d['pattern'] not in P: print(f'注意: {no} 枚目：知らない型', d['pattern']); nw += 1; continue
            keep = [e for e in s['els'] if e.get('ph') == 'title']
            fig = next((e for e in s['els'] if e.get('type') in FIGTYPES), None)
            if fig: fig['ph'] = 'figure'
            s['pattern'] = d['pattern']   # layoutcheck が構造の枚を見分ける
            s['layout'] = 'p-' + d['pattern']; s['els'] = keep + P[d['pattern']](d, fig, s['els']); n += 1
            if d['pattern'] in ('evidence', 'scene', 'case') and d.get('_style') == 'numbered' and fig and (fig.get('ar') or 0) > 2.2: s['layout'] = f"p-{d['pattern']}-wide"
            if not d['source'] and d['pattern'] not in ('summary', 'limits', 'flow', 'org', 'squads', 'roadmap', 'swimlane', 'layers', 'asistobe', 'graph'): print(f'注意: {no} 枚目：型 {d["pattern"]} に出典がありません'); nw += 1
        if d['source']:
            for e in s['els']:  # 図や本文が帯にかからないように縮める
                if e.get('type') != 'line' and e['y'] < BODY_B and e['y'] + e['h'] > BODY_B + 4: e['h'] = BODY_B - e['y']
            if s['layout'] not in RULED: s['els'].append(rule(M, 626, W - 2 * M))  # 図の型のレイアウトは出典の上の罫を飾りに持つ
            txt = '出典　' + d['source']
            u = sum(1.0 if ord(c) > 0x2E80 else .55 for c in txt)  # 16px の全角を 1 とした幅の見積り（帯は 1152px ≒ 72）
            nl = 1 if u <= 70 else 2
            if u > 140: print(f'注意: {no} 枚目：出典の帯が 2 行に入りません（約 {int(u)} 字分）。書誌の細部はノートへ'); nw += 1
            sb = box(M, 634 if nl == 1 else 630, W - 2 * M, 30 if nl == 1 else 48, txt, size='note', color='mute', valign='middle'); sb['ph'] = 'source'; s['els'].append(sb)
    # 資料全体の注意（visual-orchestrator §3.7）。対象が物理的でない資料（ソフトの構造・手順だけ）なら残してよい
    data = {'evidence', 'figures', 'table', 'pair', 'zoom', 'case'}
    if not deck.get('plain'):  # 核の図は、どの資料にも入れる（rich-defaults.md §0）。外すときは front matter の plain に理由を書く
        if not cores: print('注意: 資料全体：核の図がありません。全体像（構造・流れ・因果・比較）を 1 枚にした図を表紙の次に置き、<!-- core --> を付ける'); nw += 1
        elif cores[0] > 3: print(f'注意: 資料全体：核の図が {cores[0]} 枚目と遅い。表紙の次に置く'); nw += 1
    if any(p in ('table', 'figures') for p in pats) and 'case' not in pats:
        print('注意: 資料全体：統計（table・figures）はあるのに、個別の例（型 case：1 例の生データ・良い例と悪い例）がありません'); nw += 1
    # 番号の丸は大事な枚だけ（slide-patterns 決まり 3）：内容の枚の 2 割まで、続けて置かない
    content = sum(1 for p in pats if p); cap = max(1, round(content * .2)); nk = sum(keys)
    if nk > cap: print(f'注意: 資料全体：番号の丸（key）の枚が {nk} 枚あります。内容の枚 {content} 枚の 2 割の {cap} 枚までに絞る（結論を支える枚だけ）'); nw += 1
    if any(a and b for a, b in zip(keys, keys[1:])): print('注意: 資料全体：key の枚が続いています。間に丸なしの枚を挟む'); nw += 1
    if content >= 5 and nk == 0: print('注意: 資料全体：key の枚がありません。結論を支える 1 枚に <!-- key --> を付けて、そこだけ番号の丸で示す'); nw += 1
    if seq: print('読み取りの書き方：' + ' '.join(seq) + '（A 名札・B 図だけ・C 注記・D 大きな数字・E 対比・F 横に一言・G 数字の列・H 番号つき）')
    dj.write_text(json.dumps(deck, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{dj}: 型を当てたスライド {n} 枚 ・ 注意 {nw} 件')

if __name__ == '__main__': main()
