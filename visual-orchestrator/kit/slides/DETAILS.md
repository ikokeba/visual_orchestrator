# kit/slides の細部：ファイル・データの形・編集・保存・PPTX

**このファイルを読むとき**：スライドの道具そのものを直すとき、deck.json を手で書くとき、保存や PPTX の動きを調べるとき。スライドを作るだけなら [README.md](README.md) で足りる。

**関連**：[README.md](README.md)／[CHART.md](CHART.md)／[../dbsave/README.md](../dbsave/README.md)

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
| `chart.js`・`chart_spec.py`・`chart_pptx.js` | **編集できるグラフ**（要素 `chart`）。数値の定義（spec）から SVG を描く。`chart_spec.py` は kit/dataplots の操作版の JSON をこの定義に直す。`chart_pptx.js` は PPTX の本物のグラフにする（[CHART.md](CHART.md) の「編集できるグラフ」） |
| `corefig2deck.py` | 核の図の雛形（kit/corefig の JSON）を箱・線・文字に組み直す。md2deck が `<!-- corefig: … -->` で呼ぶ。絵のまま残すのは 3D の場面とプロットだけ |
| `patterns.py`・`figs_patterns.js` | 根拠を主にした配置の型と、原稿の検査（slide-patterns） |
| `diagrams.py` | 込んだ図の型（体制・指標の分解・事業の一覧・工程表・業務の流れ・階層の構成図・現状からあるべき姿・矢印で書く流れ図 `graph`）。patterns.py が読み込む。`graph` は「a → b」の行か Mermaid の flowchart を、段に分けて並べた箱と結ぶ線にする（並べ方は dagre と同じ 4 段を自前で書いたもの） |
| `build.py` | deck.json と図の登録（js）から HTML を組み立てる |
| `pptx_export.js`・`vendor/` | 画面の「PPTX」ボタンの中身。同梱の PptxGenJS（MIT）で PPTX を組む（下の「PPTX に書き出す」） |
| `to_pptx.mjs`・`pptx_check.ps1` | 同じ書き出しをコマンドで行う。PowerPoint で開いて確かめる |
| `../dbsave/` | 保存の層。`overwrite.js`（Ctrl+S の上書き保存）・`dbsave.js`・`deck_share.js`（前の方式の「公開に保存」）。build.py が入れる。README は kit/dbsave/README.md |
| `check.mjs` | 全スライドを描いて、入りきらない文字・舞台の外・空の枠を数え、1 枚ずつ撮影する |
| `open_page.mjs`・`nobrowser.mjs`・`palt.json` | Chromium が無い環境の代わり。check.mjs と to_pptx.mjs が自動で切り替える。jsdom・@napi-rs/canvas・@resvg/resvg-js・Noto Sans JP で、折り返し・はみ出し・絵・PPTX まで出す（3D・動き・編集画面の見え方は見ない）。`VK_NOBROWSER=1` でいつも代わりを使う。確かめは `tools/nobrowser_check.mjs` |
| `figs_glyphs.js` | 概要の模式図（kit/glyphs.js）を図として登録する（`fig:mlp` など） |
| `figs_biosig.js` | 生体信号の図（`ecg`・`ppg`・`rppg`・`pat`）。kit/biosig.js を使う。点（anchors）を返す図の書き方の見本 |
| `examples/` | 見本の原稿（`sample.slides.md`）と挿絵（`illust/`：人体・手・車室・皮膚・モデル） |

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

## まだ無いもの

ロック、画像（PNG）の書き出し、発表者用の別窓、自動で並べる枠。グラフの塊（chart）の中の点・線を 1 つずつ動かすこと（値で直す）。
