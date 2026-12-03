# 同じ表紙を 4 つのトーンで並べる

- 部品の名前：`tone-covers`
- 種類：スライドの型（下書きで選んでもらう）
- 分野：2. 血圧推定 v5

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 見せ方の試作比較 | https://claude.ai/artifact/8vTGRkvYXN783gzBm7Pk31 | 表紙を 4 トーンで（section 1） | good |

## 生成元

visual-tones §4「3 案の表紙を撮る」（`kit/tones/inject.py`、`editorial.css`・`blueprint.css`・`sketch.css`）。試作は `/mnt/project-files/design-direction/compare/`

## このフォルダのファイル

- `compare_sec1.html`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`for t in editorial blueprint sketch; do python3 -I kit/tones/inject.py cover.html kit/tones/$t.css kit/tones/moves.css --out cover-$t.html; done` → playwright で 1440×900 を撮る（暗い設定も）

## ベースにして変えてよい所

表紙の題とリード、並べるトーン

## 印が付いた所（ここを崩さない）

同じ最初の画面を 4 トーンで並べ、下の段に暗い設定も並べる形
