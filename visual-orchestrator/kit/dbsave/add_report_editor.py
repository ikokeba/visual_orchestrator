#!/usr/bin/env python3
"""レポート（長い 1 本の HTML）に、スライドの編集と同じ操作体系の編集（report_editor.js）を差し込む。ビルドの最後に 1 行。
  python3 add_report_editor.py page.html [--out page.html]
（スライドには要らない。スライドは kit/slides/editor.js が編集の本体で、build.py が dbsave.js・deck_share.js を入れる）

- 直せる要素（p・h1-h6・li・td・th・figcaption・dd・dt・.credit で、子が b・i・strong・em・code・sub・sup・br だけのもの）に
  data-eid（元の文の短いハッシュ-同じ文の何番目か）と data-eh（元の文のハッシュ）を付ける。
  数式（math）・svg・canvas・iframe・pre・つまみ（label・button・select・output）・id の付いた要素（動かして書き換える所）は対象外。
- report_editor.css・dbsave.js・report_editor.js を <style id="ve-css">・<script id="vs-js">・<script id="ve-js"> として埋め込む。
- 2 回かけても同じ結果（前の差し込みは消してからやり直す）。
公開のとき：capabilities = {"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}}
"""
import argparse, pathlib, re, sys
from html.parser import HTMLParser

HERE = pathlib.Path(__file__).resolve().parent
CAND = {'p','h1','h2','h3','h4','h5','h6','li','td','th','figcaption','dd','dt'}
OK = {'b','i','strong','em','code','sub','sup','br'}
EXC = {'math','svg','canvas','iframe','pre','script','style','textarea','select','button','label','output','noscript','template','nav','summary','head'}
VOID = {'br','img','input','meta','link','hr','source','col','wbr','area','embed','track','param','base'}
# 子の文を実行時に書き換える入れ物になりやすい（id が付いていたら、その中は触らない）
DYN = {'table','tbody','thead','tfoot','tr','ul','ol','dl','p','span','li','td','th','dd','dt','output','label'}

def fnv(s):
    h = 0x811c9dc5
    b = s.encode('utf-16-le')
    for i in range(0, len(b), 2):
        h ^= b[i] | (b[i+1] << 8)
        h = (h * 0x01000193) & 0xffffffff
    return '%08x' % h

def norm(t):
    return re.sub(r'\s+', ' ', t.replace('​', '')).strip()

class Tagger(HTMLParser):
    def __init__(self, src):
        super().__init__(convert_charrefs=True)
        self.src = src
        self.lines = [0]
        for m in re.finditer('\n', src): self.lines.append(m.end())
        self.stack = []; self.ins = []; self.cnt = {}; self.skipped = 0

    def off(self):
        l, c = self.getpos(); return self.lines[l-1] + c

    def push(self, tag, attrs, raw_end):
        a = dict(attrs); par = self.stack[-1] if self.stack else None
        cls = (a.get('class') or '').split()
        exc = (par['exc'] if par else False) or tag in EXC or 'data-noedit' in a or 'noedit' in cls
        dyn = (par['dyn'] if par else False) or ('id' in a and tag in DYN)
        n = dict(tag=tag, exc=exc, dyn=dyn, bad=False, text=[], at=raw_end,
                 cand=(tag in CAND or 'credit' in cls) and 'id' not in a and 'data-eid' not in a)
        self.stack.append(n)

    def pop(self):
        n = self.stack.pop()
        if self.stack:
            p = self.stack[-1]; p['text'] += n['text']
            if n['bad'] or n['tag'] not in OK: p['bad'] = True
        if n['cand'] and not n['exc'] and not n['dyn'] and not n['bad']:
            t = norm(''.join(n['text']))
            if t:
                h = fnv(t); s = h[:6]; k = self.cnt.get(s, 0); self.cnt[s] = k + 1
                self.ins.append((n['at'], f' data-eid="{s}-{k}" data-eh="{h}"'))
            else: self.skipped += 1

    def handle_starttag(self, tag, attrs):
        raw = self.get_starttag_text(); o = self.off()
        if tag in VOID:
            if self.stack and tag not in OK: self.stack[-1]['bad'] = True
            return
        self.push(tag, attrs, o + 1 + len(tag))
    def handle_startendtag(self, tag, attrs):
        if self.stack and tag not in OK: self.stack[-1]['bad'] = True
    def handle_endtag(self, tag):
        if tag in VOID: return
        if not any(n['tag'] == tag for n in self.stack): return
        while self.stack:
            top = self.stack[-1]['tag']; self.pop()
            if top == tag: break
    def handle_data(self, d):
        if self.stack: self.stack[-1]['text'].append(d)
    def close(self):
        super().close()
        while self.stack: self.pop()

def strip_old(src):
    src = re.sub(r'<style id="ve-css">.*?</style>\n?', '', src, flags=re.S)
    src = re.sub(r'<script id="ve-js">.*?</script>\n?', '', src, flags=re.S)
    src = re.sub(r'<script id="vs-js">.*?</script>\n?', '', src, flags=re.S)
    return re.sub(r' data-eid="[^"]*" data-eh="[0-9a-f]{8}"', '', src)

def main():
    ap = argparse.ArgumentParser(description='レポートの html に編集（kit/dbsave）を差し込む')
    ap.add_argument('html'); ap.add_argument('--out')
    a = ap.parse_args()
    p = pathlib.Path(a.html); src = strip_old(p.read_text(encoding='utf-8'))
    t = Tagger(src); t.feed(src); t.close()
    for pos, s in sorted(t.ins, reverse=True): src = src[:pos] + s + src[pos:]
    css = (HERE / 'report_editor.css').read_text(encoding='utf-8')
    lib = (HERE / 'dbsave.js').read_text(encoding='utf-8'); js = (HERE / 'report_editor.js').read_text(encoding='utf-8')
    assert '</script' not in (js + lib).lower()
    style = '<style id="ve-css">\n' + css + '</style>\n'
    script = '<script id="vs-js">\n' + lib + '</script>\n<script id="ve-js">\n' + js + '</script>\n'
    i = src.lower().find('</head>')
    src = (src[:i] + style + src[i:]) if i >= 0 else style + src
    j = src.lower().rfind('</body>')
    src = (src[:j] + script + src[j:]) if j >= 0 else src + script
    out = pathlib.Path(a.out or a.html); out.write_text(src, encoding='utf-8')
    print(f'add_report_editor: {out}  直せる文 {len(t.ins)} 件（{out.stat().st_size/1e6:.2f} MB）')
    print('公開の capabilities: {"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}}')

if __name__ == '__main__': main()
