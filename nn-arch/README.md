# nn-arch：AI モデルの構造を層の直方体で描く

CNN・ResNet・U-Net・Transformer・拡散モデル・DiT などの構造を、1 つの JSON 定義から層の直方体の図にする。入出力の中身（画像・波形・語の列）を添え、データが層を順に流れる光のアニメーションも付く。

- **いつ使うか**：ニューラルネットの構造図、モデルのアーキテクチャ図、推論の流れの図を頼まれたとき。
- **入口**：[SKILL.md](SKILL.md)。変更の記録は [CHANGES.md](CHANGES.md)。文章の例は [copy.md](copy.md)・[material.md](material.md)。

## 主なファイル

- `scripts/build_page.py`：回せるページ
- `scripts/export.mjs`：論文・特許・図版の静止画、挿絵（`illust`）
- `presets/`：雛形（試すときだけ）

## 使い方（最小）

```bash
cd nn-arch && python3 scripts/build_page.py --def mymodel.json --out site   # 依頼のモデルだけ
```

## 一緒に使うスキル

[visual-orchestrator](../visual-orchestrator/README.md)、[diagram-design](../diagram-design/README.md)

## 出典・ライセンス

three.js（MIT）を同梱。
