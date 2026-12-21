# kit/slides — 編集できる HTML スライド

1 枚の HTML で、発表と PowerPoint 型の編集ができるスライドを作る部品。作り方の順（聞き取り・骨格の了承・図・本番・検査・報告）は visual-orchestrator の `steps/`（1-hearing.md から）に従い、出す形が「スライド」「両方」のときにここを使う。

```
 原稿 slides.md ──md2deck.py──▶ deck.json ──build.py──▶ page.html（Artifact）
                                                   └──▶ --standalone（そのまま開ける HTML）
 page.html を開く ─▶ 発表（→ で進む・段階表示・一覧・ノート）
                  └─ E ─▶ 編集（自由配置・吸着ガイド・取り消し・保存）─▶ HTML／JSON に保存／公開ページに保存（db）
```

## ファイル

| ファイル | 役目 |
|---|---|
| `deck.js` | 型（レイアウト・要素の既定値）、描画、文字の自動縮小、段階表示、発表、保存、印刷 |
| `editor.js` | 編集（選択・移動・拡大縮小・回転・吸着・値のパネル・取り消し・整列・重ね順・文脈メニュー・帯・ノート・図を部品に分ける・まとまり・線で結ぶ） |
| `explode.js`・`explode.mjs` | 図（fig）を箱・線・文字に分ける。編集画面の「部品に分ける」（Ctrl+Shift+G）と、make.py の 2s（種類の無い大きな図を自動で）が使う。曲線・波形など分けられないものは小さな線画（図「_svg」）に残る |
| `deck.css` | 色と文字の変数（ライト／ダーク）、発表と編集の画面、印刷（1 枚 1 ページ） |
| `make.py` | **組み立てはこれ 1 本**：md2deck → patterns → 並び方 → 文体 → build → トーン → check → PPTX を順に回し、注意をまとめて出す。注意が 1 件でも残ると失敗（終了コード 1）。最初に聞き取りシート（`../brief.mjs`）を確かめる。骨格は `--skeleton`、途中の確認は `--draft` |
| `layoutcheck.py` | 並び方の検査：種類の無い大きな 1 枚絵（止める）・絵 1 枚の枚の割合・同じレイアウトの続き・図だけの枚・核の図の 3D に拡大図が無い（make.py が呼ぶ） |
| `figlint.py` | 色と文字の検査（make.py の 2d）：明るさの比・組の外の色・派手すぎ・字の大きさの種類・つながらない箱。新しい資料（brief の `plan.rules`）は止め、作りかけは注意だけ（[figure-craft.md](../../references/figure-craft.md) §6） |
| `md2deck.py` | 原稿（Markdown）を deck.json にする（make.py が呼ぶ） |
| `chart.js`・`chart_spec.py`・`chart_pptx.js` | **編集できるグラフ**（要素 `chart`）。数値の定義（spec）から SVG を描く。`chart_spec.py` は kit/dataplots の操作版の JSON をこの定義に直す。`chart_pptx.js` は PPTX の本物のグラフにする（下の「編集できるグラフ」） |
| `corefig2deck.py` | 核の図の雛形（kit/corefig の JSON）を箱・線・文字に組み直す。md2deck が `<!-- corefig: … -->` で呼ぶ。絵のまま残すのは 3D の場面とプロットだけ |
| `patterns.py`・`figs_patterns.js` | 根拠を主にした配置の型と、原稿の検査（slide-patterns） |
| `diagrams.py` | 込んだ図の型（体制・指標の分解・事業の一覧・工程表・業務の流れ・階層の構成図・現状からあるべき姿・矢印で書く流れ図 `graph`）。patterns.py が読み込む。`graph` は「a → b」の行か Mermaid の flowchart を、段に分けて並べた箱と結ぶ線にする（並べ方は dagre と同じ 4 段を自前で書いたもの） |
| `build.py` | deck.json と図の登録（js）から HTML を組み立てる |
| `pptx_export.js`・`vendor/` | 画面の「PPTX」ボタンの中身。同梱の PptxGenJS（MIT）で PPTX を組む（下の「PPTX に書き出す」） |
| `to_pptx.mjs`・`pptx_check.ps1` | 同じ書き出しをコマンドで行う。PowerPoint で開いて確かめる |
| `../dbsave/` | 保存の層。`overwrite.js`（Ctrl+S の上書き保存）・`dbsave.js`・`deck_share.js`（前の方式の「公開に保存」）。build.py が入れる。README は kit/dbsave/README.md |
| `check.mjs` | 全スライドを描いて、入りきらない文字・舞台の外・空の枠を数え、1 枚ずつ撮影する |
| `figs_glyphs.js` | 概要の模式図（kit/glyphs.js）を図として登録する（`fig:mlp` など） |
| `figs_biosig.js` | 生体信号の図（`ecg`・`ppg`・`rppg`・`pat`）。kit/biosig.js を使う。点（anchors）を返す図の書き方の見本 |
| `examples/` | 見本の原稿（`sample.slides.md`）と挿絵（`illust/`：人体・手・車室・皮膚・モデル） |

