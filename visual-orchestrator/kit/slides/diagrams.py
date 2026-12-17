#!/usr/bin/env python3
"""込んだ図の型（体制の全体構造・体制図・KPI ツリー・事業の一覧・工程表・業務の流れ・階層の構成図・現状からあるべき姿）。箱と線だけで組むので、PPTX でも直せる。
patterns.py が読み込む。原稿の書き方は slide-patterns の SKILL.md「込んだ図の型」。
- 項目は入れ子の箇条書き（行頭の空白 2 つで 1 段）。欄は | で区切る
- `<!-- lead: … -->` は表題の下の 1 行
- 字は 16（note）・14（mini）・12px（tiny）。12px はこの型の中だけで使う
"""
import math, re, uuid

L, R = 64, 1216
W = R - L


def uid(): return 'd' + uuid.uuid4().hex[:7]


def text(x, y, w, h, t, size='mini', color='fg', bold=False, align='center', valign='middle', lst=False):
    return dict(id=uid(), type='box', x=round(x, 1), y=round(y, 1), w=round(w, 1), h=round(h, 1), text=t, size=size, color=color,
                bold=bold, align=align, valign=valign, fill='none', shape='none', stroke='none', sw=2, list=lst, radius=0)


def rect(x, y, w, h, fill, stroke='none', sw=1.5, radius=0):
    return dict(id=uid(), type='box', x=round(x, 1), y=round(y, 1), w=round(w, 1), h=round(h, 1), text='', size='tiny', color='fg',
                bold=False, align='left', valign='top', fill=fill, shape='round' if radius else 'rect', stroke=stroke, sw=sw,
                list=False, radius=radius)


def vline(x, y0, y1, color='mute', sw=1.5): return rect(x - sw / 2, y0, sw, y1 - y0, color)
def hline(x0, x1, y, color='mute', sw=1.5): return rect(x0, y - sw / 2, x1 - x0, sw, color)


def dash(x0, x1, y, color='acc'):
    return dict(id=uid(), type='line', x=round(x0, 1), y=round(y - 6, 1), w=round(x1 - x0, 1), h=12, stroke=color, sw=1.5, arrow='none', dash=True)


def down(x, y0, y1, color='acc', sw=4):  # 下向きの太い矢印（回転した線）
    n = y1 - y0
    return dict(id=uid(), type='line', x=round(x - n / 2, 1), y=round(y0 + n / 2 - 12, 1), w=round(n, 1), h=24, rot=90, stroke=color, sw=sw,
                arrow='end', dash=False)


def link(a, b, pa, pb, color='acc', sw=1.5, arrow='none', route='straight', dash=False, gap=0):
    """結ぶ線：箱 a の点 pa から箱 b の点 pb へ。箱を動かすと線もついてくる（点は t・b・l・r・c）。gap は両端を箱から離す px"""
    d = {'id': uid(), 'type': 'link', 'from': a['id'] + '.' + pa, 'to': b['id'] + '.' + pb, 'stroke': color, 'sw': sw, 'arrow': arrow,
         'route': route, 'dash': dash, 'x': 0, 'y': 0, 'w': 1, 'h': 1}
    if gap: d['gap'] = gap
    return d


def arrow(x0, x1, y, color='mute', sw=2):
    return dict(id=uid(), type='line', x=x0, y=y - 12, w=x1 - x0, h=24, stroke=color, sw=sw, arrow='end', dash=False)


def tree(chunk):
    """入れ子の箇条書きを [{f: 欄の並び, c: 子}] にする"""
    root = dict(f=[], c=[]); stack = [(-1, root)]
    for ln in chunk.split('\n'):
        if ln.startswith('Note:'): break
        m = re.match(r'^(\s*)[-*]\s+(.*)$', ln)
        if not m: continue
        depth = len(m.group(1).replace('\t', '  ')) // 2
        node = dict(f=[q.strip().replace('\\n', '\n') for q in m.group(2).split('|')], c=[])
        while stack[-1][0] >= depth: stack.pop()
        stack[-1][1]['c'].append(node); stack.append((depth, node))
    return root['c']


def g(f, i): return f[i] if len(f) > i else ''


def key(node):
    """「統括: GOVERNANCE」→（'統括', 'GOVERNANCE'）"""
    m = re.match(r'^([^:：]+)[:：]\s*(.*)$', node['f'][0])
    return (m.group(1).strip(), m.group(2).strip()) if m else ('', node['f'][0])


def frame(d):
    """表題の下の 1 行と、図に使える上端・下端"""
    m = re.search(r'<!--\s*lead\s*:\s*(.*?)\s*-->', d['_chunk'])
    e = [text(L, 128, W, 30, m.group(1), 'small', 'mute', align='left')] if m else []   # ほかの枚の lead と同じ 20px
    return e, (166 if m else 144), (612 if d['source'] else 664)


# ── 体制図：上から 1 本の段（`+` で始まる項目は横に点線でつなぐ）、最後の段の子がチームの札 ──
def org(d):
    e, top, bot = frame(d); nodes = tree(d['_chunk'])
    spine = []
    for n in nodes:
        if n['f'][0].startswith('+') and spine: spine[-1]['side'] = n
        else: spine.append(n)
    if not spine: return e
    cards = spine[-1]['c'] + spine[-1].get('side', {}).get('c', [])   # `+` の行の後ろに書いた札も拾う
    nh, gap, nw = 54, 18, 420; y = top
    boxes = []
    for i, n in enumerate(spine):
        first = i == 0; x = 640 - nw / 2
        bx = rect(x, y, nw, nh, 'acc' if first else 'acc-weak', 'acc', radius=4); boxes.append(bx); e.append(bx)
        if i: e.append(link(boxes[-2], bx, 'b', 't'))
        e.append(text(x + 8, y + 4, nw - 16, 24, n['f'][0], 'note', 'bg' if first else 'acc', True))
        e.append(text(x + 8, y + 28, nw - 16, 22, g(n['f'], 1), 'mini', 'bg' if first else 'fg'))
        if 'side' in n:
            s = n['side']['f']; sx, sw_ = 920, R - 920
            sb = rect(sx, y, sw_, nh, 'bg', 'acc', radius=8)
            e += [link(bx, sb, 'r', 'l', dash=True), sb,
                  text(sx + 8, y + 4, sw_ - 16, 24, s[0].lstrip('+').strip(), 'mini', 'acc', True), text(sx + 8, y + 28, sw_ - 16, 22, g(s, 1), 'tiny')]
        y += nh + (gap if i < len(spine) - 1 else 0)
    if not cards: return e
    k = len(cards); cg = 16; cw = (W - cg * (k - 1)) / k; bus = y + 18; cy = bus + 18
    centers = [L + i * (cw + cg) + cw / 2 for i in range(k)]
    most = max(len([t for t in g(c['f'], 2).split('/') if t.strip()]) for c in cards)
    ch = min(bot - cy, 140 + 24 * most)   # 札は中身の高さまで
    for i, (c, cx) in enumerate(zip(cards, centers)):
        x = L + i * (cw + cg); card = rect(x, cy, cw, ch, 'bg', 'acc')
        e += [link(boxes[-1], card, 'b', 't', route='elbow'), card,
              text(x + 6, cy + 6, cw - 12, 46, c['f'][0], 'note', 'acc', True), text(x + 6, cy + 54, cw - 12, 40, g(c['f'], 1), 'mini', 'fg', True),
              hline(x + 14, x + cw - 14, cy + 100, 'acc')]
        items = [t.strip() for t in g(c['f'], 2).split('/') if t.strip()]
        if items: e.append(text(x + 12, cy + 108, cw - 20, ch - 114, '\n'.join(items), 'mini', align='left', valign='top', lst=True))
    return e


