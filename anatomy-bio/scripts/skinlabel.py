"""皮膚の頂点を 腕R / 腕L / 胴 に分ける。
確実な頂点（腕の軸から近い／遠い）を種にし、残りは皮膚の表面に沿った距離で近い方の種に属させる。"""
import numpy as np, trimesh, json, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
M=np.load("meshes.npz"); V=M["skinV"]/1000; F=M["skinF"]; J={k:np.array(v)/1000 for k,v in json.load(open("joints_mm.json")).items()}
m=trimesh.Trimesh(V,F,process=False); E=m.edges_unique; n=len(V)
w=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1); G=coo_matrix((np.r_[w,w],(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr()
def segd(P,a,b):
    ab=b-a;t=np.clip(((P-a)@ab)/(ab@ab),0,1);return np.linalg.norm(P-(a+t[:,None]*ab),axis=1),t
dist={}
for s in "RL":
    ds=[];core=np.zeros(n,bool)
    for a,b,r in [("shoulder","elbow",0.045),("elbow","wrist",0.04),("wrist","mcp",0.055),("mcp","tip",0.04)]:
        d,t=segd(V,J[f"{a}.{s}"],J[f"{b}.{s}"]); ds.append(d)
        c=d<r
        if a=="shoulder": c&=t>0.25
        core|=c
    dist[s]=(np.min(ds,axis=0),core)
torso_seed=(dist["R"][0]>0.12)&(dist["L"][0]>0.12)
dT=dijkstra(G,indices=np.where(torso_seed)[0],min_only=True)
lab=np.zeros(n,np.int8)
dR=dijkstra(G,indices=np.where(dist["R"][1])[0],min_only=True); dL=dijkstra(G,indices=np.where(dist["L"][1])[0],min_only=True)
lab[(dR<dT)&(dR<=dL)]=1; lab[(dL<dT)&(dL<dR)]=2
np.save("skinlabel.npy",lab)
print("arm R",(lab==1).sum(),"arm L",(lab==2).sum(),"of",n)
fig,ax=plt.subplots(1,2,figsize=(10,8))
for k,(xi) in enumerate([0,1]):
    pass
ax[0].scatter(V[:,0],V[:,2],c=lab,s=.4,cmap="brg");ax[0].set_aspect("equal");ax[0].set_title("front")
ax[1].scatter(V[:,1],V[:,2],c=lab,s=.4,cmap="brg");ax[1].set_aspect("equal");ax[1].set_title("side")
plt.savefig("dbg2.png",dpi=70)