## 書き方の決まり（visual-orchestrator の references/writing.md）

- 上の行は、そのページの**結論の 1 文**（キーメッセージ）。名詞だけの題にしない。2 行まで入る。
- 本文は**絵で語る**。挿絵（`kit/illust.md`）・図・波形を主にし、文字は 1 枚 90 字まで。説明はノートへ。
- 名札や注記は、配置と線で分からないときだけ。略語は初出で展開する。
- `check.mjs` が textlint を回し、結論になっていない表題・多すぎる文字・展開のない略語を知らせる。

**数値の書き方**（writing.md §1b）：どの数値にも指標の名前と単位を付ける（`SBP の MAE は 12.0 mmHg`）。条件（試行・データ・校正の有無）は、ページの表題・表の見出し・出典の帯（`<!-- source: 条件：… -->`）のどれかに 1 回書く。

## 作り方

```bash
python3 kit/slides/make.py slides.md --out page.html [--tone editorial] [--figs figs.js]   # 型・トーン・検査まで 1 本で。「注意・指摘」が 0 になるまで直す（残ると失敗で終わる。途中の確認は --draft）
# 編集は editor.js に一本化（別の編集機能は付けない）。公開ページの db に保存する層 kit/dbsave は build.py が入れる
# Artifact に載せる：page.html を公開（capabilities: {"artifact":{},"downloads":true}。artifact は Ctrl+S の上書き保存、downloads は HTML／JSON／PPTX のダウンロード）
# 3D・動く図のページ（figs/…/index.html と data/…）は files で一緒に載せる
```

## 聞き取りシートと骨格（作る前の 2 つの関所）

1. **聞き取りシート**：原稿と同じフォルダに `brief.yaml` を置く（雛形は `../brief.template.yaml`）。形・読み手の立場と場と専門度・文体・題材の 6 項目は、利用者に聞いた答え（`asked`）か依頼文の言葉（`user_said`）でないと、make.py が最初に止まる。文体は原稿の `style` とも突き合わせる。
2. **骨格の絵コンテ**：図を作り込む前に、図の場所を灰色の箱にした骨格を見せて了承をもらう。

```bash
python3 kit/slides/make.py slides.md --skeleton      # 骨格：slides.skeleton.html（検査・PPTX なし）。todo の箱を数えて知らせる
node kit/brief.mjs brief.yaml --print                # 利用者に見せる表（推測の行に印）
# 了承をもらったら brief.yaml を plan.approved: yes | asked にし、todo の箱を図に置き換えて本番
python3 kit/slides/make.py slides.md --out page.html # 了承が無い・todo の箱が残る、のどちらでも止まる
```

骨格の箱の書き方（原稿の中）：`<!-- todo: 図の種類 | 使う部品（無ければ「無い」） -->`。その枚の図の場所に箱が入る。`<!-- todo#名前: … | … | x,y,w,h -->` なら、別の箱として指定の位置に置く。`--no-brief` は、利用者が「聞かずに作って」と言ったときだけ使い、報告にそう書く。

## 原稿の書き方（slides.md）