# ── 体制の全体構造：統括の帯 → 展開の一言 → チームの列。左右に横断の機能 ──
def squads(d):
    e, top, bot = frame(d); parts = {}
    teams = []
    for n in tree(d['_chunk']):
        k, v = key(n)
        if k == 'チーム': teams.append((v, n))
        else: parts[k] = (v, n)
    lp, rp = parts.get('左'), parts.get('右')
    x0 = L + (176 if lp else 0); x1 = R - (176 if rp else 0)
    y = top
    if '統括' in parts:
        v, n = parts['統括']; bodies = n['c']
        e += [rect(x0, y, x1 - x0, 96, 'acc'), text(x0 + 14, y + 6, x1 - x0 - 28, 28, '　｜　'.join(t for t in [v, g(n['f'], 1)] if t), 'note', 'bg', True, 'left')]
        if bodies:
            bw = (x1 - x0 - 28 - 10 * (len(bodies) - 1)) / len(bodies)
            for i, b in enumerate(bodies):
                bx = x0 + 14 + i * (bw + 10)
                e += [rect(bx, y + 38, bw, 50, 'bg'), text(bx + 4, y + 40, bw - 8, 24, b['f'][0], 'mini', 'acc', True), text(bx + 4, y + 64, bw - 8, 20, g(b['f'], 1), 'tiny')]
        y += 96
    k = max(1, len(teams)); tg = 14; tw = (x1 - x0 - tg * (k - 1)) / k
    centers = [x0 + i * (tw + tg) + tw / 2 for i in range(k)]
    if '展開' in parts:
        e += [rect(x0 + 40, y + 10, x1 - x0 - 80, 26, 'acc-weak'), text(x0 + 46, y + 11, x1 - x0 - 92, 24, parts['展開'][0], 'mini', 'acc', True)]
        y += 36
    e += [down(cx, y + 2, y + 24) for cx in centers]; y += 28
    th = bot - y
    for i, (name, n) in enumerate(teams):
        x = x0 + i * (tw + tg); f = n['f']; yy = y
        e += [rect(x, y, tw, th, 'bg', 'acc'), rect(x, y, tw, 44, 'acc'),
              text(x + 4, yy + 2, tw - 8, 18, name, 'tiny', 'bg', True), text(x + 4, yy + 20, tw - 8, 22, g(f, 1), 'note', 'bg', True)]
        yy += 46
        e.append(text(x + 6, yy, tw - 12, 38, g(f, 2), 'tiny', bold=True)); yy += 40
        if g(f, 3): e += [rect(x + 5, yy, tw - 10, 22, 'acc-weak'), text(x + 8, yy + 1, tw - 16, 20, g(f, 3), 'tiny', bold=True)]; yy += 26
        roles = [r.strip() for r in g(f, 4).split(',') if r.strip()]
        if roles:
            rw = (tw - 10 - 4 * (len(roles) - 1)) / len(roles)
            for j, r in enumerate(roles):
                rx = x + 5 + j * (rw + 4); e += [rect(rx, yy, rw, 22, 'surface'), text(rx, yy + 1, rw, 20, r, 'tiny', 'acc', True)]
            yy += 26
        if g(f, 5): e += [rect(x + 5, yy, tw - 10, 40, 'acc-weak'), text(x + 8, yy + 2, tw - 16, 18, '目標', 'tiny', 'mute'), text(x + 8, yy + 20, tw - 16, 18, g(f, 5), 'tiny', bold=True)]; yy += 44
        ms = n['c']
        if ms:
            mw = tw / len(ms); rest = y + th - yy
            for j, m in enumerate(ms):
                mx = x + j * mw
                e += [text(mx + 2, yy + rest / 2 - 30, mw - 4, 20, m['f'][0], 'tiny', 'mute'), text(mx + 2, yy + rest / 2 - 8, mw - 4, 32, g(m['f'], 1), 'small', 'acc', True)]
                if j: e.append(vline(mx, yy + 4, y + th - 6, 'line'))
    for part, px, inner in ((lp, L, x0), (rp, R - 160, x1)):
        if not part: continue
        v, n = part; rows = n['c']
        e += [rect(px, y, 160, th, 'acc-weak'), text(px + 4, y + 4, 152, 22, v, 'tiny', 'acc', True)]
        rh = (th - 32) / max(1, len(rows))
        for j, row in enumerate(rows):
            ry = y + 30 + j * rh; mid = ry + (rh - 8) / 2
            e += [rect(px + 8, ry, 144, rh - 8, 'bg'), text(px + 14, mid - 21, 134, 22, row['f'][0], 'mini', 'acc', True, 'left'),
                  text(px + 14, mid + 1, 134, 20, g(row['f'], 1), 'tiny', 'mute', align='left')]
            e.append(dash(px + 152, inner, mid) if px < inner else dash(inner, px + 8, mid))
    return e


