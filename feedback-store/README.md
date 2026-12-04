# feedback-store：利用者の直しから学んだ「決まり」の保管庫

利用者が直した結果（資料・スライド・図の直し）を、次の制作で守る「決まり」として溜める。作るスキルとは別のスキルなので、本体を入れ替えても決まりは消えない。

- **いつ使うか**：資料・スライド・図・グラフ・3D・挿絵を作り始める前に、必ず読む。利用者が直した版を見せて「フィードバックとして保存して」と頼んだときは、決まりを足す。
- **入口**：[SKILL.md](SKILL.md)。決まり全部（理由・例・出どころつき）は [RULES.md](RULES.md)。
- **決まりの数**：1 件（2026.11.27 版）。60 件を超えたら整理する。

## 主なファイル

- `SKILL.md`：読む手順と、足す手順
- `RULES.md`：決まりの全部（`scripts/fbstore.py render` が作る。手で直さない）
- `rules/rules.json`：決まりの元データ
- `scripts/fbstore.py`：決まりの追加・置き換え・zip 化
- `scripts/fbdiff.py`：直した版から、ずれを取り出す

## 使い方（最小）

```bash
python3 scripts/fbdiff.py 直した版.html --json ずれ.json
python3 scripts/fbstore.py work
python3 scripts/fbstore.py add --root /home/claude/fb-work --json new_rules.json
```

決まりの文章は、保存の前に [yomiyasu](../yomiyasu/README.md) で推敲する。
