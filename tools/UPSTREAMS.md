# 他者作スキルの取り込み（台帳＋取得スクリプト）

他者が作ったスキル 10 個は、リポジトリにコピーせず（元が削除済みの design-to-motion だけは、固定した版を同梱）、**台帳 [upstreams.json](../upstreams.json) に「どこの・どの版か」だけ書く**。`tools/setup.py` が元の GitHub から取って、各スキルの `upstream/` に置く。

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
| 取ったあとの導入（既定で聞く） | 一覧と差分を見せて y/N → `~/.claude/skills` に置く。退避は `~/.claude/skills-backup/<日時>/`。`--yes` で確認なし、`--no-install` で導入しない、`--skills-dir` で先を変える |
| 1 つだけ取る | `python3 tools/setup.py --only yomiyasu` |
| 取って、claude.ai に上げる zip も作る | `python3 tools/setup.py --zip`（`dist/` に出る。SKILL.md 1 個・200 ファイル以下を自動検査。規則は `tools/zip_rules.json`） |
| zip だけ検査し直す | `python3 tools/build_zips.py --check-only` |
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

## 自動取り込み（週 1 の Actions）

`.github/workflows/upstream-sync.yml` が毎週月曜に `tools/upstream_sync.py` を回す。

```
元に新しい版？ ─ なし ─▶ 何もしない
     │あり
     ▼
旧版と新版を比べて、6 項目を機械で検査
  ① 隠し文字  ② 通信・実行の呼び出しが増えていない  ③ 実行ファイルが増えていない
  ④ LICENSE・帰属ファイルが変わっていない  ⑤ 容量が急に増えていない  ⑥ 入口が参照するファイルが残っている
     │
  全部通る ─▶ 台帳を更新して main に commit（UPSTREAM_LOG.md・commit メッセージ・Actions の Summary に記録）
     │
  1 つでも引っかかる ─▶ 取り込まない。Issue「他者作スキルの取り込みが保留になっています」で知らせる
```

- 検査を通っても、入口の日本語の SKILL.md が新しい本体に合っているかまでは確かめられない（週明けに記録を見て、気になれば手で確かめる）。
- 保留の物は、見て問題なければ、下の「版の上げ方」で手で取り込む。
- 取り込みの記録は [UPSTREAM_LOG.md](../UPSTREAM_LOG.md)。巻き戻すときは、台帳の commit を前の値に戻して `python3 tools/setup.py`。

## 版の上げ方（保留の Issue が立ったとき、または手で上げるとき）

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
| `redistribute: false`・`restricted_paths` | 再配布できない物を含む印。リポジトリにも zip にも入れない（zip は `zip_rules.json` の drop で除く） |
| `tree_sha256` | 置くファイル全体の指紋（初回は `--lock` で入る） |
| `status: "moved-pending"`・`moved_to` | 元の置き場から消え、移動先が未公開の物。固定した版は取り続け、Actions は黙って飛ばす。移動先が公開されると Actions が Issue で知らせる（差し替えたら `status` を消す） |

## feedback-store の共有

feedback-store（利用者の直しから学んだ決まり）は他者作ではなく自作。リポジトリが正で、`fbstore.py` の sync・push・import で共有する。`setup.py` の導入は、導入先にだけある決まりを上書きで消さない。手順は [feedback-store/SKILL.md](../feedback-store/SKILL.md)。