# ── KPI ツリー：`指標 | 実績 | 目標 | 責任者` は大きい箱、`指標 | 現状 | 目標` は小さい箱 ──
def kpitree(d):
    e, top, bot = frame(d)
    nodes = tree(d['_chunk']); note = next((n for n in nodes if key(n)[0] == '注'), None)
    roots = [n for n in nodes if n is not note]
    if not roots: return e
    leaves = []; levels = {}

    def walk(n, lv):
        levels.setdefault(lv, []).append(n)
        if not n['c']: n['x0'] = len(leaves); leaves.append(n); n['x1'] = len(leaves)
        else:
            for c in n['c']: walk(c, lv + 1)
            n['x0'] = n['c'][0]['x0']; n['x1'] = n['c'][-1]['x1']
    for r in roots: walk(r, 0)
    slot = W / len(leaves); D = len(levels)
    big = lambda n: len(n['f']) >= 4
    hs = [max(76 if big(n) else 82 for n in levels[lv]) for lv in range(D)]
    gap = max(14, (bot - top - sum(hs)) / max(1, D - 1)) if D > 1 else 0
    ys = [top + sum(hs[:i]) + gap * i for i in range(D)]
    for lv in range(D):
        for n in levels[lv]:
            cx = L + (n['x0'] + n['x1']) / 2 * slot; w = min(272, (n['x1'] - n['x0']) * slot - 10); x = cx - w / 2; y = ys[lv]; h = hs[lv]
            n['cx'] = cx; f = n['f']
            n['box'] = rect(x, y, w, h, 'bg', 'acc')
            if big(n):
                e += [n['box'], rect(x, y, w, 24, 'acc'), text(x + 2, y + 1, w - 4, 22, f[0], 'mini', 'bg', True)]
                if w >= 220:
                    e += [text(x + 2, y + 27, w / 2 - 4, 24, f'実績　{g(f, 1)}', 'mini', 'fg', True), text(x + w / 2 + 2, y + 27, w / 2 - 4, 24, f'目標　{g(f, 2)}', 'mini', 'acc', True),
                          vline(cx, y + 30, y + 48, 'line')]
                else:
                    e.append(text(x + 2, y + 27, w - 4, 24, f'{g(f, 1)} → {g(f, 2)}', 'mini', 'fg', True))
                e += [rect(x + 2, y + h - 22, w - 4, 20, 'acc-weak'), text(x + 4, y + h - 22, w - 8, 20, g(f, 3), 'tiny', bold=True)]
            else:
                e += [n['box'], rect(x + 2, y + 2, w - 4, 22, 'acc-weak'), text(x + 2, y + 3, w - 4, 20, f[0], 'tiny', bold=True),
                      text(x + 2, y + 27, w - 4, 20, g(f, 1), 'mini', 'fg', True), text(x + 2, y + 46, w - 4, 14, '↓', 'tiny', 'mute'), text(x + 2, y + 60, w - 4, 20, g(f, 2), 'mini', 'acc', True)]
    for lv in range(D):
        for n in levels[lv]:
            if not n['c']: continue
            e += [link(n['box'], c['box'], 'b', 't', 'mute', route='elbow') for c in n['c']]
    if note:
        rx = next((n for n in roots), None); left = rx['cx'] - 136
        if left - L > 190:
            v = key(note)[1]
            e += [rect(L, top, 232, 24, 'acc'), text(L + 4, top + 1, 224, 22, v, 'mini', 'bg', True), rect(L, top + 24, 232, 50, 'bg', 'acc'),
                  text(L + 8, top + 26, 216, 46, g(note['f'], 1), 'tiny', bold=True, align='left'), dash(L + 232, left, top + 38)]   # 注は箱の横の点線（木の中の箱ではない）
    return e


# ── 事業の一覧：方針 → 領域の列 → 事業の札（`事業 | 段階 | 説明 | 数値 | 主管`。段階の末尾の * は強調） ──
def portfolio(d):
    e, top, bot = frame(d); policy = None; areas = []; label = '目標'
    for n in tree(d['_chunk']):
        k, v = key(n)
        if k == '方針': policy = (v, g(n['f'], 1))
        elif k == '数値の名前': label = v
        else: areas.append(n)
    y = top
    k = max(1, len(areas)); ag = 24; aw = (W - ag * (k - 1)) / k; centers = [L + i * (aw + ag) + aw / 2 for i in range(k)]
    if policy:
        pol = rect(240, y, 800, 56, 'acc')
        e += [pol, text(250, y + 4, 780, 20, policy[0], 'tiny', 'bg', True), text(250, y + 26, 780, 26, policy[1], 'note', 'bg', True)]
        y += 82
    for i, a in enumerate(areas):
        x = L + i * (aw + ag); items = a['c']; head = rect(x, y, aw, 32, 'acc')
        if policy: e.append(link(pol, head, 'b', 't', 'mute', route='elbow'))
        e += [head, text(x + 4, y + 3, aw - 8, 26, a['f'][0], 'note', 'bg', True),
              rect(x, y + 32, aw, 28, 'acc-weak'), text(x + 4, y + 34, aw - 8, 24, g(a['f'], 1), 'mini', bold=True)]
        if not items: continue
        cy = y + 66; ig = 6; iw = (aw - ig * (len(items) - 1)) / len(items); ch = bot - cy
        for j, it in enumerate(items):
            f = it['f']; ix = x + j * (iw + ig); stage = g(f, 1); hot = stage.endswith('*'); stage = stage.rstrip('* ')
            e += [rect(ix, cy, iw, ch, 'bg', 'line'), text(ix + 3, cy + 6, iw - 6, 40, f[0], 'mini', bold=True)]
            e += [rect(ix + 8, cy + 50, iw - 16, 24, 'acc' if hot else 'acc-weak', radius=4), text(ix + 8, cy + 51, iw - 16, 22, stage, 'mini', 'bg' if hot else 'acc', True)]
            e += [text(ix + 6, cy + 84, iw - 12, 80, g(f, 2), 'mini', 'fg', valign='top'), hline(ix + 10, ix + iw - 10, cy + ch - 100, 'line'),
                  text(ix + 3, cy + ch - 94, iw - 6, 20, label, 'tiny', 'acc', True), text(ix + 3, cy + ch - 72, iw - 6, 34, g(f, 3), 'small', 'acc', True),
                  rect(ix + 1, cy + ch - 30, iw - 2, 29, 'surface'), text(ix + 3, cy + ch - 27, iw - 6, 22, g(f, 4), 'tiny', bold=True)]
    return e


