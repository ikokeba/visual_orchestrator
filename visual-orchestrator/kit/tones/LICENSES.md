# 取り込んだ色の値の、出どころと使用条件

`systems.json` と、そこから作った CSS は、下の各デザインシステムが配布する**色の値と変数名の一部**を使っている。
2026-12-30 に npm の配布物（package.json と LICENSE）で確かめた。

| トーン | デザインシステム | 配布物と版 | 使用条件 | 著作権の表示 | 場所 |
|---|---|---|---|---|---|
| `carbon` | Carbon Design System | @carbon/themes 11.88.0 | Apache-2.0 | Copyright IBM Corp. | https://carbondesignsystem.com/ |
| `charcoal` | Charcoal | @charcoal-ui/theme 6.7.0 | Apache-2.0 | Copyright pixiv Inc. | https://pixiv.github.io/charcoal/ |
| `dads` | デジタル庁デザインシステム | @digital-go-jp/design-tokens 2.1.0 | MIT | Copyright (c) 2023 デジタル庁 | https://design.digital.go.jp/dads/ |
| `primer` | Primer Primitives | @primer/primitives 11.10.1 | MIT | Copyright (c) 2018 GitHub Inc. | https://primer.style/ |
| `spindle` | Spindle（Ameba） | @openameba/spindle-ui 3.6.0 | MIT | Copyright (c) 2022 openameba | https://spindle.ameba.design/ |
| `vitals` | Ubie Vitals | @ubie/design-tokens 0.4.3 | Apache-2.0 | Copyright Ubie, Inc. | https://vitals.ubie.life/ |
| `wpds` | Washington Post Design System | @washingtonpost/wpds-tokens 2.15.0 | MIT | Copyright (c) 2021 WP Media | https://build.washingtonpost.com/ |

## 変えたところ（Apache-2.0 の第4条 (b)、デジタル庁の「加工の記載」）

- 使ったのは色の値と、その変数名だけ。部品・アイコン・画像・説明文は入れていない。
- 元の役目とは別の役目（表紙の面、図の線など）に割り当て直した。コントラスト比が 4.5:1 に届かない色は、同じ配色の濃い段（または薄い段）に替えた。
- 配布元に暗い画面の色が無いもの（`dads`・`vitals`・`spindle`）は、同じ色の段から選ぶか、こちらで決めた。値だけで変数名の無い色が、こちらで決めた色。
- 見出し・枠・余白・表紙の形は、このスキルで書いた。

## 使っていないもの

- 各社のロゴ、商標、製品名を使った見せ方、専用の書体（Washington Post の Postoni・Franklin など）、写真・イラスト。
- トーンの名前は出どころを示すためだけに使う。**各社の公式の資料ではなく、提携も承認も受けていない。** 出来上がった資料には、デザインシステムの名前を見た目の説明以外で書かない。
- 書体は Google Fonts から読む（ファイルは入れていない）。Noto Sans JP・IBM Plex Sans JP などは SIL Open Font License 1.1。

## Apache License 2.0（`carbon`・`charcoal`・`vitals`）

全文は `LICENSE-Apache-2.0.txt`、または http://www.apache.org/licenses/LICENSE-2.0 。配布物に NOTICE ファイルは無かった。

## MIT License（`dads`・`primer`・`spindle`・`wpds`）

著作権の表示は、上の表のとおり。

```
Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
