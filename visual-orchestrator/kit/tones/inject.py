# kit/tones/inject.py  使い方: python3 -I inject.py page.html editorial.css moves.css --out page.html（kit/slides/make.py も使う）
import sys, pathlib
a = sys.argv[1:]; out = a[a.index('--out') + 1]; a = a[:a.index('--out')]
page, csss = a[0], a[1:]
s = pathlib.Path(page).read_text(encoding="utf-8")
css = '\n'.join(pathlib.Path(c).read_text(encoding="utf-8") for c in csss)
blk = f'<style id="tone">\n{css}\n</style>\n'
if 'tone-sketch' in css:  # 手描きの揺れる線のフィルター
    blk += ('<svg width="0" height="0" style="position:absolute" aria-hidden="true">'
            '<filter id="tone-sketch" filterUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="6000">'
            '<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7"/>'
            '<feDisplacementMap in="SourceGraphic" scale="3.2"/></filter></svg>\n')
if 'id="tone"' in s:
    raise SystemExit('すでにトーンが入っている。組み立て直してから差し込む')
i = s.index('</style>') + len('</style>')
pathlib.Path(out).write_text(s[:i] + "\n" + blk + s[i:], encoding="utf-8")
