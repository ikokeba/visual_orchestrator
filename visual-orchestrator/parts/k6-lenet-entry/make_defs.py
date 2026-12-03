# k6 (LeNet-5) と k7 (Transformer) の nn-arch 定義を書く
import json, numpy as np
from sklearn.datasets import load_digits
from scipy.ndimage import zoom
d = load_digits()
idx = [i for i in range(len(d.target)) if d.target[i]==6]
I = int(__import__('os').environ.get('DIGIT', idx[3]))
img = d.images[I]/16.0
big = np.clip(zoom(img, 4, order=3), 0, 1)           # 8x8 -> 32x32
big = np.clip((big-0.15)*1.25, 0, 1)
px = [[round(1-v,3)]*3 for v in big.reshape(-1)]      # 白地に墨
pad = [[1.0]*3]
six = ["..####.","..#....",".#.....","#......","#.###..","##...#.","#.....#","#.....#","##...#.",".####.."]
six = ["..###..",".#...#.","#......","#......","#.###..","##...#.","#.....#","#.....#",".#...#.","..###.."]
W,H=7,10
opx=[]
for r in six:
    for c in r: opx.append([0.12,0.31,0.55] if c=='#' else [0.95,0.96,0.97])
from scipy.signal import correlate2d
k=np.array([[1,2,0,-2,-1]]*5,float)/10          # 縦の線に反応する 5x5 の窓
fm=np.maximum(correlate2d(big*1.0,k,mode="valid"),0); fm=fm/fm.max()   # 28x28
sp=fm.reshape(14,2,14,2).mean((1,3)); sp=sp/sp.max()
HM=lambda a,c:{"kind":"heatmap","relu":True,"values":[[round(float(v),3) for v in r] for r in a],"caption_ja":c}
lenet = {"name":"LeNet5","title":"LeNet-5","title_ja":"LeNet-5（手書き数字を読む畳み込みネット）","layers":[
 {"id":"in","type":"Input","shape":[32,32,1],"label_ja":"入力 32×32","data":{"kind":"image","w":32,"h":32,"px":px,"caption_ja":"手書きの数字（例）"}},
 {"id":"c1","type":"Conv","shape":[28,28,6],"kernel":[5,5],"label_ja":"畳み込み C1","data":HM(fm,"縦線に反応する特徴マップ（例）")},
 {"id":"s2","type":"Pool","shape":[14,14,6],"label_ja":"平均プーリング S2","data":HM(sp,"平均で縮めた特徴マップ（例）")},
 {"id":"c3","type":"Conv","shape":[10,10,16],"kernel":[5,5],"label_ja":"畳み込み C3"},
 {"id":"s4","type":"Pool","shape":[5,5,16],"label_ja":"平均プーリング S4"},
 {"id":"c5","type":"Conv","shape":[120],"label_ja":"畳み込み C5"},
 {"id":"f6","type":"Linear","shape":[84],"in":120,"label_ja":"全結合 F6"},
 {"id":"out","type":"Output","shape":[10],"in":84,"label_ja":"出力 10 クラス","data":{"kind":"image","w":W,"h":H,"px":opx,"caption_ja":"読んだ数字"}}],
 "view":{"az":-37,"el":25},"layout":{"gap":4.4,"kc":0.6,"k":1.2,"max":11}}
json.dump(lenet, open("k6_lenet5.json","w"), ensure_ascii=False)

# --- Transformer: エンコーダーとデコーダーの 2 つの塊（各 6 層は後処理で 6 枚の板の重なりにする）
tr={"name":"Transformer","title":"Transformer","title_ja":"Transformer（翻訳）","layers":[
 {"id":"enc","type":"Custom","shape":[8,512],"label_ja":"エンコーダー ×6","visual_size":{"d":8,"h":13,"w":7.5}},
 {"id":"dec","type":"Custom","shape":[8,512],"label_ja":"デコーダー ×6","visual_size":{"d":8,"h":13,"w":7.5}}],
 "connections":[{"from":"enc","to":"dec"}],"view":{"az":-24,"el":22},"layout":{"gap":6}}
json.dump(tr, open("k7_transformer.json","w"), ensure_ascii=False)
print("digit idx",I)
