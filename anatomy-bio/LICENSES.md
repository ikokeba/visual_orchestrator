# 基盤モデルの台帳（出典と許可）

anatomy-bio の土台に使う素材と、その条件。図・ページに使うときは、下の「表示する文」を説明文か資料の末尾に入れる。

| 素材 | 取得元 | 版・日付 | 許可 | 使っているもの | 表示する文 |
|---|---|---|---|---|---|
| BodyParts3D 4.0（IS-A、OBJ 99% 削減） | dbarchive.biosciencedbc.jp（ユーザーがダウンロード、2026-10-30 取り込み）。`src/bp3d/` | 3D データ 2013-06-19、許可の更新 2025-02-25 | **CC BY 4.0**（README の §3 で確認。OBJ の中の見出しにある「CC BY-SA 2.1 JP」は旧い表記） | 人体の 3D モデル（`assets/body.glb`、`joints_mm.json`、`scene_meta.json`）。皮膚、心臓、動脈・静脈など。索引は `bp3d-index.json` | 「人体：BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/)。形を簡略化し、可動式のマネキンに加工した。」 |
| HuBMAP HRA 3D 参照臓器 v1.2（VH_M の臓器・Allen の脳・SBU の大腸） | github.com/hubmapconsortium/ccf-releases（v1.2/models、取得 2026-12-19） | v1.2 | **CC BY 4.0**（https://hubmapconsortium.github.io/ccf/pages/ccf-3d-reference-library.html で確認。「All CCF 3D reference objects are released under Attribution 4.0 International (CC BY 4.0).」） | 臓器 12 個（assets/organs。面を減らし、人体の座標に合わせた） | 「臓器の 3D：HuBMAP CCF 3D Reference Object Library v1.2（Browne K, Schlehlein H, Herr II BW, Quardokus E, Bueckle A, Börner K）、CC BY 4.0。形を軽くし、人体に合わせて位置と大きさを変えた」（脳は Allen Human Reference Atlas – 3D、大腸は Arie Kaufman も添える。organs.json の credit） |

## 決まり

- Z-Anatomy は以前の設計（2026-10-30）で使った素材です。現在の anatomy-bio では形の確認だけに使い、Z-Anatomy から抜き出した形（輪郭・中心線・メッシュ）は同梱のモデルや図に入れません。
- 今後 Z-Anatomy の形を使う場合は、取得した版のライセンスを確認して台帳に追加します。旧版は CC BY-SA 4.0、2027年から共有されるものは CC BY-NC-SA 4.0 と、配布元は記載しています。内耳・腎臓の一部などの非商用限定の部品は使いません。
- **イメージ例**：ユーザーから受け取った参考画像（全身の循環図・臓器の線画・皮膚の断面）は、方向性の手本としてだけ見る。なぞる・写す・素材として使うことはしない。
- 新しい素材を足すときは、この表に1行足してから使う。
