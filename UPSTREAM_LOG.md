# 他者作スキルの取り込みの記録

週 1 の Actions（`.github/workflows/upstream-sync.yml`）と手作業の取り込みの記録。保留の物は、人が確かめるまで台帳の版のまま。

| 日付 | スキル | 版 | ファイル | 結果 | 元の最新の題 |
|---|---|---|---|---|---|
| 2026-12-28 | diagram-design | 95425dd → 987b526 | +7 ~20 -0 | 自動で取り込み（検査 6 項目すべて通過） | 2026-12-26 chore(release): bump plugin manifests t |
| 2026-12-28 | motionsites-web-builder | a57e6d2 → 4640d53 | +0 ~2 -0 | **保留** 許可・帰属のファイルが変わった：LICENSE；許可・帰属のファイルが変わった：LICENSE；許可・帰属のファイルが変わった：LICENSE | 2026-12-26 MotionSites Cinematic Web Builder 3.1:  |
| 2026-12-28 | yomiyasu | d0cb703 → c39bffb | +0 ~6 -0 | 自動で取り込み（検査 6 項目すべて通過） | 2026-12-24 fix: yomiyasu v3.6.1で、リスト項目の中身の列より先に置いた |
| 2026-12-21 | diagram-design | 6496251 → 95425dd | +0 ~15 -0 | 自動で取り込み（検査 6 項目すべて通過） | 2026-12-19 chore(release): bump plugin manifests t |
| 2026-12-21 | yomiyasu | f0b626f → d0cb703 | +0 ~7 -0 | 自動で取り込み（検査 6 項目すべて通過） | 2026-12-20 feat: yomiyasu v3.6.0で、lint の型4の枝を git  |
| 2026-12-14 | diagram-design | bba73a8 → 6496251 | +6 ~21 -0 | 自動で取り込み（検査 6 項目すべて通過） | 2026-12-14 chore(release): bump plugin manifests t |
| 2026-12-14 | yomiyasu | 3979c75 → f0b626f | +0 ~10 -0 | 自動で取り込み（検査 6 項目すべて通過） | 2026-12-10 fix: yomiyasu v3.5.1で、リスト項目内のコードの囲みの続きの |
| 2026-12-07 | diagram-design | 8a6398c → bba73a8 | +0 ~3 -0 | 自動で取り込み（検査 6 項目すべて通過） | 2026-12-06 chore(release): bump plugin manifests t |
| 2026-12-04 | yomiyasu | 29d67cc → 3979c75 | +0 ~23 -1 | 手で取り込み（v2.5.0 → v3.4.1。中身を読んで確認：通信なし。子プロセスは自前の lint・diff だけ。入口に hook 用スクリプトの注意を追記） | v3.4.1 |
| 2026-12-04 | diagram-design | 0b9b10c → 8a6398c | +49 ~33 -0 | 手で取り込み（report_issue.py が gh で元のリポジトリに issue を作るため、入口で「利用者が頼んだときだけ」に制限。mcp_server.py は起動しない） | chore(release) 2.6.192 |
| 2026-12-04 | motionsites-web-builder | faa30d5 → a57e6d2 | +15 ~12 -38 | 手で取り込み（2.0：作例を 1 つ選んで作る手順に。納品の Credit line と MCP は入口で使わない決まり） | README: animated preview |
| 2026-12-04 | landing-page-design | ded7efc → 456d9e0 | +0 ~1 -0 | 手で取り込み（文字の型の名前・事実を作らない・390px の確認が加わった。問題なし） | README: SlopScan banner |
| 2026-12-04 | anatomy | 1482e84 | — | 最新のまま | — |
| 2026-12-04 | design-to-motion | 5e57840 | — | 移動待ちにした（status: moved-pending。固定版を取り続け、Actions は黙って飛ばす。移動先が公開されたら Issue） | — |
| 2026-12-09 | design-to-motion | 5e57840 | 同梱 | 元が削除済みで移動先も未公開のため、MIT の条件で固定版（SKILL.md・LICENSE）を design-to-motion/upstream/ に同梱。.gitignore に除外、.gitattributes で改行を固定。Actions は引き続き移動先の公開を見る | — |
| 2026-12-09 | design-to-motion | 5e57840 | 名前だけ | 同梱の本体を upstream/PROCEDURE.md に改名（zip の SKILL.md を 1 個にするため。指紋は元の名前で数えるので台帳は同じ） | — |
| 2026-12-09 | scipilot-figure | 43098dd | +17 | 手で取り込み（中身を読んで確認：scripts は通信なし。依存は uv run --with で入れる。README の「AI に導入させる文」と中文誌の項目は使わない） | — |
| 2026-12-09 | plot-atlas | bfa163e | +120 | 手で取り込み（scripts/_data.py は手元の data/ が無いときだけサイトから取る。data/ を取るので通信しない。図の画像・site・assets・pipeline・docs・data/vectors.* は除外） | — |
| 2026-12-09 | experiment-atlas | 62c1413 | +116 | 同上 | — |
| 2026-12-09 | story-atlas | f2301a2 | +115 | 同上 | — |
