"""室内の環境と空調の計算（標準ライブラリだけ）。図は indoor.py、確かめの値は tools/domain_check.py。

  import calc_indoor as ci
  ci.pmv_ppd(ta=23.5, tr=25.5, v_ar=.10, rh=60, met=1.2, clo=.5)     # → (-0.01, 5.0)
  ci.decay_ach(t_h, co2_ppm, co2_out=420)                            # → {"ach":…, "lo":…, "hi":…}（95 % 信頼区間）

単位：温度 °C、風速 m/s、相対湿度 %、CO2 ppm（体積分率 ×10^6）、時間 h、面積あたりの電力 W/m²。
式の出どころは関数の説明に書く。規格の本文は写していない（規格は有料。式と区分の値は公開の資料と実装で確かめた）。
"""
from __future__ import annotations

import math
from statistics import NormalDist

# 区分と基準（値, 出どころ）。図に線を引くときは、出どころを図の下の帯に書く
CATEGORY = {"A": dict(ppd=6, pmv=.2, dr=10, dt=2), "B": dict(ppd=10, pmv=.5, dr=20, dt=3), "C": dict(ppd=15, pmv=.7, dr=30, dt=4)}   # ISO 7730 の環境の区分（dt は頭と足首の気温差 K）
BUILDING_LAW_JP = dict(temp=(18, 28), rh=(40, 70), co2=1000, speed=.5, co=6, dust=.15)   # 建築物環境衛生管理基準（厚生労働省。CO2 は 1 日の平均で 1000 ppm 以下）
LUX_JP = {"事務所": 750, "会議室": 500, "応接室": 500, "廊下": 100}   # JIS Z 9110:2010 の推奨照度 [lx]（二次資料で確認。使う前に最新版で確かめる）


def ppd_of(pmv: float) -> float:
    """予測不満足者率 PPD [%]：PPD = 100 − 95·exp(−0.03353·PMV⁴ − 0.2179·PMV²)（ISO 7730）。PMV = 0 でも 5 %。"""
    return 100 - 95 * math.exp(-.03353 * pmv ** 4 - .2179 * pmv ** 2)


def pmv_ppd(ta, tr, v_ar, rh, met, clo, wme=0.0):
    """予測平均温冷感申告 PMV [−]（−3 寒い 〜 +3 暑い）と PPD [%]。Fanger の熱平衡式（ISO 7730 の式）を反復で解く。
    ta 気温・tr 平均放射温度 [°C]、v_ar 体に対する相対風速 [m/s]、rh [%]、met 代謝量（1 met = 58.15 W/m²）、clo 着衣量（1 clo = 0.155 m²K/W）。
    当てはまる範囲の目安：ta 10〜30 °C、tr 10〜40 °C、v_ar 0〜1 m/s、met 0.8〜4、clo 0〜2、PMV −2〜+2。"""
    pa = rh * 10 * math.exp(16.6536 - 4030.183 / (ta + 235))                     # 水蒸気の分圧 [Pa]
    icl = .155 * clo; m = met * 58.15; w = wme * 58.15; mw = m - w
    fcl = 1 + 1.29 * icl if icl <= .078 else 1.05 + .645 * icl                     # 着衣の面積の比
    f = lambda tc: 35.7 - .028 * mw - icl * (3.96e-8 * fcl * ((tc + 273) ** 4 - (tr + 273) ** 4) + fcl * hc(tc) * (tc - ta))
    hc = lambda tc: max(2.38 * abs(tc - ta) ** .25, 12.1 * math.sqrt(max(v_ar, 0)))   # 対流熱伝達率 [W/(m²K)]
    lo, hi = -60.0, 120.0                                                         # 着衣の表面温度 tcl。f(tc) − tc は単調に減るので二分法で解ける
    for _ in range(80):
        mid = (lo + hi) / 2
        if f(mid) > mid: lo = mid
        else: hi = mid
    tcl = (lo + hi) / 2
    load = (mw - 3.05e-3 * (5733 - 6.99 * mw - pa) - (.42 * (mw - 58.15) if mw > 58.15 else 0) - 1.7e-5 * m * (5867 - pa) - .0014 * m * (34 - ta)
            - 3.96e-8 * fcl * ((tcl + 273) ** 4 - (tr + 273) ** 4) - fcl * hc(tcl) * (tcl - ta))
    pmv = (.303 * math.exp(-.036 * m) + .028) * load
    return pmv, ppd_of(pmv)


def draught_rate(ta, v, tu=40.0) -> float:
    """ドラフトによる不満足者率 DR [%] = (34 − ta)(v − 0.05)^0.62·(0.37·v·Tu + 3.14)（ISO 7730）。v は局所の平均風速 [m/s]、tu は乱れの強さ [%]。"""
    v = max(v, .05)
    return min(100.0, max(0.0, (34 - ta) * (v - .05) ** .62 * (.37 * v * tu + 3.14)))


def operative_temperature(ta, tr, v=.1) -> float:
    """作用温度 t_o [°C] = A·ta + (1 − A)·tr。A は風速 v <0.2 で 0.5、<0.6 で 0.6、それ以上（1.0 m/s まで）で 0.7。"""
    a = .5 if v < .2 else .6 if v < .6 else .7
    return a * ta + (1 - a) * tr


