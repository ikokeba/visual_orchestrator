import os
"""BodyParts3D の動脈メッシュの網で、大動脈の根元から各頂点までの脈の到着時刻 τ（MAP 93 mmHg）を求める。"""
import trimesh, numpy as np, json, re, fast_simplification as fs
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
D=os.environ.get("BP3D_DIR", "src/bp3d/isa_BP3D_4.0_obj_99/")
idx=json.load(open(os.environ.get("BP3D_INDEX", "src/bp3d/bp3d-index.json")))
DROP=re.compile(r"penis|penile|scrot|pudend|cavernos|urethr|cerebr|communicat|basilar|choroid|pontine|cerebell|labyrinth|ophthalm|lenticulostr|thalam|callos|striate|insular|meningeal|spinal|intercostal|lumbar|phrenic|bronch|pulmonary|esophag|oesophag|gastric|hepatic|renal|suprarenal|mesenteric|colic|gonad|testic|ovarian|splenic|pancrea|cystic|epigastric|sacral|portal|segmental|lobar|coronary|of left ventricle|cardiac|dental|lingual|palatine|nasal|tympanic|retinal|ciliary|plantar|dorsal digital|tarsal|metatarsal|calcaneal|malleolar|genicular",re.I)
ART=re.compile(r"arter|aorta|arterial arch|palmar arch|brachiocephalic trunk|princeps",re.I)
def pwv(n,r):
    n=n.lower()
    if "aorta" in n: return 5.0
    if re.search(r"brachiocephalic trunk|subclavian|common carotid",n): return 6.5
    if re.search(r"carotid|vertebral|facial|temporal|maxillary|occipital|auricular|thyroid",n): return 7.0
    if re.search(r"axillary|brachial",n): return 8.0
    if re.search(r"radial|ulnar|interosseous|recurrent|collateral",n): return 9.0
    if re.search(r"palmar|digital|metacarpal|princeps|carpal|indicis",n): return 9.5
    if re.search(r"iliac",n): return 7.5
    if re.search(r"femoral|popliteal",n): return 9.0
    if re.search(r"tibial|fibular|dorsalis",n): return 10.0
    return 6.5 if r>4 else (8.5 if r>1.8 else 9.5)
parts=[];P=[];F=[];o=0;vp=[];vid=[]
for x in idx:
    if not ART.search(x["name"]) or DROP.search(x["name"]) or "vein" in x["name"].lower(): continue
    m=trimesh.load(D+x["file"],force="mesh")
    if len(m.faces)>800:
        v,f=fs.simplify(m.vertices.astype(np.float32),m.faces.astype(np.int64),target_reduction=0.5); m=trimesh.Trimesh(v,f)
    r=float(2*abs(m.volume)/max(m.area,1e-6)) if m.area>0 else 1.0
    r=min(max(r,0.4),16)
    s=pwv(x["name"],r)
    parts.append({"file":x["file"],"name":x["name"],"v0":o,"n":len(m.vertices),"r":round(r,2),"pwv":s})
    P.append(m.vertices); F.append(m.faces+o); vp+= [s]*len(m.vertices); vid+=[len(parts)-1]*len(m.vertices); o+=len(m.vertices)
P=np.vstack(P);F=np.vstack(F);vp=np.array(vp);vid=np.array(vid)
print("arteries",len(parts),"verts",len(P))
E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]])
T=cKDTree(P); pairs=T.query_pairs(3.0,output_type="ndarray"); pairs=pairs[vid[pairs[:,0]]!=vid[pairs[:,1]]]
# 管の内側を横切る辺（同じ血管の中、直径の 1.1 倍まで）：経路が中心線に近い長さになる
rv=np.array([parts[i]["r"] for i in vid])
inner=[]
for i,p in enumerate(parts):
    ii=np.arange(p["v0"],p["v0"]+p["n"]); t=cKDTree(P[ii]); pr=t.query_pairs(2.2*p["r"],output_type="ndarray")
    if len(pr): inner.append(ii[pr])
