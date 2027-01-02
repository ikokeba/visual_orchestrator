---
name: "slide-patterns"
description: "kit/slides のスライドに配置の型と出典の帯を当てるときに使う。表紙の次の核の図、込んだ図の型 9（体制図・体制・指標の分解・事業の一覧・工程表・担当ごとの流れ・構成の層・今とあるべき姿・矢印で書く流れ図と Mermaid の取り込み）、根拠の型 11（入口の図・個別の例・図＋読み取り・数値と条件・段と弱いところ・比べる表・結果の表・同じ目盛りの 2 図・拡大・要約・分かっていること）。ふつうは visual-orchestrator（motion-visual-handbook のスライド形式）から呼ばれる。"
---

# slide-patterns：根拠を主にしたスライドの配置の型

研究開発・日本企業向けのスライドで、**データと根拠が読み取りやすい配置**にするための型。motion-visual-handbook [slides-mode.md §12](../motion-visual-handbook/references/slides-mode.md) と visual-orchestrator R4b の `kit/slides` の流れに 1 段足して使う。

```
 slides.md ─ md2deck.py ─▶ deck.json ─ patterns.py ─▶ deck.json ─ build.py --figs figs_patterns.js ─▶ slides.html ─ check.mjs
                                        ↑ この段を足す                       ↑ 小さな図と、型のレイアウトを足す
```

## 1. 決まり（必ず守る）

1. **題に副題を付けない。** 表紙の `sub:` も、各スライドの副題も書かない。上の行は、そのページの結論を 1 文で書く。
2. **データを載せたスライドには、必ず出典の帯を付ける**：`<!-- source: 出典 ／ n ／ 期間・条件 ／ 誤差の種類 -->`。n（人数・本数・件数）と条件を書く。シミュレーションならそう書く。誤差の棒・帯（±）がある枚は、それが SD・SEM・95% CI のどれかを 4 つ目の欄に書く（無ければ patterns.py が注意。[FIGURE_RULES.md §9](../visual-orchestrator/kit/dataplots/FIGURE_RULES.md)）。
3. **読み取りを毎枚同じ帯に並べない。** 図の型（`scene`・`evidence`・`case`）は、項目の書き方から 8 つの書き方を自動で選ぶ（下の表）。同じ書き方は 2 枚まで続け、3 枚目は自動で代わりに替わる。文は **3 つまで、1 つ 40 字まで**（名札は 20 字まで）。**番号の丸は大事な枚だけ**：資料の結論を支える枚に `<!-- key -->` を付けると、その枚だけ H（番号つき）になる。key は内容の枚の 2 割まで（少なくとも 1 枚、続けて置かない）。手で決めるときだけ `<!-- style: A〜H -->` を書く。


読み取りの 8 つの書き方（A〜H）の表と選び方の順：[references/types.md](references/types.md)。読み取りで言いきれない細部は、ノート（`Note:`）に移す。

4. 色は **1 枚に 1〜2 か所**（推す行・要の段・最初の数値）。ほかは罫と文字の太さで組む。
5. 研究の途中の報告には、**limits（分かっていること／まだ確かめていないこと）を 1 枚入れる**。
6. 外部のテンプレートの見た目（色面の表紙・大きな章番号・タイル）をそのまま当てない。型は「根拠が読みやすいか」で選ぶ。
7. 出典の帯は、check.mjs の「本文 90 字まで」に数えなくてよい（警告が出ても、帯の分なら直さない）。
8. 2 つの図を比べるときは、**目盛りをそろえた図**を使い、そろえたことを出典の帯に書く（`pair`）。
9. 図の一部を拡大するときは、全体の図に枠を描き、どこを拡大したかを見せる（`zoom`）。
10. **指標は論文で使う名前か物理量で書く**（MAE・ME・SD・相関係数 r・mmHg など）。「外れ」「読み」のような独自の言い方にしない。初めて出るところで開く（例：MAE（平均絶対誤差））。独自に定義した指標は、数式で定義するスライドを 1 枚入れる。
11. **表紙の次に核の図を置き、統計の前に個別の例を見せる**（visual-orchestrator [rich-defaults.md §0](../visual-orchestrator/references/rich-defaults.md)・[entry-and-realdata.md §3.7](../visual-orchestrator/references/entry-and-realdata.md)）：**どの資料にも、全体像を 1 枚にした核の図を表紙の次に置き、`<!-- core -->` を付ける。** 対象が生体・ロボット・実空間・物体・物理現象なら、その 3D（`scene`。`<!-- embed: … | kind=3d -->`、暗い場面は NHK 風）は、その物を説明する枚に置く。図の型（`evidence`・`case`・`figures`・`pair`・`zoom`・`flow`）は段階表示（`{step}`・`class="step"`）を既定にし、主張の順に出す。データの枚のグラフは画像にせず `<!-- chart: … -->`（編集できるグラフ。kit/dataplots の操作版の JSON をそのまま読める。PPTX では本物のグラフ）で置く。結果の統計（`table`・`figures`）の前に、1 例の生データや良い例・中央・悪い例（`case`）を置く。図は `kit/dataplots` で作れる。
12. **図と表は論文の図表の作法に合わせる**（visual-orchestrator `kit/dataplots/FIGURE_RULES.md`）：図の題は図の画像の下に「図 N　体言止め」で入れ、出てくる順に番号を振る。読み取りでは「図 2」のように番号で指す（「上の図」と書かない）。スライドの上の行は結論の 1 文のまま（図の題とは別）。色は役目で固定（真値＝墨・推定＝橙）、白黒でも見分けられること。
13. **図と説明は半々にしない。** 図が主の枚は、図 7・説明 3（または 75 対 25・65 対 35）を基本にする。込んだ図は小さく押し込まず、切り出すか、枚を分ける。
14. **同じ形の図を続けない。** 資料全体で、主な図の形（流れ・比べる表・散布など）が続けて同じにならないように並べる。
15. **色は資料ごとに 1 組。** 最初の核の図で決めた色と印を、後の枚でも同じ意味で使う。組は front matter の `palette:` に書ける（色と文字の検査が組の外の色を数える。[figure-craft.md §6](../visual-orchestrator/references/figure-craft.md)）。