```markdown
---
title: 脈波の到着時間から血圧を考える      ← 保存するファイル名の元にもなる
style: 常体                                ← 必須。常体か敬体（聞き取りで決める）。無いと止まり、反対の文末が混ざると注意
footer: 生体センシング勉強会               ← 下の帯の文字
file: pat-slides
library: 運転席の乗員と DMS カメラ | figs/cabin/index.html   ← 編集画面の「3D ▾」の候補
transition: fade                           ← ページ間の動き（既定 fade。none で止める）
plain: 社外のメールに添付する               ← 豊かさの注意を止めるときだけ、理由を書く
---
# 脈波の到着時間から、\n血圧を考える        ← # は表紙（\n で改行）
kicker: 生体センシング勉強会
Note: 発表者ノート（次のスライドまで）

---
## PAT は、心拍から脈波までの時間差        ← ## は表題
<!-- fig: pat {"pat":220} | kind=plot -->  ← 図があれば「説明＋図」になる。大きな図には種類（kind）を書く
- 心電図の R 波から、指先の脈波が立ち上がるまでの時間
  - 下の階層は行頭に空白 2 つ
- 次の行 {step}                            ← 行末の {step} から、1 段ずつ出す
```

- レイアウトは中身から決まる（`#`→表紙、図あり→説明＋図、図だけ→大きな図、表だけ→表題だけ、`<!-- col -->` あり→左右 2 段、ほか→表題＋本文）。決めたいときは `<!-- layout: content -->`。
- 図：`<!-- fig: 名前 {値} -->`（`VK.figs` に登録した SVG の図）、`<!-- embed: 場所 | 名前 | 静止画 -->`（anatomy・anatomy-bio・bio-micro・nn-arch・scene3d・diagram-design・dataplots の操作版のページを iframe で。3 つ目は PDF と印刷に出す静止画。省くと make.py の poster の段が撮って入れる）、`<!-- image: path.png | 代わりの文 -->`（handbook の図の撮影や静止画。ファイルを埋め込む）。
- 表は Markdown の表。1 行目が見出しになる。
- **種類（kind）**：画像・図・embed の後ろに `| kind=photo`（写真）・`kind=3d`（3D）・`kind=plot`（材料の図のグラフをそのまま使うとき。`| keep=理由` も書く。数値があるグラフは画像にせず `chart`）・`kind=illust`（挿絵）を書く。
  本文域の 4 割以上を占めるのに種類が無いと、`layoutcheck.py` が止める（make.py は `--draft`・`--skeleton` でも止まる）。
  核の図の枚（`<!-- core -->`）と構造の型の枚（flow・matrix・roadmap・org など）では、挿絵も大きく置けない。大きく置いてよいのは写真・3D・グラフだけ。
  構造・流れ・比べる図は 1 枚の絵にせず、slide-patterns の型で箱・線・表を別々の要素として組む（編集画面で 1 つずつ動かせる）。試しの原稿は `examples/onepic.slides.md`（3 枚が止まる）。
  種類の無い大きな図（fig、本文域の 15% 以上）は、make.py の 2s が箱・線・文字に分ける（`explode.mjs`。分けた部品は `grp` に元の図の id を持つ）。分けても大きな線画（波形など）が残ると止まる。軸のあるグラフは `chart` で置き直す（値で形の決まる模式の図なら `kind=plot`）。画像のグラフ（image・embed に `kind=plot`）は注意が出て、plan.rules が 2026-12-21 以降の資料では止まる。結ぶ線（link）の端になっている図は分けない。
  核の図の 3D には、変化を描いた拡大図を添える。corefig の塊 `zoom` で書くか、手で置く部品に `| zoom=1` を書く。無いと layoutcheck が注意を出し、新しい資料では止まる（[figure-craft.md](../../references/figure-craft.md) §1）。
  kit/corefig の PNG も、核の図の枚に 1 枚で置くと止まる。代わりに `<!-- corefig: 図.corefig.json | hero -->` と書くと、同じ JSON から 3D の絵（`kind=3d`）・段のプロット（`kind=plot`）以外を箱・線・文字で組む（`corefig2deck.py`。書き方は [../corefig/README.md](../corefig/README.md) §6）。

## 絵で語る：挿絵・流れ・並べて比べる・結ぶ線