def adaptive_range(t_rm, accept=80):
    """適応的快適性（ASHRAE 55、自然換気で窓を開けられる部屋）：中央 0.31·t_rm + 17.8 [°C]、80 % 受容で ±3.5 K、90 % で ±2.5 K。t_rm は 10〜33.5 °C の外気の移動平均。"""
    c = .31 * t_rm + 17.8; h = 3.5 if accept == 80 else 2.5
    return c - h, c, c + h


# ── 湿り空気 ───────────────────────────────────────────

def p_sat(t) -> float:
    """飽和水蒸気圧 [kPa]（Tetens 形の近似。0〜50 °C で約 ±0.5 %）。"""
    return .61094 * math.exp(17.625 * t / (t + 243.04))


def humidity_ratio(t, rh, p=101.325) -> float:
    """絶対湿度（重量）x [g/kg(DA)] = 622·p_v/(p − p_v)。"""
    pv = rh / 100 * p_sat(t)
    return 621.945 * pv / (p - pv)


def rel_humidity(t, x, p=101.325) -> float:
    """絶対湿度 x [g/kg(DA)] から相対湿度 [%]。"""
    pv = p * x / (621.945 + x)
    return 100 * pv / p_sat(t)


def enthalpy(t, x) -> float:
    """比エンタルピー h [kJ/kg(DA)] = 1.006·t + x/1000·(2501 + 1.86·t)。"""
    return 1.006 * t + x / 1000 * (2501 + 1.86 * t)


def dew_point(t, rh) -> float:
    """露点温度 [°C]。"""
    g = math.log(rh / 100) + 17.625 * t / (t + 243.04)
    return 243.04 * g / (17.625 - g)


# ── 換気 ─────────────────────────────────────────────

def co2_course(t_h, people, flow_m3h, volume_m3, co2_out=420.0, c0=None, gen_lph=18.0):
    """CO2 の収支 V·dC/dt = G + Q·(C_out − C) を、区間ごとに一定の人数・換気量で解いた C [ppm] の列。
    people・flow_m3h は数か t_h と同じ長さの列。gen_lph は 1 人の発生量 [L/h]（座った事務の作業で 15〜20 が目安）。"""
    n = len(t_h); P = people if hasattr(people, "__len__") else [people] * n; Q = flow_m3h if hasattr(flow_m3h, "__len__") else [flow_m3h] * n
    c = [co2_out if c0 is None else c0]
    for i in range(1, n):
        dt = t_h[i] - t_h[i - 1]; q = Q[i - 1]; g = P[i - 1] * gen_lph / 1000        # m³/h
        if q <= 0: c.append(c[-1] + g / volume_m3 * dt * 1e6); continue
        css = co2_out + g / q * 1e6
        c.append(css + (c[-1] - css) * math.exp(-q / volume_m3 * dt))
    return c


def t_quantile(p, df) -> float:
    """スチューデントの t 分布の分位点（Cornish–Fisher 展開。df ≥ 5 で相対誤差 0.5 % 未満）。"""
    z = NormalDist().inv_cdf(p)
    return z + (z ** 3 + z) / (4 * df) + (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * df ** 2) + (3 * z ** 7 + 19 * z ** 5 + 17 * z ** 3 - 15 * z) / (384 * df ** 3)


def decay_ach(t_h, co2, co2_out, level=.95):
    """トレーサガス減衰法：ln(C − C_out) を時間で直線に当てはめ、傾きの符号を変えた値を換気回数 ACH [1/h] とする（ASTM E741 の回帰の方法）。
    戻り値 {"ach", "lo", "hi", "n", "r2", "c0"}。lo・hi は傾きの信頼区間。残差に自己相関があると実際の不確かさはこれより大きい。"""
    q = [(t, math.log(c - co2_out)) for t, c in zip(t_h, co2) if c - co2_out > 0]; n = len(q)
    if n < 4: raise ValueError("点が 4 個以上要る（外気より高い CO2 の点だけを数える）")
    mt = sum(a for a, _ in q) / n; my = sum(b for _, b in q) / n
    sxx = sum((a - mt) ** 2 for a, _ in q); b = sum((a - mt) * (y - my) for a, y in q) / sxx; a0 = my - b * mt
    rss = sum((y - a0 - b * a) ** 2 for a, y in q); tss = sum((y - my) ** 2 for _, y in q)
    se = math.sqrt(rss / (n - 2) / sxx); k = t_quantile(.5 + level / 2, n - 2) * se
    return {"ach": -b, "lo": -b - k, "hi": -b + k, "n": n, "r2": 1 - rss / tss if tss else 1.0, "c0": math.exp(a0) + co2_out}


# ── 校正の指標 ──────────────────────────────────────────

def calibration(measured, simulated, p=1):
    """建物の計算モデルの校正の指標 [%]（ASHRAE Guideline 14 の形）。
    NMBE = 100·Σ(m − s)/((n − p')·m̄)（ここでは p' = 0）、CV(RMSE) = 100·√(Σ(m − s)²/(n − p))/m̄。
    目安：1 時間ごとの値で NMBE ±10 %・CV(RMSE) 30 %、月ごとの値で ±5 %・15 %。"""
    n = len(measured); mb = sum(measured) / n; d = [m - s for m, s in zip(measured, simulated)]
    return {"nmbe": 100 * sum(d) / (n * mb), "cvrmse": 100 * math.sqrt(sum(x * x for x in d) / (n - p)) / mb, "n": n}


def category_of(pmv) -> str:
    """PMV の区分（ISO 7730 の A・B・C。外れたら「外」）。"""
    return next((k for k, v in CATEGORY.items() if abs(pmv) < v["pmv"]), "外")
