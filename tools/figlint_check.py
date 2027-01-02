#!/usr/bin/env python3
"""色と文字の検査（visual-orchestrator/kit/slides/figlint.py）が、文字の下地の色を正しく選ぶかを小さな deck で確かめる。

使い方：python3 tools/figlint_check.py
図を部品に分けると、塗った箱と文字は別の要素になる。下の箱を見ないと、読める白い文字を比 1.0 と誤り、読めない文字を見落とす。
終了コード：食い違いがあれば 1、無ければ 0。
"""
import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'visual-orchestrator/kit/slides'))
import figlint


def box(x=100, y=200, w=200, h=80, **k): return dict(type='box', x=x, y=y, w=w, h=h, **{'shape': 'none', 'fill': 'none', 'text': '', 'size': 'small', **k})


def text(color, **k): return box(110, 210, 180, 60, text='見本の文字', color=color, **k)


CASES = [   # 名前, 要素（後ろほど手前）, コントラストで止まるか
    ('濃い箱に重ねた白い文字', [box(shape='round', fill='acc'), text('bg')], False),
    ('濃い箱に重ねた濃い文字', [box(shape='round', fill='acc'), text('fg')], True),
    ('背景に置いた白い文字', [text('bg')], True),
    ('背景に置いた濃い文字', [text('fg')], False),
    ('自分で塗った箱の白い文字', [text('bg', shape='round', fill='acc')], False),
    ('濃い箱の上に淡い箱、その上の白い文字（手前の箱を見る）', [box(shape='round', fill='acc'), box(shape='round', fill='surface'), text('bg')], True),
    ('枠だけの箱に重ねた白い文字', [box(shape='round', stroke='line'), text('bg')], True),
    ('離れた濃い箱と白い文字', [box(x=700, shape='round', fill='acc'), text('bg')], True),
    ('文字の枠の 3 割だけ覆う濃い箱', [box(x=100, w=64, shape='round', fill='acc'), text('bg')], True),
    ('文字より手前の濃い箱は下地にしない', [text('bg'), box(shape='round', fill='acc')], True),
]

bad = 0
for dark in (False, True):
    for name, els, want in CASES:
        hard, _ = figlint.lint({'slides': [{'layout': 'free', 'els': els}]}, dark)
        got = any('明るさの比' in m for m in hard)
        if got != want: bad += 1; print(f'食い違い：{name}（{"暗い" if dark else "明るい"}配色）　期待 {"止まる" if want else "通る"}・結果 {"止まる" if got else "通る"}')
print(f'文字の下地：{len(CASES) * 2} 通り ・ 食い違い {bad} 件')
sys.exit(1 if bad else 0)
