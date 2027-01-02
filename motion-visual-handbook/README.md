# motion-visual-handbook

> **1 画面で分かる要約**：材料（Markdown・Docs・メモ）から、図解とモーション入りの社内向け HTML 資料と、PowerPoint 型で編集できる HTML スライドを作るスキル。最初に開くのは [SKILL.md](SKILL.md)（必読の表つき）。型は 10 種（学習・解説・調査・提案・Runbook・振り返り・ハンズオン・会議・進捗・データ収集計画）。組み立ては `node scripts/make.mjs 作業フォルダ` で、`--draft` を付けると試しで作れる。細部は `references/` に分けてある。全ファイルの索引は [../visual-orchestrator/references/INDEX.md](../visual-orchestrator/references/INDEX.md)。

文書・メモ・Markdown などの材料から、**図解とモーションをふんだんに使った社内向けのリッチな HTML 資料**を Claude に作らせるためのスキルです。

- 上からなぞれば手順がわかる（「やること」「確認」「手計算」「コラム」の枠）
- ざっと眺めれば図で流れがわかる（形の変化・ブロック図・入出力・処理の様子）
- データが流れる・順に処理されることを表すモーション（動きを減らす設定にも対応）
- 落ち着いたフォーマルな見た目（Noto Sans JP、文節単位の改行、ダークモード対応）

## 作れる文書（10 の型）

| 型 | 例 |
|---|---|
| 学習ロードマップ（`learning`） | 新人が順に進める学習資料 |
| 設計・仕組みの解説（`explainer`） | システムの設計意図・内部の仕組み |
| 運用手順書（`runbook`） | 障害対応・定型作業の手順 |
| 提案・意思決定（`proposal`） | 複数案の比較と推奨 |
| 振り返り（`postmortem`） | 障害の経緯・原因・対策 |
| ハンズオン（`tutorial`） | 手を動かして1つ作る |
| 調査・比較レポート（`research`） | 計測・調査の結果と考察 |
| 会議資料（`meeting`） | 事前に読んでもらい、会議で決める |
| 進捗報告（`status`） | 計画に対する現在地を、状態の信号と予定・実績の図で示す |
| データ収集計画（`collection`） | 機材の配置・測定条件・手順・集める量をそろえる |

起動すると、型・読み手とその前提（対象を知っているか・用語の扱い）・文体（常体／敬体）・題・構成案・分量・図の使い方を選択肢で聞いてから書き始めます。題は「対象＋文書の種類」（例「装甲車（IFV）設計概要」）にします。手計算や確認問題などの教科書の部品は、学習ロードマップ・ハンズオン・手順書の型だけで使います。型は `assets/profiles.json` に足せます（`references/profiles.md`）。

## 中身

```
motion-visual-handbook/
├── SKILL.md                         スキル本体（Claude が読む手順書）
├── README.md                        このファイル
├── references/
│   ├── draft.md                     本番の前に提示する下書きの書き方
│   ├── visuals.md                   figkit・diagram-design（54種類）・anatomy の図の一覧
│   ├── profiles.md                  10 の型の書き方・題の付け方・型の足し方
│   ├── interview.md                 資料の聞き取りの問いと選択肢
│   ├── feedback.md                  図ごとのフィードバックの受け取り方と保存の仕方
│   ├── style.md                     常体・敬体の約束
│   ├── design-defaults.md           既定のデザイン・トーン・前提の地図（§2・§2a・§2b）
│   ├── figures-and-motion.md        枠・図の種類・figkit・モーション（§3〜§7）
│   ├── verify-publish.md            検証・公開・編集モード（§8〜§10）
│   ├── external-skills.md           外部スキルとの連携（§11）
│   └── slides-mode.md               スライド形式（§12）
├── assets/
│   ├── handbook.template.html       型で切り替わる汎用テンプレート
│   └── profiles.json                型の定義
├── scripts/
│   ├── build.mjs                    本文（front matter 付き）・図・外部の図から1枚に組み立てる
│   ├── hbedit.js / hbedit.css       編集モード（PowerPoint 型。文章・図の部品・並べ替え。HTML／JSON で保存。公開ページへの保存は任意）
│   ├── add_hbedit.py                build.mjs を通らない HTML（レポートなど）に編集モードを差し込む
│   ├── make.mjs                     差し込み・組み立て・検査を 1 コマンドで（handbook.json を読む）
│   ├── verify.js                    3 つの画面幅で全図を検査・撮影し、問題とエラーを集計
│   ├── embed.mjs                    diagram-design・anatomy の図をページに差し込む形にする
│   ├── external.js / external.css   外部の図の組み込み（テーマと高さの橋渡し）
│   ├── feedback.mjs                 図へのフィードバックを、対象の部品と一緒に保存する
│   └── contact_sheet.py             撮影画像を数枚ずつ 1 枚にまとめる
├── feedback/
│   ├── INDEX.md                     ユーザーが評価した図の良い例・悪い例の一覧（自動で作り直す）
│   ├── docs.json                    文書IDと対応表の台帳（build.mjs が登録する）
│   └── examples/good|bad/…          各例の本文・図の登録・外部の図の元・撮影
└── examples/
    ├── echelon-explainer/               解説の型の実例（外部の図入り）
    ├── diffusion-roadmap.html           学習ロードマップの完成例
    ├── diffusion-roadmap.template.html  完成例のテンプレート
    └── diffusion-roadmap.source.md      完成例の本文
```

