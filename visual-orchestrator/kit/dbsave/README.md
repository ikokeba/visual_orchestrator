# kit/dbsave — 公開ページで「他の人にも見える保存」をする層（編集の本体ではない）

**編集の操作体系は 1 つ：`kit/slides/editor.js`（PowerPoint 型、E キー、元に戻す・やり直し・ノート、保存）。** ここは別の編集機能ではなく、その保存先（公開した Artifact の db）と、editor.js をそのまま動かせない長い文章ページ（レポート・資料）用の小さな版を置く。

| 使う所 | 入れ方 | 編集の画面 |
|---|---|---|
| スライド | `kit/slides/build.py` が `dbsave.js`・`deck_share.js` を入れる（何もしなくてよい） | `editor.js` そのもの。道具帯に「公開に保存」が足される |
| レポート・資料（長い 1 本の HTML） | ビルドの最後に `python3 kit/dbsave/add_report_editor.py page.html` | `report_editor.js`：editor.js と同じキー・同じ見た目の文章編集 |

```
公開のとき： capabilities = {"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}}      （スライドは "downloads":true も）
```
どちらも同じ db の `edits` を使う（規則は同じ 1 行）。

## ファイル

| ファイル | 役目 |
|---|---|
| `dbsave.js` | 共通の層 `window.VKS`：db とユーザーの取得（`ready()`。使えなければ null でページは元のまま）、文のハッシュ（`fnv`・`norm`）、許可タグだけに消毒する `clean`、1 件ずつ順に書く `put`・`del` |
| `deck_share.js` | スライド用。editor.js の「公開に保存」（Ctrl+Shift+S）の実体。保存の形は kit/slides/README.md の「公開ページに保存」 |
| `report_editor.js`・`report_editor.css` | レポート用の編集（下の表）。色と形は deck.css の編集画面と同じ（`--ui-*`） |
| `add_report_editor.py` | html を読み、直せる要素に `data-eid`・`data-eh` を付け、上の 3 つを埋め込む。2 回かけても同じ |

## レポートの編集と、スライドの編集の対応

| 操作 | スライド（editor.js） | レポート（report_editor.js） |
|---|---|---|
| 入る | E／「編集」 | E／右下の「編集」 |
| 文章を直す | ダブルクリック・Enter・F2 で入る | クリックでそのまま（長いページなので） |
| 元に戻す・やり直し | Ctrl+Z／Ctrl+Y・Ctrl+Shift+Z。ドラッグ 1 回＝1 手 | 同じ。1 つの文の編集＝1 手。入力中の Ctrl+Z はその文の中の取り消し（editor.js も同じ） |
| ノート | 発表者ノート（スライドごと） | ノート（今いる節の見出しごと。`note.<見出しの id>`） |
| 保存 | 「公開に保存」で明示的に（HTML／JSON は今までどおり） | 直すたびに 1 文ずつ自動で保存（保存先を持つ長いページで、保存し忘れを作らない） |
| ? | 操作の一覧 | 同じ名前の一覧 |
| 自由配置・吸着・回転・整列・重ね順 | あり | **付けない**（文章が流れるページ。数式・図・つまみの位置を動かさない） |

## レポートで直せる要素

p・h1〜h6・li・td・th・figcaption・dd・dt・`.credit`のうち、**子の要素が無い、または b・i・strong・em・code・sub・sup・br だけ**のもの。対象外：数式（math を含む段落ごと）・svg・canvas・iframe・pre・つまみ（label・button・select・output）・`id` の付いた要素（スクリプトが書き換える所）・`data-noedit` / `.noedit`。

### 要素の id（data-eid）

`<元の文の FNV-1a（32bit）の先頭 6 桁>-<同じ文の何番目か>`。例 `c3aa60-0`。`data-eh` は元の文の 8 桁のハッシュ全部。文は textContent の空白をまとめて前後を削ったもの（add_report_editor.py と dbsave.js は同じ手順）。

## db の形（コレクション `edits`）

| ドキュメント ID | 中身 | 使う所 |
|---|---|---|
| `<eid>` | `{orig, html, by, at}`：`orig`＝元の文の 8 桁ハッシュ、`html`＝許可タグだけに消毒した本文 | レポート |
| `note.<見出しの eid>` | `{text, by, at}` | レポート |
| `s.<スライドの id>` | `{orig, json, by, at}`：`orig`＝元のスライドのハッシュ（新しく足した枚は `"new"`）、`json`＝スライド 1 枚 | スライド |
| `deck` | `{base, order, by, at}`：スライドの並び順（`base`＝元の並びのハッシュ） | スライド |
| `a.<画像の id>` | `{data, by, at}`：新しく入れた画像（data URL、240 KB まで） | スライド |

- `by`＝直した人の `user.id()`（名前は持たない）。書けるのは `canEdit()`（Editor 以上）の人だけで、閲覧のみの人には編集の入口を出さない。保存した内容は全員に見える。
- 1 ドキュメントは 256 KiB まで（db の上限）。
- **元の文が変わったら適用しない**：保存の `orig` が今の元と違うとき（原稿を直して作り直した後など）は適用せず、「元の文が変わっています（n 件）」と知らせる。レポートは「見る」で一覧し「消す」で削除できる。スライドは保存メニューの一行目で知らせ、「公開ページの保存を消して元に戻す」で消せる。
- スライドの hash の元は `id` を持つ JSON。`id` を持たない手書きのデッキは、読み込みのたびに id が変わり照合できない（md2deck.py は必ず付ける）。

### Claude が保存の一覧を読む（ArtifactData）

```
ArtifactData  action:"list"  url:<artifact の url>  collection:"edits"
ArtifactData  action:"get"   url:…  collection:"edits"  doc_id:"c3aa60-0"
ArtifactData  action:"delete" …                                   # 元に戻す
```
元の原稿に取り込むときは、`orig` で元の文（レポートは `data-eh` が同じ要素、スライドは同じ id の枚）を探して `html`／`json` に置き換え、ビルドし直してから、取り込んだ保存を削除する。

## 検証のしかた

playwright（chromium）で、`window.claude` を差し込んだスタブ（in-memory の `db`・`user`、`onSnapshot`）でローカルに開く。見ること：編集→保存→再読み込みで反映／元に戻す・やり直し（db も戻る）／ノート／閲覧のみで入口が出ない（保存した内容は見える）／db なしで何も出ない／元の文が変わった保存を適用しない／スライドは「公開に保存」で 1 枚 1 件・並び順・「保存を消して元に戻す」／400 幅で横スクロールなし。
