<!-- 元：/mnt/project-files/famous-papers/slides-v4.md（2026-12-03 に写した切り出し） -->
## N = 8,192 で、自作の FFT（高速フーリエ変換）は DFT より約 3,800 倍速い
<!-- pattern: evidence -->
<!-- key -->
<!-- image: /mnt/attach/project-files/famous-papers/slides-img-small/signal/k11_fc.png | A は計算時間（両対数）と N²・N log₂N の傾き、B は numpy.fft との相対誤差 | kind=plot -->
<!-- source: 自作の計測（numpy 2.5.3、1 スレッド、Xeon 2.1 GHz） ／ N = 2⁴〜2²⁰ の 17 通り、各 5 回の最小 ／ 複素の正規乱数、種 1965 -->
- DFT の時間の傾きは 2.0 で、N² どおり | @0.36,0.3
- 自作 FFT の傾きは 1.15、numpy.fft は 1.25 | @0.42,0.62
- 自作 FFT の numpy.fft との相対誤差は 1.1×10⁻¹⁵ 以下 | @0.86,0.4
Note: 3 つを同じ機械で測った。定義どおりの DFT は numpy で行列を作って掛ける（N = 8,192 まで）。自作の FFT は図 32 の手順を numpy で 1 段ずつ回す。両対数の傾きは N² なら 2、N log₂N なら 1.1 前後になる。N = 8,192 で DFT は 2.6 秒、自作 FFT は 0.68 ミリ秒、numpy.fft は 0.068 ミリ秒（DFT の約 38,000 分の 1）。結果は numpy.fft と浮動小数の丸めの程度で一致し、DFT の誤差（最大 1.5×10⁻¹²）は大きな位相の計算の丸めによる。論文は IBM 7094 で 2,048 点の複素 DFT が約 0.02 分と報告した。
