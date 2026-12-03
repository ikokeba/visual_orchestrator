# 論文 k14 の入口の絵：視覚の経路を光らせた脳

- 部品の名前：`k14-brain-entry`
- 種類：挿絵
- 分野：4. 3D・生体の図

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 動く論文レポート | https://claude.ai/artifact/WtRhtTcZ86rLsfZEevcmut | k14 入口（#k14 の figure.scene） | good「回せるとよい。あと映像フォーマットがよい」 |

## 生成元

brain-bio `scripts/build_page.py scene14.json` → `render.mjs`（playwright で撮る）→ `crop.py`。手順は `make_all.sh`。元は `/mnt/project-files/famous-papers/brain/s1_3d/`

## このフォルダのファイル

- `scene14.json`
- `render.mjs`
- `make_all.sh`
- `crop.py`
- `k14_s1.credits.txt`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`BB=<brain-bio> bash make_all.sh`（three.js は npm pack でローカルに置く）

## ベースにして変えてよい所

`scene14.json` の `focus`（光らせる部位）・`view`（`az`・`el`）・`style`、`render.mjs` の引数（向き・拡大・大きさ）

## 印が付いた所（ここを崩さない）

半透明の脳を上から見て、目から視覚野までの経路を光らせた絵

## ほかで使われた場所

- 有名な論文を分野別に読む（スライド）（https://claude.ai/artifact/J5wqDfLFVDgtJPuKGNNgmr）：スライド 68 枚目（k14 の入口）の同じ絵。印なし

## 注意

ka のコメント：「回せるとよい。あと映像フォーマットがよい」。次に作るときは、静止画でなく回せる 3D（brain-bio のページを埋め込む）と、映像用の見た目（暗い背景・光）にする。AVOID.md にも書いた。
