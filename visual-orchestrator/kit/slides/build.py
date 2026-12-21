#!/usr/bin/env python3
"""スライドの HTML を組み立てる。
使い方: python3 build.py <deck.json> --out page.html [--figs 図.js …] [--standalone]
 --standalone なし：Artifact に載せる形（<html> などを含まない中身だけ）
 --standalone あり：そのまま開ける 1 枚の HTML
deck.json の形は README.md を参照。"""
import argparse,base64,json,pathlib,sys
here=pathlib.Path(__file__).resolve().parent
ap=argparse.ArgumentParser();ap.add_argument('deck');ap.add_argument('--out',required=True);ap.add_argument('--figs',nargs='*',default=[]);ap.add_argument('--standalone',action='store_true')
a=ap.parse_args()
deck=json.loads(pathlib.Path(a.deck).read_text(encoding='utf-8'))
css=(here/'deck.css').read_text(encoding='utf-8')
# 3D・動く図の静止画（poster）は HTML に埋め込む。手元のファイルを直接開いても、PPTX の書き出しで読めるように
base=pathlib.Path(a.out).resolve().parent
for s in deck.get('slides',[]):
    for e in s.get('els',[]):
        p=e.get('poster') if e.get('type')=='embed' else None
        if p and not p.startswith(('data:','http:','https:')) and (base/p).is_file():
            kind={'.jpg':'jpeg','.jpeg':'jpeg','.svg':'svg+xml'}.get((base/p).suffix.lower(),'png')
            e['poster']=f'data:image/{kind};base64,'+base64.b64encode((base/p).read_bytes()).decode()
# 型の部品（番号の丸 mark など）は必ず入れる。無いと「図「mark」がありません」と出る（2026-12-21、試しのページで起きた）
figs=[str(here/'figs_patterns.js')]+[f for f in a.figs if pathlib.Path(f).resolve()!=(here/'figs_patterns.js').resolve()]
dbs=here.parent/'dbsave'
srcs=[(dbs/'overwrite.js').read_text(encoding='utf-8'),(dbs/'dbsave.js').read_text(encoding='utf-8'),(dbs/'deck_share.js').read_text(encoding='utf-8'),(here/'deck.js').read_text(encoding='utf-8'),(here/'chart.js').read_text(encoding='utf-8'),(here/'editor.js').read_text(encoding='utf-8'),(here/'vendor'/'pptxgen.bundle.js').read_text(encoding='utf-8'),(here/'pptx_export.js').read_text(encoding='utf-8'),(here/'chart_pptx.js').read_text(encoding='utf-8'),(here.parent/'biosig.js').read_text(encoding='utf-8'),(here/'figs_biosig.js').read_text(encoding='utf-8'),(here.parent/'glyphs.js').read_text(encoding='utf-8'),(here/'figs_glyphs.js').read_text(encoding='utf-8')]+[pathlib.Path(f).read_text(encoding='utf-8') for f in figs]+[(here/'explode.js').read_text(encoding='utf-8'),'VK.boot();']
for s in srcs:
    if '</script' in s.lower(): sys.exit('スクリプトに </script が含まれています')
js=json.dumps(deck,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
title=deck.get('title','スライド').replace('<','&lt;')
font='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&display=swap">'
body=('<script type="application/json" id="vk-deck">'+js+'</script>\n'+'\n'.join('<script class="vk-src">'+s+'</script>' for s in srcs)+'\n')
if a.standalone:
    page=('<!doctype html>\n<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>'+title+'</title>'+font+'<style id="vk-css">'+css+'</style></head><body>\n'+body+'</body></html>\n')
else:
    page=('<title>'+title+'</title>\n'+font+'\n<style id="vk-css">'+css+'</style>\n'+body)
out=pathlib.Path(a.out);out.write_text(page,encoding='utf-8')
print(f'{out} {len(page.encode())/1024:.0f} KB ・ スライド {len(deck.get("slides",[]))} 枚')
