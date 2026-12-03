# bio-micro の素材と出典

| 素材 | 出どころ | 扱い |
|---|---|---|
| 血色素（HbO₂・Hb）のモル吸光係数 | S. Prahl, OMLC "Tabulated Molar Extinction Coefficient for Hemoglobin in Water"（skinoptics パッケージ同梱の表から読む） | 数値を使い、出典を図とページに書く |
| メラノソームの吸収、血のない皮膚の吸収 | S. L. Jacques の式（OMLC "Skin Optics"） | 式から計算 |
| 散乱 μs′(λ) | S. L. Jacques, Phys. Med. Biol. 58 (2013) R37 | 式と代表値 |
| 水の吸収 | Hale & Querry 1973（skinoptics 同梱） | 数値を使う |
| POS（rPPG の脈の取り出し） | W. Wang ら, IEEE TBME 64 (2017) | 手法を実装 |
| 組織の形・光源とセンサーの形 | 自作（模式） | — |

`assets/data.json` は `scripts/mc.py`（光子のモンテカルロ）と `prep_data.py` の結果。作り直すときは `pip install skinoptics` を入れ、`mc.py face`・`mc.py finger` → `viz_traces.py`・`viz_wrist.py` → `prep_data.py` の順に走らせる。
