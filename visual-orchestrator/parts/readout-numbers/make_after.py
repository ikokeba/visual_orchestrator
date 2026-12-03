import json, copy, importlib.util
spec = importlib.util.spec_from_file_location('pt', '/tmp/claude-0/lay/deck/patterns.py'); pt = importlib.util.module_from_spec(spec); spec.loader.exec_module(pt)
src = json.load(open('/tmp/claude-0/v5full/deck.json', encoding='utf-8'))
deck = {k: v for k, v in src.items() if k != 'slides'}; deck['title'] = '見どころの書き方の試作'; deck['file'] = 'annot-after'
box = pt.box
def F(name, x, y, w, h, **params): return dict(id=pt.uid(), type='fig', name=name, params=params, x=x, y=y, w=w, h=h)
def base(i):
    s = copy.deepcopy(src['slides'][i])
    keep = [e for e in s['els'] if e.get('ph') in ('title', 'source') or e['type'] in ('image',) or (e['type'] == 'fig' and e.get('name') not in ('mark', 'num'))]
    keep += [e for e in s['els'] if e['type'] == 'line' and abs(e['y'] + 6 - 626) < 2]
    s['els'] = keep; s['notes'] = ''; return s
def NOTE(x, y, w, h, t, color='acc', size='small', bold=True, align='left'): return box(x, y, w, h, t, size=size, color=color, bold=bold, align=align, valign='middle')
out = []

# 1 要の根拠：一点の注記＋強調と薄め＋差の括弧（コンサルの目線）
s = base(45); img = next(e for e in s['els'] if e['type'] == 'image')
img.update(x=64, y=150, w=1152, h=430)  # 図を大きく（読み取りの段をなくした分）
bx, by, bw, bh = pt.fitbox(img); k = bw / 801  # 元の撮影（幅 801）からの倍率
X = lambda ox: bx + (ox - 239.5) * k; Y = lambda oy: by + (oy - 164) * k
s['els'] += [F('veil', X(240), Y(164), X(632) - X(240), Y(462) - Y(164), opacity=.7),          # 左の図は薄める（今の話は右の図）
             NOTE(X(812) + 2, Y(330), X(855) - X(812) - 4, 60, '約\n2/3', color='bg', size='small', align='center'),   # 棒の中に直接書く
             NOTE(X(690), Y(340), X(770) - X(690), 40, '≈ 0', size='small', align='center')]
s['els'] = [e for e in s['els'] if not (e['type'] == 'line' and e is not None and False)]
out.append(s)

# 2 繰り返しの付録：数値の帯（研究者の目線）。番号も読み取りも付けない
s = base(105); img = next(e for e in s['els'] if e['type'] == 'image')
bx, by, bw, bh = pt.fitbox(img)
cx = [300, 540, 775, 1010]; lab = ['基本・最高', '応用・最高', '基本・最低', '応用・最低']; val = ['10.77', '10.85', '7.51', '6.93']
y0 = by + bh + 22
s['els'].append(pt.rule(pt.M, y0, pt.W - 2 * pt.M, 'fg', 2))
for i in range(4):
    s['els'] += [box(cx[i] - 110, y0 + 10, 220, 28, '外れ（' + lab[i] + '）', size='note', color='mute', align='center'),
                 dict(id=pt.uid(), type='fig', name='num', params=dict(text=val[i], unit='mmHg', color='acc' if i == 0 else 'fg', align='center'), x=cx[i] - 110, y=y0 + 40, w=220, h=56)]
s['els'].append(box(pt.M, y0 + 104, pt.W - 2 * pt.M, 30, '起点の P2-obs-free（最高・基本 10.86）とほぼ同じ', size='small', color='fg'))
out.append(s)

# 3 結果の表：強調（行の帯）＋差の注記。番号は付けない
s = base(118)
s['els'] += [F('veil', 64, 300, 1152, 58, opacity=.6), F('veil', 64, 418, 1152, 116, opacity=.6),   # R1-attr と run1・truecal を薄める
             F('frame', 733, 258, 46, 30, color='acc'), F('frame', 733, 374, 46, 30, color='acc'),
             F('leader', 756, 288, 1, 86, x1=0, y1=0, x2=0, y2=1, color='acc'),
             NOTE(820, 548, 396, 40, 'カフ 1 回で、最高の外れは 8.60 → 2.43', align='right')]
