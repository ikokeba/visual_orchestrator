// こめかみ PPG 血圧推定モデル 設計概要 の phase-1#2（figs.js から取り出した登録）
{ t: "課題で 3 か所とも動き、上腕と指先は大動脈根より高い", cap: (() => { const o = D.one, k = o.session.tasks || []; return `テストの 1 人（${r1(o.age)} 歳・座位）の、3 秒ごとの拍の SBP（太線）と DBP（細線）です。指先は破線で描いています。課題 1 は${k[0] ? ({ handgrip: "手を握る運動", legIso: "膝を伸ばす運動" })[k[0].kind] || k[0].kind : ""}です。上腕と指先は、増幅と座位の静水圧の分だけ、大動脈根より SBP が高く出ます。この人では上腕と指先の差は小さく、線がほぼ重なります。`; })(),
  svg: (() => { const o = D.one, t = o.t; const all = ["ao", "bra", "fin"].flatMap(k => o[k].flat()); const lo = Math.floor(Math.min(...all) / 10) * 10 - 5, hi = Math.ceil(Math.max(...all) / 10) * 10 + 5;
    const yt = []; for (let v = Math.ceil(lo / 20) * 20; v <= hi; v += 20) yt.push(v);
    const series = []; ["ao", "bra", "fin"].forEach(k => { series.push({ pts: t.map((x, i) => [x, o[k][i][0]]), cls: SC[k] + (k === "fin" ? " dash" : " draw"), w: 2.4, label: k === "fin" ? "" : k === "bra" ? "上腕・指先" : SITE[k], at: t.length - 1, dx: 6, dy: k === "bra" ? -4 : 8 }); series.push({ pts: t.map((x, i) => [x, o[k][i][1]]), cls: SC[k] + (k === "fin" ? " dash" : ""), w: 1.2 }); });
    const sMin = Math.min(...["ao", "bra", "fin"].flatMap(k => o[k].map(v => v[0]))), dMax = Math.max(...["ao", "bra", "fin"].flatMap(k => o[k].map(v => v[1]))), ly = (sMin + dMax) / 2;
    return lineChart({ label: "3 か所の血圧の推移", W: 780, H: 320, xr: [0, 140], yr: [lo, hi], xt: [0, 20, 40, 60, 80, 100, 120], yt, xlab: "記録の時刻 [秒]", ylab: "mmHg", series,
      add: (X, Y) => [[25, 65, "課題 1"], [70, 110, "課題 2"]].map(([a, b, l]) => `<rect x="${X(a)}" y="${Y(hi)}" width="${X(b) - X(a)}" height="${Y(lo) - Y(hi)}" style="fill:var(--muted);opacity:.07"/>` + T((X(a) + X(b)) / 2, Y(hi) + 14, l, "vs vb")).join("")
        /* 凡例：SBP の帯と DBP の帯のあいだの空き */
        + legendRow(X(4), Y(ly) + 4, [["大動脈根", "navy"], ["上腕", "wine"], ["指先（破線）", "ok", true]], 120) + T(X(4) + 372, Y(ly) + 8, "太線：SBP ／ 細線：DBP", "vs", "start") }); })() }
