#!/usr/bin/env python3
"""グラフの定義（chart.js が描く形）を作る・直す。
- from_dataplots(spec, part=0)：kit/dataplots の操作版の JSON（kind が line・barh・hist・ba・multi）を、スライドの編集できるグラフの定義にする。
  multi（2 枠以上の図）は part 番目（0 から）の枠だけを取る。md2deck では `<!-- chart: 名前.json#1 -->` と書く。
- python3 chart_spec.py 名前.json [--part 1] [--out 名前.chart.json]：手で直す前の定義を書き出す。
定義の書き方は README.md「編集できるグラフ」。
"""
import argparse, json, math, pathlib, sys

ROLE = {'true': 'main', 'main': 'main', 'main2': 'aux', 'est': 'est', 'base': 'ref', 'ref': 'ref', 'aux': 'aux', 'fit': 'fit'}


def _ax(a):
    a = dict(a or {}); out = {k: a[k] for k in ('label', 'unit', 'min', 'max', 'dec', 'log', 'ticks') if a.get(k) not in (None, '')}
    return out


def _hist(values, width=None, bins=None):
    v = sorted(float(x) for x in values if x is not None and math.isfinite(float(x)))
    if not v: return []
    lo, hi = v[0], v[-1]
    if width:
        lo = math.floor(lo / width) * width; n = max(1, int(math.ceil((hi - lo) / width + 1e-9)))
    else:
        n = int(bins or 30); width = (hi - lo) / n or 1
    out = [[round(lo + i * width, 6), round(lo + (i + 1) * width, 6), 0] for i in range(n)]
    for x in v:
        k = min(n - 1, int((x - lo) / width)); out[k][2] += 1
    return out


def from_dataplots(sp, part=0):
    k = sp.get('kind')
    if k == 'multi':
        ch = sp.get('charts') or []
        if not ch: raise ValueError('multi に枠がありません')
        if part >= len(ch): raise ValueError(f'枠は {len(ch)} 個です（#0〜#{len(ch) - 1}）')
        c = dict(ch[part]); c.setdefault('title', sp.get('title', '')); return from_dataplots(c)
    out = {'title': sp.get('title', ''), 'x': _ax(sp.get('x')), 'y': _ax(sp.get('y'))}
    if sp.get('note'): out['note'] = sp['note']
    if k == 'line':
        out['type'] = 'line'
        out['series'] = [dict(name=s.get('name', ''), role=ROLE.get(s.get('role'), 'main'), data=s.get('data', [])) for s in sp.get('series', [])]
        if sp.get('band'): out['bands'] = [dict(axis='x', **{'from': b[0]}, to=b[1], label=b[2] if len(b) > 2 else '', tone='mute', op=.12) for b in sp['band']]
    elif k == 'barh':
        it = sp.get('items', [])
        out.update(type='barh', y={'cats': [i['name'] for i in it]}, x={**_ax(sp.get('x')), 'min': 0},
                   series=[dict(name=out['title'] or '値', role='aux', data=[i['value'] for i in it], colors=[ROLE.get(i.get('role'), 'aux') for i in it],
                                dec=(sp.get('x') or {}).get('dec', 1))])
    elif k == 'hist':
        s = (sp.get('series') or [{}])[0]
        out.update(type='hist', series=[dict(name=s.get('name', ''), role=ROLE.get(s.get('role'), 'aux'), data=_hist(s.get('values', []), sp.get('binWidth'), sp.get('bins')))])
        out['rules'] = [dict(axis='x', at=r['x'], label=r.get('label', ''), tone='ref') for r in sp.get('ref', [])]
        out['legend'] = 'none'
    elif k == 'ba':
        s = (sp.get('series') or [{}])[0]; pts = s.get('data', [])
        d = [p[1] for p in pts]; n = len(d)
        out.update(type='scatter', legend='none', series=[dict(name=s.get('name', ''), role=ROLE.get(s.get('role'), 'aux'), data=pts, op=.45)])
        if n > 1:
            m = sum(d) / n; sd = math.sqrt(sum((x - m) ** 2 for x in d) / (n - 1)); nd = (sp.get('y') or {}).get('dec', 2)
            out['rules'] = [dict(axis='y', at=round(m, 6), label=f'平均 {m:.{nd}f}', tone='main'), dict(axis='y', at=round(m + 1.96 * sd, 6), label='+1.96 SD', tone='ref'),
                            dict(axis='y', at=round(m - 1.96 * sd, 6), label='−1.96 SD', tone='ref')]
    elif k == 'scatter':
        out.update(type='scatter', series=[dict(name=s.get('name', ''), role=ROLE.get(s.get('role'), 'aux'), data=[p[:2] for p in s.get('data', [])]) for s in sp.get('series', [])])
        if len(out['series']) < 2: out['legend'] = 'none'
    elif k == 'heat':
        raise ValueError('色の面（heat）は編集できるグラフにできません。操作版の HTML を embed で置くか、静止画を keep つきで置きます')
    else:
        raise ValueError(f'この形はグラフの定義にできません: kind={k}')
    return out


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('json'); ap.add_argument('--part', type=int, default=0); ap.add_argument('--out')
    a = ap.parse_args(); sp = json.loads(pathlib.Path(a.json).read_text(encoding='utf-8'))
    out = from_dataplots(sp, a.part) if 'type' not in sp else sp
    t = json.dumps(out, ensure_ascii=False, indent=1)
    if a.out: pathlib.Path(a.out).write_text(t, encoding='utf-8'); print(a.out)
    else: print(t)


if __name__ == '__main__': main()
