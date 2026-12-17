---
title: 1 枚絵の検査の試し
style: 常体
footer: layoutcheck と explode の試し
file: onepic
---
# 1 枚絵の検査の試し
kicker: 止まるはずの原稿

---
## 核の図を 1 枚の画像で置いた（止まる：種類が無い）
<!-- core -->
<!-- image#all: illust/body.png | 全体の図 | 64,164,1152,484 -->

---
## 構造の枚に挿絵を大きく置いた（止まる：核の図の枚の挿絵）
<!-- core -->
<!-- image#body: illust/body.png | 胸の電極と指先のセンサー | 64,164,700,484 | kind=illust -->

---
## 真ん中に図だけ（通る：組み立てで箱・線・文字の部品に分かれる）
<!-- fig: ppg_parts -->

---
## 波形の図だけ（止まる：分けても大きな線画が残る。軸のあるグラフなら kind=plot）
<!-- fig: ecg -->

---
## 写真は大きく置いてよい（通る）
<!-- image#face: illust/face.jpg | 顔の写真 | 64,164,1152,484 | kind=photo -->

---
## 小さな挿絵は種類が無くてよい（通る）
<!-- image#hand: illust/hand.png | 指先 | 64,164,360,300 -->
- 指先のセンサーで脈をとる
