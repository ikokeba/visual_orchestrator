import json, pathlib
R = pathlib.Path('/mnt/project-files/famous-papers/report')
fields = [('bio','生体信号・医療計測'),('life','生命科学・神経'),('ai','機械学習・AI'),('robot','ロボット・制御'),('signal','信号処理・情報'),('physics','物理'),('brain','脳・認知科学')]
papers = [(1,'Pan & Tompkins','1985','QRS 検出','bio','動く部品'),(2,'Mukkamala ほか','2015','脈波の伝わる時間と血圧','bio','つまみ'),(3,'Bland & Altman','1986','2 つの測り方の一致','bio','動く部品'),
 (4,'Hodgkin & Huxley','1952','神経の活動電位','life','つまみ'),(5,'Michaelis & Menten','1913','酵素反応の速さ','life','つまみ'),
 (6,'LeCun ほか','1998','畳み込みネット','ai','動く部品'),(7,'Vaswani ほか','2017','Transformer（注意）','ai','動く部品'),
 (8,'Kalman','1960','カルマンフィルタ','robot','つまみ'),(9,'Durrant-Whyte & Bailey','2006','SLAM','robot','切り替え'),
 (10,'Shannon','1949','標本化定理','signal','つまみ'),(11,'Cooley & Tukey','1965','FFT','signal','動く部品'),
 (12,'Einstein','1905','ブラウン運動','physics','つまみ'),(13,'Lorenz','1963','カオス','physics','つまみ'),(14,'Hubel & Wiesel','1962','視覚野の方位選択性','brain','つまみ')]
