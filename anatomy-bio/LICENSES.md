# 基盤モデルの台帳（出典と許可）

anatomy-bio の土台に使う素材と、その条件。図・ページに使うときは、下の「表示する文」を説明文か資料の末尾に入れる。

| 素材 | 取得元 | 版・日付 | 許可 | 使っているもの | 表示する文 |
|---|---|---|---|---|---|
| Z-Anatomy | github.com/Z-Anatomy/Models-of-human-anatomy（Z-Anatomy.zip → Startup.blend） | 2023-05-02 の Startup.blend、取得 2026-10-29 | CC BY-SA 4.0 | 血管の中心線と太さ 654 本（vessels.json）、体の表面（body-surface.glb）、心臓（heart.glb）、上半身の骨（skeleton-upper.glb） | 「解剖モデル：Z-Anatomy（CC BY-SA 4.0）、元データ BodyParts3D © DBCLS」 |
| BodyParts3D 4.0（IS-A、OBJ 99% 削減） | dbarchive.biosciencedbc.jp（ユーザーがダウンロード、2026-10-30 取り込み）。`src/bp3d/` | 3D データ 2013-06-19、許可の更新 2025-02-25 | **CC BY 4.0**（README の §3 で確認。OBJ の中の見出しにある「CC BY-SA 2.1 JP」は旧い表記） | 2,234 部位のメッシュ。腕の動脈・静脈の表面、皮膚、心臓の壁と内腔、耳介など。索引は `bp3d-index.json` | 「BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International」 |
| BodyParts3D（Z-Anatomy 経由） | Z-Anatomy の元データ。最新版は dbarchive.biosciencedbc.jp | Z-Anatomy 経由 | Z-Anatomy 経由のものは CC BY-SA に従う（DBCLS の最新版そのものは CC BY 4.0） | 上記に含まれる | 「BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International」 |

## 決まり

- **CC BY-SA の継承**：Z-Anatomy から抜き出した形（輪郭・中心線・メッシュ）を使った図とページは、CC BY-SA 4.0 で出す。社内資料に使う前に、社内の知財の担当に確認する。
- **使わないもの**：Z-Anatomy の中でも、非商用限定（CC BY-NC・CC BY-NC-SA）の部品（内耳・腎臓の一部など）は取り出さない。
- **イメージ例**：ユーザーから受け取った参考画像（全身の循環図・臓器の線画・皮膚の断面）は、方向性の手本としてだけ見る。なぞる・写す・素材として使うことはしない。
- 新しい素材を足すときは、この表に1行足してから使う。

