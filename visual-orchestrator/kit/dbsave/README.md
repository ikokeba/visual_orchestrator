# kit/dbsave — 保存の層（編集の本体ではない）

編集の操作は別にある：スライドは `kit/slides/editor.js`（PowerPoint 型）、レポート・資料は motion-visual-handbook の hbedit。ここは保存の層だけ。簡易編集の report_editor は廃止した。

## 上書き保存（overwrite.js、Ctrl+S）

| 開いている場所 | 保存先 |
|---|---|
| Claude のページ（capabilities に `"artifact":{}`、編集できる人） | 同じ URL の新しい版。files の形で `index.html` と `_saved/edits.json`（資料）／`_saved/deck.json`（スライド）を出し、ほかのファイルは残す。files の形が使えない所は html の形 |
| Chrome・Edge で開いた手元の HTML | 同じファイル（File System Access API。最初の 1 回だけ選ぶ。保存先は IndexedDB に覚える） |
| それ以外（Firefox・Safari・書けない人など） | 今までどおりダウンロード |

```
公開のとき： capabilities = {"artifact":{},"downloads":true}
（新しいページは公開してから宣言。宣言の無い既存のページは宣言してから再公開）
```

- 入れ方：スライドは `kit/slides/build.py`、資料は motion-visual-handbook の `build.mjs`・`add_hbedit.py` が入れる（何もしなくてよい）。
- ほかの所で先に保存されていたら（conflict）、画面は最新の版に読み直される。今回の内容は sessionStorage に控え、保存メニューから取り出せる。
- 出す HTML は呼び出し側が「元の姿＋記録」から組む（hbedit の snapshotHTML、スライドの VK.htmlFile）。画面の DOM をそのまま出さない。
- 写し：`motion-visual-handbook/scripts/overwrite.js` と同じ中身（tools/check_skill_docs.py が確かめる）。直すときは両方を直す。
- 検査：`tools/overwrite_check.mjs`（jsdom。使い方はファイルの冒頭）。
- **作り直す前の読み戻し**：Claude が原稿から作り直す前に `_saved/` を読み、原稿に当てる（motion-visual-handbook の verify-publish.md §9）。

## 公開に保存（db、前の方式）

上書き保存が使えないページでだけ、保存メニューに出る。読み込み（保存した内容を開いた人全員に見せる）は今までどおり。

| 使う所 | 入れ方 |
|---|---|
| スライド | `kit/slides/build.py` が `dbsave.js`・`deck_share.js` を入れる。editor.js の道具帯に「公開に保存」が足される |

```
db を使うとき： capabilities に {"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}} を足す
```

## ファイル

| ファイル | 役目 |
|---|---|
| `dbsave.js` | 共通の層 `window.VKS`：db とユーザーの取得（`ready()`。使えなければ null でページは元のまま）、文のハッシュ（`fnv`・`norm`）、許可タグだけに消毒する `clean`、1 件ずつ順に書く `put`・`del` |
| `deck_share.js` | スライド用。editor.js の「公開に保存」（Ctrl+Shift+S）の実体。保存の形は kit/slides/DETAILS.md の「公開ページに保存」 |

## db の形（コレクション `edits`）

| ドキュメント ID | 中身 | 使う所 |
|---|---|---|
| `s.<スライドの id>` | `{orig, json, by, at}`：`orig`＝元のスライドのハッシュ（新しく足した枚は `"new"`）、`json`＝スライド 1 枚 | スライド |
| `deck` | `{base, order, by, at}`：スライドの並び順（`base`＝元の並びのハッシュ） | スライド |
| `a.<画像の id>` | `{data, by, at}`：新しく入れた画像（data URL、240 KB まで） | スライド |

- `by`＝直した人の `user.id()`（名前は持たない）。書けるのは `canEdit()`（Editor 以上）の人だけで、閲覧のみの人には編集の入口を出さない。保存した内容は全員に見える。
- 1 ドキュメントは 256 KiB まで（db の上限）。
- **元の文が変わったら適用しない**：保存の `orig` が今の元と違うとき（原稿を直して作り直した後など）は適用せず、「元の文が変わっています（n 件）」と知らせる。保存メニューの一行目で知らせ、「公開ページの保存を消して元に戻す」で消せる。
- スライドの hash の元は `id` を持つ JSON。`id` を持たない手書きのデッキは、読み込みのたびに id が変わり照合できない（md2deck.py は必ず付ける）。

### Claude が保存の一覧を読む（ArtifactData）

```
ArtifactData  action:"list"  url:<artifact の url>  collection:"edits"
ArtifactData  action:"get"   url:…  collection:"edits"  doc_id:"c3aa60-0"
ArtifactData  action:"delete" …                                   # 元に戻す
```
元の原稿に取り込むときは、`orig` で元の文（同じ id の枚）を探して `html`／`json` に置き換え、ビルドし直してから、取り込んだ保存を削除する。

## 検証のしかた

playwright（chromium）で、`window.claude` を差し込んだスタブ（in-memory の `db`・`user`、`onSnapshot`）でローカルに開く。見ること：編集→保存→再読み込みで反映／元に戻す・やり直し（db も戻る）／ノート／閲覧のみで入口が出ない（保存した内容は見える）／db なしで何も出ない／元の文が変わった保存を適用しない／スライドは「公開に保存」で 1 枚 1 件・並び順・「保存を消して元に戻す」／400 幅で横スクロールなし。
