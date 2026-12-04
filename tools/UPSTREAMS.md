# 他者作スキルの取り込み（台帳＋取得スクリプト）

他者が作ったスキル 6 つは、リポジトリにコピーせず、**台帳 [upstreams.json](../upstreams.json) に「どこの・どの版か」だけ書く**。`tools/setup.py` が元の GitHub から取って、各スキルの `upstream/` に置く。

```
clone 直後         python3 tools/setup.py             できあがり
┌────────────┐    台帳 upstreams.json を読む     ┌────────────────────┐
│ 自作スキル   │ ─────────────────────────────▶ │ <スキル>/upstream/   │ ← 元の GitHub から取得
│ 台帳・LICENSE│    既定：台帳の版で固定            │ （.gitignore。push しない）│
└────────────┘    --latest：最新を取る            └────────────────────┘
```

## 使い方

| やりたいこと | コマンド（Windows は `py -3` を使う） |
|---|---|
| 初めて clone した直後に、全部そろえる | `python3 tools/setup.py` |
| 1 つだけ取る | `python3 tools/setup.py --only yomiyasu` |
| 取って、claude.ai に上げる zip も作る（自分用） | `python3 tools/setup.py --zip`（`dist/` に出る） |
| 元に新しい版があるか調べる | `python3 tools/setup.py --check` |
| 最新を試す（台帳は変えない） | `python3 tools/setup.py --latest --only yomiyasu` |
| 試して良ければ、台帳の版を上げる | `python3 tools/setup.py --latest --update-lock --only yomiyasu` → `git diff upstreams.json` を見て commit |

`git` と Python 3.8 以上だけで動く（pip は要らない）。git は clone しただけでは何も実行しないので、clone のあとに 1 回、手で回す。

## 安全のための決まり

- 取得元は `https://github.com/` だけ。台帳に別の URL・ssh・file があると拒否する。
- 版は 40 桁の commit で固定する。取ったあとに内容の指紋（`tree_sha256`）を確かめ、合わなければ置かずに止まる。
- 取ってきたコードは**実行しない**（コピーするだけ）。シンボリックリンクと、置き先の外へ出る道は拒否する。
- `--latest` は、元の中身が変わっても入口の SKILL.md が合うか分からない（例：yomiyasu は 2.5.0 → 3.4.1 で SKILL.md が書き直された）。上げる前に、各スキルの入口 SKILL.md の参照を確かめる。
- 他者のスキルは、AI に読ませる指示文でもある。版を上げる PR では、差分の中身（特にスクリプトと、外へ送信・取得する記述）を読んでから取り込む。

## 版の上げ方（週 1 の確認が Issue を立てたとき）

1. `python3 tools/setup.py --latest --only <スキル>` で最新を取り、`git diff` ではなく取った `upstream/` の変更点を読む。
2. 入口の `<スキル>/SKILL.md`（日本語の入口）が参照するファイル名・手順が、まだ合うか確かめる。
3. 良ければ `--latest --update-lock` で台帳を更新し、`upstreams.json` の差分を commit する。
4. 悪ければ、台帳はそのままにして、Issue に理由を書く。

## 台帳の項目

| 項目 | 意味 |
|---|---|
| `repo`・`subdir` | 取得元の GitHub とその中のフォルダ（`""` は全体） |
| `commit`・`pinned_on` | 固定した版（40 桁）と、その日付 |
| `root_files` | 元のリポジトリ直下にある帰属・許可のファイル。`upstream/` 直下に一緒に置く |
| `exclude` | 取らない物（容量が大きい作例など。`fnmatch` の書き方） |
| `redistribute: false`・`restricted_paths` | 再配布できない物を含む印。リポジトリにも公開 zip にも入れない |
| `tree_sha256` | 置くファイル全体の指紋（初回は `--lock` で入る） |
