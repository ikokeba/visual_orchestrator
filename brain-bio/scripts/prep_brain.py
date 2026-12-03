#!/usr/bin/env python3
"""prep_brain.py — HRA の脳（Allen Human Reference Atlas 3D 由来、CC BY 4.0）から、ページ用の脳と部位の表を作る（brain-bio）

  python3 scripts/prep_brain.py <3d-vh-m-allen-brain.glb> [--keep 0.35] [--out assets]

出力
  assets/brain.glb      … 部位ごとのメッシュ（名前 = 部位の id + _L/_R、単位 mm、脳の中心が原点、y 上・z 前・x は本人の左が +）。meshopt で圧縮
  assets/regions.json   … 部位の表（id・日本語名・英語名・系・葉・色・左右の有無・重心・大きさ）と出典
入手元：https://github.com/hubmapconsortium/ccf-releases の v2.0/models/3d-vh-m-allen-brain.glb
        （= NIH 3D 3DPX-020960 "Brain, Male" v1.3、https://doi.org/10.48539/HBM929.XKCL.339）
"""
import argparse, json, os, subprocess, sys, shutil
import numpy as np, trimesh, fast_simplification

# 系（色分けと、まとめて出し入れする単位）
GROUPS = {
  "frontal":   {"ja": "前頭葉", "color": "#d9826b"},
  "parietal":  {"ja": "頭頂葉", "color": "#e3b55b"},
  "temporal":  {"ja": "側頭葉", "color": "#7fb069"},
  "occipital": {"ja": "後頭葉", "color": "#5b9bd5"},
  "insula":    {"ja": "島",     "color": "#c78fd1"},
  "limbic":    {"ja": "辺縁系", "color": "#e06c9f"},
  "olfactory": {"ja": "嗅覚の通り道", "color": "#f0a35e"},
  "basal":     {"ja": "大脳基底核", "color": "#8e7cc3"},
  "forebrain": {"ja": "前脳基底部", "color": "#d1495b"},
  "dien":      {"ja": "間脳（視床・視床下部）", "color": "#4fb3bf"},
  "midbrain":  {"ja": "中脳", "color": "#c9a227"},
  "pons":      {"ja": "橋", "color": "#b08968"},
  "medulla":   {"ja": "延髄", "color": "#9c6644"},
  "cerebellum":{"ja": "小脳", "color": "#6a994e"},
  "white":     {"ja": "白質・線維", "color": "#e9e4d8"},
  "ventricle": {"ja": "脳室", "color": "#7ec8e3"},
}
# 部位：id → (日本語名, 系)。id は HRA の名前から Allen_ と _L/_R を外したもの
R = {
 # 前頭葉
 "precentral_gyrus": ("中心前回（一次運動野）", "frontal"), "superior_frontal_gyrus": ("上前頭回", "frontal"), "middle_frontal_gyrus": ("中前頭回", "frontal"),
 "inferior_frontal_gyrus_opercular_part": ("下前頭回の弁蓋部", "frontal"), "inferior_frontal_gyrus_triangular_part": ("下前頭回の三角部", "frontal"),
 "gyrus_rectus_straight_gyrus": ("直回", "frontal"), "medial_orbital_gyrus": ("内側眼窩回", "frontal"), "anterior_intermediate_orbital_gyrus": ("前中間眼窩回", "frontal"),
 "posterior_intermediate_orbital_gyrus": ("後中間眼窩回", "frontal"), "lateral_orbital_gyrus": ("外側眼窩回", "frontal"), "paracentral_lobule_rostral_part": ("中心傍小葉の前部", "frontal"),
 "frontal_operculum": ("前頭弁蓋", "frontal"), "frontal_pole": ("前頭極", "frontal"), "frontomarginal_gyrus": ("前頭縁回", "frontal"), "rostral_gyrus": ("吻側回", "frontal"),
 "paracingulate_gyrus": ("帯状傍回", "frontal"),
 # 頭頂葉
 "postcentral_gyrus": ("中心後回（一次体性感覚野）", "parietal"), "supraparietal_lobule": ("上頭頂小葉", "parietal"), "supramarginal_gyrus": ("縁上回", "parietal"),
 "angular_gyrus": ("角回", "parietal"), "precuneus": ("楔前部", "parietal"), "paracentral_lobule_caudal_part": ("中心傍小葉の後部", "parietal"), "parietal_operculum": ("頭頂弁蓋", "parietal"),
 # 側頭葉
 "superior_temporal_gyrus": ("上側頭回", "temporal"), "middle_temporal_gyrus": ("中側頭回", "temporal"), "inferior_temporal_gyrus": ("下側頭回", "temporal"),
 "occipitotemporal_fusiform_gyrus_temporal_part": ("紡錘状回（側頭部）", "temporal"), "transverse_temporal_gyrus_Heschls_gyrus": ("横側頭回（一次聴覚野）", "temporal"),
 "planum_temporale": ("側頭平面", "temporal"), "temporal_pole": ("側頭極", "temporal"), "planum_polare": ("極平面", "temporal"),
 "perirhinal_gyrus_rostral_part_of_FuGt": ("嗅周回", "temporal"),
 # 後頭葉
 "occipital_pole": ("後頭極", "occipital"), "cuneus": ("楔部", "occipital"), "lingual_gyrus_medial_occipitotemporal_gyrus": ("舌状回", "occipital"),
 "lateral_occipitotemporal_fusiform_gyrus_occipital_part": ("紡錘状回（後頭部）", "occipital"), "inferior_occipital_gyrus": ("下後頭回", "occipital"), "superior_occipital_gyrus": ("上後頭回", "occipital"),
 # 島
 "long_insular_gyri": ("長島回", "insula"), "short_insular_gyri": ("短島回", "insula"), "limen_insula": ("島閾", "insula"),
 "frontal_agranular_insular_cortex_area_Fl": ("島の無顆粒皮質（前頭側）", "insula"), "temporal_agranular_insular_cortex_area_Tl": ("島の無顆粒皮質（側頭側）", "insula"),
 # 辺縁系
 "cingulate_gyrus_rostral_anterior_part": ("帯状回の前部", "limbic"), "cingulate_gyrus_caudal_posterior_part": ("帯状回の後部", "limbic"), "ingulo_parahippocampal_isthmus": ("帯状回峡", "limbic"),
 "anterior_parahippocampal_gyrus": ("海馬傍回の前部（嗅内野を含む）", "limbic"), "posterior_parahippocampal_gyrus": ("海馬傍回の後部", "limbic"), "gyrus_ambiens": ("迂回回", "limbic"),
 "head_of_hippocampus": ("海馬頭", "limbic"), "body_of_hippocampus": ("海馬体", "limbic"), "tail_of_hippocampus": ("海馬尾", "limbic"),
 "amygdaloid_complex": ("扁桃体（ほかの核）", "limbic"), "anterior_amygdaloid_area": ("扁桃体の前野", "limbic"), "central_nuclear_group": ("扁桃体の中心核群", "limbic"),
 "lateral_nucleus": ("扁桃体の外側核", "limbic"), "basolateral_nucleus_basal_nucleus": ("扁桃体の基底外側核", "limbic"), "basomedial_nucleus_accessory_basal_nucleus": ("扁桃体の基底内側核", "limbic"),
 "anterior_cortical_nucleus": ("扁桃体の前皮質核", "limbic"), "posterior_cortical_nucleus": ("扁桃体の後皮質核", "limbic"), "medial_nucleus": ("扁桃体の内側核", "limbic"),
 "amygdalohippocampal_area": ("扁桃海馬野", "limbic"), "septal_nuclei": ("中隔核", "limbic"), "bed_nucleus_of_stria_terminalis": ("分界条床核", "limbic"),
 "subcallosal_gyrus_parolfactory_gyrus": ("梁下回", "limbic"), "fornix": ("脳弓", "limbic"), "mammillothalamic_tract": ("乳頭視床路", "limbic"),
 # 嗅覚
 "olfactory_bulb": ("嗅球", "olfactory"), "anterior_olfactory_nucleus": ("前嗅核", "olfactory"), "olfactory_tract": ("嗅索", "olfactory"),
 "piriform_region": ("梨状野（一次嗅覚野）", "olfactory"), "lateral_olfactory_gyrus": ("外側嗅回", "olfactory"),
 # 大脳基底核
 "head_of_caudate": ("尾状核頭", "basal"), "body_of_caudate": ("尾状核体", "basal"), "tail_of_caudate": ("尾状核尾", "basal"), "putamen": ("被殻", "basal"),
 "posteroventral_putamen": ("被殻の後腹側部", "basal"), "nucleus_accumbens": ("側坐核", "basal"), "external_segment_of_globus_pallidus": ("淡蒼球外節", "basal"),
 "internal_segment_of_globus_pallidus": ("淡蒼球内節", "basal"), "claustrum": ("前障", "basal"), "subthalamic_nucleus": ("視床下核", "basal"),
 # 前脳基底部
 "basal_forebrain": ("前脳基底部（マイネルト基底核を含む）", "forebrain"),
 # 間脳
 "thalamus": ("視床（ほかの核）", "dien"), "anterior_nuclear_complex_of_thalamus": ("視床前核群", "dien"), "lateral_dorsal_nucleus_of_thalamus": ("視床背外側核", "dien"),
 "mediodorsal_nucleus_of_thalamus": ("視床背内側核", "dien"), "reuniens_nucleus_medioventral_nucleus_of_thalamus": ("視床結合核", "dien"),
 "lateral_posterior_nucleus_of_thalamus": ("視床外側後核", "dien"), "pulvinar_of_thalamus": ("視床枕", "dien"), "ventral_anterior_nucleus_of_thalamus": ("視床前腹側核", "dien"),
 "ventral_lateral_nucleus_of_thalamus": ("視床外側腹側核", "dien"), "ventral_posterior_lateral_nucleus": ("視床後外側腹側核", "dien"),
 "ventral_posterior_medial_nucleus": ("視床後内側腹側核", "dien"), "dorsal_lateral_geniculate_nucleus": ("外側膝状体", "dien"), "medial_geniculate_nuclei": ("内側膝状体", "dien"),
 "centromedian_nucleus_of_thalamus": ("視床正中中心核", "dien"), "parafascicular_nucleus_of_thalamus": ("視床束傍核", "dien"), "midline_nuclear_complex": ("視床正中核群", "dien"),
 "habenular_nuclei": ("手綱核", "dien"), "pineal_body": ("松果体", "dien"), "zona_incerta": ("不確帯", "dien"),
 "hypothalamus": ("視床下部（ほかの部分）", "dien"), "preoptic_region_of_HTH": ("視床下部の視索前野", "dien"), "supraoptic_region_of_HTH": ("視床下部の視索上部", "dien"),
 "tuberal_region_of_HTH": ("視床下部の隆起部", "dien"), "mammillary_region_of_HTH": ("視床下部の乳頭体部", "dien"),
 # 中脳
 "substantia_nigra": ("黒質", "midbrain"), "red_nucleus": ("赤核", "midbrain"), "superior_colliculus": ("上丘", "midbrain"), "inferior_colliculus": ("下丘", "midbrain"),
 "pretectal_region": ("視蓋前域", "midbrain"), "cerebral_peduncle_crus_cerebri": ("大脳脚", "midbrain"), "midbrain_tegmentum": ("中脳被蓋", "midbrain"),
 # 橋
 "basilar_part_of_pons": ("橋底部", "pons"), "pontine_tegmentum": ("橋被蓋（青斑核を含む）", "pons"),
 # 延髄
 "pyramidal_part_of_medulla_oblongata": ("延髄の錐体", "medulla"), "tegmentum_of_medulla_oblongata": ("延髄被蓋（迷走神経背側核を含む）", "medulla"), "inferior_olive": ("下オリーブ核", "medulla"),
 # 小脳
 "cerebellar_vermis": ("小脳虫部", "cerebellum"), "paravermis_of_cerebellum": ("小脳の虫部傍域", "cerebellum"), "lateral_hemisphere_of_cerebellum": ("小脳半球", "cerebellum"),
 "cerebellar_deep_nuclei": ("小脳核", "cerebellum"), "superior_cerebellar_peduncle_brachium_conjunctivum": ("上小脳脚", "cerebellum"),
 "middle_cerebellar_peduncle": ("中小脳脚", "cerebellum"), "inferior_cerebellar_peduncle": ("下小脳脚", "cerebellum"),
 # 白質
 "white_matter_of_forebrain": ("大脳の白質", "white"), "white_matter_of_hindbrain": ("小脳と脳幹の白質", "white"), "corpus_callosum": ("脳梁", "white"),
 "anterior_commissure": ("前交連", "white"), "optic_radiation": ("視放線", "white"), "optic_tract": ("視索", "white"), "VH_M_optic_chiasm": ("視交叉", "white"),
 # 脳室
 "anterior_horn_of_lateral_ventricle": ("側脳室の前角", "ventricle"), "body_of_lateral_ventricle": ("側脳室の体部", "ventricle"), "posterior_horn_of_lateral_ventricle": ("側脳室の後角", "ventricle"),
 "inferior_horn_of_lateral_ventricle": ("側脳室の下角", "ventricle"), "atrium_of_lateral_ventricle": ("側脳室の房", "ventricle"), "third_ventricle": ("第三脳室", "ventricle"),
 "fourth_ventricle": ("第四脳室", "ventricle"), "cerebral_aqueduct": ("中脳水道", "ventricle"), "central_canal_of_medulla_oblongata": ("延髄の中心管", "ventricle"),
}
# 大脳皮質（外から見える面）
CORTEX = {"frontal", "parietal", "temporal", "occipital", "insula"}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("src"); ap.add_argument("--keep", type=float, default=0.35); ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "assets"))
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    sc = trimesh.load(a.src, force="scene")
    parts = []
    for node in sc.graph.nodes_geometry:
        T, g = sc.graph[node]; m = sc.geometry[g]
        v = trimesh.transformations.transform_points(m.vertices, T) * 1000.0  # m → mm
        nm = node.replace("Allen_", "")
        side = "" if nm.startswith("VH_M") else nm[-2:]
        base = nm if nm.startswith("VH_M") else nm[:-2]
        if base not in R: print("表にない部位：", base, file=sys.stderr); continue
        parts.append((base, side.strip("_"), v, np.asarray(m.faces)))
    allv = np.vstack([p[2] for p in parts]); c = (allv.min(0) + allv.max(0)) / 2
    print("大きさ (mm)：", (allv.max(0) - allv.min(0)).round(1))
    # 向き：HRA は x が左右、y が上、z が前。L の部位が x<0 にある → 本人の左を +x にそろえる
    lx = np.mean([p[2][:, 0].mean() for p in parts if p[1] == "L"]); flip = -1.0 if lx < 0 else 1.0
    out_scene = trimesh.Scene(); info = {}; total = 0
    for base, side, v, f in parts:
        v = (v - c) * np.array([flip, 1, 1])
        if flip < 0: f = f[:, ::-1]
        n = len(f); keep = a.keep if n > 3000 else (0.6 if n > 600 else 1.0)
        target = max(min(n, 240), int(n * keep))
        if target < n:
            try: v2, f2 = fast_simplification.simplify(v.astype(np.float32), f.astype(np.int64), target_reduction=1 - target / n); v, f = v2, f2
            except Exception as e: print("間引けない", base, e, file=sys.stderr)
        mesh = trimesh.Trimesh(v, f, process=True); trimesh.smoothing.filter_taubin(mesh, iterations=4) if len(f) > 2000 else None
        name = base + ("_" + side if side else "")
        out_scene.add_geometry(mesh, node_name=name, geom_name=name); total += len(mesh.faces)
        d = info.setdefault(base, {"sides": [], "c": [], "faces": 0}); d["sides"].append(side or "M"); d["c"].append(mesh.centroid.round(1).tolist()); d["faces"] += len(mesh.faces)
        d.setdefault("bb", []).append([mesh.bounds[0].round(1).tolist(), mesh.bounds[1].round(1).tolist()])
    print("三角形：", total)
    raw = os.path.join(a.out, "brain.raw.glb"); out_scene.export(raw)
    gp = shutil.which("gltfpack") or os.path.join("/tmp/claude-0/node_modules/.bin", "gltfpack")
    dst = os.path.join(a.out, "brain.glb")
    try: subprocess.run([gp, "-i", raw, "-o", dst, "-cc", "-kn", "-km"], check=True); os.remove(raw)
    except Exception as e: print("gltfpack が使えないので圧縮しない：", e, file=sys.stderr); os.replace(raw, dst)
    regions = []
    for base, (ja, grp) in R.items():
        if base not in info: continue
        d = info[base]; bb = np.array(d["bb"]); lo = bb[:, 0].min(0); hi = bb[:, 1].max(0)
        regions.append({"id": base, "ja": ja, "en": base.replace("VH_M_", "").replace("_", " "), "group": grp, "cortex": grp in CORTEX, "sides": d["sides"],
                        "center": {s: cc for s, cc in zip(d["sides"], d["c"])}, "size": (hi - lo).round(1).tolist(), "faces": d["faces"]})
    meta = {"source": "Allen Human Reference Atlas – 3D, 2020（Ding et al., 2016）を HuBMAP が整えた 3D Reference Organ for Brain, Male v1.3",
            "credit": "脳の形：HuBMAP CCF 3D Reference Object Library「3D Reference Organ for Brain, Male v1.3」（Kristen Browne, Heidi Schlehlein. 2023. https://doi.org/10.48539/HBM929.XKCL.339）、元は Allen Human Reference Atlas – 3D, 2020（Ding et al., 2016）。CC BY 4.0。間引きと向きの調整をした。",
            "license": "CC-BY-4.0", "publish": True, "units": "mm", "axes": {"x": "本人の左が +", "y": "上", "z": "前"},
            "groups": GROUPS, "regions": regions}
    json.dump(meta, open(os.path.join(a.out, "regions.json"), "w"), ensure_ascii=False, indent=1)
    print("書き出し：", dst, os.path.getsize(dst) // 1024, "KB ・ 部位", len(regions))

if __name__ == "__main__": main()
