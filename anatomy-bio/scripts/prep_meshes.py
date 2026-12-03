import os
"""皮膚・静脈・心臓を軽くして npz にまとめる（mm、BodyParts3D 座標）。"""
import trimesh, numpy as np, json, re, fast_simplification as fs
D=os.environ.get("BP3D_DIR", "src/bp3d/isa_BP3D_4.0_obj_99/")
idx=json.load(open(os.environ.get("BP3D_INDEX", "src/bp3d/bp3d-index.json")))
def dec(m,red):
    v,f=fs.simplify(m.vertices.astype(np.float32),m.faces.astype(np.int64),target_reduction=red); return trimesh.Trimesh(v,f)
skin=trimesh.load(D+"FJ2810.obj",force="mesh"); print("skin faces",len(skin.faces))
skin=dec(skin,1-45000/len(skin.faces)); print("skin ->",len(skin.faces))
# 外性器をなめらかに省く（教育模型の扱い）：股の前の領域を、境目を固定してならす
V=skin.vertices.copy(); V0=V.copy()
c=V[(np.abs(V[:,0])<25)&(V[:,2]>740)&(V[:,2]<860)]; tip=c[np.argmin(c[:,1])]
d=np.linalg.norm((V-np.array([0,tip[1]+30,790]))*np.array([1,0.8,1]),axis=1)
cidx=np.where((d<95)&(V[:,1]<-15)&(V[:,2]>675)&(V[:,2]<880))[0]
nbr=[[] for _ in range(len(V))]
for a,b in skin.edges_unique: nbr[a].append(b); nbr[b].append(a)
for it in range(400): V[cidx]=np.array([V[nbr[i]].mean(0) for i in cidx])
Fk=skin.faces; C=V[Fk].mean(1)
inner=(np.abs(C[:,0])<40)&(C[:,2]>740)&(C[:,2]<905)&(C[:,1]>-135)&(C[:,1]<-15)
print("inner crotch faces removed",int(inner.sum()))
skin=trimesh.Trimesh(V,Fk[~inner],process=False); V0=V0  # 頂点の並びは変えない
print("crotch smoothed",len(cidx))
DROP=re.compile(r"penis|penile|scrot|pudend|cavernos|urethr|cerebr|choroid|cerebell|thalam|sinus|emissary|diploic|meningeal|spinal|intercostal|lumbar|phrenic|bronch|pulmonary|esophag|oesophag|gastric|hepatic|renal|suprarenal|mesenteric|colic|gonad|testic|ovarian|splenic|pancrea|cystic|epigastric|sacral|portal|azygos|cardiac|of left ventricle|dental|lingual|palatine|nasal|retinal|plantar|dorsal digital|metatarsal|calcaneal|genicular|ophthalm|vertebral venous|basal vein|great vein|internal cerebral",re.I)
VV=[];VF=[];o=0;n=0
for x in idx:
    if not re.search(r"\bvein|vena cava|venous arch",x["name"],re.I) or DROP.search(x["name"]): continue
    m=trimesh.load(D+x["file"],force="mesh")
    if len(m.faces)>400: m=dec(m,0.88)
    VV.append(m.vertices);VF.append(m.faces+o);o+=len(m.vertices);n+=1
print("veins",n,o)
H=[];HF=[];o2=0
for f in ["FJ2428","FJ2438","FJ2439"]:
    m=dec(trimesh.load(D+f+".obj",force="mesh"),0.5);H.append(m.vertices);HF.append(m.faces+o2);o2+=len(m.vertices)
np.savez_compressed("meshes.npz",skinV0=V0,skinV=skin.vertices,skinF=skin.faces,veinV=np.vstack(VV),veinF=np.vstack(VF),heartV=np.vstack(H),heartF=np.vstack(HF))
