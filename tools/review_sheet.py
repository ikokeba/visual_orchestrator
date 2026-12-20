#!/usr/bin/env python3
"""等倍で見比べるページ（見直しの「等倍と拡大」。visual-orchestrator/references/figure-craft.md §4）。

撮った図（PNG・JPG・SVG）を、置く大きさ（mm）で 1 枚の HTML に並べる。
- 白黒：ボタンで全部を白黒にする（色だけで分けていないか）
- 拡大：図を押すと 3 倍で開き、もう一度押すと戻る（部分ごとに見る）
- 物差し：50 mm の目盛り。画面の物差しと合うように画面の倍率を直すと、紙に刷った大きさで見られる

使い方：python3 tools/review_sheet.py 図1.png 図2.png … [--width-mm 180] [--out sheet.html] [--title 題]
  --width-mm は置く幅（論文 1 段は 85 前後、2 段は 175 前後、A4 の資料は 180 前後、スライド 1 枚は 254）。
画像はページに埋め込むので、HTML 1 つだけで開ける（ネットに出ない）。
Scientific-Figure-Design（qhy991、MIT）の見比べページの考え方を参考に、自分で書いた。
"""
import argparse, base64, html, mimetypes, pathlib, sys


def main():
    ap = argparse.ArgumentParser(description='等倍で見比べるページを作る')
    ap.add_argument('images', nargs='+'); ap.add_argument('--width-mm', type=float, default=180.0)
    ap.add_argument('--out', default='sheet.html'); ap.add_argument('--title', default='等倍で見比べる')
    a = ap.parse_args()
    cards = []
    for f in a.images:
        p = pathlib.Path(f)
        if not p.exists(): sys.exit(f'画像が無い：{f}')
        mt = mimetypes.guess_type(p.name)[0] or 'image/png'
        uri = f'data:{mt};base64,' + base64.b64encode(p.read_bytes()).decode()
        cards.append(f'<figure><img src="{uri}" alt="{html.escape(p.name)}" style="width:{a.width_mm}mm"><figcaption>{html.escape(p.name)}（幅 {a.width_mm:g} mm）</figcaption></figure>')
    ticks = ''.join(f'<i style="left:{k}mm;height:{"4mm" if k % 10 == 0 else ("3mm" if k % 5 == 0 else "2mm")}"></i>' + (f'<b style="left:{k}mm">{k}</b>' if k % 10 == 0 else '') for k in range(51))
    doc = f'''<!doctype html><html lang="ja"><meta charset="utf-8"><title>{html.escape(a.title)}</title>
<style>body{{margin:24px;font-family:"Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif;color:#18212d;background:#fff}}
h1{{font-size:20px;margin:0 0 8px}}.bar{{display:flex;gap:12px;align-items:center;margin:0 0 16px;font-size:14px}}button{{font:inherit;padding:6px 12px;border:1px solid #9aa6b6;border-radius:6px;background:#fff;cursor:pointer}}
.ruler{{position:relative;width:50mm;height:9mm;border-bottom:1px solid #18212d;margin:0 0 20px}}.ruler i{{position:absolute;bottom:0;width:1px;background:#18212d}}.ruler b{{position:absolute;bottom:4.5mm;font-size:10px;transform:translateX(-50%);font-weight:400}}
figure{{margin:0 0 28px}}figure img{{display:block;border:1px solid #dde2e9;cursor:zoom-in}}figcaption{{font-size:13px;color:#5a6677;margin-top:4px}}
body.gray img{{filter:grayscale(1)}}figure.big img{{width:auto!important;max-width:none;transform-origin:top left;cursor:zoom-out}}figure.big{{overflow:auto}}</style>
<h1>{html.escape(a.title)}</h1>
<div class="bar"><button id="g">白黒にする</button><span>図を押すと 3 倍。もう一度押すと戻る。下の目盛りが 50 mm になるように画面の倍率を合わせると、刷った大きさで見られる。</span></div>
<div class="ruler">{ticks}</div>
{''.join(cards)}
<script>
document.getElementById('g').onclick=e=>{{const on=document.body.classList.toggle('gray');e.target.textContent=on?'色に戻す':'白黒にする'}};
document.querySelectorAll('figure img').forEach(im=>im.onclick=()=>{{const f=im.parentElement,big=f.classList.toggle('big');im.style.width=big?(parseFloat(im.dataset.w||im.style.width)*3)+'mm':(im.dataset.w||im.style.width);if(big)im.dataset.w=im.dataset.w||'{a.width_mm}mm'}});
</script></html>'''
    pathlib.Path(a.out).write_text(doc, encoding='utf-8')
    print(f'書いた：{a.out}（図 {len(cards)} 枚・幅 {a.width_mm:g} mm）')


if __name__ == '__main__': main()
