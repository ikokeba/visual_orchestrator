# render.mjs の出力 /tmp/b14/full.png（背景透明）の余白を詰め、幅 2400 にして、点の位置（0〜1）を書く
import json,sys
from PIL import Image
out=sys.argv[1]  # 例 img/k14_s1
im=Image.open('/tmp/b14/full.png').convert('RGBA'); d=json.load(open('/tmp/b14/full.pts.json')); k=d['k']; P=d['pts']
bb=im.getchannel('A').point(lambda v:255 if v>8 else 0).getbbox(); pad=40
x0,y0,x1,y1=max(0,bb[0]-pad),max(0,bb[1]-pad),min(im.width,bb[2]+pad),min(im.height,bb[3]+pad)
c=im.crop((x0,y0,x1,y1)); w,h=c.size
a={n:[round((p[0]*k-x0)/w,4),round((p[1]*k-y0)/h,4)] for n,p in P.items()}
c.resize((2400,round(h*2400/w)),Image.LANCZOS).save(out+'.png')
json.dump({'size':[w/k,h/k],'pts':a},open(out+'.anchors.json','w'),indent=1)
