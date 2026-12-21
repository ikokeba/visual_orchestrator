# nn-arch：作例（顔の rPPG の推論）

**このファイルを読むとき**：`examples/rppg/` の作例を開く・直すとき、rppg_stmap のプリセットを使うとき（[../SKILL.md](../SKILL.md) から移した）。

**関連**：[../SKILL.md](../SKILL.md)／[definition.md](definition.md)

## 作例：顔の rPPG の推論（`examples/rppg/`）

顔の 7 つの ROI（額・こめかみ・頬・鼻・あご）の RGB の輝度を合成し、ΔI/I（1 秒の移動平均で割って 1 を引く）の時空間マップ 3×7×T にして、5 層の CNN（5.8k パラメータ）で脈波を推論する。推論はページの中で実際に計算する。

- `rppg.mjs`：合成（拍の形、呼吸による揺らぎ、ROI ごとの灌流と遅れ、色ごとの脈動の強さ、頭の動き、照明のゆらぎ、撮像のノイズ）、時空間マップ、推論（conv の前向き計算）、評価（スペクトルの山の脈拍、相関、ROI の緑の平均との比較）。ブラウザと Node の両方。
- `dump.mjs` → `train.py`（PyTorch、CPU で数分。`g` を付けると緑だけの 1ch 版）→ `weights.json`・`weights_1ch.json`（重みと評価）。ページの「RGB（3ch）／緑だけ（1ch）」で切り替える。`make_preset.mjs [g]` が `presets/rppg_stmap.json` を、実際の入力・各層の出力・推論結果つきで書き出す。
- `page.tpl.html` + `copy.md` → `build.py` → `site/`：①顔と ROI → ②ROI ごとの輝度 → ③時空間マップ → ④ネットワーク（面に各層の出力）→ ⑤推論と正解と比較、読み値、解説ツアー、スライダー（脈拍・頭の動き・照明・ノイズ・別の人）。数式とグラフは visual-orchestrator の `kit/mathplot.js`。フック `window.__rp`。
- 評価の値は合成データでのもの。実際の映像（肌の色、動き、圧縮）ではもっと難しいことを説明文に書く。
