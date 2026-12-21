#!/usr/bin/env python3
"""スライドの原稿（Markdown）を deck.json にする。
使い方: python3 md2deck.py slides.md --out deck.json [--html page.html [--standalone] [--figs 図.js …]]

原稿の書き方（README.md に例）
- 先頭の front matter: title / style（常体か敬体。必須。無いと止まる）/ footer / file / library（3D の候補。「名前 | 場所」を , で区切る）/ transition（ページの切り替えの動き。既定は fade、外すなら none）/ palette（資料で使う色の組。#hex を , で区切る。figlint.py が組の外の色を数える）/ plain（リッチな既定の組を減らした理由。check.mjs の豊かさの指摘を問題に数えない）
- スライドは 1 行だけの `---` で区切る
- `# 題` は表紙、`## 題` はふつうのスライドの表題
- `<!-- layout: content -->` でレイアウトを指定（title section content two figtext full titleonly blank）。
  書かなければ、中身から決める（図があれば figtext、表だけなら titleonly、`# ` は title）
- 箇条書き `- `（下の階層は行頭に空白 2 つ）→ 本文の枠
- 2 段：`<!-- col -->` の行で左右に分ける
- 骨格の箱：`<!-- todo: 図の種類 | 使う部品（無ければ「無い」） -->`（灰色の点線の箱。make.py --skeleton だけが通す。`<!-- todo#名前: … | … | x,y,w,h -->` で場所も決められる）
- 図：`<!-- fig: 名前 {"値":1} -->`（VK.figs に登録した図）
  3D・動く図：`<!-- embed: figs/cabin/index.html | 名前 [| poster.png] -->`（poster を省くと make.py が撮って入れる。PDF と一覧に出る静止画）
  画像：`<!-- image: path/to.png | 代わりの文 -->`（ファイルを読んで埋め込む）
  グラフ：`<!-- chart: 名前.chart.json -->`（編集できるグラフ。値・色・軸を編集画面で直せ、PPTX では本物のグラフ。軸のあるグラフは画像にせずこれで置く）
  種類：image・fig・embed の後ろに `| kind=photo`（写真）・`kind=3d`・`kind=plot`（材料の図のグラフ。`| keep=理由` で画像のグラフの注意を止める）・`kind=illust`（挿絵）を書く。
  本文域の 4 割以上を占めるのに種類が無いと、layoutcheck で止まる（構造・流れ・比べる図は 1 枚の絵にせず、型の部品で組む）
- 表：Markdown の表（| a | b |）
- 表紙では `kicker: …`（上の小さな文字）と `sub: …`（副題）
- 発表者ノート：`Note:` の行から、次のスライドまで
- 要素を順に出す：箇条書きの行末に ` {step}` を付けると、その行から先を 1 段ずつ出す（行ごとに別の箱になる）
- 挿絵つきの流れ：`<!-- flow -->`（`<!-- flow: step -->` で 1 段ずつ）のあとに `- 一言 | 挿絵のパス`（`fig:名前 {値}` も可）。箱の間に矢印が入る
- 並べて比べる：`<!-- cards -->` のあとに `- 見出し | 挿絵のパス | 一言`。矢印なし
- 自由に置く：`<!-- image#名前: パス | 代わりの文 | x,y,w,h -->`、`<!-- fig#名前: 図 {値} | x,y,w,h -->`（名前は置き場所の名前 label。図の種類は「図」の側）。挿絵の点（<名前>.anchors.json）も読む
- 核の図の雛形を部品で：`<!-- corefig: 図.corefig.json | hero | rows=1-3 | assets=フォルダ -->`（corefig2deck.py。塊は hero・steps・panels・stats・result・formula・conclusion・zoom）
- 結ぶ線：`<!-- link: 名前.点 -> 名前.点 | route=elbow | color=ok | arrow=end | step=1 -->`。点は挿絵の anchors・図の anchors・箱の辺（c・t・b・l・r・tl・tr・bl・br）・比の数（`名前.1,0.4`）。点を書かないと相手を向いた縁に付く。arrow は end・both・none・dot（既定）、gap=8 で両端を離す、bend=40 でかぎ形の折れる所を始まりから 40px 先にする
"""
import argparse, base64, json, mimetypes, pathlib, re, struct, subprocess, sys, uuid

