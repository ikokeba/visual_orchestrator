#!/usr/bin/env python3
"""build_hq.py — scene3d の build_page.py で作ったページを、入口の挿絵向けに仕上げ直す。
  python3 build_hq.py 定義.json 出力フォルダ [--sun x,y,z]
  1) kit/scene3d/build_page.py で index.html を作る  2) three.js をローカル（three/）に置き換える
  3) props_extra.js の小道具を足す  4) 影・環境光・ACES の色調・柔らかい光の描き方に差し替える
"""
import sys, os, re, subprocess, shutil, json
H = os.path.dirname(os.path.abspath(__file__)); KIT = "/mnt/project-files/skill-fixes/work/visual-orchestrator/kit"
d, out = sys.argv[1], sys.argv[2]
sun = "1.6,3.2,2.2"
if "--sun" in sys.argv: sun = sys.argv[sys.argv.index("--sun") + 1]
os.makedirs(out, exist_ok=True)
r = subprocess.run(["python3", f"{KIT}/scene3d/build_page.py", "--def", d, "--out", out, "--assets", os.path.join(H, "assets")], capture_output=True, text=True)
if r.returncode: sys.exit(r.stdout + r.stderr)
p = os.path.join(out, "index.html"); s = open(p, encoding="utf-8").read()
three = os.path.join(H, "three")
if not os.path.isdir(three): sys.exit("three/ が無い。npm pack three@0.160.0 を展開して three/ に置く（kit/illust.md）")
shutil.rmtree(os.path.join(out, "three"), ignore_errors=True); shutil.copytree(three, os.path.join(out, "three"))
s = s.replace("https://cdn.jsdelivr.net/npm/three@0.160.0/", "./three/")
extra = open(os.path.join(H, "props_extra.js"), encoding="utf-8").read()
def sub(a, b, cnt=1):
    global s
    if a not in s: sys.exit("差し替え先が見つからない：" + a[:60])
    s = s.replace(a, b, cnt)
sub('import * as SkeletonUtils', 'import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";\nimport * as SkeletonUtils')
sub("const DEF=", extra + "\nconst DEF=")
sub("const P3=createProps3D(THREE,{unit:DEF.unit||\"mm\"}),U=P3.U;", "const P3=createProps3D(THREE,{unit:DEF.unit||\"mm\"}),U=P3.U;extendProps3D(P3,THREE);")
sub("R.setPixelRatio(Math.min(2,devicePixelRatio));", "R.setPixelRatio(Math.min(4,devicePixelRatio));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.outputColorSpace=THREE.SRGBColorSpace;")
sub("scene.add(new THREE.HemisphereLight(0xffffff,0x8a8f96,1.25));{const k=new THREE.DirectionalLight(0xffffff,1.5);k.position.set(1.5,3,2);scene.add(k);}",
    "{const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;}scene.add(new THREE.HemisphereLight(0xffffff,0x9aa0a8,0.4));const SUN=new THREE.DirectionalLight(0xfff6ea,2.1);SUN.userData.dir=new THREE.Vector3(%s).normalize();scene.add(SUN,SUN.target);" % sun)
hq = r"""
function hqPrep(){
  const box=new THREE.Box3();scene.traverse(o=>{if(o.isMesh&&!(function a(x){while(x){if(x.userData&&x.userData.noShadow)return true;x=x.parent}return false})(o))box.expandByObject(o)});
  const c=box.getCenter(new THREE.Vector3()),sz=box.getSize(new THREE.Vector3()),rad=sz.length()/2;
  SUN.position.copy(c).add(SUN.userData.dir.clone().multiplyScalar(rad*2));SUN.target.position.copy(c);SUN.castShadow=true;scene.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m&&m.envMapIntensity!==undefined)m.envMapIntensity=0.45})});
  const sc=SUN.shadow.camera;sc.left=-rad;sc.right=rad;sc.top=rad;sc.bottom=-rad;sc.near=0.01;sc.far=rad*5;sc.updateProjectionMatrix();SUN.shadow.mapSize.set(4096,4096);SUN.shadow.bias=-0.0004;SUN.shadow.normalBias=rad*0.002;SUN.shadow.radius=5;
  scene.traverse(o=>{if(!o.isMesh)return;let ns=false,x=o;while(x){if(x.userData&&x.userData.noShadow){ns=true;break}x=x.parent}
    const m=Array.isArray(o.material)?o.material[0]:o.material;const tr=m&&m.transparent&&m.opacity<0.9;o.castShadow=!ns&&!tr;o.receiveShadow=!ns;});
}
"""
sub("window.__illust=async(o={})=>{", hq + "window.__illust=async(o={})=>{hqPrep();")
sub("function size(){", "hqPrep();function size(){")
open(p, "w", encoding="utf-8").write(s)
print("ok", out)