```markdown
## 脈が心臓から指先に届く時間 PAT（Pulse Arrival Time）は、血圧が高いほど短くなる
<!-- image#body: illust/body.png | 胸の電極と指先のセンサー | 64,160,380,500 -->
<!-- fig#pat: pat {"pat":220} | 500,180,716,440 | kind=plot -->
<!-- link: body.e2 -> pat.ecg -->                 ← 電極から心電図へ線を引く（点は挿絵の anchors）
<!-- link: body.clip -> pat.ppg | color=ok -->

## 車内のカメラ映像から、4 段で血圧を推定する
<!-- flow: step -->
- カメラで顔を撮る | illust/cabin.png              ← scene3d の挿絵
- 肌の色の変化から脈をとる | illust/face.jpg       ← bio-micro の挿絵
- 脈の波形から時間差と形を読む | fig:rppg {"beats":2}
- 学習したモデルが血圧を出す | fig:cnn {"labels":"none"}  ← 概要なので模式図（内部構造なら nn-arch の挿絵）

<!-- cards -->                                     ← 矢印なしで並べて比べる
- 見出し | 挿絵 | 一言
```

- 結ぶ線（`link`）は要素の点どうしをつなぐ。編集画面で絵・図・箱を動かすと、線もついてくる。
  - 点：挿絵や図の anchors の名前、箱の辺（`c`・`t`・`b`・`l`・`r`・`tl`・`tr`・`bl`・`br`）、比の数（`名前.1,0.4`）。点を書かない（`a -> b`）と、相手の方を向いた縁（四角は辺、楕円は円周）に付く
  - 図（fig）の辺は、図が描かれる範囲（縦横比を保った範囲）の辺。模式図は中に余白があるので、図の中の物に届かせたいときは図の点（`cnn.in`・`cnn.out` など）を使う
  - 書き足せる値：`route=elbow`（かぎ形。上か下の辺から出る線は縦から折る）・`color=ok`・`arrow=end`（`end` 矢印・`both` 両矢印・`none` 線だけ・`dot` 両端の点＝既定・`odot` 先だけ点）・`gap=8`（両端を箱から離す px）・`bend=40`（かぎ形の折れる所を、始まりの点から 40px 先に。書かないと真ん中）・`dash=1`・`step=1`
  - 編集画面では 2 つ選んで Ctrl+Shift+K（右クリックの「線で結ぶ（矢印）」）で結ぶ。右のパネルで矢印の向きとかぎ形を変える。箱を消すと、その箱の結ぶ線も消える
  - 込んだ図の型（`diagrams.py`）の線と、図を部品に分けたとき（`explode.js`）両端が箱に付いている線は、結ぶ線になる
- 挿絵は `kit/illust.md` の型で作る。出典（`<名前>.credits.txt`）は下の帯に自動で出る。

## 図をスライドに入れる 4 つの道

| 道 | 向く図 | 書き方 |
|---|---|---|
| `chart` | **軸のあるグラフ**（折れ線・散布・縦棒・横棒・ヒストグラム・区切りの帯）。値・色・軸を後から直したいもの | `<!-- chart: 名前.chart.json -->`。下の「編集できるグラフ」 |
| `fig` | 段階で出したい図、値を編集画面で直したい図 | `figs.js` に `VK.figs.名前={label,w,h,params,labels,render(p){return '<svg…'}}`。`class="step"` の部分は → で 1 段ずつ出る |
| `embed` | 回せる 3D・動く図（anatomy・nn-arch・scene3d など） | 各スキルで作ったページを `figs/名前/index.html` に置く。編集中は枠ごと動き、「3D を操作する」で中を回せる |
| `image` | 写真、論文用の静止画、材料の図をそのまま使うとき | 撮影した PNG（`verify.js` の撮影、`kit/still.js`） |

構造・流れ・比べる図は、4 つの道に入れず、slide-patterns の型で箱・線・表を別々の要素として組む（1 枚の画像にしない）。資料（handbook）と両方を作るときは、3D・写真を使い回す（外部のページは同じ HTML を embed に）。グラフは資料の操作版と同じ JSON を chart で読む。

## 編集できるグラフ（chart）

グラフは画像にせず、数値の定義（JSON）を要素に持たせる。画面では `chart.js` が描き（面の濃淡・角丸の棒・帯・吹き出し・強調の点）、値を直すと描き直す。

```markdown
<!-- chart: charts/a1c.chart.json -->                       ← 説明＋図の枠に入る
<!-- chart#ruler: charts/ruler.chart.json | 64,164,1152,440 | step=1 -->   ← 自由に置く
<!-- chart: figs/f4.json#1 -->                               ← kit/dataplots の操作版の JSON（multi は # で枠を選ぶ）
```