## 編集モード（hbedit）

出来上がったページには「編集」ボタン（E キーでも入る）が付き、その場で直せます。

- 文章：見出し・段落・箇条書き・表のマス・図の題と説明をクリックして直す（Enter で段落を分ける）
- 並べ替え：節・段落・図・表を ↑↓・複製・削除。段落・見出し・箇条書き・注記・画像・白紙の図を足す
- 図の部品：図の箱・文字・線・矢印を選んで、動かす・大きさ・文字・色・重ね順・複製・削除。1 回目のクリックでまとまり、もう一度で中の部品
- 元に戻す・やり直し（Ctrl+Z／Ctrl+Y）、操作の一覧（?）
- 保存：「HTML で保存」（直した見た目のまま開ける）と「変更の記録（JSON）」。JSON を Claude に渡すと、source.md・figs.js に反映できる
- 上書き保存（Ctrl+S）：Claude のページでは同じ URL の新しい版に（公開の `capabilities` に `{"artifact":{},"downloads":true}`）、Chrome・Edge で開いた手元のファイルでは同じファイルに書き戻す。どちらも使えない所はダウンロード。仕組みは `scripts/overwrite.js`（visual-orchestrator の kit/dbsave/overwrite.js の写し）。原稿から作り直す前の読み戻しは references/verify-publish.md §9
- 公開ページへの保存（db、前の方式）：`{"db":…,"user":{}}` を付けたページでは、上書き保存が使えないときだけ「公開に保存」が出る。上書き保存の方を使う
- 幅の 3 段切替：道具帯の「幅：狭／標準／広」（Alt+1／2／3。編集の外でも使える）。仕様は下の「幅の 3 段切替」
- 外すとき：`build.mjs --no-edit`。build.mjs を通らない 1 本の HTML には `scripts/add_hbedit.py`（[verify-publish.md](references/verify-publish.md) §9）

### 幅の 3 段切替（hbedit）

読む画面の幅に合わせて、本文の幅を 3 段で切り替えます。

| 段 | 幅 |
|---|---|
| 狭 | 読み物向け。約 760px（本文がもともと狭い資料では、標準より 64px 狭い幅。下限 480px） |
| 標準（既定） | そのページの今の幅。何も当てない |
| 広 | ほぼ全幅（左右の余白 24px） |

- 仕組み：`<html data-hb-width="narrow|wide">`（標準は属性なし）と CSS 変数 `--hb-doc-w`。`hbedit.css` が、幅を変える要素（`data-hb-wt`）の `max-width` に `--hb-doc-w` を当てる。
- 目次の列がある資料（handbook の `.shell`）では、目次と余白（`--hb-side`）を標準の状態で測り、本文の幅だけを変える。
- 画像・iframe・動画・canvas は `max-width:100%`、画像は `height:auto`、表は `max-width:100%`。canvas は幅を変えたあとに `resize` を知らせるので、`resize` で描き直す図はそのまま追従する。
- 記憶：選んだ幅は `localStorage`（キー `hb-width:文書ID`。使えなければ記憶しない）に残す。「HTML で保存」は `data-hb-width` を残すので、開いたとき同じ幅になる。決まりは「保存 HTML の属性、無ければ localStorage、無ければ標準」。編集モードの外でも反映する。
- 当てない場面：印刷（標準に戻る）と 480px 以下（ボタンも隠す。属性は残る）。
- `HB_CONFIG` の設定（handbook は既定のまま動く）：
  - `widthTarget`：幅を変える要素のセレクタ。既定は content の親（親が body なら content 自身）。ページが `.wrap{max-width}` のような固定幅を持つなら、そのセレクタを書く。
  - `widthInner`：本文の中で自前の `max-width` を持つ要素（論文のカードなど）。幅を切り替えている間は上限を外す。
  - `widthNarrow`：「狭」の幅 px（既定 760）。
