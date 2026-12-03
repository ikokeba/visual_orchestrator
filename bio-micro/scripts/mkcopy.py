import re,json
s=open("copy.md").read(); sec={}
for block in s.split("\n# "):
    block=block.lstrip("# "); h,_,body=block.partition("\n"); sec[h.strip()]=body.strip()
def steps(t): return [re.sub(r"^\d+\.\s*","",l) for l in t.splitlines() if re.match(r"^\d+\.",l)]
F=steps(sec["ツアー：指先"]); R=steps(sec["ツアー：顔"]); Wt=steps(sec["ツアー：手首"])
C={"hb":{"finger":sec["拡大の説明：指先"],"face":sec["拡大の説明：顔"],"wrist":sec["拡大の説明：手首"]},"CAPW":sec["手首の PPG（説明）"],"CAPF":sec["指先の SpO2（説明）"],"CAPR":sec["顔の rPPG（説明）"],"CAPM":sec["模式図の注意"],"CAPS":sec["出典"],
 "tour":{"finger":[["led",F[0],""],["derm",F[1],""],["pd",F[2],""],["art",F[3],""],["art",F[4],"sa70"],["pd",F[5],"sa97"]],
         "wrist":[["led",Wt[0],""],["pap",Wt[1],""],["pd",Wt[2],""],["pd",Wt[3],""]],
         "face":[["light",R[0],"light"],["epi",R[1],""],["pap",R[2],""],["epi",R[3],"dark"],["cam",R[4],"move"],["cam",R[5],""]]}}
json.dump(C,open("copy.json","w"),ensure_ascii=False,indent=1)