```json
{"type":"line","note":"推定の平均血糖値 ＝ 28.7 × HbA1c − 46.7",
 "x":{"label":"HbA1c","unit":"%","min":4.5,"max":10,"ticks":[5,6,7,8,9,10]},
 "y":{"label":"推定の平均血糖値","unit":"mg/dL","min":60,"max":260},
 "series":[{"name":"推定の平均血糖値","role":"main","area":true,"data":[[4.5,82.5],[10,240.3]]}],
 "bands":[{"axis":"y","from":70,"to":180,"label":"目標の範囲","tone":"ok"}],
 "rules":[{"axis":"x","at":6.5,"to":139.9,"label":"6.5%：診断の基準","tone":"bad"}],
 "marks":[{"id":"m7","x":7,"y":154,"big":"約 154","label":"mg/dL（HbA1c 7.0% のとき）","dx":70,"dy":40}],
 "zones":[{"points":[[0,180],[70,180],[70,400],[0,400]],"label":"E","tone":"bad"}],
 "legend":"top"}
```

| 項目 | 中身 |
|---|---|
| `type` | `line`（折れ線）・`scatter`（散布図）・`bar`（縦棒。`x.cats`）・`barh`（横棒。`y.cats`）・`hist`（`data` は `[[左, 右, 数], …]`）・`range`（区切りの帯。`rows:[{name, segs:[[から, まで, 名前, 色]]}]`） |
| `look` | `calm`（既定。白い面に落ち着いた色。くすんだ青・赤茶・青緑・灰の点線。利用者 ka「色の主張が強すぎる・背景は白め基準」）・`rich`（スライドの色・トーン・ダークに従う）・`broadcast`（紺の面に白い文字。放送の解説図風。光は弱い。頼まれたときだけ） |
| `x`・`y` | `label`・`unit`（[ ] で書く）・`min`・`max`・`ticks`（数か `[値, "名札"]`）・`log`（対数）・`dec`（目盛りの小数の桁）・`cats`（棒の項目） |
| `series` | `name`・`role`（`main` 青・`est` 橙・`aux` 緑・`fit`・`ref` 灰の点線・`ok`・`warn`・`bad`、または `#hex`）・`data`（`[[x, y]]`。棒は値の列）・`area`（線の下を濃淡で塗る）・`points`・`dash`・`colors`（棒ごとの色）・`labels`（棒の値の札）・`notes`（横棒の下の一言）・`dec`・`labelAt`（`legend:"inline"` で線の名前を置く x） |
| 重ねる物 | `bands`（帯）・`rules`（基準の線。`to` で線を値の所で止める）・`marks`（強調の点と吹き出し。`big` で大きな数字。札の位置は `at:[x, y]`（データの座標）か `dx`・`dy`（px））・`zones`（多角形の区域。`at` で名前の位置） |
| `legend` | `top`（既定。系列が 2 つ以上）・`inline`（線の端に名前）・`right`・`none`。`legendItems` で自分で並べられる |

- **編集画面**（PowerPoint と同じ 2 段）：グラフを 1 回押すとグラフ全体（右に種類・見た目・題、部品の一覧、「＋ 系列・帯・基準の線・強調の点」）。もう一度押すと、押した部品（系列・横軸・縦軸・凡例・注・帯・基準の線・区域・強調の点・行）を選び、右にその部品の書式だけが出る（系列なら名前・色・線と点・値、帯なら範囲・名前・色・濃さ）。Esc か「グラフ全体へ」で戻る。グラフの右上に浮く 3 つのボタン：＋（凡例・注・軸の名前の出し入れ、系列・帯・基準の線・強調の点を足す）・刷毛（見た目と種類）・表（データの編集：下に表が開く。1 マス 1 欄で日本語も入る。Tab で右、Enter で下、最後の行の Enter で行が増える。Excel などから写して貼ると表が広がる。行・系列の足し引き。閉じるは Esc）。文字はダブルクリックでその場で直す（軸の名前・注・系列の名前・帯や基準の線や区域の名前・強調の点の説明と大きな数字・行の名前。Enter で決め、Esc でやめる）。選んだ強調の点は引くと値ごと動く（軸の目盛りに見合う桁で丸める。Shift で横だけ）。直すとその場で描き直し、Ctrl+Z で戻せる。区域の形や吹き出しの位置は「定義（JSON）を直接直す」で。上の「図」のボタンから新しいグラフも足せる。
- 結ぶ線の端にできる：`<!-- link: 挿絵.点 -> ruler.m7 -->`（`marks` の `id`）、`グラフ.v7_154`（データの座標 x=7, y=154）、`グラフ.plot`（描画域の中心）。
- 色は役目で決める。文字の大きさはグラフの大きさから決まる（`font` で固定できる）。文字は 13px より小さくならない（本文は 14px 以上）。
- **PPTX**：データは本物のグラフ（PptxGenJS の addChart）。描画域と軸の最小・最大を固定し、帯・区域・吹き出しなどは同じ計算の位置に図形で重ねる。書き出した後に日本語の書体（`a:ea`）と横軸の目盛りを直す（`VK.chartPptxFix`）。
  - PowerPoint で値や軸の範囲を直すと、重ねた図形（帯・吹き出しなど）はついてこない。大きく直すときは、編集画面で直してから書き出し直す。
  - 面の濃淡・角丸・柔らかい影は PowerPoint のグラフでは出せないので、塗りは単色になる。
  - 目盛りが等間隔で最小から始まらない軸（例 0・70・180・240・400）は、目盛りの名札と格子を文字と線で置く。
