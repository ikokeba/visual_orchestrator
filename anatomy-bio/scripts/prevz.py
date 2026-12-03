import numpy as np, sys, matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
from matplotlib.collections import PolyCollection
d=np.load(sys.argv[1]); az=float(sys.argv[3]); box=[float(x) for x in sys.argv[4].split(",")]; layers=sys.argv[5].split(",")
fig,ax=plt.subplots(figsize=(9,9),dpi=90)
C={"arteries":((0.85,0.2,0.2),1),"veins":((0.25,0.4,0.8),1),"skin":((0.92,0.82,0.72),0.35),"joints":((0.6,0.75,0.65),0.5)}
def prep(V,F,col,alpha,a):
    Rz=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]);P=V@Rz.T;X,Y,Z=P[:,0],P[:,2],-P[:,1]
    W=np.c_[X,Y,Z][F];N=np.cross(W[:,1]-W[:,0],W[:,2]-W[:,0]);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
    sh=np.abs(N@np.array([-.3,.5,.8]))*.7+.3
    return [(W[i,:,2].mean(),W[i,:,:2],np.r_[np.array(col)*sh[i],alpha]) for i in range(len(F))]
a=np.radians(az);items=[]
for L in layers: items+=prep(d[L+"V"],d[L+"F"],*C[L],a)
items.sort(key=lambda t:t[0])
ax.add_collection(PolyCollection([t[1] for t in items],facecolors=[t[2] for t in items],edgecolors="none"))
ax.set_xlim(box[0],box[1]);ax.set_ylim(box[2],box[3]);ax.set_aspect("equal");plt.savefig(sys.argv[2],bbox_inches="tight")
