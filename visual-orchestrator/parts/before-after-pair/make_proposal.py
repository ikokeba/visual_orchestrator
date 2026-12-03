import re, json, copy, io, base64, importlib.util
from PIL import Image
spec = importlib.util.spec_from_file_location('pt', '/tmp/claude-0/lay/deck/patterns.py'); pt = importlib.util.module_from_spec(spec); spec.loader.exec_module(pt)
after = json.load(open('after.json', encoding='utf-8'))
deck = {k: v for k, v in after.items() if k != 'slides'}; deck['assets'] = dict(after['assets'])
deck['title'] = '見どころの書き方を、ページの役割で変える'; deck['file'] = 'annot-styles'; deck['footer'] = '見どころの書き方の試作（v5 分析報告で試す）'
pt.DECK = deck
def asset(path):
    im = Image.open(path).convert('RGB'); im = im.resize((1280, 720)); b = io.BytesIO(); im.save(b, 'JPEG', quality=85)
    aid = 'x' + pt.uid(); deck['assets'][aid] = 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode(); return aid
def img(aid, alt): return dict(id=pt.uid(), type='image', asset=aid, ar=16 / 9, alt=alt, fit='contain', credit='', x=0, y=0, w=10, h=10)
def title(t): b = pt.box(pt.M, 40, pt.W - 2 * pt.M, 92, t, size='lead', bold=True, valign='middle'); b['ph'] = 'title'; return b
def band(s, text):
    b = pt.box(pt.M, 634, pt.W - 2 * pt.M, 30, '出典　' + text, size='note', color='mute', valign='middle'); b['ph'] = 'source'; s['els'] += [pt.rule(pt.M, 626, pt.W - 2 * pt.M), b]
def slide(lay, els, notes=''): return dict(id=pt.uid(), layout=lay, notes=notes, els=els)
S = []
# 表紙
k = pt.box(96, 196, 1000, 44, '試作 ・ 2026 年 11 月', size='small', color='acc', bold=True); k['ph'] = 'kicker'
t = pt.box(96, 244, 1088, 180, '見どころの書き方を、ページの役割で変える', size='title', valign='bottom'); t['ph'] = 'title'
S.append(slide('title', [k, t], '番号の丸をすべてのページに付けると単調になる、という指摘への案。'))
# 書き方の一覧
rows = [['書き方', '向くページ', '目線', '試作'],
        ['一点の注記（図の上に直接書く）', '結論を支える要の根拠', 'コンサル', '1 枚目'],
        ['強調と薄め（見ない所を薄くする）', '候補や行が多い図・表', 'コンサル', '1・3 枚目'],
        ['差を示す（前 → 後、括弧）', '2 つを比べるページ', '両方', '3 枚目'],
        ['数値の帯（図の下に値だけ並べる）', '同じ形が続く付録', '研究者', '2 枚目'],
        ['読み方を添える', 'その形の図が初めて出るページ', '研究者', '4 枚目'],
        ['番号つきの読み取り', '見る所が 3 つあり、ばらばらの図', '研究者', '今のまま'],
        ['何も足さない', '処理の流れの図・章の扉', '両方', '今のまま']]
s = slide('p-table', [title('見どころの書き方は 7 つ。番号の丸はその 1 つにすぎない')] + pt.table(dict(items=rows), None, []))
band(s, '今回の試作 ／ 例は v5 分析報告（全体 168 枚）'); S.append(s)
# 決め方
rows = [['問い', '答え', '書き方'],
        ['① ページの役割は？', '方法の説明・章の扉', '何も足さない'],
        ['', '付録（同じ形の図が続く）', '数値の帯'],
        ['② 見る所はいくつ？', '1 か所', '一点の注記（＋薄め）'],
        ['', '2 か所（比べる）', '差を示す・強調と薄め'],
        ['', '3 か所（ばらばら）', '番号つきの読み取り'],
        ['③ その図の形は初めて？', 'はい', '読み方を 1 回だけ添える（2 回目からはノートへ）'],
        ['混ぜ方の決まり', '全体を通して', '番号の丸は全体の 2 割まで。同じ書き方は 3 枚まで続ける']]
s = slide('p-table', [title('どの書き方にするかは、3 つの問いで決める')] + pt.table(dict(items=rows), None, []))
band(s, '今回の試作 ／ 「2 割まで」「3 枚まで」は目安で、ka さんの判断で変えられる'); S.append(s)
# 変更前と後
C = [('要の根拠：番号 3 つから、一点の注記と薄めへ（コンサル）', '番号つきの読み取り 3 つ。目が 3 か所に散る', '右の図に「約 2/3」「≈ 0」を直接。左は薄める', 46),
     ('繰り返しの付録：番号から、数値の帯へ（研究者）', '同じ形の図に、毎回番号と読み取り', 'SBP・DBP の MAE 4 つだけ。比較の基準を 1 行', 106),
     ('結果の表：番号から、行の強調と差へ（コンサル）', '表の上に番号の丸', '比べる 2 行を残して他は薄め、MAE の差を 1 行', 119),
     ('初めて出る図の形：読み方を 1 回だけ添える（研究者）', '数値の段と図だけ。線の意味は書いていない', '図の下に、ME・一致限界・軸の定義を 2 行', 29)]
