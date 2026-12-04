# 枠・図の種類・ページの骨格・figkit・モーション（§3〜§7）

**このファイルを読むとき**：本文の枠（コールアウト）の書き方、図の部品の選び方、figkit の関数、モーションの付け方を確かめるとき。

**関連**：[visuals.md](visuals.md)（部品の一覧）／[design-defaults.md](design-defaults.md)／[verify-publish.md](verify-publish.md)／[external-skills.md](external-skills.md)／[../SKILL.md](../SKILL.md)

## 3. 枠（コールアウト）の約束

本文では引用ブロックの 1 行目を太字ラベルにするだけでよい。後処理で色付きの枠になる。下の表は学習ロードマップの既定。型ごとのラベル（`設計判断`・`計算`・`計測条件`・`影響`・`決めたいこと` など）は `references/profiles.md`。`やること`・`確認`・`手計算` は教示用の型だけで使う。

| 書き方 | 枠 | 用途 |
|---|---|---|
| `> **やること**` | 紺 | 上からなぞれば作業がわかる手順。番号付きリスト推奨 |
| `> **確認**`（概要表の「クリア条件」も自動で移動） | 緑 | 合格条件・チェック |
| `> **手計算：…**` ＋ `答え：…` の段落 | 黄 | 答えは details で隠して「答えを見る」 |
| `> **コラム：…**` | 灰 | 補足・背景 |
| `> **課題（…）**` 等の独自ラベル | ワイン | 演習・副テーマ |

`- [ ]` はチェックボックス、`**Q1**` のような復習問題はタグ化される。

## 4. 図の種類と原則

| 伝えたいこと | 部品 |
|---|---|
| テンソル・配列の形の変化 | `flow`（立体ブロック＋演算矢印） |
| 処理の流れ・パイプライン | `chain`（横の箱） |
| モデルの層構造・残差 | `stackV`（縦の層＋ `add` で迂回線） |
| 数値の推移・比較・スケジュール | `lineChart` |
| 行列・注意重み・相関 | `heat` |
| 入出力の見本の波形 | `spark` |
| 処理そのものの様子（畳み込み、ノイズ付加、サンプリング） | `mkCanvas` ＋ `o.anim` |
| 人数・件数の割合を「人」として | `isotype`（visual-tones §7.2） |
| 2 つの流れが合流する時点 | `metro`（visual-tones §7.2） |
| 全体の中の場所と、その細部 | `zoom` ＋ `note`（visual-tones §7.2） |
| 何の話か（対象の人・物・場所） | 入口の図の 3 カット：anatomy-bio・scene3d・bio-micro・anatomy の挿絵を画像で（visual-orchestrator [entry-and-realdata.md §3.7](../../visual-orchestrator/references/entry-and-realdata.md)、`kit/illust.md`） |
| 1 例の生データ・推定と真値・良い例と悪い例・誤差の分布 | `kit/dataplots` の 6 種（visual-orchestrator [entry-and-realdata.md §3.7](../../visual-orchestrator/references/entry-and-realdata.md)）。SVG を画像で貼る |

原則：
- **材料の図を尊重する**：材料に図やグラフがあれば、流用するか同じデータで描き直して載せる。figkit などで作る図は概念と読み方の説明に回し、材料の図を置き換えない。下書きの図の一覧には、材料の図をどこに使うかも書く。
- **具体から入り、統計の前に実データを見せる**：対象が物理的なものなら最初に入口の図。結果は、統計の表やグラフの前に 1 例の生データ・良い例と悪い例・分布を置く。材料にその図が無ければ、材料の生データか材料の仕組みで作る（visual-orchestrator [entry-and-realdata.md §3.7](../../visual-orchestrator/references/entry-and-realdata.md)。合成のときは「合成」と書く）。
- **値は必ず実際に計算する**（スケジュール、softmax、スペクトル、畳み込み等をページ内で計算して描く）。手描きの「それっぽい曲線」は禁止。
- **タイトルは主張にする**（「ᾱ の推移」ではなく「cosine は終盤までゆっくり壊す」）。キャプションに読み方を書く。
- **偶然の一致を確認**：例が主張を裏切っていないか（例：照明の周期の高調波が心拍と重なっていないか）を計算で確かめる。
- 図番号は挿入後に **DOM の順で振り直す**（figkit が行う）。
- 文字と線・凡例・枠の重なりは撮影して必ず確認。軸ラベルの範囲（yr）や余白は値に合わせて調整する。

## 5. ページの骨格

- 読み込み（cdnjs、版を固定）：marked 12.0.2、highlight.js 11.9.0（＋必要な言語、例：powershell）、MathJax 3.2.2 tex-svg（async、`startup.typeset:false` で後から typeset）。
- 処理順：marked.parse → 節（section）化と id 付け → 項目カード化 → 概要表 → 枠 → ステッパー → 問題タグ → タスクリスト → **図（figkit.mount）** → 目次 → 文節改行 → コードハイライト → MathJax typeset。
- 図の挿入位置：項目なら概要表（`ul.fields`）の後、節なら最初の段落の後。`at:host=>要素` で個別指定。