L = {  # deck.js の VK.layouts と同じ枠
 'title': {'kicker': (96,196,1000,44), 'title': (96,244,1088,180), 'sub': (96,448,1088,96)},
 'section': {'num': (96,240,300,56), 'title': (96,300,1088,120)},
 'content': {'title': (64,40,1152,92), 'body': (64,164,1152,484)},
 'two': {'title': (64,40,1152,92), 'left': (64,164,552,484), 'right': (664,164,552,484)},
 'figtext': {'title': (64,40,1152,92), 'body': (64,164,440,484), 'figure': (536,164,680,484)},
 'full': {'title': (64,40,1152,92), 'figure': (64,164,1152,484)},
 'titleonly': {'title': (64,40,1152,92)},
 'blank': {},
}
def uid(): return 'e' + uuid.uuid4().hex[:7]
def box(ph, lay, text, **kw):
    x, y, w, h = L[lay][ph]
    base = {'title': dict(size='lead', bold=True, valign='middle'), 'body': dict(size='body', list=True), 'left': dict(size='body', list=True), 'right': dict(size='body', list=True),
            'kicker': dict(size='small', color='acc', bold=True), 'sub': dict(size='body', color='mute'), 'num': dict(size='h', color='acc', bold=True)}.get(ph, {})
    if lay == 'title' and ph == 'title': base = dict(size='title', bold=True, valign='bottom')
    if lay == 'section' and ph == 'title': base = dict(size='title', bold=True)
    e = dict(id=uid(), type='box', ph=ph, x=x, y=y, w=w, h=h, shape='none', fill='none', stroke='none', text=text, align='left', valign='top', color='fg', bold=False, list=False)
    e.update(base); e.update(kw); return e

def parse_front(src):
    m = re.match(r'^---\n(.*?)\n---\n', src, re.S)
    meta = {}
    if m:
        for ln in m.group(1).splitlines():
            if ':' in ln:
                k, v = ln.split(':', 1); meta[k.strip()] = v.strip()
        src = src[m.end():]
    return meta, src

def table_rows(lines):
    rows = []
    for ln in lines:
        cells = [c.strip() for c in ln.strip().strip('|').split('|')]
        if all(re.fullmatch(r':?-{2,}:?', c) for c in cells if c): continue
        rows.append(cells)
    return rows

_IMG = {}
def load_image(base_dir, rel, assets, warn):
    if (base_dir, rel) in _IMG: return _IMG[(base_dir, rel)]
    r = _load_image(base_dir, rel, assets, warn); _IMG[(base_dir, rel)] = r; return r

def _load_image(base_dir, rel, assets, warn):
    """画像を埋め込み、縦横比と点（<名前>.anchors.json があれば）を返す。挿絵は kit/illust.mjs や各スキルの illust で作る"""
    f = base_dir / rel
    if not f.exists(): warn(f'画像がありません: {rel}'); return None
    raw = f.read_bytes(); mt = mimetypes.guess_type(f.name)[0] or 'image/png'; ar = None
    if raw[:8] == b'\x89PNG\r\n\x1a\n': w, h = struct.unpack('>II', raw[16:24]); ar = w / h
    elif f.suffix == '.svg':
        m = re.search(rb'viewBox="\s*[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)', raw)
        if m: ar = float(m.group(1)) / float(m.group(2))
    aid = 'a' + uid(); assets[aid] = f'data:{mt};base64,' + base64.b64encode(raw).decode()
    anc = f.with_name(f.stem + '.anchors.json'); pts = None
    if anc.exists():
        j = json.loads(anc.read_text(encoding='utf-8')); pts = {k.split('.')[-1]: v for k, v in j.get('pts', {}).items()}
        if not ar and j.get('size'): ar = j['size'][0] / j['size'][1]
    cr = f.with_name(f.stem + '.credits.txt')
    return {'asset': aid, 'ar': round(ar, 4) if ar else None, 'anchors': pts, 'credits': cr.read_text(encoding='utf-8').strip() if cr.exists() else ''}

