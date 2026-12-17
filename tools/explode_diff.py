#!/usr/bin/env python3
"""explode_diff.py — explode_check.mjs が書いた元の図と分けた部品の SVG を、同じ大きさで描いて重ねる（リポジトリの外の道具）。
  python3 tools/explode_diff.py [フォルダ（既定 explode-check）]
cairosvg と Pillow が要る。色の変数（var(--c-…)）は標準の明るい色に置き換えて描く。"""
import re
import cairosvg, io, sys, glob, os
from PIL import Image, ImageChops
rows=[]
D=sys.argv[1] if len(sys.argv)>1 else 'explode-check'
os.makedirs(D+'/png',exist_ok=True)
print('図 欠け% 余分%   （元の図の線の画素のうち、部品に無いもの／部品にあって元に無いもの。字の形と矢じりの描き方の差を含む）')
for a in sorted(glob.glob(D+'/*_a.svg')):
    b=a[:-6]+'_b.svg'; n=os.path.basename(a)[:-6]
    def r(p):
        css="<style>:root{}</style>"
        s=open(p).read()
        P=dict(bg='#ffffff',fg='#18212d',mute='#5a6677',line='#cfd7e2',surface='#eef2f7',acc='#1f4e8c',**{'acc-weak':'#dce7f5'},acc2='#0f7b6c',warn='#b4541a',ok='#2e7d4f')
        s=re.sub(r'var\(--c-([a-z0-9-]+)\s*(?:,\s*([^)]+))?\)',lambda m:P.get(m.group(1)) or (m.group(2) or '#000').strip(),s)
        s=re.sub(r'var\(--[a-z0-9-]+\s*,\s*([^)]+)\)',lambda m:m.group(1).strip(),s)
        return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode()))).convert('L')
    try:
        A=r(a); B=r(b)
    except Exception as ex:
        rows.append((n,-1,str(ex)[:80])); continue
    d=ImageChops.difference(A,B).point(lambda v:255 if v>60 else 0)
    ink=A.point(lambda v:255 if v<200 else 0)
    # tolerate 1px misalignment: dilate both
    from PIL import ImageFilter
    da=A.filter(ImageFilter.MinFilter(3)); db=B.filter(ImageFilter.MinFilter(3))
    miss=sum(1 for x,y,z in zip(A.get_flattened_data(),db.get_flattened_data(),range(10**9)) if x<150 and y>200)
    extra=sum(1 for x,y in zip(B.get_flattened_data(),da.get_flattened_data()) if x<150 and y>200)
    tot=sum(1 for x in A.get_flattened_data() if x<150) or 1
    rows.append((n,round(100*miss/tot,1),round(100*extra/tot,1)))
    Image.merge('RGB',(A,B,B)).save(f'{D}/png/{n}.png')
for r_ in rows: print(*r_)
print('重ねた絵は png/ に（赤＝部品だけ、水色＝元の図だけ、黒＝両方）')
