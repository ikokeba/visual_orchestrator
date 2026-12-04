# slide-patterns：根拠を主にしたスライドの配置の型

次の型と、出典の帯を持つ。入口の図（scene）、個別の例（case）、図＋読み取り（evidence）、数値と条件（figures）、段と弱いところ（flow）、比べる表（matrix）、結果の表（table）、同じ目盛りの 2 図（pair）、拡大（zoom）、要約（summary）、分かっていること（limits）。

- **いつ使うか**：データと根拠を載せるスライド、実験結果の報告のスライドを作るとき。
- **入口**：[SKILL.md](SKILL.md)。コードは [../visual-orchestrator/kit/slides/](../visual-orchestrator/kit/slides/README.md) の `patterns.py`・`figs_patterns.js`。

## 主なファイル

- `SKILL.md` のみ（型の決まり・原稿の例・手順）

## 使い方（最小）

```bash
python3 visual-orchestrator/kit/slides/make.py slides.md --out slides.html [--tone editorial]
```

## 一緒に使うスキル

[visual-orchestrator](../visual-orchestrator/README.md)、[motion-visual-handbook](../motion-visual-handbook/README.md)、[visual-tones](../visual-tones/README.md)

## 出典・ライセンス

自作。