# ── 工程表：`月: …`、行は `担当` の下に `作業 | 開始-終了`、`◆節目 | 月` ──
def roadmap(d):
    e, top, bot = frame(d); months = []; lanes = []
    for n in tree(d['_chunk']):
        k, v = key(n)
        if k == '月': months = [m.strip() for m in v.split(',')]
        else: lanes.append(n)
    lw = 200; cw = (W - lw) / max(1, len(months))
    e.append(rect(L, top, W, 28, 'acc'))
    for i, m in enumerate(months): e.append(text(L + lw + i * cw, top + 3, cw, 22, m, 'mini', 'bg', True))
    y = top + 32; lh = (bot - y) / max(1, len(lanes))
    for i in range(len(months) + 1): e.append(vline(L + lw + i * cw, y, bot, 'line', 1))
    for n in lanes:
        e += [rect(L, y + 3, lw - 10, lh - 6, 'acc-weak'), text(L + 8, y + 3, lw - 26, lh - 6, n['f'][0], 'mini', 'acc', True)]
        bars = n['c']; step = (lh - 8) / max(1, len(bars))
        for j, b in enumerate(bars):
            name, span = b['f'][0], g(b['f'], 1); by = y + 4 + j * step
            if name.startswith('◆'):
                mx = L + lw + float(span) * cw
                e.append(text(mx - 130, by, 260, min(24, step), name + ' ▲', 'mini', 'warn', True))
            else:
                a, z = (float(v) for v in span.split('-')); bx = L + lw + (a - 1) * cw
                e += [rect(bx + 3, by + 2, (z - a + 1) * cw - 6, min(28, step - 4), 'acc', radius=4), text(bx + 8, by + 3, (z - a + 1) * cw - 16, min(26, step - 6), name, 'tiny', 'bg', True)]
        y += lh; e.append(hline(L, R, y, 'line', 1))
    return e


# ── 業務の流れ（担当ごとの帯）：`段: …`、担当の下に `作業 | 段の番号`。番号の順につなぐ ──
def swimlane(d):
    e, top, bot = frame(d); steps = []; lanes = []
    for n in tree(d['_chunk']):
        k, v = key(n)
        if k == '段': steps = [s.strip() for s in v.split(',')]
        else: lanes.append(n)
    lw = 150; cw = (W - lw) / max(1, len(steps)); y0 = top + 30; lh = (bot - y0) / max(1, len(lanes))
    for i, s in enumerate(steps): e += [rect(L + lw + i * cw + 2, top, cw - 4, 26, 'acc'), text(L + lw + i * cw + 2, top + 2, cw - 4, 22, s, 'mini', 'bg', True)]
    flow = []
    for li, n in enumerate(lanes):
        y = y0 + li * lh
        e += [rect(L, y + 2, lw - 8, lh - 4, 'acc-weak'), text(L + 6, y + 2, lw - 20, lh - 4, n['f'][0], 'mini', 'acc', True), hline(L, R, y + lh, 'line', 1)]
        for t in n['c']:
            k = int(g(t['f'], 1)) - 1; bx = L + lw + k * cw + 16; by = y + lh / 2 - 27
            box = rect(bx, by, cw - 32, 54, 'bg', 'acc', radius=6)
            e += [box, text(bx + 6, by + 6, cw - 44, 42, t['f'][0], 'mini', bold=True)]
            flow.append((k, len(flow), box))
    flow.sort(key=lambda f: f[:2])
    for (_, _, a), (_, _, b) in zip(flow, flow[1:]):
        e.append(link(a, b, 'r', 'l', 'mute', 2, 'end', 'straight' if abs(a['y'] - b['y']) < 1 else 'elbow'))
    return e


# ── 階層の構成図：層の下に `部品 | 一言`。上の層から下へ ──
def layers(d):
    e, top, bot = frame(d); ls = tree(d['_chunk']); n = max(1, len(ls)); gap = 24; lh = (bot - top - gap * (n - 1)) / n; lw = 190
    for i, layer in enumerate(ls):
        y = top + i * (lh + gap)
        band = rect(L, y, W, lh, 'surface')
        if i: e.append(link(prev, band, 'b', 't', 'mute', 3, 'end'))
        prev = band
        e += [band, rect(L, y, lw, lh, 'acc'), text(L + 8, y + 4, lw - 16, lh / 2 - 4, layer['f'][0], 'note', 'bg', True, valign='bottom'),
              text(L + 8, y + lh / 2 + 2, lw - 16, lh / 2 - 6, g(layer['f'], 1), 'tiny', 'bg', valign='top')]
        parts = layer['c']; pw = (W - lw - 12 * (len(parts) + 1)) / max(1, len(parts))
        for j, p in enumerate(parts):
            x = L + lw + 12 + j * (pw + 12)
            e += [rect(x, y + 10, pw, lh - 20, 'bg', 'acc'), text(x + 6, y + lh / 2 - 24, pw - 12, 24, p['f'][0], 'mini', 'acc', True), text(x + 6, y + lh / 2 + 2, pw - 12, 20, g(p['f'], 1), 'tiny', 'mute')]
    return e


# ── 現状 → 施策 → あるべき姿：同じ行が 1 組 ──
def asistobe(d):
    e, top, bot = frame(d); cols = tree(d['_chunk']); cw = (W - 2 * 56) / 3
    colors = [('surface', 'fg'), ('acc-weak', 'acc'), ('acc', 'bg')]
    rows = max((len(c['c']) for c in cols), default=1); rh = (bot - top - 40 - 12 * (rows - 1)) / rows; grid = {}
    for k, c in enumerate(cols[:3]):
        x = L + k * (cw + 56)
        e += [text(x, top, cw, 28, c['f'][0], 'note', 'acc', True), hline(x, x + cw, top + 32, 'acc', 3)]
        for i, it in enumerate(c['c']):
            y = top + 40 + i * (rh + 12)
            grid[k, i] = rect(x, y, cw, rh, colors[k][0])
            e += [grid[k, i], text(x + 12, y + rh / 2 - 26, cw - 24, 24, it['f'][0], 'mini', colors[k][1], True), text(x + 12, y + rh / 2 + 2, cw - 24, 22, g(it['f'], 1), 'tiny', colors[k][1])]
            if k and (k - 1, i) in grid: e.append(link(grid[k - 1, i], grid[k, i], 'r', 'l', 'acc', 3, 'end', gap=8))
    return e


# ── 矢印で書く図（graph）：「a → b → c」の行、または ```mermaid の flowchart から、箱と結ぶ線を自動で並べる ──
# 並べ方は dagre（MIT）と同じ 4 段（輪を切る → 段を決める → 段の中の順を決める → 位置を決める）を、ここで小さく書き直したもの。
# 外の部品は入れない（同梱してよい許諾は CC BY 4.0・Apache-2.0・BSD-3-Clause だけ）。
ARROW_RE = re.compile(r'\s*(--∘|<?-\.+->|<?-\.+-|<?=+>|<?-{2,}>|-{3,}|<?->|→|⇒|⇢|←)\s*(?:\|([^|]*)\|\s*)?')
DASH_TOK = ('-.', '⇢')