**数値の書き方**（visual-orchestrator の references/writing.md §1b）：数値には指標の名前（MAE・ME・測定値など）と単位を必ず付ける。大きな数字の項目 `数値 | 単位 | 何の値か | 条件` は、単位を空けず、「何の値か」に指標の名前を入れる。ページの条件は、出典の帯の「条件」の欄に 1 回書く。表は列の見出しに「SBP の MAE [mmHg]」のように指標と単位を書く。

## 2. 型の選び方

- 根拠の型 11（`scene`・`case`・`evidence`・`figures`・`flow`・`matrix`・`table`・`pair`・`zoom`・`summary`・`limits`）の項目の書き方：[references/types.md](references/types.md)
- 込んだ図の型 9（`squads`・`org`・`kpitree`・`portfolio`・`roadmap`・`swimlane`・`layers`・`asistobe`・`graph`。Mermaid の flowchart の取り込みを含む）：[references/complex-diagrams.md](references/complex-diagrams.md)

細部のファイルにある決まり（必ず守る）：

- `case` の出典の帯に**選び方**（パーセンタイル・順位・中央値など）と n を必ず書く。`kpitree`・`portfolio` は数値を載せるので出典の帯が要る。
- **A・C・H の `@u,v` は撮影を見て位置を決める**。番号の丸は、値の文字を隠さないよう、セルや点の**角か外側**に置く。
- 材料に用意された図（元の資料の図、nn-arch・anatomy-bio・bio-micro の作例の図）がある題材は、粗い画像で済ませずその図を使う。

## 3. 原稿の例

`pair`・`zoom`・`evidence`・`table` の原稿の手本：[references/examples.md](references/examples.md)

## 4. 手順

1. 下書き（handbook `references/draft.md` のスライドの下書き）の 1 枚ごとの割り付けに、**「型」と「出典」の欄**を足して了承を取る。
2. 組み立てる（道はこれ 1 本。md2deck → patterns → build → トーン → check を順に回す）：
   ```bash
   python3 <visual-orchestrator>/kit/slides/make.py slides.md --out slides.html [--tone editorial] [--figs figs.js …]
   ```
   - 同じ場所に、PowerPoint で直せる `slides.pptx` も出る（kit/slides/DETAILS.md の「PPTX に書き出す」）。
3. patterns.py の「注意」を 0 にする。注意は枚の番号つきで出る。make.py は注意が 1 件でも残ると失敗で終わる（途中の確認は `--draft`）。見るもの（注意の一覧）は [references/types.md](references/types.md) の末尾。check.mjs の入りきらない文字・はみ出しを 0 にする。patterns.py は最後に「読み取りの書き方：2A 3A 4B …」と枚ごとの書き方を出すので、同じ形が並んでいないかをそこで見る。撮影を目で見て、番号の丸・名札・注記の引き出し線が値を隠していないかを確かめる。
4. Artifact に載せるときは `capabilities: {"artifact":{},"downloads":true}`（Ctrl+S の上書き保存）。

## 5. 編集画面で型を選ぶ

E キーの編集画面の 14 の型のレイアウトと小さな図：[references/editor-layouts.md](references/editor-layouts.md)

## 6. 部品の置き場所

`patterns.py` と `figs_patterns.js` は visual-orchestrator の `kit/slides/` にある本物のファイルを使う（書き写さない）。

2 つの中身：[references/editor-layouts.md](references/editor-layouts.md) の末尾。

直すときは kit/slides のファイルを直し、作業の場所に写しを作らない。
