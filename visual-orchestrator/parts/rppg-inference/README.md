# 顔の rPPG の推論（つまみ・顔と 7 ROI・ネットワーク 3D・推論した脈波）

- 部品の名前：`rppg-inference`
- 種類：3D ページ
- 分野：4. 3D・生体の図

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 顔の rPPG の推論 | https://claude.ai/artifact/LdbmZKt5UANHrGECU2WhyF | ページ全体（#card：つまみ・顔と 7 ROI・ROI ごとの変化・ネットワーク 3D・推論した脈波・仕組み） | good |

## 生成元

nn-arch `examples/rppg/`：`rppg.mjs`（映像と ROI の合成）→`dump.mjs`→`train.py`（PyTorch）→`weights.json`・`weights_1ch.json`→`make_preset.mjs`（`presets/rppg_stmap.json`）→`page.tpl.html`＋`copy.md`→`build.py`。数式とグラフは visual-orchestrator の `kit/mathplot.js`

## このフォルダのファイル

- `copy.md`
- `build.py`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`cd nn-arch/examples/rppg && node dump.mjs && python3 train.py && node make_preset.mjs && python3 build.py`（緑だけの版は `train.py g`・`make_preset.mjs g`）

## ベースにして変えてよい所

`copy.md` の文章、つまみ（脈拍・頭の動き・照明・ノイズ・別の人）の範囲、ROI の数と位置（`rppg.mjs`）、ネットワークの定義（`make_preset.mjs` が書く preset）

## 印が付いた所（ここを崩さない）

#card の流れ：①顔と ROI → ②ROI ごとの輝度 → ③時空間マップ → ④ネットワーク（面に各層の出力）→ ⑤推論と正解の比較、読み値、解説
