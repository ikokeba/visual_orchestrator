"""k9 変更案 A・B の 3D の場面の定義（scene3d）を書く。元は robot/s1_3d/k9/make_def.py（v2 の場面）。
部品はすべて kit/props3d の既存のもの（room・sofa・bookshelf・round_table・desk_office・chair_office・robot_vac・marker・sight・cable・monitor・plate・ellipsoid）。自作なし。
使い方: python3 make_defs.py"""
import json, math
B = "#1f4e8c"; O = "#c8571b"
W, D = 4600, 3600
R = [650, 30, 650]
LM = {"m_shelf": [W/2-200, 30+1900, 250], "m_sofa": [250, 30+720, -D/2+560], "m_desk": [-1450, 30+760, -D/2+390], "m_table": [-650, 30+500, 750]}
def base(hq_extra):
    P = []
    def add(**k): P.append({a: b for a, b in k.items() if b is not None})
    add(id="room", kind="room", pos=[0, 0, 0], size=[W, D], wall_h=1700, walls=["back", "right"], gray=False)
    if hq_extra: add(id="rug", kind="plate", pos=[-300, 30, 450], size=[2600, 1700], t=14, color="#b9c4d2")
    add(id="sofa", kind="sofa", pos=[250, 30, -D/2+470], gray=False, label_ja="ソファ")
    add(id="desk", kind="desk_office", pos=[-1450, 30, -D/2+390], gray=False, label_ja="机")
    if hq_extra: add(id="mon", kind="monitor", pos=[-1850, 30+740, -D/2+300], rot=[0, 12, 0], gray=False, k=1.5)
    add(id="chair", kind="chair_office", pos=[-1500, 30, -850], rot=[0, 200, 0], gray=False)
    add(id="shelf", kind="bookshelf", pos=[W/2-200, 30, 250], rot=[0, -90, 0], gray=False, label_ja="棚")
    add(id="table", kind="round_table", pos=[-650, 30, 750], gray=False, label_ja="テーブル")
    for k, v in LM.items(): add(id=k, kind="marker", pos=v, k=1.3, color=B, gray=False)
    add(id="robot", kind="robot_vac", pos=R, k=1.45, gray=False, label_ja="掃除ロボット")
    top = [R[0], R[1]+190, R[2]]
    for k, v in LM.items(): add(id="sight_"+k, kind="sight", **{"from": top, "to": [v[0], v[1]+210, v[2]], "color": B, "r": 26, "gray": False})
    trail = [[-2000, 45, 1500], [-1650, 45, 1300], [-1400, 45, 950], [-1000, 45, 1450], [-300, 45, 1500], [150, 45, 1050], [300, 45, 720], [R[0]-200, 45, R[2]]]
    add(id="trail", kind="cable", path=trail, r=11, color="#3f4753")
    return P
def d(P, extra):
    D_ = {"name": "k9-robot-room", "title_ja": "部屋を回る掃除ロボット", "lead_ja": "場面のイメージ（見本）。", "unit": "mm", "measure": "none",
          "origin_ja": "原点は部屋の中央の床。x は右、y は上、z は手前（見本）。", "axes_names": {"x": "右", "y": "上", "z": "手前"},
          "props": P, "view": {"az": -32, "el": 30}, "axes": False, "grid": False, "quality": "hq"}
    D_.update(extra); return D_
# B：明るい背景のまま。日なたの光を低く・暖かく、ラグとモニターを足し、床に不確かさの楕円（橙）を敷く
PB = base(True)
PB.append(dict(id="ell_r", kind="ellipsoid", pos=[R[0]-100, 34, R[2]+30], size=[820, 14, 380], rot=[0, 24, 0], color=O, opacity=0.38, gray=False))
json.dump(d(PB, {"sun": [-1.6, 2.6, 2.4], "exposure": 1.15}), open("def_b.json", "w"), ensure_ascii=False, indent=1)
# A（NHK 風）の元の場面：既定の部品だけ。X 線の見た目は build_nhk.py が材質を差し替えて作る
json.dump(d(base(False), {"sun": [-1.6, 3.2, 2.2]}), open("def_a.json", "w"), ensure_ascii=False, indent=1)
print("ok")