def _units(s):  # 字の幅を全角 1 として数える
    return sum(1.0 if ord(c) > 0x2E80 else .58 for c in s)


def _node_tok(tok, nodes, order):
    """「名前」「**名前**」「id[名前]」「id(名前)」「id((名前))」「id{名前}」を節にする。同じ名前は同じ節"""
    tok = tok.strip().rstrip(';').strip()
    if not tok: return None
    tok = re.sub(r':::\S+$', '', tok).strip()
    m = re.match(r'^([\w\-.\u3000-\u9fff\uff00-\uffef]+?)\s*(\(\(|\(\[|\[\(|\[\[|\[/|\[\\|\[|\(|\{\{|\{|>)(.*?)(\)\)|\]\)|\)\]|\]\]|/\]|\\\]|\]|\)|\}\}|\})$', tok)
    if m:
        nid, op, label = m.group(1), m.group(2), m.group(3).strip().strip('"')
        shape = 'ellipse' if op == '((' else 'round' if op in ('(', '([', '{', '{{') else 'rect'
    else:
        nid, label, shape = tok, tok, None
    key = False
    mk = re.match(r'^\*\*(.+)\*\*$', label)
    if mk: label = mk.group(1).strip(); key = True
    if nid.startswith('**') and nid.endswith('**'): nid = nid[2:-2].strip()
    if nid not in nodes:
        nodes[nid] = dict(id=nid, label=label.replace('\\n', '\n').replace('<br>', '\n').replace('<br/>', '\n'), sub='', key=key, shape=shape or 'rect')
        order.append(nid)
    else:
        n = nodes[nid]
        if m: n['label'] = label.replace('\\n', '\n').replace('<br>', '\n'); n['shape'] = shape
        if key: n['key'] = True
    return nid


def _edges_of(line, nodes, order, edges):
    """1 行の「a → b →|はい| c」「a & b --> c」を辺にする。矢印の無い行は節だけ"""
    parts, ops, pos = [], [], 0
    for m in ARROW_RE.finditer(line):
        parts.append(line[pos:m.start()]); ops.append((m.group(1), (m.group(2) or '').strip())); pos = m.end()
    parts.append(line[pos:])
    if not ops: return False
    groups = []
    for p in parts:
        ids = [_node_tok(q, nodes, order) for q in p.split('&')]
        groups.append([i for i in ids if i])
    for k, (op, lab) in enumerate(ops):
        dash = any(t in op for t in DASH_TOK); thick = '=' in op or op == '⇒'
        back = op in ('←',)
        arrow = 'odot' if op.endswith('∘') else 'none' if not (op.endswith('>') or op in ('→', '⇒', '⇢', '←')) else ('both' if op.startswith('<') else 'end')
        for a in groups[k]:
            for b in groups[k + 1]:
                u, v = (b, a) if back else (a, b)
                edges.append(dict(u=u, v=v, label=lab, dash=dash, thick=thick, arrow=arrow))
    return True


def parse_graph(chunk):
    """原稿から（節, 節の順, 辺, 向き, 注意）。```mermaid があればそれだけを読む"""
    nodes, order, edges, warn = {}, [], [], []
    dirm = re.search(r'<!--\s*dir\s*:\s*(\w+)\s*-->', chunk)
    direction = (dirm.group(1).upper() if dirm else 'LR')
    fence = re.search(r'```\s*mermaid\s*\n(.*?)```', chunk, re.S)
    if fence:
        body = fence.group(1)
        for raw in re.split(r'[\n;]', body):
            ln = raw.strip()
            if not ln or ln.startswith('%%'): continue
            hm = re.match(r'^(flowchart|graph)\s*(\w*)', ln)
            if hm:
                if hm.group(2): direction = hm.group(2).upper()
                continue
            if re.match(r'^(classDef|class|style|linkStyle|click|direction)\b', ln): continue
            if re.match(r'^(subgraph|end)\b', ln):
                if ln.startswith('subgraph'): warn.append('mermaid の subgraph（囲み）は読まずに、中の箱だけ並べました。囲みは編集画面で Ctrl+G でまとめる')
                continue
            ln = re.sub(r'--\s+([^->|][^>]*?)\s+-->', r'-->|\1|', ln)          # A -- 文字 --> B
            ln = re.sub(r'-\.\s+([^.>|][^>]*?)\s+\.->', r'-.->|\1|', ln)        # A -. 文字 .-> B
            ln = re.sub(r'==\s+([^=>|][^>]*?)\s+==>', r'==>|\1|', ln)           # A == 文字 ==> B
            ln = re.sub(r'--+o(?=\s)', '--∘', ln)   # A --o B：先が丸
            ln = re.sub(r'--[ox]', '---', ln)
            if not _edges_of(ln, nodes, order, edges): _node_tok(ln, nodes, order)
    else:
        for raw in chunk.split('\n'):
            if raw.startswith('Note:'): break
            ln = raw.strip()
            if not ln or ln.startswith(('<!--', '#', '|')) or re.match(r'^(kicker|sub|num)\s*:', ln): continue
            ln = re.sub(r'^[-*]\s+', '', ln)
            if not ARROW_RE.search(ln):  # 矢印の無い行：「名前 | 補足」で節に添え書き
                f = [q.strip() for q in ln.split('|')]
                if raw.lstrip().startswith(('-', '*')) and f[0]:
                    nid = _node_tok(f[0], nodes, order)
                    if len(f) > 1: nodes[nid]['sub'] = f[1].replace('\\n', '\n')
                continue
            _edges_of(ln, nodes, order, edges)
    if direction == 'TD': direction = 'TB'
    if direction not in ('LR', 'RL', 'TB', 'BT'): warn.append(f'向き {direction} は使えません。LR にしました'); direction = 'LR'
    return nodes, order, edges, direction, warn


def _pav(d, w, s):
    """y[i+1]-y[i] >= s[i] を守って、重み付きで d に近づける（隣り合う違反をまとめる方法）"""
    off = [0.0]
    for x in s: off.append(off[-1] + x)
    z = [di - oi for di, oi in zip(d, off)]
    blocks = []  # [値, 重み, 数]
    for zi, wi in zip(z, w):
        blocks.append([zi, wi, 1])
        while len(blocks) > 1 and blocks[-2][0] > blocks[-1][0]:
            a, b = blocks[-2], blocks.pop()
            a[0] = (a[0] * a[1] + b[0] * b[1]) / (a[1] + b[1]); a[1] += b[1]; a[2] += b[2]
    out = []
    for v, _, n in blocks: out += [v] * n
    return [zi + oi for zi, oi in zip(out, off)]


