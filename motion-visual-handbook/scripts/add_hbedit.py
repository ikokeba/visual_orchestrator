#!/usr/bin/env python3
"""add_hbedit.py — 組み立て済みの 1 本の HTML（レポートなど。build.mjs を通らないページ）に、編集モード（hbedit.js・hbedit.css）を差し込む。

  python3 add_hbedit.py page.html --out page-edit.html --config report_hbedit.js [--css report_hbedit.css] [--docid ID] [--no-db]

- handbook（build.mjs が作るページ）には要らない。build.mjs が同じものを自動で入れる（--no-edit で外す）。
- --config：window.HB_CONFIG = {…} を書いた JS（場所の決まり。hbedit.js の冒頭の CFG の説明）。レポート側で持つ。
- --css：色の対応（--hb-ink など。hbedit.css の冒頭）や、編集中だけの調整。
- 保存のための「元の姿」：このページは本文を JS で描かないので、元の HTML まるごとを <template id="hb-orig"> に入れておく
  （中のスクリプトは動かない）。「HTML で保存」はこれを元に、直した記録（#hb-edits）を付けて書き出す。開くと同じ見た目になる。
  ページが大きいと、その分だけファイルが倍近くになる（1 MB 前後なら問題ない）。
- 2 回かけても同じ結果（前の差し込みは消してからやり直す）。
"""
import argparse, pathlib, re, sys

HERE = pathlib.Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument('page'); ap.add_argument('--out'); ap.add_argument('--config'); ap.add_argument('--css')
ap.add_argument('--docid', default=''); ap.add_argument('--no-db', action='store_true')
a = ap.parse_args()
src = pathlib.Path(a.page).read_text(encoding='utf-8')

# 前の差し込みを外す
src = re.sub(r'<!-- hbedit:begin -->.*?<!-- hbedit:end -->\n?', '', src, flags=re.S)
if '<template' in src:
    sys.exit('ページに <template> がある。元の姿を <template> に入れるので、入れ子にできない')
if '</template' in src or re.search(r'<!--\s*hbedit', src):
    sys.exit('ページに予約の文字列がある')

css = (HERE / 'hbedit.css').read_text(encoding='utf-8')
js = (HERE / 'overwrite.js').read_text(encoding='utf-8') + '\n' + (HERE / 'hbedit.js').read_text(encoding='utf-8')  # overwrite.js＝上書き保存（Ctrl+S）
if re.search(r'</script', js, re.I): sys.exit('hbedit.js に </script が含まれている')
extra_css = pathlib.Path(a.css).read_text(encoding='utf-8') if a.css else ''
cfg = pathlib.Path(a.config).read_text(encoding='utf-8') if a.config else 'window.HB_CONFIG={page:document.body,content:document.body};'
if re.search(r'</script', cfg, re.I): sys.exit('config に </script が含まれている')
if a.no_db: cfg += '\nwindow.HB_CONFIG.db=false;'
if a.docid: cfg += '\nwindow.HB_CONFIG.docId=window.HB_CONFIG.docId||%r;' % a.docid

SNAP = r'''<script id="hb-snap">(function(){var e=function(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")};
var live=[].slice.call(document.body.childNodes),tpl=document.getElementById("hb-orig"),hd=[].slice.call(document.head.children).map(function(n){return n.outerHTML});
var pr=[].slice.call(tpl.content.childNodes).filter(function(n){return !(n.nodeType===1&&/^(META|TITLE|STYLE|LINK|TEMPLATE)$/.test(n.tagName)&&hd.indexOf(n.outerHTML)>=0)});
var k=pr.concat(live.slice(live.indexOf(tpl)));
window.__hbSnap={html:[].slice.call(document.documentElement.attributes).filter(function(a){return !/^(data-theme|class|style)$/.test(a.name)}).map(function(a){return " "+a.name+'="'+a.value.replace(/"/g,"&quot;")+'"'}).join(""),
head:[].slice.call(document.head.children).filter(function(n){return /^(META|TITLE|STYLE|LINK|TEMPLATE)$/.test(n.tagName)}).map(function(n){return n.outerHTML}).join(""),
body:k.map(function(n){return n.nodeType===1?n.outerHTML:n.nodeType===3?e(n.textContent):n.nodeType===8?"<!--"+n.data+"-->":""}),logAt:k.indexOf(document.getElementById("hb-edits"))};})();</script>'''

block = ('<!-- hbedit:begin -->\n<template id="hb-orig">' + src + '</template>\n'
         '<style id="hb-ed-css">\n' + css + extra_css + '\n</style>\n'
         '<script type="application/json" id="hb-edits">[]</script>\n' + SNAP + '\n'
         '<script id="hb-cfg">\n' + cfg + '\n</script>\n'
         '<script id="hb-edit">\n' + js + '</script>\n<!-- hbedit:end -->\n')
out = pathlib.Path(a.out or a.page)
out.write_text(src.rstrip('\n') + '\n' + block, encoding='utf-8')
print('wrote', out, round(out.stat().st_size / 1024), 'KB')
