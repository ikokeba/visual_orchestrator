# 脈波の特徴（立ち上がり・山・切痕）の図

- 部品の名前：`ppg-parts-figure`
- 種類：図
- 分野：4. 3D・生体の図

## ka の印（2026-12-03）

| アーティファクト | URL | 印の場所 | 印 |
|---|---|---|---|
| 脈波の到着時間で血圧の変化を追う（kit/slides の見本） | https://claude.ai/artifact/1Up3s7gbWgA3pqvEPPn4et | 脈波の特徴（立ち上がり・収縮期の山・重複切痕・拡張期の山・立ち上がりの時間・山から終わりまで）の図 | good |

## 生成元

visual-orchestrator `kit/slides/figs_biosig.js` の `ppg_parts`（波形の形は `kit/biosig.js`）。原稿 `<!-- fig: ppg_parts | x,y,w,h | kind=plot -->`

## このフォルダのファイル

- `slides_ppg_parts.md`

重い画像・glb・base64 のデータは入れていない。生成元のスキルのアセットを使う。

## 作り直す手順

`python3 kit/slides/make.py slides.md --out deck.html`

## ベースにして変えてよい所

名札（`{"labels":"none"}` で消す）、置く大きさ

## 印が付いた所（ここを崩さない）

1 拍の脈波に特徴の名前を直接書き込んだ図
