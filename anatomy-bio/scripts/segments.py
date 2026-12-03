"""皮膚の頂点を部品に分ける（マネキン）：胴・頭・二の腕・前腕・手・太もも・すね・足（左右）。
腕は skinlabel（腕／胴）で分けてから、腕の中は骨の線分に一番近いもの。脚・頭も骨の線分に一番近いもの。"""
import numpy as np, json
M=np.load("meshes.npz"); V=M["skinV0"]/1000; J={k:np.array(v)/1000 for k,v in json.load(open("joints_mm.json")).items()}
lab=np.load("skinlabel.npy")
def segd(P,a,b):
    ab=b-a;t=np.clip(((P-a)@ab)/(ab@ab),0,1);return np.linalg.norm(P-(a+t[:,None]*ab),axis=1)
SEGS=["hips","head"]+[f"{b}.{s}" for s in "RL" for b in ("upper_arm","forearm","hand","thigh","shin","foot")]
seg=np.full(len(V),"hips",dtype=object)
for si,s in ((1,"R"),(2,"L")):
    m=lab==si
    d=np.stack([segd(V[m],J[f"shoulder.{s}"],J[f"elbow.{s}"]),segd(V[m],J[f"elbow.{s}"],J[f"wrist.{s}"]),np.minimum(segd(V[m],J[f"wrist.{s}"],J[f"mcp.{s}"]),segd(V[m],J[f"mcp.{s}"],J[f"tip.{s}"]))],1)
    seg[m]=np.array([f"upper_arm.{s}",f"forearm.{s}",f"hand.{s}"])[d.argmin(1)]
body=lab==0
# 頭：首の中ほどより上
neckcut=(J["neck"][2]+J["head"][2])/2
seg[body&(V[:,2]>neckcut)]="head"
# 脚：股関節より下で、脚の骨の線分の方が胴の軸より近いもの
for s in "RL":
    side=(V[:,0]<0) if s=="R" else (V[:,0]>=0)
    m=body&side&(V[:,2]<J[f"hip.{s}"][2]+0.02)
    P=V[m]
    dl=np.stack([segd(P,J[f"hip.{s}"],J[f"knee.{s}"]),segd(P,J[f"knee.{s}"],J[f"ankle.{s}"]),segd(P,J[f"ankle.{s}"],J[f"ankle.{s}"]+np.array([0,-0.14,-0.04]))],1)
    dt=segd(P,J["pelvis"],J["thorax"])
    name=np.array([f"thigh.{s}",f"shin.{s}",f"foot.{s}"])[dl.argmin(1)]
    legm=(dl.min(1)<dt)|(P[:,2]<J[f"hip.{s}"][2]-0.08)
    idx=np.where(m)[0]; seg[idx[legm]]=name[legm]
np.save("skinseg.npy",seg.astype(str))
from collections import Counter; print(Counter(seg.tolist()))
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
cols={n:i for i,n in enumerate(sorted(set(seg)))}; c=[cols[x] for x in seg]
fig,ax=plt.subplots(1,2,figsize=(10,8)); ax[0].scatter(V[:,0],V[:,2],c=c,s=.4,cmap="tab20");ax[0].set_aspect("equal");ax[1].scatter(V[:,1],V[:,2],c=c,s=.4,cmap="tab20");ax[1].set_aspect("equal");plt.savefig("dbg_seg.png",dpi=70)