def layered(order, edges):
    """段（rank）と段の中の順。長い辺には仮の点を置く。戻る辺（輪）は back=True"""
    succ = {n: [] for n in order}
    for e in edges:
        if e['u'] != e['v']: succ[e['u']].append(e['v'])
    state, back = {}, set()

    def dfs(n):
        state[n] = 1
        for m in succ[n]:
            if state.get(m) == 1: back.add((n, m))
            elif not state.get(m): dfs(m)
        state[n] = 2
    for n in order:
        if not state.get(n): dfs(n)
    dag = [(e['u'], e['v']) if (e['u'], e['v']) not in back else (e['v'], e['u']) for e in edges if e['u'] != e['v']]
    fwd = [(e['u'], e['v']) not in back for e in edges if e['u'] != e['v']]  # 戻る辺は並びに使わない（外を回して描く）
    rank = {n: 0 for n in order}
    for _ in range(len(order) + 1):  # いちばん長い道で段を決める
        ch = False
        for u, v in dag:
            if rank[v] < rank[u] + 1: rank[v] = rank[u] + 1; ch = True
        if not ch: break
    for _ in range(3):  # 入る辺の無い節は、出る先のすぐ前の段へ寄せる
        for n in order:
            outs = [rank[v] for u, v in dag if u == n]
            if outs and not any(v == n for _, v in dag): rank[n] = max(rank[n], min(outs) - 1)
    nl = max(rank.values(), default=0) + 1
    layers = [[] for _ in range(nl)]
    for n in order: layers[rank[n]].append(n)
    chains, adj = {}, []  # adj: 隣の段どうしの (上, 下)
    for i, (u, v) in enumerate(dag):
        if u == v or not fwd[i]: continue
        prev = u
        for r in range(rank[u] + 1, rank[v]):
            dmy = f'#d{i}_{r}'; layers[r].append(dmy); rank[dmy] = r; chains.setdefault(i, []).append(dmy)
            adj.append((prev, dmy)); prev = dmy
        adj.append((prev, v))
    up = {n: [] for L_ in layers for n in L_}; dn = {n: [] for L_ in layers for n in L_}
    for a, b in adj: dn[a].append(b); up[b].append(a)
    for it in range(8):  # 交わりを減らす：隣の段の並びの平均で並べ替える（上から下、下から上）
        rng = range(1, nl) if it % 2 == 0 else range(nl - 2, -1, -1)
        for r in rng:
            ref = layers[r - 1] if it % 2 == 0 else layers[r + 1]; nb = up if it % 2 == 0 else dn
            pos = {n: i for i, n in enumerate(ref)}
            cur = layers[r]
            key_ = {n: (sum(pos[m] for m in nb[n]) / len(nb[n]) if nb[n] else cur.index(n)) for n in cur}
            layers[r] = sorted(cur, key=lambda n: (key_[n], cur.index(n)))
    return rank, layers, dag, back, chains, up, dn


def _route_hits(P, rects, skip):
    for (x0, y0), (x1, y1) in zip(P, P[1:]):
        lo_x, hi_x, lo_y, hi_y = min(x0, x1), max(x0, x1), min(y0, y1), max(y0, y1)
        for k, r in rects.items():
            if k in skip: continue
            if lo_x < r[0] + r[2] - 2 and hi_x > r[0] + 2 and lo_y < r[1] + r[3] - 2 and hi_y > r[1] + 2: return True
    return False


