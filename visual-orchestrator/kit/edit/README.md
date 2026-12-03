# kit/edit — 文章をその場で直す部品

レポート・スライド・資料の文章を、公開したページの上で直せるようにする。直した文章は Artifact の **db**（`edits`）に 1 文ずつ保存する。ページ全体の再公開はしないので、動くシミュレーション・数式（MathML）・図は壊れない。**レポート・スライド・資料には必ず付ける**（SKILL.md の決まり）。

```
ビルドの最後に 1 行:   python3 kit/edit/add_edit.py page.html          （page.html をその場で書き換える。--out で別名）
公開のとき:            capabilities = {"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}}
```

## ファイル

| ファイル | 役目 |
|---|---|
| `add_edit.py` | html を読み、直せる要素に `data-eid`・`data-eh` を付け、`edit.css`・`edit.js` を埋め込んで書き出す。2 回かけても同じ結果。スライド（kit/slides の出力）は文が実行時に描かれるので、部品だけ入る（`make.py` が最後に呼ぶ） |
| `edit.js` | 読み込み（db 全件＋onSnapshot）・反映・編集 UI・保存。db が無い・ログインしていない・ローカルで開いたときは何もしない（ページは元のまま） |
| `edit.css` | 右下のボタン・上の表示・枠。ライト／ダーク（`prefers-color-scheme` と `data-theme`）。印刷では隠す |

## 直せる要素

p・h1〜h6・li・td・th・figcaption・dd・dt・`.credit`、スライドの文章の行（`.ln`）と表のセル。**子の要素が無い、または b・i・strong・em・code・sub・sup・br だけ**のものに限る。次は対象外: 数式（math を含む段落ごと）・svg・canvas・iframe・pre・つまみ（label・button・select・output）・`id` の付いた要素（スクリプトが書き換える所）・`data-noedit` / `.noedit`。

## 要素の id（data-eid）

`data-eid = <元の文の FNV-1a（32bit）の先頭 6 桁>-<同じ文の何番目か>`。例 `c3aa60-0`。スライドは前に `<スライドの id>.` が付く（同じ文が別の枚にあっても混ざらない）。`data-eh` は元の文の 8 桁のハッシュ全部。文は textContent の空白をまとめて前後を削ったもの（add_edit.py と edit.js は同じ手順）。

保存した編集の `orig` が今の元の文のハッシュと違うとき（原稿を直して作り直した後など）、その編集は**適用せず**、「元の文が変わっています（n 件）」と知らせる（編集が別の文に載らない）。「見る」で一覧が出て、「消す」で削除できる。該当する文が無くなった編集も同じ扱い（レポート）。

## db の形

コレクション `edits`、ドキュメント ID ＝ eid。

```json
{ "orig": "1a2b3c4d", "html": "文章の<b>一部</b>を直した<br>2 行目", "by": "<user.id()>", "at": "2026-12-03T07:12:00.000Z" }
```

- `orig`：元の文の 8 桁ハッシュ（`data-eh`）。
- `html`：許可タグ（b・i・strong・em・code・sub・sup・br。属性なし）だけに消毒した本文。読み込むときにも消毒し直す。
- `by`：直した人の `user.id()`（名前は持たない）。`at`：ISO 8601。
- 書けるのは `canEdit()`（Editor 以上）の人だけ。閲覧のみの人には編集ボタンを出さない。直した文章は全員に見える。
- capabilities：`{"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}}`（`user` は `id()` に要る）。

### Claude が編集の一覧を読む（ArtifactData）

```
ArtifactData  action:"list"  url:<artifact の url>  collection:"edits"      # 全部の編集
ArtifactData  action:"get"   url:…  collection:"edits"  doc_id:"c3aa60-0"   # 1 件
ArtifactData  action:"delete" …                                              # 元に戻す
```
元の原稿に取り込むときは、`orig` で元の文を探し（`data-eh` が同じ要素）、`html` に置き換えてからビルドし直す。取り込んだ編集は削除する。

## 画面の動き

- 右下の小さな「編集」（スライドでは「文章を直す」。スライドの帯にすでに PowerPoint 型の「編集」があるため）。オンにすると直せる文に薄い枠が出て、クリックして直接打てる。上に「編集中・保存済み（n 件）」。
- 打てるのは文字だけ（貼り付けは文字だけ。Enter は改行 `<br>`。Ctrl+B/I/U は効かない）。子の要素（b・sup など）は残る。
- フォーカスが外れたら 1 要素ずつ保存（変わったときだけ）。空にしたら戻す。元の文と同じに戻したら編集を削除する。
- 直した文は実線の枠。ホバー／フォーカスで「↺ 元に戻す」、右クリックでメニュー（ドキュメントを削除）。
- スライド：編集中は矢印・スペース・Enter などのキーとクリックを発表の側へ渡さない（スライドは動かない。◀ ▶ のボタンで動く）。PowerPoint 型の編集画面（E）に入るとボタンは隠れる。
- 読み込みは 10 秒でタイムアウト。読めないときは元のまま（編集ボタンは押せない）。
- 触る的は 32px 以上。ライト・ダーク両対応。印刷では UI も枠も出ない。
- スライドの PowerPoint 型の編集（deck.js の保存）には、ここで直した文は入らない（db にだけある）。

## 検証のしかた

playwright（chromium）で、`window.claude` を差し込んだスタブ（in-memory の `db`・`user`）でローカルに開く。見ること：編集→保存→再読み込みで反映／元に戻す／閲覧のみでボタンが出ない（直した文は見える）／db なしで何も出ない／1280・400 幅の見え方／スライドで矢印キーが効かない。