- 見本：`examples/charts.slides.md`（血糖値の解説の 6 枚を再現）。検査：`chart_check.mjs`（描画）・`chart_pptx_check.mjs`（PPTX）・tools/chart_edit_check.mjs（編集画面）。

## データの形（deck.json）

```json
{"title":"…","footer":"…","file":"…","library":[{"title":"…","src":"…"}],"assets":{"a…":"data:image/…"},
 "slides":[{"id":"…","layout":"figtext","notes":"…","els":[
   {"id":"…","type":"box","ph":"title","x":64,"y":44,"w":1152,"h":76,"rot":0,"text":"…","size":"h","color":"fg","bold":true,"list":false,"shape":"none","fill":"none","stroke":"none","step":0},
   {"type":"line","stroke":"fg","sw":3,"arrow":"end","dash":false},
   {"type":"image","asset":"a…","fit":"contain","alt":"…"},
   {"type":"fig","name":"pat","params":{"pat":220}},
   {"type":"chart","spec":{"type":"line","series":[…]},"kind":"plot"},
   {"type":"embed","src":"figs/cabin/index.html","title":"…","poster":""},
   {"type":"table","rows":[["見出し","…"],["…","…"]],"size":"small"},
   {"type":"ph","ph":"figure","hint":"…"}]}]}
```

- 座標は舞台 1280×720 の px。回転は中心まわりの度。大きさは幅と高さを書き換える（文字と線がゆがまない）。
- 文字の大きさ（`size`）は段階から選ぶ：表題 56・見出し 36・大きめ 30・本文 26・小さめ 20・注記 16。入りきらないときは、元の大きさを保ったまま倍率で縮める（最小 16px）。それでも入らないと、編集画面と `check.mjs` で知らせる。
- 色（`color`・`fill`・`stroke`）はトークン：`fg mute acc acc2 warn ok surface acc-weak line bg none`。ダークモードでは同じトークンが暗い色に替わる。
- `step` は発表のときに出る順（0 は最初から）。図の中の `.step` は、その図が出たあとに 1 段ずつ出る。

## 編集の決まり（調査に基づく）

