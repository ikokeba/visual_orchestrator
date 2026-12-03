# 表現の技（打ち消し線・蛍光ペン・言葉の札・図の部品）

- 部品の名前：`expression-moves`
- 種類：文章の型・図の部品
- 分野：2. 血圧推定 v5

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 見せ方の引き出し | https://claude.ai/artifact/A1yhPj2c8UWB43fk6A63tT | 表現の技（#moves） | good |
| 見せ方の試作比較 | https://claude.ai/artifact/8vTGRkvYXN783gzBm7Pk31 | トーン × 技（section 3） | good |

## 生成元

visual-tones §7（`kit/tones/moves.css`、図の部品 `isotype`・`metro`・`zoom`・`note`）。試作は `/mnt/project-files/design-direction/guide/index.html` #moves と `compare/index.html`

## このフォルダのファイル

- `guide_moves.html`
- `compare_sec3.html`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`python3 -I kit/tones/inject.py page.html kit/tones/<トーン>.css kit/tones/moves.css --out out.html`

## ベースにして変えてよい所

使う技と場所（打ち消し線は 1 節に 1 回、蛍光ペンは 1 段落に 2 つまで）

## 印が付いた所（ここを崩さない）

部品は色を持たず、トーンの変数に従う（トーンを変えても同じ技が顔を変える）
