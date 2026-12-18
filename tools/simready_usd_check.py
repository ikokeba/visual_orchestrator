#!/usr/bin/env python3
"""simready_usd_check.py — USD の取り込み（kit/simready）を、SimReady と同じ並びの試験用パッケージで確かめる。

  python3 tools/simready_usd_check.py        # 要るもの：pip install usd-core trimesh fast-simplification numpy

試験用の形は自作の箱だけ（配布物は使わない）。並びは SimReady の公開パッケージに合わせた：
ルート（バイナリ .usd、PhysX の切り替え）→ payloads/base.usda（同じ形を instanceable で 2 つ）→ instances.usda（材質を部分ごとに結ぶ、材質も instanceable）
→ geometries.usd（Z が上・単位 cm、四角形と八角形の面、案内用と見えない形）・materials.usda（OmniPBR の定数と UsdPreviewSurface）。
確かめること：大きさ（単位・上の向き・置いた位置）、案内用と見えない形と衝突用の形を入れない、明るさの段、ルートの選び方（root_usds.json の entries）、
.usdz、単位の書いていない USD の注意、CC BY の作者・題名。
"""
import os, sys, json, math, shutil, subprocess, tempfile
from pxr import Usd, UsdGeom, UsdShade, UsdUtils, Sdf, Gf
K = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "visual-orchestrator", "kit", "simready")
T = tempfile.mkdtemp(prefix="usdcheck-"); OUT = os.path.join(T, "pkg"); bad = []
def make():
    out = OUT; S = os.path.join(out, "simready_usd"); P = os.path.join(S, "payloads")
    os.makedirs(os.path.join(out, ".metadata"), exist_ok=True); os.makedirs(os.path.join(P, "PhysX"), exist_ok=True)
    json.dump({"format_version": "1.0", "entries": ["simready_usd/sm_test_chair_01.usd"]}, open(os.path.join(out, ".metadata", "com.nvidia.simready.root_usds.json"), "w"))
    def box(x0, y0, z0, x1, y1, z1, base):   # 四角形の面 6 枚
        v = [(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
        f = [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
        return v, [[base+i for i in q] for q in f]
    def stamp(layer):
        layer.upAxis = None
    # geometries.usd（バイナリ）：Z が上、単位 cm（metersPerUnit 0.01）で、座面・背もたれ・細い脚 4 本・八角形の台
    g = Usd.Stage.CreateNew(os.path.join(P, "geometries.usd")); UsdGeom.SetStageUpAxis(g, "Z"); UsdGeom.SetStageMetersPerUnit(g, 0.01)
    g.DefinePrim("/Geometries", "Scope"); g.DefinePrim("/Geometries/mesh_00", "Xform"); m = UsdGeom.Mesh.Define(g, "/Geometries/mesh_00/mesh_00")
    V = []; F = []; parts = {}
    def add(name, b):
        v, f = box(*b, len(V)); s = len(F); V.extend(v); F.extend(f); parts.setdefault(name, []).extend(range(s, s + len(f)))
    add("seat", (-25, -25, 45, 25, 25, 52)); add("back", (-25, 20, 52, 25, 25, 95))
    for sx in (-1, 1):
        for sy in (-1, 1): add("leg", (sx*22-1, sy*22-1, 0, sx*22+1, sy*22+1, 45))
    import math   # 八角形の面 1 枚（多角形の面の分け方を試す）
    c0 = len(V); V.extend([(30*math.cos(k*math.pi/4)+60, 30*math.sin(k*math.pi/4), 0) for k in range(8)]); s = len(F); F.append(list(range(c0, c0+8))); parts["leg"].append(s)
    m.CreatePointsAttr([Gf.Vec3f(*p) for p in V]); m.CreateFaceVertexCountsAttr([len(q) for q in F]); m.CreateFaceVertexIndicesAttr([i for q in F for i in q])
    for nm, fam in (("seat", "fabric"), ("back", "fabric"), ("leg", "metal")):
        pass
    api = UsdShade.MaterialBindingAPI.Apply(m.GetPrim())
    for sub, idx in (("opaque__fabric__gray_a", parts["seat"] + parts["back"]), ("opaque__metal__painted_black_a", parts["leg"])):
        UsdGeom.Subset.Define(g, f"/Geometries/mesh_00/mesh_00/{sub}").CreateIndicesAttr(idx); gs = UsdGeom.Subset(g.GetPrimAtPath(f"/Geometries/mesh_00/mesh_00/{sub}")); gs.CreateElementTypeAttr("face"); gs.CreateFamilyNameAttr("materialBind")
    # 入れてはいけない形：案内用（guide）と見えない形
    for nm, kind in (("collider_guide", "guide"), ("hidden", "invisible")):
        q = UsdGeom.Mesh.Define(g, f"/Geometries/mesh_00/{nm}"); v, f = box(-200, -200, 0, 200, 200, 300, 0)
        q.CreatePointsAttr([Gf.Vec3f(*p) for p in v]); q.CreateFaceVertexCountsAttr([4]*6); q.CreateFaceVertexIndicesAttr([i for x in f for i in x])
        if kind == "guide": q.CreatePurposeAttr("guide")
        else: q.CreateVisibilityAttr("invisible")
    g.GetRootLayer().Save()
    # materials.usda：OmniPBR の定数と UsdPreviewSurface（SimReady と同じ書き方）
    mt = Usd.Stage.CreateNew(os.path.join(P, "materials.usda")); UsdGeom.SetStageUpAxis(mt, "Z"); mt.DefinePrim("/Materials", "Scope")
    for nm, col in (("opaque__metal__painted_black_a", (0.0127,)*3), ("opaque__fabric__gray_a", (0.30, 0.30, 0.32))):
        mat = UsdShade.Material.Define(mt, f"/Materials/{nm}")
        ps = UsdShade.Shader.Define(mt, f"/Materials/{nm}/Principled_BSDF"); ps.CreateIdAttr("UsdPreviewSurface"); ps.CreateInput("diffuseColor", Sdf.ValueTypeNames.Color3f).Set(Gf.Vec3f(*col))
        om = UsdShade.Shader.Define(mt, f"/Materials/{nm}/OmniPBR_Shader"); om.CreateInput("diffuse_color_constant", Sdf.ValueTypeNames.Color3f).Set(Gf.Vec3f(*col))
        mat.CreateSurfaceOutput().ConnectToSource(ps.ConnectableAPI(), "surface")
    mt.GetRootLayer().Save()
    # instances.usda：形を参照し、材質を部分ごとに結ぶ（材質は instanceable）
    ins = Usd.Stage.CreateNew(os.path.join(P, "instances.usda")); UsdGeom.SetStageUpAxis(ins, "Z"); ins.DefinePrim("/Instances", "Scope")
    x = ins.DefinePrim("/Instances/mesh_00", "Xform"); x.GetReferences().AddReference("./geometries.usd", "/Geometries/mesh_00")
    ins.DefinePrim("/Instances/mesh_00/VisualMaterials", "Scope")
    for nm in ("opaque__metal__painted_black_a", "opaque__fabric__gray_a"):
        mp = ins.DefinePrim(f"/Instances/mesh_00/VisualMaterials/{nm}", "Material"); mp.GetReferences().AddReference("./materials.usda", f"/Materials/{nm}"); mp.SetInstanceable(True)
    mesh = ins.OverridePrim("/Instances/mesh_00/mesh_00")
    UsdShade.MaterialBindingAPI.Apply(mesh).Bind(UsdShade.Material(ins.GetPrimAtPath("/Instances/mesh_00/VisualMaterials/opaque__fabric__gray_a")))
    for nm in ("opaque__metal__painted_black_a", "opaque__fabric__gray_a"):
        sp = ins.OverridePrim(f"/Instances/mesh_00/mesh_00/{nm}"); UsdShade.MaterialBindingAPI.Apply(sp).Bind(UsdShade.Material(ins.GetPrimAtPath(f"/Instances/mesh_00/VisualMaterials/{nm}")))
    ins.GetRootLayer().Save()
    # base.usda：Z が上・単位 m。同じ形を 2 つ（instanceable）、2 つ目は 1 m ずらして 90 度回す
    b = Usd.Stage.CreateNew(os.path.join(P, "base.usda")); UsdGeom.SetStageUpAxis(b, "Z"); UsdGeom.SetStageMetersPerUnit(b, 1.0)
    r = UsdGeom.Xform.Define(b, "/RootNode"); b.SetDefaultPrim(r.GetPrim()); b.DefinePrim("/RootNode/Geometry", "Scope")
    for i, (t, rz) in enumerate(((0, 0), (1.0, 90))):
        o = UsdGeom.Xform.Define(b, f"/RootNode/Geometry/obj_{i:02d}"); o.AddTranslateOp().Set(Gf.Vec3d(t, 0, 0)); o.AddRotateZOp().Set(rz); o.AddScaleOp().Set(Gf.Vec3f(0.01, 0.01, 0.01))
        o.GetPrim().GetReferences().AddReference("./instances.usda", "/Instances/mesh_00"); o.GetPrim().SetInstanceable(True)
    cv = UsdGeom.BasisCurves.Define(b, "/RootNode/Grasp/curve"); cv.CreatePointsAttr([Gf.Vec3f(-5, 0, 0), Gf.Vec3f(5, 0, 0)]); cv.CreateCurveVertexCountsAttr([2])
    b.GetRootLayer().Save()
    # PhysX/enabled.usda：衝突用の大きな箱（purpose guide）を足す。入ってはいけない
    pe = Usd.Stage.CreateNew(os.path.join(P, "PhysX", "enabled.usda")); UsdGeom.SetStageUpAxis(pe, "Z"); pe.SetDefaultPrim(pe.OverridePrim("/RootNode"))
    cm = UsdGeom.Mesh.Define(pe, "/RootNode/collision"); v, f = box(-9, -9, 0, 9, 9, 9, 0); cm.CreatePointsAttr([Gf.Vec3f(*p) for p in v]); cm.CreateFaceVertexCountsAttr([4]*6); cm.CreateFaceVertexIndicesAttr([i for x in f for i in x]); cm.CreatePurposeAttr("guide")
    pe.GetRootLayer().Save()
    open(os.path.join(P, "PhysX", "disabled.usda"), "w").write('#usda 1.0\n(\n    defaultPrim = "RootNode"\n    upAxis = "Z"\n)\n\nover "RootNode"\n{\n}\n')
    # ルート（バイナリ .usd）：RootNode に base を payload で、PhysX の切り替え（variant）で enabled/disabled を payload で
    rt = Usd.Stage.CreateNew(os.path.join(S, "sm_test_chair_01.usd")); UsdGeom.SetStageUpAxis(rt, "Z"); UsdGeom.SetStageMetersPerUnit(rt, 1.0)
    rp = rt.DefinePrim("/RootNode", "Xform"); rt.SetDefaultPrim(rp); rp.GetPayloads().AddPayload("./payloads/base.usda")
    vs = rp.GetVariantSets().AddVariantSet("PhysX")
    for vn in ("enabled", "disabled"):
        vs.AddVariant(vn); vs.SetVariantSelection(vn)
        with vs.GetVariantEditContext(): rp.GetPayloads().AddPayload(f"./payloads/PhysX/{vn}.usda")
    vs.SetVariantSelection("enabled"); rt.GetRootLayer().Save()
def run(*a):
    return subprocess.run([sys.executable, *a], capture_output=True, text=True)
def ok(cond, what):
    print(("OK  " if cond else "NG  ") + what); cond or bad.append(what)
def tones(glb):
    import trimesh
    sc = trimesh.load(glb, force="scene"); return sorted((round(g.visual.material.baseColorFactor[0] / 255, 1), len(g.faces)) for g in sc.geometry.values())
make(); root = os.path.join(OUT, "simready_usd", "sm_test_chair_01.usd")
for v in ("enabled", "disabled"):
    r = run(os.path.join(K, "usd2glb.py"), root, os.path.join(T, v + ".glb"), "--variant", "PhysX=" + v); info = json.loads(r.stdout.strip().splitlines()[-1]) if r.returncode == 0 else {}
    ok(info.get("size_m") == [1.55, 0.95, 1.2], f"PhysX={v}：大きさ 1550×950×1200 mm（いま {info.get('size_m')}）")
    ok(info.get("tris") == 156, f"PhysX={v}：三角形 156（案内用・見えない・衝突用の形を入れない。いま {info.get('tris')}）")
ok(tones(os.path.join(T, "enabled.glb")) == [(0.2, 108), (0.5, 48)], "明るさの段：脚と台は暗い、座面と背もたれは中（材質の定数を読む）")
open(os.path.join(OUT, "simready_usd", "aaa_decoy.usda"), "w").write("#usda 1.0\n")   # ルートでない .usd があっても、root_usds.json の entries で選ぶ
hf = "https://huggingface.co/datasets/nvidia/simready-assets/tree/0000000/test_chair"; d = os.path.join(T, "assets")
r = run(os.path.join(K, "simready.py"), "import", OUT, "--name", "test_chair", "--license", "cc-by-4.0", "--source", hf, "--dest", d)
ok(r.returncode == 0 and "1550 × 950 × 1200" in r.stdout, "import：SimReady の並びのフォルダを取り込める（root_usds.json の entries）")
m = json.load(open(os.path.join(d, "test_chair.json"), encoding="utf-8")) if r.returncode == 0 else {}
ok("作者 nvidia" in m.get("credit", "") and "三角形を減らし" not in m.get("credit", ""), "出典の文：作者・題名を出どころから補い、減らしていないので「三角形を減らし」を書かない")
z = os.path.join(T, "z"); os.makedirs(z); UsdUtils.CreateNewUsdzPackage(Sdf.AssetPath(root), os.path.join(z, "chair.usdz"))
r = run(os.path.join(K, "simready.py"), "import", z, "--name", "chair_z", "--license", "cc-by-4.0", "--author", "a", "--title", "b", "--source", "https://example.org/x", "--dest", d)
ok(r.returncode == 0 and "1550 × 950 × 1200" in r.stdout, ".usdz だけのフォルダを取り込める")
r = run(os.path.join(K, "simready.py"), "import", os.path.join(z, "chair.usdz"), "--name", "chair_y", "--license", "cc-by-4.0", "--source", "https://example.org/x", "--dest", d)
ok(r.returncode != 0 and "作者と題名" in (r.stderr + r.stdout), "CC BY 4.0 の USD は、作者・題名が無いと止まる")
st = Usd.Stage.CreateNew(os.path.join(T, "bare.usda")); b = UsdGeom.Mesh.Define(st, "/Box")
b.CreatePointsAttr([Gf.Vec3f(x, y, zz) for zz in (0, 50) for x, y in ((0, 0), (100, 0), (100, 100), (0, 100))]); b.CreateFaceVertexCountsAttr([4] * 6)
b.CreateFaceVertexIndicesAttr([0, 3, 2, 1, 4, 5, 6, 7, 0, 1, 5, 4, 1, 2, 6, 5, 2, 3, 7, 6, 3, 0, 4, 7]); st.Save()
r = run(os.path.join(K, "usd2glb.py"), os.path.join(T, "bare.usda"), os.path.join(T, "bare.glb")); info = json.loads(r.stdout.strip().splitlines()[-1]) if r.returncode == 0 else {}
ok(len(info.get("unit_guess", [])) == 2 and info.get("size_m") == [1.0, 1.0, 0.5], "単位・上の向きの無い USD：決まり（cm・y が上）で読み、unit_guess で知らせる")
shutil.rmtree(T, ignore_errors=True)
print(f"問題：{len(bad)} 件"); sys.exit(1 if bad else 0)