- **正のデータは JSON**。DOM は描画した結果で、保存では JSON を HTML に埋め込む（`<script type="application/json" id="vk-deck">`）。
- **取り消し**：変更はすべて `begin → 何度でも描き直す → commit` を通し、ドラッグ 1 回・入力欄の 1 回の確定・文字の編集 1 回を 1 手にまとめる。矢印の連打は 0.6 秒以内なら 1 手。Esc でドラッグを取り消す。
- **まとまり（グループ）**：同じ `grp` を持つ要素は 1 つのまとまり。1 回目のクリックでまとめて選んで動かし、もう一度押すと中の 1 つを選ぶ。Esc でまとまりに戻る。込んだ図の型（`diagrams.py`）は、箱とその中の文字・帯を自動でまとまりにする。図を部品に分けると、分けた部品が 1 つのまとまりになる。写す（Ctrl+D・貼り付け）と新しいまとまりになり、中の結ぶ線も写しにつながる。PPTX ではまとまりは解かれた形で出る
- **キーは PowerPoint に合わせる**：Alt＝吸着の一時解除、Ctrl＝中心から大きさを変える・ドラッグで複製、Shift＝比率固定・15° 刻み・縦横だけに動かす、矢印 8px・Ctrl+矢印 1px、Alt+←→ で 15° 回す、Ctrl+[ ] で重ね順、Ctrl+M で新しいスライド、Ctrl+G で選んだものを 1 つのまとまりにする、Ctrl+Shift+G でまとまりを解く（図を 1 つ選んでいるときは部品（箱・線・文字）に分ける。PowerPoint で SVG を「グループ解除」すると図形のまとまりになるのと同じ）、Ctrl+Shift+K で選んだ 2 つを矢印で結ぶ、F5 で発表。? で一覧を出す（Figma との違いも書いてある）。
- **吸着とガイド**：ほかの要素の端と中心、舞台の中心、安全域（左右 48px・上下 40px）にそろうと線が出る。しきい値は画面上の 6px。
- **文字の編集**：選んだだけでは文字は編集できない（ドラッグと文字の選択がぶつからない）。ダブルクリック・Enter・F2 で入り、Esc で抜ける。日本語の変換中の Enter と Esc は編集の操作に使わない（変換の確定の直後 80ms も無視。Safari の順序の違いへの対策）。貼り付けは文字だけ。
- **3D の枠**：編集中は iframe に触らせず、枠ごと動かす。「3D を操作する」かダブルクリックで中を回せる。
- **ドラッグしない操作の代わり**：位置・大きさ・回転は右のパネルに数字で入れられ、スライドの並べ替えは帯で Ctrl+↑↓ や右クリックのメニューでもできる（WCAG 2.5.7）。Tab で要素を順に選べる。
- **誤りを防ぐ**：安全域の枠、はみ出しと入りきらない文字の印、削除は確認せずに取り消せるようにする。

## 上書き保存（Ctrl+S）

保存メニューの一行目、または Ctrl+S。`kit/dbsave/overwrite.js` が保存先を選ぶ：Claude のページ（capabilities に `"artifact":{}`）では同じ URL の新しい版（files の形で `index.html` と `_saved/deck.json`。前の版は版の履歴に残る）、Chrome・Edge で開いた手元のファイルでは同じファイル（最初の 1 回だけ選ぶ）、どちらも使えない所はダウンロード。ほかの所で先に保存されていたら最新の版に読み直し、保存メニューの「保存できなかった内容を JSON でダウンロード」に残す。原稿から作り直す前は `_saved/deck.json` を読み戻す（motion-visual-handbook の verify-publish.md §9）。

## 公開ページに保存（db、前の方式）

上書き保存が使えないページだけに出る。編集画面の「公開に保存」（Ctrl+Shift+S）。公開した Artifact の db（`edits`）に保存し、そのページを開く全員に、保存した内容で見える。
- 出る条件：db が使えて、編集の権限（Editor 以上）があるとき。ローカルで開いたとき・閲覧のみの人には出ない（閲覧のみの人にも保存した内容は見える。編集して HTML で保存するのは今までどおり誰でもできる）。
- 1 枚 1 件（`s.<スライドの id>`）＋ 並び順（`deck`）＋ 新しく入れた画像（`a.<id>`）。1 件 256 KiB までなので、デッキ全体は 1 件にしない。元の原稿と同じ枚は保存しない。
- 元の原稿が変わった（保存したときの元の枚と今の元の枚が違う）スライドの保存は適用せず、保存メニューの一行目で知らせる。「公開ページの保存を消して元に戻す」で全部消せる。
- 240 KB を超える画像・スライドは共有できない（HTML で保存する）。編集中に他の人の保存が届いたら、編集を出てから反映する。同じ枚を同時に直すと後の保存が勝つ。

## 書き出し

- **HTML**：編集画面の「保存 ▾」→「HTML をダウンロード」。開けばそのまま発表・編集できる（Ctrl+S は上書き保存）。Artifact の中では、ブラウザの保存の確認が出る（`downloads` の機能を宣言しておく）。
- **JSON**：データだけ。Claude に渡して直してもらうとき、版を管理するときに使う。
- **PDF**：保存した HTML をブラウザで開き、印刷で「PDF に保存」。1 枚 1 ページ（16:9）で、段階表示の要素もすべて出る。Artifact の中からは印刷の画面を開けない。
- 3D・動く図（iframe）は PDF では `poster`（静止画）に替わる。`make.py` は poster の無い embed を `poster.mjs` で撮って `posters/` に置く（`--no-poster` で飛ばす）。

