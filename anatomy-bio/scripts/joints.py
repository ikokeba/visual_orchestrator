import os
"""BodyParts3D の骨から関節の位置を求める（mm、z 上向き、-y が前）。"""
import trimesh, numpy as np, json
D=os.environ.get("BP3D_DIR", "src/bp3d/isa_BP3D_4.0_obj_99/")
def V(f): return trimesh.load(D+f+".obj",force="mesh").vertices
def ends(f):
    P=V(f); c=P.mean(0); u,s,vt=np.linalg.svd(P-c,full_matrices=False); ax=vt[0]
    t=(P-c)@ax; lo=P[t<np.quantile(t,0.04)].mean(0); hi=P[t>np.quantile(t,0.96)].mean(0)
    return (hi,lo) if hi[2]>lo[2] else (lo,hi)   # (上の端, 下の端)
def cen(f): return V(f).mean(0)
J={}
for s,S in (("R","Right"),("L","Left")):
    hum=dict(R="FJ3368",L="FJ3262")[s]; rad=dict(R="FJ3349",L="FJ3277")[s]; mc2=dict(R="FJ3352",L="FJ3243")[s]
    tip=dict(R="FJ3193",L="FJ3183")[s]; cla=dict(R="FJ3362",L="FJ3237")[s]; fem=dict(R="FJ3365",L="FJ3259")[s]; tib=dict(R="FJ3387",L="FJ3282")[s]
    h_top,h_bot=ends(hum); r_top,r_bot=ends(rad); m_top,m_bot=ends(mc2); f_top,f_bot=ends(fem); t_top,t_bot=ends(tib)
    C=V(cla); med=C[np.argsort(np.abs(C[:,0]))[:len(C)//20]].mean(0)
    T=V(tip); J["shoulder."+s]=h_top+np.array([0,0,-20.0]); J["elbow."+s]=h_bot; J["wrist."+s]=r_bot; J["mcp."+s]=m_bot
    J["tip."+s]=T[np.argmin(T[:,2])]; J["clav."+s]=med; J["hip."+s]=f_top+np.array([0,0,-25.0]); J["knee."+s]=f_bot; J["ankle."+s]=t_bot
J["pelvis"]=cen("FJ3393"); J["lumbar"]=cen("FJ3162"); J["thorax"]=cen("FJ3174"); J["neck"]=cen("FJ3158"); J["head"]=cen("FJ3176"); J["crown"]=J["head"]+np.array([0,0,240.0])
out={k:np.round(v,1).tolist() for k,v in J.items()}
json.dump(out,open("joints_mm.json","w"),indent=1); [print(f"{k:12s}",out[k]) for k in out]