out.append(s)

# 4 初めて出る図の形：読み方を図のすぐ下に短く（研究者の目線）。数値の段はそのまま
s = copy.deepcopy(src['slides'][28]); s['notes'] = ''
s['els'] = [e for e in s['els'] if not (e['type'] == 'fig' and e.get('name') == 'mark')]
s['els'] += [NOTE(596, 532, 620, 26, '読み方　━ 平均のずれ　┅ 95% の幅　・点 1 つが測定 1 本', size='note', color='mute', bold=False),
             NOTE(596, 560, 620, 26, '縦：読み − 本当の値。0 より下なら、カフが低く読んでいる', size='note', color='mute', bold=False)]
out.append(s)

# 用語を論文の呼び方にそろえる（terms.py の対応表）
FIX = {'カフで較正した試行では、誤差の 5〜7 割が「較正のときのずれ」': 'カフ較正の試行では、SBP 誤差の分散の 5〜7 割が較正オフセット誤差',
       '出典\u3000元の報告 p.44 ／ 上腕の最高血圧・1 本目 ／ シミュレーション': '出典\u3000元の報告 p.44 ／ 上腕 SBP・基本テスト ／ シミュレーション',
       'P4-obs-free-rec：外れの平均は最高 10.77・最低 7.51 mmHg（基本テスト）': 'P4-obs-free-rec の MAE は、基準の P2-obs-free と変わらない（SBP 10.77 mmHg）',
       '起点の P2-obs-free（最高・基本 10.86）とほぼ同じ': '比較の基準 P2-obs-free（SBP・基本テスト MAE 10.86 mmHg）と差は 0.1 mmHg 未満',
       'R1 はカフ 1 回で外れ 2.4 mmHg。○ の試行のなかで最も良い組の 1 つ': 'R1 はカフ較正 1 回で、SBP の MAE が 8.60 から 2.43 mmHg に下がる',
       'カフ 1 回で、最高の外れは 8.60 → 2.43': 'R1-free → R1-cuff：SBP の MAE −6.17 mmHg',
       'カフの読みは、最高血圧を 6.5 低く、最低血圧を 6.5 高く出す': 'カフ測定値は真値より SBP を低く、DBP を高く測る（ME −6.5・+6.5 mmHg）',
       '最高血圧のずれ（平均）': 'SBP の ME', '最低血圧のずれ（平均）': 'DBP の ME', '読み − 本当の値': 'カフ測定値 − 真値',
       '最高血圧のばらつき（SD）': 'SBP の誤差の SD', '最低血圧は 2.5': 'DBP は 2.5 mmHg',
       '出典\u3000元の報告 p.28 ／ n = 3,950 本（カフの読み） ／ シミュレーション': '出典\u3000元の報告 p.28 ／ n = 3,950 回（カフ測定） ／ シミュレーション',
       '読み方\u3000━ 平均のずれ\u3000┅ 95% の幅\u3000・点 1 つが測定 1 本': 'Bland–Altman 図\u3000━ ME\u3000┅ 95% 一致限界（ME ± 1.96 SD）\u3000・1 点 = 1 測定',
       '縦：読み − 本当の値。0 より下なら、カフが低く読んでいる': '縦軸：カフ測定値 − 真値（負ならカフが低く測る）。横軸：両者の平均'}
LAB = {'外れ（基本・最高）': 'SBP MAE（基本）', '外れ（応用・最高）': 'SBP MAE（応用）', '外れ（基本・最低）': 'DBP MAE（基本）', '外れ（応用・最低）': 'DBP MAE（応用）'}
FIX.update(LAB)
miss = set(FIX)
for s in out:
    for e in s['els']:
        if e['type'] == 'box' and e.get('text') in FIX: miss.discard(e['text']); e['text'] = FIX[e['text']]
assert not miss, miss
deck['slides'] = out
json.dump(deck, open('/tmp/claude-0/annot/after.json', 'w', encoding='utf-8'), ensure_ascii=False)
bdeck = {k: v for k, v in src.items() if k != 'slides'}; bdeck['slides'] = [copy.deepcopy(src['slides'][i]) for i in (45, 105, 118, 28)]
json.dump(bdeck, open('/tmp/claude-0/annot/before.json', 'w', encoding='utf-8'), ensure_ascii=False)
print('ok')
