#!/usr/bin/env python3
"""A（NHK 風）のページを作る：scene3d の build_page.py → three/ をローカルに → nhk_inject.js を差し込む。
使い方: python3 build_nhk.py def_a.json 出力フォルダ <three のフォルダ>"""
import sys, os, subprocess, shutil
H = os.path.dirname(os.path.abspath(__file__)); K = "/mnt/project-files/skill-fixes/work/visual-orchestrator/kit"
d, out, three = sys.argv[1:4]
r = subprocess.run(["python3", f"{K}/scene3d/build_page.py", "--def", d, "--out", out, "--three", three], capture_output=True, text=True)
if r.returncode: sys.exit(r.stdout + r.stderr)
p = os.path.join(out, "index.html"); s = open(p, encoding="utf-8").read()
a = "window.__illust=async(o={})=>{"
assert a in s
s = s.replace(a, open(os.path.join(H, "nhk_inject.js"), encoding="utf-8").read() + "\n" + a, 1)
open(p, "w", encoding="utf-8").write(s); print("ok", p)
