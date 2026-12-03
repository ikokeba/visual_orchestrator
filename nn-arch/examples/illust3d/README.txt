k6（LeNet-5）と k7（Transformer）の入口の絵の定義。後処理なしで、拡張した機能（style・data.scale・data.marks・stack・arcs・tokens のブロック）だけで描く。
D=nn-arch のフォルダ。three.js は npm pack three@0.160.0 → tar xzf（./package）。
  THREE_DIR=/tmp/nn-3d/package NODE_PATH=<playwright の node_modules> node $D/scripts/illust3d.js k6_lenet5.json k6.png
  同 k7_transformer.json k7.png        （幅 2400px・背景透明・文字なし。--width で変える）
定義の手順：make_defs.py（famous-papers/ai/s1_3d）が書く k6 の画素データ（図は sklearn の digits の 6）に、style・scale・marks を足したのが k6_lenet5.json。