- 例（レポート）：`widthTarget:'header.top>.wrap,nav.toc>.wrap,main.wrap', widthInner:'article.paper,h2.field-title'`
- 確かめ方：1280・1920・400px で、3 段の幅・はみ出し（横スクロール）・画像の縦横比・表・数式・canvas・保存 HTML の再読み込みを見る。

## ほかのスキルとの連携

diagram-design（構造図）と anatomy（触って動く模型）が入っていれば、figkit で足りない図をそれぞれに任せて組み込みます。3つのスキルは独立したままで、このスキルが図番号・キャプション・配置を持ちます。

- diagram-design の図は SVG のまま、anatomy の模型は iframe で埋め込みます（`scripts/embed.mjs`・`scripts/external.js`）
- anatomy の模型は時間と費用がかかるので、作る前に「少なめ・中くらい・多め」の3パターンで、所要時間・トークン数・費用感を示して質問します
- どちらのスキルも無い環境では、figkit だけで作ります

## 導入

- **Claude（claude.ai / デスクトップ）**：設定 → 機能（Capabilities）→ スキルから、この zip をアップロードします。
- **Claude Code**：フォルダごと `~/.claude/skills/motion-visual-handbook/`（個人用）または プロジェクトの `.claude/skills/` に置きます。

## 使い方（依頼文の例）

- 「この Markdown を、図とモーションが多い社内向けの HTML 資料にして」
- 「添付の手順書を motion-visual-handbook で、新人向けのハンドブックにして」
- 「この Docs を、各章に形の変化・ブロック図・入出力の図を入れたリッチなページにして」
- 「先週の障害メモから、振り返りの資料を作って」
- 「この2案を比べて、決裁者向けの提案資料にして」

Claude は方向を聞き取り → Markdown の下書き（図ごとに使うスキル・種類・イメージ）を見せて了承を取り → 本文を型に沿って書き → 図を計算値で作り → `scripts/build.mjs` で組み立て → 撮影して確認し → Artifact として公開します。公開のあとは、図の右上の「フィードバック」ボタンで送られた評価を、良い例・悪い例として `feedback/` に保存し、次の資料づくりに使います。

## 検証スクリプトを手元で動かす

Node.js 18 以上と Python 3（Pillow）が必要です。

```bash
npm i -s marked@12.0.2 playwright@1.47.2
npx playwright install chromium        # 初回のみ（ブラウザが無い場合）
node scripts/verify.js page.html shots
python3 scripts/contact_sheet.py shots 6
```

`shots/` に図ごとの画像・`titles.txt`・まとめ画像ができ、標準出力に図の数、モーション部品の数、ページエラーが出ます。
オフライン前提のため marked 以外の外部読み込み（Web フォント・MathJax・highlight.js）は止めています。最終確認はブラウザで行ってください。

## カスタマイズ

- **色**：テンプレートの `:root` のトークン（`--navy --wine --ok --muted` など）を変更。ダークモード側も同じ名前で再定義します。
- **フォント**：Google Fonts の Noto Sans JP を読み込んでいます。社内フォントに変える場合は `font-family` を差し替えてください。
- **枠の種類**：引用ブロックの 1 行目の太字ラベルで判定します。ラベルと色の対応はテンプレートの後処理で追加できます。

## 完成例のデータについて

完成例では時系列課題に PPG-DaLiA データセット（UCI Machine Learning Repository, ID 495, CC BY 4.0）を使っています。
Reiss, A., Indlekofer, I., Schmidt, P., & Van Laerhoven, K. (2019). Deep PPG: Large-Scale Heart Rate Estimation with Convolutional Neural Networks. *Sensors*, 19(14), 3079.
合成データ（rppg_v1）は例の中の生成コードで作ったものです。