for i, (tt, b, a, p) in enumerate(C):
    fb, fa = img(asset(f'/tmp/claude-0/lay/an_b/0{i}.png'), '変更前'), img(asset(f'/tmp/claude-0/lay/an_a/0{i}.png'), '変更後')
    els = pt.pair(dict(items=[['変更前'], ['変更後']]), None, [fb, fa]); cw = (pt.W - 2 * pt.M - 40) / 2
    els += [pt.box(pt.M, 540, cw, 60, b, size='small', color='mute'), pt.box(pt.M + cw + 40, 540, cw, 60, a, size='small', bold=True, color='acc')]
    s = slide('p-pair', [title(tt)] + els)
    band(s, f'v5 分析報告（全体）p.{p} ／ 変更後の全体は次のページ以降'); S.append(s)

# 用語：対応表と、指標の定義
rows = [['今の言い方', '論文での呼び方', '種類'],
        ['外れの平均', 'MAE（平均絶対誤差）', '一般の指標'],
        ['ずれの平均', 'ME（平均誤差）', '一般の指標'],
        ['ばらつき', 'SD（誤差の標準偏差）', '一般の指標'],
        ['95% の幅', '95% 一致限界（ME ± 1.96 SD）', '一般の指標'],
        ['変化を追う力', 'ΔBP の相関係数 r（Pearson）', '一般の指標'],
        ['読み・本当の値', 'カフ測定値・真値', '物理量'],
        ['最高・最低血圧', 'SBP・DBP（mmHg）', '物理量'],
        ['計算の重さ', '推論時間（P2 を 1 とした比）', '物理量'],
        ['較正のずれ', '較正オフセット誤差', '独自：式で定義'],
        ['人どうし・人の中の差', '被験者間分散・被験者内分散', '独自：式で定義']]
s = slide('p-table', [title('用語：独自の言い方をやめ、論文の指標名と物理量で書く')] + pt.table(dict(items=rows), None, []))
band(s, '元の報告の用語集 p.162〜167 ／ 「独自」は報告の中で定めたもので、次のページに式を置く'); S.append(s)
L = ('ME = (1/N) Σ eₙ\n'
     'SD = √[ Σ (eₙ − ME)² / (N − 1) ]\n'
     'MAE = (1/N) Σ |eₙ|\n'
     '95% 一致限界 = ME ± 1.96 SD')
R = ('ΔBP：Δy(t) = y(t) − y(t₀)\n'
     'e(t) = e(t₀) + [ Δŷ(t) − Δy(t) ]\n'
     '　　= 較正オフセット誤差 + ΔBP 誤差\n'
     'Var(e) = Var(ēᵢ) + Meanᵢ Var(eᵢ)\n'
     '　　= 被験者間分散 + 被験者内分散\n'
     'r = Pearson( Δy, Δŷ )')
cw = (pt.W - 2 * pt.M - 40) / 2
els = [title('指標の定義：独自に定めた 2 つは、誤差を分ける式で示す'),
       pt.rule(pt.M, 164, cw, 'fg', 2), pt.rule(pt.M + cw + 40, 164, cw, 'fg', 2),
       pt.box(pt.M, 172, cw, 34, '一般の指標（e = 推定値 ŷ − 真値 y、mmHg）', size='small', bold=True, valign='middle'),
       pt.box(pt.M + cw + 40, 172, cw, 34, 'この報告で定めた指標（t₀ = 較正の時点）', size='small', bold=True, color='acc', valign='middle'),
       pt.box(pt.M, 216, cw, 400, L, size='body'), pt.box(pt.M + cw + 40, 216, cw, 400, R, size='body')]
s = slide('p-pair', els, 'N は誤差を数えた窓の数。i は被験者、ēᵢ は被験者 i の誤差の平均。')
band(s, '元の報告の用語集 p.163 ／ 右の式は用語集の説明から起こしたもの。元のコードとの照合はまだ'); S.append(s)
# 変更後のスライド（実物）
sec = pt.box(96, 290, 1088, 130, '変更後のスライド（4 枚）', size='title', valign='middle'); sec['ph'] = 'title'
S.append(slide('section', [pt.box(96, 230, 300, 56, '付録', size='h'), sec]))
S += [copy.deepcopy(x) for x in after['slides']]
deck['slides'] = S
used = set(re.findall(r'"asset": "([^"]+)"', json.dumps(S))); deck['assets'] = {k: v for k, v in deck['assets'].items() if k in used}
json.dump(deck, open('prop/annot-styles.json', 'w', encoding='utf-8'), ensure_ascii=False)
print(len(S))
