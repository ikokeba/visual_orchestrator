# anatomy-bio：人体マネキンと血管網で生体センシングを見せる

ポーズを変えられる人体（BodyParts3D）と血管網で、脈波の到着時間（PAT・PTT）、心電図と PPG、血圧との関係を見せる。回せる WebGL のページと、論文・特許・図版の静止画（SVG・PDF・PNG）を作る。

- **いつ使うか**：人体の図、血管の図、センサーの装着位置、車室・オフィス・リビングの乗員の図を頼まれたとき。
- **入口**：[SKILL.md](SKILL.md)。設計の背景は [DESIGN.md](DESIGN.md)（コールアウトは [references/design-callouts.md](references/design-callouts.md)）。

## 主なファイル

- `scripts/build_page.py`：ページを組み立てる
- `scripts/export_fig.py`：論文・特許・図版の静止画
- `assets/`・`templates/`：人体のデータ・ページの雛形
- [LICENSES.md](LICENSES.md)：素材の一覧と出典の文

## 使い方（最小）

```bash
cd anatomy-bio/scripts && python3 build_page.py --places seat --title 題   # 依頼の場所だけを入れる
```
見本の一覧は `--samples`（試すときだけ）。

## 一緒に使うスキル

[bio-micro](../bio-micro/README.md)（組織と光）、[brain-bio](../brain-bio/README.md)（脳）、[visual-orchestrator](../visual-orchestrator/README.md)（kit/scene3d に人体を置く）

## 出典・ライセンス

BodyParts3D 4.0（CC BY 4.0、DBCLS）。出典の文は成果物に必ず入れる。詳細は [LICENSES.md](LICENSES.md)。
