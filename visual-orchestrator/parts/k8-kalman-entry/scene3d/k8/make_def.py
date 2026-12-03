import json
B="#1f4e8c"; O="#c8571b"
P=[]
def add(**k): P.append({a:b for a,b in k.items() if b is not None})
add(id="road",kind="road",pos=[0,0,0],size=[9400,4600],gray=False,label_ja="道路")
CZ=1150
add(id="car",kind="car",pos=[0,40,CZ],rot=[0,90,0],paint="#aeb6c2",gray=False,label_ja="車")
ant=[-150,40+1620,CZ]
sats=[([-3300,5000,-2300],0.75),([900,5900,-3300],0.8),([3800,4700,-2100],0.75)]
for i,(s,k) in enumerate(sats):
    add(id=f"sat{i}",kind="satellite",pos=s,k=k,rot=[0,15*(i-1),0],gray=False,label_ja="GPS 衛星" if i==1 else None)
    add(id=f"beam{i}",kind="beam",**{"from":[s[0],s[1]-600*k,s[2]],"to":ant,"r":260,"color":B,"gray":False})
add(id="dots",kind="gps_dots",pos=[1500,40,CZ],n=18,sigma=800,sx=1.6,sz=0.9,dot=125,seed=8,gray=False,label_ja="GPS の位置（毎回ずれる）")
add(id="pin",kind="pin",pos=[3300,40,CZ],k=1.5,gray=False,label_ja="動きと合わせて出した位置")
D={"name":"k8-gps-car","title_ja":"GPS で走る車と衛星","lead_ja":"場面のイメージ（見本）。","unit":"mm","measure":"none",
 "origin_ja":"原点は道路の中央の床。x は走る向き、y は上、z は手前（見本）。","axes_names":{"x":"前","y":"上","z":"手前"},
 "props":P,"view":{"az":35,"el":18},"axes":False,"grid":False}
json.dump(D,open("k8/def.json","w"),ensure_ascii=False,indent=1)
