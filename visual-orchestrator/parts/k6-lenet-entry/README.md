# 論文 k6 の入口の絵：LeNet-5 風の nn-arch 3D

- 部品の名前：`k6-lenet-entry`
- 種類：挿絵
- 分野：4. 3D・生体の図

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | k6 入口の nn-arch 3D（#k6 の 1 つ目の figure） | good |

## 生成元

nn-arch `scripts/build_page.py --def k6_lenet5.json` → `mkillust.py`（背景なし）→ `shot3d.js`（撮影）→ `finish.py`。定義は `make_defs.py` が書く。元は `/mnt/project-files/famous-papers/ai/s1_3d/`（同じ物が `/mnt/project-files/skill-fixes/3d-additions/nn-arch/examples/illust3d/` にもある）

## このフォルダのファイル

- `README.txt`
- `k6_lenet5.json`
- `make_defs.py`
- `mkillust.py`
- `finish.py`
- `shot3d.js`
- `post_common.js`
- `post_k6.js`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`D=<nn-arch> python3 make_defs.py` → `python3 $D/scripts/build_page.py --def k6_lenet5.json --out page_k6` → `python3 mkillust.py page_k6/index.html page_k6/illust.html` → `node shot3d.js page_k6/illust.html big_k6.png 2400 1500 "__nn.labels('none')"` → `python3 finish.py big_k6.png k6_s1.png`（手順は README.txt）

## ベースにして変えてよい所

`make_defs.py` の入力の数字（DIGIT）、層の並び、橙の窓の位置、撮る向き

## 印が付いた所（ここを崩さない）

手書きの数字が畳み込みの層を通って数字になる流れを 1 枚で見せる絵

## ほかで使われた場所

- 有名な論文を分野別に読む（スライド）（https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr）：スライド 28 枚目（k6 の入口）の同じ絵。印なし

## 注意

同じ作り方の k7（Transformer）の入口の 3D は ka が bad 相当のコメント（AVOID.md）。この作り方を Transformer に当てない。
