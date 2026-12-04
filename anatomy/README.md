# anatomy：触れる・動くアイソメトリックの模型の図

技術的な仕組みを、本物の道具・機械のような模型（等角投影の SVG）として見せる。イージングつきの動き、読み値、WebGL の効果、A4 PDF の印刷に対応する。

- **いつ使うか**：1 つの概念を触って分からせたいとき、空間・時間・因果を体感させたいとき。
- **入口**：[SKILL.md](SKILL.md)（本体は台帳で取る：`python3 tools/setup.py --only anatomy`）

## 主なファイル

- `upstream/`：本体（版は upstreams.json。作例の PDF と明るい版の HTML は除く）。`build.mjs` で組める

## 使い方（最小）

upstream/README.md の手順に従う。

## 一緒に使うスキル

[diagram-design](../diagram-design/README.md)、[motion-visual-handbook](../motion-visual-handbook/README.md)

## 出典・ライセンス

本体の LICENSE は upstream/LICENSE。