E=np.vstack([E,pairs]+inner)
# 離れた部分を最寄りでつなぐ（連結成分ごと）
from scipy.sparse.csgraph import connected_components
n=len(P)
for it in range(40):
    A=coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(n,n))
    nc,lab=connected_components(A,directed=False)
    if nc==1: break
    main=np.bincount(lab).argmax(); mi=np.where(lab==main)[0]; tm=cKDTree(P[mi]); add=[]
    for c in range(nc):
        if c==main: continue
        ci=np.where(lab==c)[0]; d,j=tm.query(P[ci]); k=np.argmin(d); add.append([ci[k],mi[j[k]]])
    E=np.vstack([E,np.array(add)])
print("components linked in",it,"rounds")
L=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1)/1000
cost=L/(0.5*(vp[E[:,0]]+vp[E[:,1]]))*1000   # ms
n=len(P); G=coo_matrix((np.r_[cost,cost],(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr()
asc=[p for p in parts if p["name"]=="Ascending aorta"][0]; ids=np.arange(asc["v0"],asc["v0"]+asc["n"])
src=ids[np.argsort(P[ids,2])[:12]]
tau=dijkstra(G,indices=src,min_only=True)
J=json.load(open("joints_mm.json")); tip=np.array(J["tip.R"])
fin=[p for p in parts if "index finger" in p["name"] and "right" in p["name"].lower()]
fi=np.arange(fin[0]["v0"],fin[0]["v0"]+fin[0]["n"]); kf=fi[np.argmin(np.linalg.norm(P[fi]-tip,axis=1))]
# 耳たぶ：皮膚の外耳の下端
ear=trimesh.load(D+"FJ2811.obj",force="mesh").vertices; earR=ear[ear[:,0]<0]; lob=earR[np.argmin(earR[:,2])]
ke=np.argmin(np.linalg.norm(P-lob,axis=1)+ (np.isinf(tau))*1e9); de=np.linalg.norm(P[ke]-lob)/1000
tauE=tau[ke]+de/7.0*1000
print("unreached verts",int(np.isinf(tau).sum()))
print("指先 τ=%.1f ms（%s、先端まで %.1f mm）"%(tau[kf],fin[0]["name"],np.linalg.norm(P[kf]-tip)))
print("耳たぶ τ=%.1f ms（最寄りの動脈 %s、%.1f mm）"%(tauE,parts[vid[ke]]["name"],de*1000))
print("PTT=%.1f ms PAT=%.1f ms"%(tau[kf]-tauE,90+tau[kf]))
for nm in ["Right subclavian artery","Right axillary artery","Right brachial artery","Right radial artery","Left radial artery","Right common carotid artery"]:
    pp=[p for p in parts if p["name"]==nm]
    if pp: ii=np.arange(pp[0]["v0"],pp[0]["v0"]+pp[0]["n"]); print(f"  {nm:30s} τ {np.nanmin(tau[ii]):6.1f}–{np.nanmax(tau[ii][np.isfinite(tau[ii])]):6.1f} ms r={pp[0]['r']}")
# 書き出し用：部位ごとにさらに軽くし、τ は同じ部位の最寄りの頂点から写す
QP=[];QF=[];qt=[];qv=[];o=0;newparts=[]
for i,p in enumerate(parts):
    ii=np.arange(p["v0"],p["v0"]+p["n"]); fm=F[(F[:,0]>=p["v0"])&(F[:,0]<p["v0"]+p["n"])]-p["v0"]
    v,f=P[ii],fm
    if len(f)>300:
        v,f=fs.simplify(v.astype(np.float32),f.astype(np.int64),target_reduction=0.55)
    d,j=cKDTree(P[ii]).query(v); qt.append(tau[ii][j]); QP.append(v); QF.append(f+o)
    newparts.append(dict(p,v0=o,n=len(v))); o+=len(v)
np.savez_compressed("tau.npz",P=np.vstack(QP),F=np.vstack(QF),tau=np.concatenate(qt),vid=np.repeat(np.arange(len(parts)),[q["n"] for q in newparts]))
print("export verts",o)
parts=newparts
json.dump({"parts":parts,"finger":{"vertex":int(kf),"tau":float(tau[kf]),"pos":P[kf].tolist()},"ear":{"tau":float(tauE),"lobule":lob.tolist(),"artery":parts[vid[ke]]["name"]}},open("tau_meta.json","w"),ensure_ascii=False,indent=0)
