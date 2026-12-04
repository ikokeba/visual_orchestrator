# brain-bio：141 部位の回せる 3D の脳（部位・働き・病変の広がり）

脳の部位と働き、レビー小体型認知症・パーキンソン病・アルツハイマー型認知症などの病変の広がりを、解説ツアー・断面・病期のつまみつきで見せる。体と脳を 1 画面で見せる失神の図も作れる。

- **いつ使うか**：脳の図、脳の病気の進み方、体と脳の関係を図にするとき。
- **入口**：[SKILL.md](SKILL.md)

## 主なファイル

- `scripts/build_page.py`：場面の JSON から脳のページを作る
- `scripts/build_bodybrain.py`：体と脳の 1 画面
- `examples/`：場面の見本（`dlb-progression.json` など）
- [LICENSES.md](LICENSES.md)

## 使い方（最小）

```bash
cd brain-bio
python3 scripts/build_page.py examples/dlb-progression.json --out site
```

## 一緒に使うスキル

[anatomy-bio](../anatomy-bio/README.md)、[visual-orchestrator](../visual-orchestrator/README.md)

## 出典・ライセンス

HuBMAP・Allen の 3D 脳モデル（CC BY 4.0）。出典は [LICENSES.md](LICENSES.md)。
