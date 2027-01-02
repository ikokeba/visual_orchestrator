# kit/bob：器具と小物を bob で作って描く

器具や小物（CGM のセンサー・血糖の測定器・採血管・光のプローブ・スマートフォンなど）を、[bob](https://github.com/bndrwe/bob)（MIT、作者 Andrew）で形から作り、光の通り道を計算して写真のように描きます。人体と臓器は今の 3D（anatomy-bio・bio-micro・臓器の部品）のまま使い、bob は使いません。bob は出来上がった形（GLB・OBJ）を読み込めないためです。

## 使い方

```sh
sh kit/bob/get_bob.sh                      # 版 v0.1.9 を指紋つきで入れる（64 ビットの Linux。Mac は Docker、Windows は WSL）
sh kit/bob/render.sh kit/bob/devices/cgm.pipe out/cgm --preview   # 下見（400 px、1 秒ほど）
sh kit/bob/render.sh kit/bob/devices/cgm.pipe out/cgm             # 本番（透明の背景の PNG と GLB）
```

- zip 版で `devices/` に `_bundle.tar.gz` だけがあるときは、先に `cd kit/bob/devices && tar xzf _bundle.tar.gz` で開く。
- 出る物：`out/cgm.png`（透明の背景。3D の静止画やスライドの図に重ねる）、`out/cgm.glb`（three.js の場面に置ける）、`out/cgm.json`（形の検査の結果）。
- 1 枚 900×900・128 回の試行で、4 コアの作業場所で数十秒。
- 書き方は `bob spec`（1 画面）。単位は m、Z が上。`render(transparent=true, ground=false)` で背景を抜く。

## 見た目の決まり

- 暗い場面に重ねる前提で、光は 3 つ（左上の白・右後ろの青い縁取り・下からの暖色）。`bloom=0.05` と弱く（ブルーム（光のにじみ）は弱め：強さ 0.25 前後、上限 0.3。利用者の直し）。
- 商品の形をまねない。汎用の形にし、社名・商標の文字を入れない。
- 「almost touch」の注意は、液体と容器・画面と数字のように、わざと近づけた所なら残してよい。

## 置いてある器具（devices/）

| ファイル | 中身 |
|---|---|
| tube.pipe | 採血管（血液入り、赤い栓） |
| meter.pipe | 血糖の測定器と試験紙・血の 1 滴（画面に 126） |
| cgm.pipe | CGM のセンサー（径 35 mm、裏に皮膚に入る細い線） |
| probe.pipe | 光のプローブ（先から光が出る） |
| phone.pipe | スマートフォン（裏のカメラ） |

## 形の手がかり（写真）

形を知らない器具を推測で作らない（[../../references/figure-craft.md](../../references/figure-craft.md) §5）。作る前に利用者に実物の写真を頼み、器具の隣に `<名前>.ref.json` を書く。

```json
{"photo": "写真のパス（利用者がくれた物）", "from": "利用者の写真", "note": "正面と横。画面の位置を見る"}
```

- `render.sh` は `.ref.json` が無いと止まる。写真のパスが手元に無いときは注意を出す。
- 前から置いてある 5 つ（tube・meter・cgm・probe・phone）は [devices/PENDING.txt](devices/PENDING.txt) にあり、写真待ちの注意だけ出して描く。資料に使う前に写真を頼んで形を直し、行を消す。新しい器具をここに足さない。