## PPTX に書き出す

- **書体**：既定は Yu Gothic UI（Windows 標準）。PowerPoint を開くパソコンに合わせて、front matter の `pptx_font:`（例 `pptx_font: Hiragino Sans`）か、編集画面で何も選ばないときの「資料全体」の「PPTX の書体」で替える（Meiryo UI・BIZ UDPGothic・Hiragino Sans・Noto Sans JP）。グラフの日本語の書体（a:ea）にも同じ書体を使う。

HTML のスライドの下の帯の **「PPTX」** ボタン（編集画面では「保存」→「PPTX で保存」）を押すと、そのときの内容が PowerPoint で直せる `.pptx` になる。ネットワークは使わない。

`make.py` も、HTML と一緒に同じ `.pptx` を出す（要らないときは `--no-pptx`）。コマンドだけで作り直すとき：

```
node <kit>/slides/to_pptx.mjs slides.html [--out slides.pptx] [--dark]
```

| HTML の中身 | PPTX での形 |
|---|---|
| 表題・本文・出典の帯・表・線・四角 | PowerPoint の部品（そのまま直せる） |
| 結ぶ線 | PowerPoint の線（かぎ形は折れ目ごとの線、矢印の先も付く） |
| 図（SVG）・挿絵 | 3 倍の解像度の画像 |
| グラフ（chart） | **本物のグラフ**（散布図・棒。PowerPoint の「データの編集」で値を直せる）。帯・区域・線の下の濃淡・基準の線・強調の点・軸の名前・凡例は、同じ位置に重ねた図形と文字。区切りの帯（range）は四角と文字 |
| 3D・動く図（embed） | 静止画（poster）。押すと HTML 版が開く |
| 発表者ノート | ノート |
| 段階表示 | 全部を出した 1 枚 |
| アニメーション・ページの切り替え | 付けない |

字の幅は画面と PowerPoint で少し違う。渡す前に、PowerPoint のある Windows なら次で確かめる。各ページを PNG に書き出し、文字のはみ出しと HTML の撮影との差を出す。

```
powershell -ExecutionPolicy Bypass -File <kit>/slides/pptx_check.ps1 slides.pptx -Html check
```

## リッチな既定（[rich-defaults.md](../../references/rich-defaults.md)）

- **ページ間の動き**：front matter の `transition`（既定 `fade`。`none` で止める）。進むと右から、戻ると左から 0.4 秒で入る。動きを減らす設定・印刷・編集中は動かない。
- **表紙の次に 3D の `scene`**：題材の対象（人・機器・場所）を `embed` で回せる 3D にし、静止画を 3 つ目に。物の無い題材は rich-defaults.md §3 の 2 案から。
- **図の枚は段階表示**（`{step}`・`flow: step`）、データの図は dataplots の操作版の JSON を `chart`（編集できるグラフ）。
- `check.mjs` は、3D・embed と静止画・段階表示・ページ間の動きの数を「豊かさ」として出し、足りなければ注意を出す。減らす理由があるときは front matter に `plain: 理由` と書くと注意を止める。

### 作例の 3D（`examples/figs/cabin`）

`sample.slides.md` が embed する運転席の 3D。ページは scene3d の `cabin_dms.json` から作ってある。人体のデータ（`data/body.glb.txt`、anatomy-bio の写し 8.9 MB）はリポジトリに入れていないので、使う前に作り直す：

```bash
python3 visual-orchestrator/kit/scene3d/build_page.py --def visual-orchestrator/kit/scene3d/examples/cabin_dms.json --out visual-orchestrator/kit/slides/examples/figs/cabin
cp visual-orchestrator/kit/slides/examples/figs/cabin/test.html visual-orchestrator/kit/slides/examples/figs/cabin/index.html   # embed は単体で開ける test.html を使う
```

## まだ無いもの

ロック、画像（PNG）の書き出し、発表者用の別窓、自動で並べる枠。グラフの塊（chart）の中の点・線を 1 つずつ動かすこと（値で直す）。