## 6. 部品（figkit）

figkit は、このスキルに同梱した作図の部品集。値をページの中で計算して SVG・canvas で描き、図番号・出現アニメ・流れる粒などの動きを自動で付ける。汎用テンプレート `assets/handbook.template.html` に組み込み済みで、`figs.js` から直接呼べる。部品の一覧と向く場面は `references/visuals.md`。

- `S(w,h,label,body)`：SVG 外枠（矢印マーカー付き。`#M-navy` などで参照）
- `T(x,y,文字,cls,anchor)` / `B(x,y,w,h,主,副,cls,i)` / `A(d,色,破線)` / `L(d,cls)` / `C(x,y,r,文字)`
- `flow(items,H,label)`：`{lab,sub,w,h,d,cls}` と `{op,note,cls}` を交互に
- `chain(items,label,{arrows})` / `stackV(layers,label,{add})` / `lineChart({xr,yr,xt,yt,series,add,legend})`：series に `name` を書くと凡例が自動で付く（`cls` に `dash` を足すと破線）
- `legend(x,y,[[名前,色,{dash,shape,open}]…],間隔)` / `mark(shape,cx,cy,色,r,open)`：凡例と印（shape は dot・sq・tri・dia）
- `scatter({xr,yr,xt,yt,xlab,ylab,groups:[{name,col,shape,pts}],diag})`：散布図。色に形を重ね、凡例を自動で付ける
- `multiples([{head,sub,svg,stat}…])`：小さい図の横並び（同じ軸で 2〜4 枚を比べる。`html:` で返す）
- `stepCtl({steps,onChange})` / `toggleCtl(ラベル,fn)`：段を選ぶつまみ（自動つき）と、入・切のボタン
- `NARROW` / `NW(幅)`：狭い画面かどうかと、そのときの幅。図の登録には `full:true`・`side:"left|right|full"`・`verifyOk:"凡例,色だけ"`（確かめ済みの検査を外す）を書ける
- `mkCanvas(高さ,draw)`：リサイズとテーマ変更で再描画。`o.anim=now=>{…}` で画面内だけ動く
- `rnd()/gauss()`：シード固定の乱数（毎回同じ図になる）
- 報告系：`barH`（横棒）・`ciDots`（平均と区間）・`hist`（度数分布）・`planActual`（予定と実績）
- 実際の画面・写真：`{lab:"画面",t,cap,img:"media/x.gif",alt}`。`lab` を付けた図は「画面 N」として図とは別に番号が振られる。画像は Artifact の `files` に同梱する

## 7. モーション

- **線を描くアニメの鉄則**：`stroke-dasharray`/`stroke-dashoffset` は **@keyframes の from/to の中だけ**に書く。外に書くとアニメ無効時に線が消える。
  ```css
  @keyframes vdash{from{stroke-dasharray:1;stroke-dashoffset:1}to{stroke-dasharray:1;stroke-dashoffset:0}}
  .viz.play .draw{animation:vdash 1.2s ease both}
  ```
- figkit.mount() が自動で付けるもの：
  - 矢印（`path[marker-end]`）に沿って流れる粒（SMIL `animateMotion`、`.pkt`）
  - 色付きの `polyline.draw` をなぞる点（`.tracer`）
  - 3 個以上の箱がある図の順次点灯（`.lit-seq`、CSS 変数 `--per` / `--dl`）
  - 初回表示の出現アニメ（`.play`）と、画面内だけ動かす制御（`.live`、SVG の pause/unpause）
- 必要な CSS（例）：
  ```css
  .pkt{opacity:0}.pkt.n{fill:var(--navy)}.pkt.w{fill:var(--wine)}.pkt.g{fill:var(--ok)}
  .tracer{fill:var(--card);stroke-width:2.4;opacity:0}   /* 動き出す前は原点に見えるので隠す（開始で set が 1 にする） */
  .viz:not(.live) .pkt,.viz:not(.live) .tracer{visibility:hidden}
  @keyframes lit{0%,100%{filter:none}8%,22%{filter:drop-shadow(0 0 6px var(--navy))}}
  .viz.live svg.lit-seq .anim{animation:lit var(--per) var(--dl) infinite}
  @media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}
  ```
- 図固有の動きの例：畳み込みのカーネルが走査する／ノイズが段階的に乗る・取れる／サンプリングの軌跡が伸びる／注意の重みが行ごとに光る／位置エンコーディングの読み取り線が動く。
- `prefers-reduced-motion` では全て止め、静止状態で内容が完結すること。