def graph(d):
    """「a → b」や mermaid の flowchart を、段に分けて並べた箱と結ぶ線にする。向きは <!-- dir: TB --> か mermaid の 1 行目"""
    e, top, bot = frame(d)
    nodes, order, edges, dirn, warn = parse_graph(d['_chunk'])
    for w in warn: print('注意: graph：' + w)
    if not order: print('注意: graph：箱がありません。「a → b」の行か ```mermaid を書く'); return e
    if any(x['u'] == x['v'] for x in edges): print('注意: graph：自分に戻る線は描きません')
    rank, layers, dag, back, chains, up, dn = layered(order, edges)
    horiz = dirn in ('LR', 'RL'); nl = len(layers)
    nb_back = sum(1 for x in edges if (x['u'], x['v']) in back)
    main_len = W if horiz else bot - top        # 段が並ぶ向きの長さ
    cross_len = (bot - top if horiz else W) - (24 + 16 * nb_back if nb_back else 0)  # 戻る線の通り道を空ける
    has_sub = any(n['sub'] for n in nodes.values())
    nn = len(order)   # 箱が少ないほど字を大きく（20・16・14px）
    fsz, fsub = ('small', 'note') if nn <= 6 else ('note', 'mini') if nn <= 10 else ('mini', 'tiny')
    fpx = {'small': 20, 'note': 16, 'mini': 14, 'tiny': 12}
    need_w = max(max(_units(n['label']) * fpx[fsz], _units(n['sub']) * fpx[fsub] if n['sub'] else 0) + 40 for n in nodes.values())
    nlines = max(len(n['label'].split('\n')) for n in nodes.values())
    need_h = 28 + fpx[fsz] * 1.45 * nlines + (fpx[fsub] * 1.5 if has_sub else 0)
    gap_main = 64 if any(x['label'] for x in edges) else 48
    if horiz:
        bw = min(max(180, need_w), (main_len - gap_main * (nl - 1)) / nl, 280)
        bh = need_h
    else:
        bh = min(need_h, (main_len - gap_main * (nl - 1)) / nl)
        bw = max(180, min(need_w, 300))
    size_main = bw if horiz else bh; size_cross = bh if horiz else bw
    sep = 24 if horiz else 32
    gm = (main_len - size_main * nl) / max(1, nl - 1) if nl > 1 else 0
    gm = min(gm, 160 if horiz else 96)
    span_main = size_main * nl + gm * (nl - 1)
    m0 = (L if horiz else top) + (main_len - span_main) / 2
    widest = max(sum(size_cross if not n.startswith('#') else 6 for n in ly) + sep * (len(ly) - 1) for ly in layers)
    if widest > cross_len:
        k = cross_len / widest; size_cross *= k; sep *= k
        if horiz: bh = size_cross
        else: bw = size_cross
        if size_cross < need_h * .8 if horiz else size_cross < need_w * .8:
            print(f'注意: graph：箱が {len(order)} 個あり、字が入りきらないかもしれません。図を 2 枚に分けるか、向きを変える（<!-- dir: TB -->）')
    c0 = top if horiz else L
    sz = {n: (6 if n.startswith('#') else size_cross) for ly in layers for n in ly}
    # 位置：段の中は順を守り、つながる相手の真ん中へ寄せる（長い辺の仮の点は、出どころの高さに強く寄せる）
    pos = {}
    for ly in layers:
        tot = sum(sz[n] for n in ly) + sep * (len(ly) - 1); c = c0 + (cross_len - tot) / 2
        for n in ly: pos[n] = c + sz[n] / 2; c += sz[n] + sep
    src_of = {}
    for i, ch in chains.items():
        for dm in ch: src_of[dm] = dag[i][0]
    for it in range(12):
        rng = range(nl) if it % 2 == 0 else range(nl - 1, -1, -1)
        for r in rng:
            ly = layers[r]
            want, wt = [], []
            for n in ly:
                nb = up[n] + dn[n]
                if n in src_of: want.append(pos[src_of[n]]); wt.append(.5)   # 長い辺の仮の点は弱く（本物の箱の並びを先にまっすぐに）
                elif nb: want.append(sum(pos[m] for m in nb) / len(nb)); wt.append(1.0)
                else: want.append(pos[n]); wt.append(.5)
            gaps = [sz[a] / 2 + sep + sz[b] / 2 for a, b in zip(ly, ly[1:])]
            new = _pav(want, wt, gaps)
            lo = c0 + sz[ly[0]] / 2; hi = c0 + cross_len - sz[ly[-1]] / 2
            sh = max(0, lo - new[0]) - max(0, new[-1] - hi)
            for n, v in zip(ly, new): pos[n] = v + sh
    # 仕上げ：上の段の真ん中（中央値）にそろえて、まっすぐ続く線を本当にまっすぐにする
    def med(v):
        v = sorted(v); k = len(v)
        return v[k // 2] if k % 2 else (v[k // 2 - 1] + v[k // 2]) / 2
    tgt_of = {}
    for i, ch in chains.items():
        for dm in ch: tgt_of[dm] = dag[i][1]
    for down_pass in (True, False):   # 仮の点は使わない（線は仮の点を通らずに描く）。長い辺は出どころ・行き先の箱どうしで見る
        for r in (range(1, nl) if down_pass else range(nl - 2, -1, -1)):
            ly = [n for n in layers[r] if not n.startswith('#')]
            if not ly: continue
            want, wt = [], []
            for n in ly:
                nb = [src_of.get(m, m) for m in up[n]] if down_pass else [tgt_of.get(m, m) for m in dn[n]]
                if nb and (down_pass or not up[n]): want.append(med([pos[m] for m in nb])); wt.append(4.0)
                else: want.append(pos[n]); wt.append(3.0)
            new = _pav(want, wt, [size_cross + sep for _ in ly[1:]])
            lo = c0 + size_cross / 2; hi = c0 + cross_len - size_cross / 2
            sh = max(0, lo - new[0]) - max(0, new[-1] - hi)
            for n, v in zip(ly, new): pos[n] = round(v + sh, 1)
    real = [n for n in order]
    mn = min(pos[n] - size_cross / 2 for n in real); mx = max(pos[n] + size_cross / 2 for n in real)
    sh = c0 + (cross_len - (mx - mn)) / 2 - mn   # 図全体を真ん中へ
    for n in pos: pos[n] = round(pos[n] + sh, 1)
    rev = dirn in ('RL', 'BT')
    box = {}
    for n in order:
        r = rank[n]; mm = m0 + r * (size_main + gm)
        if rev: mm = (m0 + span_main) - (mm - m0) - size_main
        if horiz: box[n] = (mm, pos[n] - bh / 2, bw, bh)
        else: box[n] = (pos[n] - bw / 2, mm, bw, bh)
    # 箱
    rects = {}
    for n in order:
        x, y, w_, h_ = box[n]; nd = nodes[n]
        fill, tc, st = ('acc', 'bg', 'acc') if nd['key'] else ('surface', 'fg', 'line')
        rc = rect(x, y, w_, h_, fill, st, 1.5, radius=10 if nd['shape'] != 'rect' else 4)
        if nd['shape'] == 'ellipse': rc['shape'] = 'ellipse'
        rects[n] = rc; e.append(rc)
        if nd['sub']:
            sh_ = fpx[fsub] * 1.5; th_ = h_ - sh_ - 14
            e.append(text(x + 8, y + 6, w_ - 16, th_, nd['label'], fsz, tc, True, valign='bottom'))
            e.append(text(x + 8, y + 6 + th_ + 2, w_ - 16, sh_, nd['sub'], fsub, 'bg' if nd['key'] else 'mute', valign='top'))
        else:
            e.append(text(x + 8, y + 4, w_ - 16, h_ - 8, nd['label'], fsz, tc, True))
    # 線：まっすぐ → 最後の隙間で折る → 最初の隙間で折る … のうち、ほかの箱に当たらない最初のもの
    pa, pb = ('r', 'l') if horiz else ('b', 't')
    if rev: pa, pb = pb, pa
    def port(n, p):
        x, y, w_, h_ = box[n]
        return {'r': (x + w_, y + h_ / 2), 'l': (x, y + h_ / 2), 'b': (x + w_ / 2, y + h_), 't': (x + w_ / 2, y)}[p]
    solid = {n: box[n] for n in order}
    gapc = [(m0 + (r + 1) * (size_main + gm) - gm / 2) for r in range(nl - 1)]
    if rev: gapc = [(m0 + span_main) - (c - m0) for c in gapc]
    lo_c = min((b[1] if horiz else b[0]) for b in solid.values()); hi_c = max((b[1] + b[3] if horiz else b[0] + b[2]) for b in solid.values())
    lanes = {'hi': hi_c + 20, 'lo': lo_c - 20}
    plan = []  # (辺, 経路の種類, 使う隙間 or 回る側)
    for x in edges:
        u, v = x['u'], x['v']
        if u == v: continue
        if (u, v) in back: plan.append((x, 'around', 'hi')); continue
        a, b = port(u, pa), port(v, pb); ru, rv = rank[u], rank[v]
        if abs((a[1] - b[1]) if horiz else (a[0] - b[0])) < 1.5 and not _route_hits([a, b], solid, {u, v}): plan.append((x, 'straight', None)); continue
        gs = list(range(min(ru, rv), max(ru, rv))); pick = None
        for gi in ([gs[-1], gs[0]] + gs[1:-1]) if gs else []:
            bx = gapc[gi]
            P = [a, (bx, a[1]), (bx, b[1]), b] if horiz else [a, (a[0], bx), (b[0], bx), b]
            if not _route_hits(P, solid, {u, v}): pick = gi; break
        if pick is not None: plan.append((x, 'elbow', pick)); continue
        # どの隙間で折っても箱に当たる：箱の並びの外（下か上）を回る
        mid = (port(u, pa)[1] + port(v, pb)[1]) / 2 if horiz else (port(u, pa)[0] + port(v, pb)[0]) / 2
        plan.append((x, 'around', 'hi' if mid >= (lo_c + hi_c) / 2 else 'lo'))
    # 同じ隙間で折る線は、出どころごとに少しずらす（別の線が 1 本に重なって見分けられなくなるのを防ぐ）
    by_gap = {}
    for x, kind, gi in plan:
        if kind == 'elbow': by_gap.setdefault(gi, [])
        if kind == 'elbow' and x['u'] not in by_gap[gi]: by_gap[gi].append(x['u'])
    offs = {}
    for gi, srcs in by_gap.items():
        srcs.sort(key=lambda n: pos[n]); k = len(srcs); step = min(14, gm / (k + 1)) if k > 1 else 0
        for i, n in enumerate(srcs): offs[gi, n] = (i - (k - 1) / 2) * step * (-1 if rev else 1)
    nbad = 0
    for x, kind, gi in plan:
        u, v = x['u'], x['v']
        color = 'acc' if nodes[v]['key'] or x['thick'] else 'mute'
        sw = 3 if x['thick'] else 2
        common = dict(color=color, sw=sw, arrow=x['arrow'], dash=x['dash'], gap=6)
        if kind == 'around':
            q = ('b' if gi == 'hi' else 't') if horiz else ('r' if gi == 'hi' else 'l')
            a, b = port(u, q), port(v, q); ln_ = lanes[gi]; lanes[gi] += 16 if gi == 'hi' else -16
            lk = link(rects[u], rects[v], q, q, route='elbow', **common); lk['bend'] = round(ln_ - (a[1] if horiz else a[0]), 1)
            P = [a, (a[0], ln_), (b[0], ln_), b] if horiz else [a, (ln_, a[1]), (ln_, b[1]), b]
            if not (top - 4 <= ln_ <= bot + 4 if horiz else L - 4 <= ln_ <= R + 4): nbad += 1
        elif kind == 'straight':
            a, b = port(u, pa), port(v, pb); P = [a, b]
            lk = link(rects[u], rects[v], pa, pb, **common)
        else:
            a, b = port(u, pa), port(v, pb); bx = gapc[gi] + offs.get((gi, u), 0)
            P = [a, (bx, a[1]), (bx, b[1]), b] if horiz else [a, (a[0], bx), (b[0], bx), b]
            lk = link(rects[u], rects[v], pa, pb, route='elbow', **common)
            bend = bx - (a[0] if horiz else a[1]); half = ((b[0] - a[0]) if horiz else (b[1] - a[1])) / 2
            if abs(bend - half) > .5: lk['bend'] = round(bend, 1)
        e.append(lk)
        if x['label']:
            segs = list(zip(P, P[1:]))
            hz = [sg for sg in segs if abs(sg[0][1] - sg[1][1]) < .5 and abs(sg[0][0] - sg[1][0]) >= 56]
            if kind == 'elbow' and horiz and len(hz) == 2: sg = hz[1] if abs(hz[1][0][0] - hz[1][1][0]) >= 70 else hz[0]
            elif hz: sg = max(hz, key=lambda q: abs(q[0][0] - q[1][0])) if kind != 'elbow' else hz[0]
            else: sg = max(segs, key=lambda q: math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]))
            (x0, y0), (x1, y1) = sg; lw = _units(x['label']) * (13 if fsz == 'mini' else 15) + 12; lc = 'acc' if color == 'acc' else 'mute'
            if abs(y0 - y1) < .5: e.append(text((x0 + x1) / 2 - lw / 2, y0 - 22, lw, 20, x['label'], 'tiny' if fsz == 'mini' else 'mini', lc))
            else: e.append(text(x0 + 6, (y0 + y1) / 2 - 10, lw, 20, x['label'], 'tiny' if fsz == 'mini' else 'mini', lc, align='left'))
    if nbad: print(f'注意: graph：{nbad} 本の線が、ほかの箱をまたいでいます。行の順を入れ替えるか、図を分ける')
    return e


