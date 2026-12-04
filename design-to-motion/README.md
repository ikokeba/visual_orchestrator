# design-to-motion：静止デザインを動かして MP4・GIF に

Figma の画面・スクショ・ダッシュボード・カード・ヒーローを、空→登場→物語→ループの動く HTML にし、1 コマずつ録画して X 用の MP4 とサイト用の GIF（幅 960・800×500）に書き出す。

- **いつ使うか**：静止のデザインを告知動画にしたいとき。
- **入口**：[SKILL.md](SKILL.md)（本体は台帳で取る：`python3 tools/setup.py --only design-to-motion`）

## 主なファイル

- `upstream/`：本体（版は upstreams.json）

## 使い方（最小）

録画の手順は [../visual-orchestrator/references/capture-and-kit.md](../visual-orchestrator/references/capture-and-kit.md) §4。

## 一緒に使うスキル

[landing-page-design](../landing-page-design/README.md)、[visual-orchestrator](../visual-orchestrator/README.md)

## 出典・ライセンス

本体の LICENSE は upstream/LICENSE。
