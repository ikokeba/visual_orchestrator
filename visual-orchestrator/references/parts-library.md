# 部品庫（parts/）を先に引く（§3.8）

**このファイルを読むとき**：3D・生体の図、挿絵、スライドの型、文章の型を作る前。ゼロから作る前に必ず。

**関連**：[../parts/INDEX.md](../parts/INDEX.md)（一覧）／[../parts/AVOID.md](../parts/AVOID.md)（避ける例）／[policy-paper-intro.md](policy-paper-intro.md)／[INDEX.md](INDEX.md)

## 3.8 部品庫（parts/）を先に引く

**部品庫（`parts/`）を先に引く。3D・生体の図は parts の good 部品をベースに組む。ゼロから作る前に必ず確認する。**

- `parts/` には、ka が既存のアーティファクトに good の印を付けた部品だけがある（2026-12-03、38 件）。Claude が自分で選んだ物は入れていない。
- `parts/INDEX.md`：部品名・種類・印の場所（URL）・生成元・作り直すコマンド・変えられる所の表。各部品のフォルダに定義ファイル（JSON・md・py・js）と README.md がある。
- 使い方：依頼に似た部品を表で探す → README の「生成元」と「作り直す手順」で組み直す → 「変えてよい所」だけを変え、「印が付いた所」は崩さない。
- 3D・生体の図（脳・人体・組織と光・AI モデル・車室・入口の挿絵）は、INDEX の「4. 3D・生体の図」の部品から始める。
- 3D の場面と式のつながりを 1 枚で見せるときは `parts/k8-kalman-entry`（README の「汎用の型」）、語の列の注意を見せる入口は `parts/k7-attention-entry`（弧は nn-arch の `kind:"attention_arcs"`）から始める。
- 作る前に `parts/AVOID.md`（ka の bad と直してほしいというコメント、原文のまま）を読み、同じことをしない。
- 重い画像・glb・base64 は parts に入れていない。生成元のスキルのアセットを使う。
- 新しく good の印が付いたら、同じ形で部品を足す。印の無い物は足さない。
