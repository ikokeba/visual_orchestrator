# eval-results

このブランチは、評価の組（eval）の結果を置くためのものです。`main` とは履歴を共有しません。`main` にはマージしません。

## 置き方

各回の結果は、実行ごとのフォルダに置きます。フォルダ名は `base-YYYYMMDD/` のようにします。中身は `eval/pack.py` の出力を写したものです。

```
base-YYYYMMDD/
  run-info.json
  summary.md
  scores.json
  scores.csv
  skipped.txt
  <model>/<task>/...
```

- `run-info.json` … その回の実行の記録
- `summary.md` … 採点の表と、目で確かめる点
- `scores.json` / `scores.csv` … 12 の物差しの値
- `skipped.txt` … pack に入れなかったファイルの名前
- `<model>/<task>/` … モデルとお題ごとの記録と成果物

過去の回は上書きしません。新しい回は、新しいフォルダとして足します。公開リポジトリに置くので、足す前に記録と画像を確かめます。

## 実行の一覧

まだ公開した結果はありません。

| フォルダ | 日付 | 内容 |
|---|---|---|
| （なし） |  |  |