DIAGRAMS = dict(org=org, squads=squads, kpitree=kpitree, portfolio=portfolio,
                roadmap=roadmap, swimlane=swimlane, layers=layers, asistobe=asistobe, graph=graph)


def _inside(a, b, t=2):
    return a['x'] >= b['x'] - t and a['y'] >= b['y'] - t and a['x'] + a['w'] <= b['x'] + b['w'] + t and a['y'] + a['h'] <= b['y'] + b['h'] + t


def autogroup(els):
    """箱（色の付いた四角）と、その中の文字・帯を 1 つのまとまり（grp）にする。編集画面では 1 回目のクリックでまとめて選び、
    もう一度押すと中の 1 つを選ぶ。中の四角は、幅が外の 85% 以上なら外の箱の帯（見出しの帯など）として同じまとまりに入れ、
    それより細い四角（層の中の部品の札など）は別のまとまりにする。文字の無い大きな背景だけの箱はまとめない"""
    rects = [e for e in els if e.get('type') == 'box' and e.get('shape', 'none') != 'none' and not e.get('text') and e['w'] >= 24 and e['h'] >= 16]
    rects.sort(key=lambda r: r['w'] * r['h'])

    def parent(x):
        return next((r for r in rects if r is not x and _inside(x, r) and r['w'] * r['h'] > x['w'] * x['h']), None)

    def owner(r):
        p = parent(r)
        return owner(p) if p is not None and r['w'] >= 0.85 * p['w'] else r

    members = {}
    for r in rects:
        o = owner(r)
        if o is not r: members.setdefault(id(o), [o]).append(r)
    for t in els:
        if t.get('type') != 'box' or not t.get('text') or t.get('shape', 'none') != 'none': continue
        r = next((r for r in rects if _inside(t, r)), None)
        if r is None: continue
        o = owner(r); members.setdefault(id(o), [o]).append(t)
    for m in members.values():
        if len(m) < 2: continue
        g = 'g' + m[0]['id']
        for e in m: e['grp'] = g
    return els


# patterns.py の型の関数と同じ形（d, fig, els）にする。箱と中の文字はまとまり（grp）にする
PATTERNS = {k: (lambda fn: lambda d, fig, els: autogroup(fn(d)))(v) for k, v in DIAGRAMS.items()}
