"""腕の姿勢を探す手順の見本（bio の入口の絵 k2 で使った）。左腕の前腕に付けた腕時計の電極へ、右手の人差し指の先が触れる右腕の向き（forearm.R・hand.R）を乱択で探し、solve.json に書く。
値は k2 専用（肩・肘の位置は anatomy-bio の scene_meta.json の joints）。出てきた向きを、定義の pose_overrides に写す（examples/person_watch.json）。使い方：python3 solve_arm_touch.py（numpy が要る）。"""
import numpy as np, json
rng=np.random.default_rng(1)
n=lambda v:v/np.linalg.norm(v,axis=-1,keepdims=True)
shR=np.array([-.1623,1.3128,.0773]); shL=np.array([.1602,1.313,.0768])
upL=n(np.array([.10,-.93,.30])); upR=n(np.array([-.10,-.93,.30]))
elL=shL+.283*upL; elR=shR+.283*upR
fL=n(np.array([-.10,.20,.97])); hL=n(np.array([-.05,.0,1.0]))
wL=elL+.236*fL; watch=wL-.03*fL
Y=fL; Zu=n(np.array([.75,.65,0])-np.dot([.75,.65,0],Y)*Y); X=np.cross(Y,Zu)
print("watch",watch,"X",X,"Z",Zu)
best=None
for s in (-1,1):
    tgt=watch+s*X*0.0275+Zu*0.0335
    N=1500000
    f=n(rng.normal(size=(N,3))*[1,.5,1]); h=n(rng.normal(size=(N,3))*[1,.6,1])
    m=(np.sum(f*h,1)>.78)&(f[:,2]>-.2)
    f,h=f[m],h[m]
    wR=elR+.236*f; tip=wR+.161*h
    d=np.linalg.norm(tip-tgt,axis=1)
    # 右の前腕が左の前腕の下をくぐらないよう、手首は左の前腕より手前（z が小さい）
    ok=np.ones(len(f),bool)
    for t in np.linspace(0,1,7):
        pr=elR+t*.236*f
        for u in np.linspace(0,1,7):
            ok&=np.linalg.norm(pr-(elL+u*.236*fL),axis=1)>.075
    for t in np.linspace(0,.8,5):          # 手も、左の前腕に近づきすぎない
        pr=wR+t*.161*h
        for u in np.linspace(.1,1,7):
            ok&=np.linalg.norm(pr-(elL+u*.236*fL),axis=1)>.05
    # 指は電極の側から近づく：h と、時計の中心から電極へ向かう向きが近い
    outward=s*X; appr=np.ones(len(f),bool)   # 指の向きが外向きの逆（電極へ向かう）
    sc=d+0.02*(1-np.sum(f*h,1))+(~ok)*1+(~appr)*1
    i=np.argmin(sc)
    print(s,sc[i],d[i],f[i],h[i],wR[i],tip[i],tgt)
    if best is None or sc[i]<best[0]: best=(sc[i],s,f[i],h[i])
json.dump({"fR":best[2].tolist(),"hR":best[3].tolist(),"watch":(watch*1000).tolist(),"axis":fL.tolist(),"hL":hL.tolist(),"s":best[1]},open("solve.json","w"))
