import os
"""注記のピンとセンサーの位置（three.js の座標：m、y 上、+z 前）と、付ける骨。"""
import numpy as np, json, trimesh
D=os.environ.get("BP3D_DIR", "src/bp3d/isa_BP3D_4.0_obj_99/")
T=np.load("tau.npz"); meta=json.load(open("tau_meta.json")); M=np.load("meshes.npz")
P=T["P"]; parts={p["name"]:p for p in meta["parts"]}
to3=lambda v:[round(v[0]/1000,4),round(v[2]/1000,4),round(-v[1]/1000,4)]
def mid(name,frac=0.5):
    p=parts[name]; V=P[p["v0"]:p["v0"]+p["n"]]; z=np.quantile(V[:,2],frac); return V[np.argmin(np.abs(V[:,2]-z))]
def top(name):
    p=parts[name]; V=P[p["v0"]:p["v0"]+p["n"]]; return V[np.argmax(V[:,2])]
sk=M["skinV"]
def skin_front(x,z):
    s=sk[(np.abs(sk[:,0]-x)<12)&(np.abs(sk[:,2]-z)<12)]; return s[np.argmin(s[:,1])]+np.array([0,-3,0])
def skin_out(x,z,side):
    s=sk[(np.abs(sk[:,2]-z)<10)]; s=s[np.abs(s[:,0]-x)<60]; return s[np.argmin(s[:,0])] if side<0 else s[np.argmax(s[:,0])]
J=json.load(open("joints_mm.json"))
heartV=M["heartV"]
A={
 "heart":{"pos":to3(heartV.mean(0)+np.array([0,-30,0])),"bone":"chest"},
 "aorta":{"pos":to3(top("Arch of aorta")),"bone":"chest"},
 "carotid":{"pos":to3(mid("Right common carotid artery",0.6)),"bone":"neck"},
 "brachial":{"pos":to3(mid("Right brachial artery",0.5)),"bone":"upper_arm.R"},
 "radial":{"pos":to3(mid("Right radial artery",0.5)),"bone":"forearm.R"},
}
el={"RA":skin_front(-100,1250),"LA":skin_front(100,1250),"LL":skin_front(90,1060)}
for k,v in el.items(): A["el"+k]={"pos":to3(v),"bone":"chest" if k!="LL" else "spine"}
lob=np.array(meta["ear"]["lobule"]); A["ear"]={"pos":to3(lob),"bone":"head"}
tip=np.array(J["tip.R"]); A["finger"]={"pos":to3(tip+np.array([0,0,14])),"bone":"finger.R"}
out={"anchors":A,"tauFinger":meta["finger"]["tau"],"tauEar":meta["ear"]["tau"],"earVia":meta["ear"]["artery"],
     "joints":{k:to3(np.array(v)) for k,v in J.items()}}
Pq=T["P"]; Pq3=np.c_[Pq[:,0],Pq[:,2],-Pq[:,1]]/1000; kb=np.argmin(np.linalg.norm(Pq3-np.array(A["brachial"]["pos"]),axis=1)); out["tauBrachial"]=float(T["tau"][kb])
json.dump(out,open("scene_meta.json","w"),ensure_ascii=False)
for k,v in A.items(): print(k,v)
print(out["tauFinger"],out["tauEar"])