def load_chart(base_dir, rel, warn):
    """グラフの定義（JSON）を読む。dataplots の操作版の JSON（kind が line・barh・hist・ba・multi）も、chart_spec.py で直して読む"""
    rel, _, part = rel.partition('#'); f = base_dir / rel
    if not f.exists(): warn(f'グラフの定義がありません: {rel}'); return None
    try: sp = json.loads(f.read_text(encoding='utf-8'))
    except Exception as ex: warn(f'グラフの定義を読めません: {rel}（{ex}）'); return None
    if 'type' not in sp and 'kind' in sp:
        try:
            import chart_spec; sp = chart_spec.from_dataplots(sp, int(part or 0))
        except Exception as ex: warn(f'dataplots の定義をグラフにできません: {rel}（{ex}）'); return None
    return sp

KINDS = ('photo', '3d', 'plot', 'illust')   # 画像・図・embed の種類。構造・流れ・比べる図は種類を付けず、部品で組む
def take_kind(parts, warn):
    """「| kind=photo」を抜き出す（写真・3D・実データのグラフ・挿絵）。layoutcheck が大きな 1 枚絵を止めるときに見る。
    「| keep=理由」（材料の図をそのまま使うグラフ）も抜き出して、kind の後ろに `|keep:理由` の形で返す"""
    rest, kind, keep = [], None, None
    for q in parts:
        mk = re.fullmatch(r'keep\s*=\s*(.+)', q)
        if mk: keep = mk.group(1).strip(); continue
        m = re.fullmatch(r'kind\s*=\s*(\S+)', q)
        if not m: rest.append(q); continue
        kind = m.group(1).lower()
        if kind not in KINDS: warn(f'知らない種類 kind={kind}（{"・".join(KINDS)} のどれか）'); kind = None
    _KEEP[0] = keep
    return rest, kind
_KEEP = [None]   # 直前の take_kind が見つけた keep=理由（下の要素に移す）

def opts(parts):
    """「| x,y,w,h | step=1 | anchors=…」のような後ろの指定を読む"""
    o = {}
    for q in parts:
        if re.fullmatch(r'[-\d.]+\s*,\s*[-\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+', q): o['box'] = [float(v) for v in q.split(',')]
        elif '=' in q: k, v = q.split('=', 1); o[k.strip()] = v.strip()
        elif q: o.setdefault('text', q)
    return o

