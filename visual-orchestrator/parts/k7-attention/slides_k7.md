<!-- 元：/mnt/project-files/famous-papers/slides-v4.md（2026-12-03 に写した切り出し） -->
## 注意は、問い Q と鍵 K の内積を √d_k で割り、softmax で重みにする
<!-- pattern: evidence -->
<!-- image: /mnt/attach/project-files/famous-papers/slides-img-small/ai/k7_fb.png | Q と K の転置の積を √d_k で割り、行ごとに softmax をとった重みで V を足し合わせる流れ。学習後の実際の値 | kind=illust -->
<!-- source: 自作の再現（jax 0.12.1、種 10）／ 数字列の反転で 1,500 歩学習した自己注意 ／ n = 1 列（3 1 4 1 5 9 2 6） -->
- 図 20：softmax(QKᵀ/√d_k) で重みを作り V を混ぜる
Note: Q（クエリ、問い）・K（キー、鍵）・V（バリュー、中身）は、各語のベクトルにそれぞれ別の重み行列を掛けて作る。Q と K の内積は「この語がその語をどれだけ見たいか」を表す点数で、次元 d_k が大きいと値が大きくなって softmax の勾配が小さくなるため、√d_k で割る。softmax で行ごとに足して 1 の重みにし、その重みで V を足し合わせたものが出力になる。論文の基本の構成は、この注意を 8 つ並べ（マルチヘッド、d_k = 64）、全体の幅 d_model = 512 の層を 6 段重ねたもの。図 20 は小さな再現の学習後の値で、softmax の重みが右上から左下への斜めに集まっている。
