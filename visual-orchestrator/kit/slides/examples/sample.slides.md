---
title: 脈波の到着時間で血圧の変化を追う
style: 常体
footer: 生体センシング勉強会
file: pat-slides
library: 運転席の乗員とカメラ | figs/cabin/index.html
---
# 脈波の到着時間で、\n血圧の変化を追う
kicker: 生体センシング勉強会
Note: 今日の話の目的：PAT の考え方と、車内で測るときの流れを共有する。

---
## 運転席のカメラは、ハンドルの奥から顔を見上げる
<!-- pattern: scene -->
<!-- embed: figs/cabin/index.html#stage | 運転席の乗員とカメラの 3D 図 | kind=3d -->
<!-- source: scene3d の cabin_dms（座席とハンドルは模式、寸法は見本）／ 人体は BodyParts3D（CC BY 4.0） -->
- 顔が画角の中央に入る | @0.575,0.29
- ハンドルの陰にならない | @0.40,0.50
Note: 3D はドラッグで回せる。編集中は「3D を操作する」で回す。DMS（Driver Monitoring System：運転者を見守るカメラ）は、目まで約 63 cm、35.9° 見上げる位置。

---
## 脈が心臓から指先に届く時間 PAT（Pulse Arrival Time）は、血圧が高いほど短くなる
<!-- core -->
<!-- image#body: illust/body.png | 胸の電極と指先のセンサー | 64,160,380,500 -->
<!-- fig#pat: pat {"pat":220} | 500,180,716,440 | kind=plot -->
<!-- link: body.e2 -> pat.ecg -->
<!-- link: body.clip -> pat.ppg | color=ok -->
Note: 胸の電極が心電図、指先のセンサーが脈波。→ で R 波、脈波の立ち上がり、時間差の順に出る。血管が硬く血圧が高いと、脈は速く伝わる。

---
## 車内のカメラ映像から、4 段で血圧を推定する
<!-- flow: step -->
- カメラで顔を撮る | illust/cabin.png
- 肌の色の変化から脈をとる | illust/face.jpg
- 脈の波形から時間差と形を読む | fig:ppg_parts {"labels":"none"}
- 学習したモデルが血圧を出す | fig:cnn {"labels":"none"}
Note: → で 1 段ずつ出る。各段の中身は、次のスライドから順に説明する。

---
## 脈波の形から、立ち上がりの時間や切痕の位置を特徴として取り出す
<!-- fig: ppg_parts | 160,164,960,510 | kind=plot -->
Note: 立ち上がりの時間、山と山の間隔、振幅などが、血圧の推定に使う特徴になる。波形は模式。


---
## 車内では、触れずに測れる rPPG（remote Photoplethysmography）を主に使う
<!-- cards -->
- 指先の PPG（Photoplethysmography：光電脈波） | illust/hand.png | 波形はきれい。運転中は着けにくい
- 顔の rPPG | illust/cabin.png | 乗るだけで測れる。光と動きに弱い
- 心電図と PPG の組み合わせ | illust/body.png | 時間差が正確。人ごとの校正が要る

---
## 次は、照明が変わる車内での精度を確かめる
- 照明の条件を 3 つに分けて測る {step}
- 校正の回数を減らす方法を試す {step}
- 実車で 1 週間の記録をとる {step}