def slide(chunk, base_dir, assets, warn, credits):
    lines = chunk.strip('\n').splitlines()
    d = {'layout': None, 'title': '', 'h1': False, 'kicker': '', 'sub': '', 'cols': [[]], 'fig': None, 'table': [], 'notes': [], 'para': [], 'placed': [], 'links': [], 'flow': None, 'flowitems': []}
    in_note = False
    for ln in lines:
        if in_note: d['notes'].append(ln); continue
        m = re.match(r'^\s*<!--\s*(\w+)(?:#([\w-]+))?\s*:?\s*(.*?)\s*-->\s*$', ln)
        if m:
            k, nm, v = m.group(1), m.group(2), m.group(3)
            parts = [q.strip() for q in v.split('|')]
            kind = None
            if k in ('image', 'fig', 'embed'): parts, kind = take_kind(parts, warn)
            if k in ('flow', 'cards'): d['flow'] = {'step': 'step' in v, 'cards': k == 'cards'}; continue
            if k == 'corefig':  # 核の図の雛形を部品に（corefig2deck.py）：<!-- corefig: 図.corefig.json | hero | rows=1-3 | assets=フォルダ -->
                o = opts(parts[2:]); spec = base_dir / parts[0]
                if not spec.exists(): warn(f'corefig の JSON がありません: {parts[0]}'); continue
                import corefig2deck as cf
                els_, ttl, src = cf.parts(spec, parts[1] if len(parts) > 1 and parts[1] else 'hero', cf.parse_rows(o['rows']) if o.get('rows') else None,
                                         (base_dir / o['assets']) if o.get('assets') else None,
                                         lambda bd, rel: load_image(bd, rel, assets, warn), warn, notes=d['notes'])
                for e in els_:
                    if e.get('type') == 'image' and e.get('credit'): credits.add(e['credit'])
                d['placed'] += els_; d['corefig'] = dict(title=ttl, source=src); continue
            if k == 'link':
                ab = re.match(r'(\S+)\s*->\s*(\S+)', parts[0]); o = opts(parts[1:])
                if ab:
                    lk = dict(id=uid(), type='link', **{'from': ab.group(1)}, to=ab.group(2), stroke=o.get('color', 'acc'), route=o.get('route', 'straight'), step=int(o.get('step', 0)), dash=o.get('dash') == '1', x=0, y=0, w=1, h=1)
                    if o.get('arrow') in ('end', 'both', 'none', 'dot', 'odot'): lk['arrow'] = o['arrow']
                    elif 'arrow' in o: warn(f"link の arrow={o['arrow']} は使えません（end・both・none・dot）")
                    if o.get('gap'): lk['gap'] = float(o['gap'])
                    if o.get('bend'): lk['bend'] = float(o['bend'])
                    d['links'].append(lk)
                continue
            if k == 'chart':  # 編集できるグラフ：<!-- chart: 名前.chart.json | x,y,w,h | look=broadcast | step=1 -->（chart.js が描き、PPTX では本物のグラフ）
                sp = load_chart(base_dir, parts[0], warn)
                if sp is None: continue
                o = opts(parts[1:])
                if o.get('look'): sp['look'] = o['look']
                e = dict(id=uid(), type='chart', spec=sp, kind='plot', alt=sp.get('title', ''))
                if nm: e['name'] = nm
                if o.get('step'): e['step'] = int(o['step'])
                if o.get('box') or nm:
                    x, y, w, h = o.get('box') or (536, 164, 680, 484); e.update(x=x, y=y, w=w, h=h); d['placed'].append(e)
                else:
                    e.pop('id'); d['fig'] = e
                continue
            if (k in ('image', 'fig') and nm) or (k in ('image', 'fig') and len(parts) > 1 and opts(parts[1:]).get('box')):
                o = opts(parts[1:])
                if k == 'image':
                    im = load_image(base_dir, parts[0], assets, warn)
                    if not im: continue
                    if im['credits']: credits.add(im['credits'])
                    e = dict(id=uid(), type='image', asset=im['asset'], ar=im['ar'], alt=o.get('text', ''), fit='contain', credit=im['credits'])
                    if im['anchors']: e['anchors'] = im['anchors']
                else:
                    mm = re.match(r'(\S+)\s*(\{.*\})?$', parts[0]); e = dict(id=uid(), type='fig', name=mm.group(1), params=json.loads(mm.group(2)) if mm.group(2) else {})
                if nm: e['label' if e['type'] == 'fig' else 'name'] = nm  # 図の name は図の種類なので、置き場所の名前は label に入れる（結ぶ線の端に使える）
                if o.get('step'): e['step'] = int(o['step'])
                if kind: e['kind'] = kind
                if _KEEP[0]: e['keep'] = _KEEP[0]
                if o.get('zoom') not in (None, '', '0'): e['zoom'] = True   # 変化を描いた拡大図の印（layoutcheck・references/figure-craft.md §1）
                x, y, w, h = o.get('box') or (536, 148, 680, 500); e.update(x=x, y=y, w=w, h=h)
                if e['type'] == 'image' and e.get('ar') and not o.get('box'): pass
                d['placed'].append(e); continue
            if k == 'todo':  # 骨格（絵コンテ）の灰色の箱：図の種類 | 使う部品（無ければ「無い」）| x,y,w,h
                o = opts(parts[2:]) if len(parts) > 2 else {}
                hint = '【骨格】' + parts[0] + ('\n部品：' + parts[1] if len(parts) > 1 and parts[1] else '')
                if nm or o.get('box'):
                    x, y, w, h = o.get('box') or (536, 164, 680, 484)
                    e = dict(id=uid(), type='ph', x=x, y=y, w=w, h=h, hint=hint, todo=True)
                    if nm: e['name'] = nm
                    d['placed'].append(e)
                else: d['fig'] = {'type': 'ph', 'hint': hint, 'todo': True}
                continue
            if k == 'layout': d['layout'] = v
            elif k == 'col': d['cols'].append([])
            elif k == 'fig':
                mm = re.match(r'(\S+)\s*(\{.*\})?$', parts[0]); d['fig'] = {'type': 'fig', 'name': mm.group(1), 'params': json.loads(mm.group(2)) if mm.group(2) else {}}
                if nm: d['fig']['name_'] = nm
                if kind: d['fig']['kind'] = kind
                if _KEEP[0]: d['fig']['keep'] = _KEEP[0]
            elif k == 'embed':
                p = parts; d['fig'] = {'type': 'embed', 'src': p[0], 'title': p[1] if len(p) > 1 else '', 'poster': p[2] if len(p) > 2 else ''}
                if kind: d['fig']['kind'] = kind
                if _KEEP[0]: d['fig']['keep'] = _KEEP[0]
            elif k == 'image':
                im = load_image(base_dir, parts[0], assets, warn)
                if not im: continue
                if im['credits']: credits.add(im['credits'])
                d['fig'] = {'type': 'image', 'asset': im['asset'], 'ar': im['ar'], 'alt': parts[1] if len(parts) > 1 else '', 'fit': 'contain', 'credit': im['credits']}
                if im['anchors']: d['fig']['anchors'] = im['anchors']
                if nm: d['fig']['name'] = nm
                if kind: d['fig']['kind'] = kind
                if _KEEP[0]: d['fig']['keep'] = _KEEP[0]
            elif k == 'col': pass
            continue
        if re.match(r'^Note:\s*', ln): in_note = True; d['notes'].append(re.sub(r'^Note:\s*', '', ln)); continue
        if ln.startswith('# '): d['title'] = ln[2:].strip(); d['h1'] = True; continue
        if ln.startswith('## '): d['title'] = ln[3:].strip(); continue
        mk = re.match(r'^(kicker|sub|num):\s*(.*)$', ln)
        if mk: d[mk.group(1)] = mk.group(2); continue
        if re.match(r'^\s*\|', ln): d['table'].append(ln); continue
        mb = re.match(r'^(\s*)[-*]\s+(.*)$', ln)
        if mb and d['flow'] is not None:
            d['flowitems'].append([q.strip() for q in mb.group(2).split('|')]); continue
        if mb:
            d['cols'][-1].append(('  ' if len(mb.group(1)) >= 2 else '') + mb.group(2)); continue
        if ln.strip(): d['cols'][-1].append(ln.strip())
    if d.get('corefig'):
        if not d['title']: d['title'] = d['corefig']['title']
        if d['corefig']['source'] and not re.search(r'<!--\s*source\s*:', chunk):  # 出典の帯（patterns.py と同じ位置）。2 行に入らない分はノートへ
            full = d['corefig']['source']; u = lambda t: sum(1.0 if ord(c) > 0x2E80 else .55 for c in '出典　' + t); band = full
            if u(full) > 140:
                ss = re.findall(r'[^。]+。?', full); band = ''
                for q in ss:
                    if u(band + q) > 136: break
                    band += q
                band = band or full[:60] + '…'; d['notes'].insert(0, '出典（全文）　' + full)
                warn(f'corefig の出典が帯の 2 行に入りません。帯には「{band[:20]}…」まで、全文はノートへ入れました')
            d['cf_source'] = band
    lay = d['layout'] or ('titleonly' if (d['placed'] or d['flow'] is not None) and not any(d['cols'][0]) else 'title' if d['h1'] else 'figtext' if d['fig'] and any(d['cols'][0]) else 'full' if d['fig'] else 'titleonly' if d['table'] else 'two' if len(d['cols']) > 1 else 'content')
    if lay not in L: warn(f'知らないレイアウト: {lay}'); lay = 'content'
    els = []
    def body_lines(c): return '\n'.join(x for x in c)
    if lay == 'title':
        sub = d['sub'] or body_lines(d['cols'][0])   # 書いていない kicker・副題の枠は置かない（空の枠が残らないように）
        els += ([box('kicker', lay, d['kicker'])] if d['kicker'] else []) + [box('title', lay, d['title'].replace('\\n', '\n'))] + ([box('sub', lay, sub, list=False)] if sub else [])
    elif lay == 'section':
        els += [box('num', lay, d['num'] if 'num' in d else ''), box('title', lay, d['title'])]
    else:
        if 'title' in L[lay]: els.append(box('title', lay, d['title']))
        cols = d['cols']
        # 行末 {step} を、行ごとの箱に分けて順に出す
        def place(ph, c):
            if not any('{step}' in x for x in c):
                els.append(box(ph, lay, body_lines(c))); return
            x, y, w, h = L[lay][ph]; k = 0; cur = []; yy = y; parts = []
            for t in c:
                if '{step}' in t: parts.append((cur, k)); cur = [t.replace('{step}', '').rstrip()]; k += 1
                else: cur.append(t)
            parts.append((cur, k)); parts = [p for p in parts if p[0]]
            per = max(8, int(w / 24))  # 1 行に入る字数の目安（本文 26px）
            def need(ls): return sum(max(1, -(-len(t.strip()) // per)) for t in ls) * 41 + len(ls) * 8 + 4
            yy = y
            for i, (ls, st) in enumerate(parts):
                hh = need(ls) if i < len(parts) - 1 else max(need(ls), y + h - yy)
                e = box(ph, lay, body_lines(ls)); e.update(y=round(yy, 1), h=round(hh, 1), step=st); yy += hh
                if i: e.pop('ph', None)
                els.append(e)
        if lay == 'two': place('left', cols[0]); place('right', cols[1] if len(cols) > 1 else [])
        elif lay in ('content', 'figtext'): place('body', cols[0])
        if d['table']:
            rows = table_rows(d['table']); n = len(rows)
            top = 176 if lay == 'titleonly' else 164
            if lay in ('content', 'figtext') and any(cols[0]): warn(f'「{d["title"]}」: 表と箇条書きが同じスライドにあります。表は本文の下に置きます')
            els.append({'id': uid(), 'type': 'table', 'x': 64, 'y': top if lay == 'titleonly' else 430, 'w': 1152, 'h': min(480, 60 * n + 20), 'size': 'small' if n < 7 else 'note', 'rows': rows})
        if d['fig']:
            if 'figure' not in L[lay]: warn(f'「{d["title"]}」: このレイアウトには図の枠がありません（figtext か full にします）'); lay = 'figtext' if any(cols[0]) else 'full'
            x, y, w, h = L[lay]['figure']; f = dict(id=uid(), ph='figure', x=x, y=y, w=w, h=h); f.update(d['fig']); els.append(f)
        elif 'figure' in L[lay]:
            x, y, w, h = L[lay]['figure']; els.append(dict(id=uid(), type='ph', ph='figure', x=x, y=y, w=w, h=h, hint='3D・写真・グラフを入れる（ダブルクリック）\n構造・流れ・比べる図は部品で組む'))
    # 挿絵つきの流れ：箱ごとに、上に絵、下に一言。間に矢印。<!-- flow: step --> なら 1 つずつ出す
    if d['flowitems']:
        it = d['flowitems']; n = len(it); gap = 56; bw = (1152 - gap * (n - 1)) / n; top = 184; ih = 300
        for i, q in enumerate(it):
            x = 64 + i * (bw + gap); st = (i + 1) if d['flow'].get('step') else 0
            if len(q) > 1 and q[1].startswith('fig:'):
                mm = re.match(r'fig:\s*(\S+)\s*(\{.*\})?$', q[1]); fh = min(ih, bw * 0.45) if mm.group(1) in ('ecg', 'ppg', 'rppg') else ih; els.append(dict(id=uid(), type='fig', name=mm.group(1), params=json.loads(mm.group(2)) if mm.group(2) else {}, x=round(x, 1), y=round(top + (ih - fh) / 2, 1), w=round(bw, 1), h=round(fh, 1), step=st))
            elif len(q) > 1 and q[1]:
                im = load_image(base_dir, q[1], assets, warn)
                if im:
                    if im['credits']: credits.add(im['credits'])
                    els.append(dict(id=uid(), type='image', asset=im['asset'], ar=im['ar'], alt=q[0], fit='contain', credit=im['credits'], x=round(x, 1), y=top, w=round(bw, 1), h=ih, step=st))
            els.append(dict(id=uid(), type='box', shape='none', fill='none', stroke='none', text=q[0], size='small', color='fg', bold=True, align='center', valign='top', list=False, x=round(x, 1), y=top + ih + 16, w=round(bw, 1), h=76 if len(q) > 2 else 100, step=st))
            if len(q) > 2 and q[2]: els.append(dict(id=uid(), type='box', shape='none', fill='none', stroke='none', text=q[2], size='small', color='mute', bold=False, align='center', valign='top', list=False, x=round(x, 1), y=top + ih + 96, w=round(bw, 1), h=96, step=st))
            if i < n - 1 and not d['flow'].get('cards'): els.append(dict(id=uid(), type='line', x=round(x + bw + 10, 1), y=top + ih / 2 - 12, w=gap - 20, h=24, stroke='mute', sw=3, arrow='end', dash=False, step=st + 1 if st else 0))
    for e in d['placed']: els.append(e)
    if d.get('cf_source'):
        nl = 1 if sum(1.0 if ord(c) > 0x2E80 else .55 for c in '出典　' + d['cf_source']) <= 70 else 2
        els.append(dict(id=uid(), type='line', x=64, y=620, w=1152, h=12, stroke='line', sw=1.5, arrow='none', dash=False))
        els.append(dict(id=uid(), type='box', ph='source', x=64, y=634 if nl == 1 else 630, w=1152, h=30 if nl == 1 else 48, text='出典　' + d['cf_source'], size='note', color='mute',
                        bold=False, align='left', valign='middle', fill='none', shape='none', stroke='none', sw=2, list=False, radius=0))
    for e in els:
        if e.get('name_'): e['label'] = e.pop('name_')
    els += d['links']
    out = {'id': uid(), 'layout': lay, 'notes': '\n'.join(d['notes']).strip(), 'els': els}
    if d.get('corefig'): out['corefig'] = True   # 核の図の雛形を部品にした枚（textlint は文字量を数えない）
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('md'); ap.add_argument('--out', required=True); ap.add_argument('--html'); ap.add_argument('--standalone', action='store_true'); ap.add_argument('--figs', nargs='*', default=[])
    a = ap.parse_args(); p = pathlib.Path(a.md); src = p.read_text(encoding='utf-8')
    meta, body = parse_front(src)
    warns = []; assets = {}
    chunks = [c for c in re.split(r'\n-{3,}\s*\n', '\n' + body) if c.strip()]
    deck = {'title': meta.get('title', 'スライド'), 'footer': meta.get('footer', ''), 'file': meta.get('file', p.stem), 'slides': [], 'assets': assets}
    style = meta.get('style', '')   # 文体は聞き取りで決めて front matter に書く。黙って決めない
    if style not in ('常体', '敬体'):
        sys.exit(f'front matter に style: 常体 か 敬体 を書く（今は {"「" + style + "」" if style else "無い"}）。文体は利用者に聞いて決める')
    deck['style'] = style
    deck['transition'] = meta.get('transition', 'fade')
    if meta.get('plain'): deck['plain'] = meta['plain']
    if meta.get('pptx_font'): deck['pptxFont'] = meta['pptx_font'].strip()   # PowerPoint の書体（既定 Yu Gothic UI。Mac で開くなら Hiragino Sans など）
    if meta.get('palette'):   # 資料で使う色の組（色と文字の検査 figlint.py が、これ以外の色を数える）。「#c8571b, #1f4e8c」のように , で区切る
        deck['palette'] = [c.strip() for c in meta['palette'].split(',') if c.strip()]
    if meta.get('library'):
        deck['library'] = [dict(zip(('title', 'src'), [s.strip() for s in it.split('|')])) for it in meta['library'].split(',') if '|' in it]
    credits = set()
    for c in chunks: deck['slides'].append(slide(c, p.parent, assets, warns.append, credits))
    if credits: deck['credits'] = sorted(credits)
    pathlib.Path(a.out).write_text(json.dumps(deck, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{a.out}: スライド {len(deck["slides"])} 枚 ・ 画像 {len(assets)} 個')
    for w in warns: print('注意:', w)
    if a.html:
        cmd = [sys.executable, str(pathlib.Path(__file__).with_name('build.py')), a.out, '--out', a.html] + (['--standalone'] if a.standalone else []) + (['--figs', *a.figs] if a.figs else [])
        subprocess.run(cmd, check=True)

if __name__ == '__main__': main()
