k6・k7 の入口の絵（nn-arch の 3D）の作り方。three@0.160.0 は npm pack でローカルに置く（node_modules は入れない）。
D=nn-arch のフォルダ
DIGIT 省略可。D=$D python3 make_defs.py        -> k6_lenet5.json, k7_transformer.json
python3 $D/scripts/build_page.py --def k6_lenet5.json --out page_k6   （k7 も同様）
python3 mkillust.py page_k6/index.html page_k6/illust.html          （背景なし版）
node shot3d.js page_k6/illust.html big_k6.png 2400 1500 "__nn.labels('none')"   （shot3d.js の three の置き場 /tmp/ai-3d/package は書き換える）
python3 finish.py big_k6.png k6_s1.png                               （余白を詰めて幅 2400px）