head = '''<title>動く論文レポート</title>
<meta name="claude:viewport-fit-sides" content="cover">
<style>
/* 設計：読み物を 1 本の縦のページにし、つまみで結果が変わる部品を論文ごとに置く。色は青と橙の 2 色、書体は游ゴシック系の既定 */
:root{--bg:#fbfbf9;--fg:#1f2430;--mute:#5d6676;--line:#d9dce3;--surface:#f1f2f5;--acc:#1d5fa8;--acc2:#c4561a;--warn:#b45309;--ok:#15803d}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#14171d;--fg:#e8eaf0;--mute:#9aa3b2;--line:#2e3441;--surface:#1c212a;--acc:#6aa8ee;--acc2:#f08a4b;--warn:#f0b04b;--ok:#5fcf86;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#14171d;--fg:#e8eaf0;--mute:#9aa3b2;--line:#2e3441;--surface:#1c212a;--acc:#6aa8ee;--acc2:#f08a4b;--warn:#f0b04b;--ok:#5fcf86;color-scheme:dark}
html{scroll-behavior:smooth;scroll-padding-top:64px}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{background:var(--bg);color:var(--fg);font-family:"Noto Sans JP","Hiragino Sans","Yu Gothic",system-ui,sans-serif;line-height:1.8}
body::before{content:"";position:fixed;inset:0 0 auto;height:env(safe-area-inset-top,0px);z-index:10;background:var(--bg)}
.wrap{max-width:860px;margin:0 auto;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
.top{padding-block:2.4rem 1.2rem}
.top h1{font-size:clamp(1.7rem,5vw,2.4rem);line-height:1.3;margin:0 0 .6rem}
.top p{margin:.4rem 0;color:var(--mute)}
.top .lead{color:var(--fg);font-size:1.05rem}
nav.toc{position:sticky;top:env(safe-area-inset-top,0px);z-index:9;background:var(--bg);border-bottom:1px solid var(--line)}
nav.toc .wrap{display:flex;gap:.4rem;overflow-x:auto;padding-block:.5rem}
nav.toc a{flex:none;padding:.35rem .8rem;border-radius:999px;border:1px solid var(--line);color:var(--fg);text-decoration:none;font-size:.9rem;white-space:nowrap}
nav.toc a:hover,nav.toc a:focus-visible{border-color:var(--acc);color:var(--acc);outline:none}
.index{margin:1.6rem 0 2.4rem;overflow-x:auto}
.index table{border-collapse:collapse;width:100%;min-width:560px;font-size:.92rem}
.index th{font-weight:600;text-align:left;border-top:2px solid var(--fg);border-bottom:1px solid var(--fg);padding:.4rem .6rem}
.index td{padding:.4rem .6rem;border-bottom:1px solid var(--line)}
.index tr:last-child td{border-bottom:2px solid var(--fg)}
.index a{color:var(--acc)}
.index .kind{font-size:.8rem;border:1px solid var(--acc2);color:var(--acc2);border-radius:4px;padding:0 .4em;white-space:nowrap}
.field-sep{margin:3rem 0 1rem;padding-top:1rem;border-top:3px solid var(--fg)}
.mathblock{display:block;margin:.6rem 0;padding:.7rem .9rem;background:var(--surface);border:1px solid var(--line);border-radius:8px;overflow-x:auto}
.mathblock math,.mathin math{font-family:"Latin Modern Math","STIX Two Math","Cambria Math","Noto Serif JP",math,serif;font-size:1.12em}
.mathblock math{display:block math}
.foot{padding-block:2rem 3rem;color:var(--mute);font-size:.9rem;border-top:1px solid var(--line);margin-top:2rem}
.foot p{margin:.4rem 0}
</style>'''
body = ['<header class="top"><div class="wrap"><h1>動く論文レポート</h1><p class="lead">各分野の古典 14 本を、図とつまみで読む。グラフは論文の図を貼らず、すべて自前の計算で描き直しています。</p><p>つまみのある 7 本（Hodgkin–Huxley・Michaelis–Menten・Kalman・Shannon・Einstein・Lorenz・Hubel–Wiesel）は、値を動かすと結果がその場で変わります。ほかの 7 本にも、軽く動かせる部品か切り替えを付けました。シミュレーションの値には、その旨を書いています。各論文は、入口の絵 → 困りごと → 方法 → 自分で動かす → 再現の結果 → 限界 → 文献の順です。</p></div></header>']
body.append('<nav class="toc" aria-label="分野"><div class="wrap">' + ''.join(f'<a href="#field-{k}">{n}</a>' for k,n in fields) + '</div></nav>')
rows = ''.join(f'<tr><td>{k}</td><td><a href="#k{k}">{a}</a></td><td>{y}</td><td>{t}</td><td><span class="kind">{kind}</span></td></tr>' for k,a,y,t,f,kind in papers)
body.append(f'<main class="wrap"><div class="index"><table><thead><tr><th>#</th><th>論文</th><th>年</th><th>内容</th><th>動かせる部分</th></tr></thead><tbody>{rows}</tbody></table></div>')
files = {}
for f,n in fields:
    import subprocess
    subprocess.run(['node','/mnt/project-files/famous-papers/report/tex2mathml.js',str(R/f/'section.html'),f'/tmp/claude-0/rep/{f}.math.html'],check=True)
    s = open(f'/tmp/claude-0/rep/{f}.math.html',encoding='utf-8').read()
    body.append(s)
    for p in sorted((R/f/'img').glob('*.png')):
        files['img/'+p.name] = str(p)
body.append('<footer class="foot"><p>図はすべて、このレポートの作成時に自前の計算（Python・JavaScript）で描き直したもの。論文の図は貼っていません。シミュレーションの条件は各節の「再現の結果」と、同じ内容のスライド版の出典の帯に書いています。</p><p>参照した事実の出どころは、分野ごとの作業メモ（famous-papers の各フォルダの notes.md）にまとめています。</p></footer></main>')
html = head + '\n' + '\n'.join(body)
out = pathlib.Path('/tmp/claude-0/rep/report.html'); out.write_text(html, encoding='utf-8')
json.dump(files, open('/tmp/claude-0/rep/files.json','w'))
print(len(html), len(files))

# 公開用のフォルダ final/ に書き出す（index.html と img/）。前の版は index-13.html に残す
import shutil
F = R / 'final'
if (F / 'index.html').exists() and not (F / 'index-13.html').exists():
    shutil.copy(F / 'index.html', F / 'index-13.html')
(F / 'img').mkdir(exist_ok=True)
for k, v in files.items():
    shutil.copy(v, F / k)
shutil.copy(out, F / 'index.html')
print('final/index.html', (F / 'index.html').stat().st_size)
