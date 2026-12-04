# yomiyasu：AI が書いた日本語の推敲

主述・比喩・装飾・文長の 5 つの観点で日本語を推敲し、検査スクリプトで確かめる。名前を出して頼まれたとき、または visual-orchestrator が通すよう求めたときだけ使う。

- **いつ使うか**：「yomiyasu で推敲して」と頼まれたとき、資料・スライドの本文を見せる前。
- **入口**：[SKILL.md](SKILL.md)

## 主なファイル

- `upstream/`：本体（版は upstreams.json）と検査 `scripts/yomiyasu_lint.py`・`yomiyasu_check.py`・`yomiyasu_diff.py`

## 使い方（最小）

```bash
python3 yomiyasu/upstream/scripts/yomiyasu_check.py run --final 最終稿.md --source 原文.md
```

## 一緒に使うスキル

[visual-orchestrator](../visual-orchestrator/README.md)

## 出典・ライセンス

本体は upstream/ の LICENSE に従う。
