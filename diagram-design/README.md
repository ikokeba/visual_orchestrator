# diagram-design：構造図 54 種（アーキテクチャ・シーケンス・状態遷移など）

アーキテクチャ・フロー・シーケンス・状態遷移・ER・時系列・ガント・サンキー・フィッシュボーンなど 54 種（台帳の版 987b526 の `references/type-*.md` を数えた値）の構造図を HTML・SVG・PNG で作る。Mermaid・draw.io・Excalidraw の取り込みもできる。

- **いつ使うか**：関係・順序・規則・担当・循環を図にしたいとき。
- **入口**：[SKILL.md](SKILL.md)（本体は台帳で取る：`python3 tools/setup.py --only diagram-design`）

## 主なファイル

- `upstream/`：本体（版は upstreams.json）と検査 `scripts/self_check.py`

## 使い方（最小）

```bash
python3 diagram-design/upstream/scripts/self_check.py 図.html
```

## 一緒に使うスキル

[anatomy](../anatomy/README.md)、[motion-visual-handbook](../motion-visual-handbook/README.md)

## 出典・ライセンス

本体の LICENSE は upstream/LICENSE。
