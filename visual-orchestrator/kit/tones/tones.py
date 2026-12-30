#!/usr/bin/env python3
"""kit/tones/tones.py — 見た目（トーン）の台帳 systems.json から、選ぶ・作る・確かめるを 1 本で行う。標準ライブラリだけで動く。

  python3 tones.py list                        台帳を表で出す
  python3 tones.py pick --content 医療・健康 --reader 一般 --place 社外 [--name 名前] [--not 社外]   推奨と、見せる 3 案
  python3 tones.py build                       systems.json から <id>.css（配色ちがいは <id>-<配色>.css）を作り直す
  python3 tones.py check                       コントラスト比・色の見分けやすさ・CSS が最新かを調べる（1 件でもあれば終了コード 1）
  python3 tones.py pull <id> [--dir 展開先]    配布元（npm）の変数から色の値を取り直す。色の名前だけ書いた新しい台帳にも使う

色は 1 つの役目につき ["#値", "配布元の変数名"]。変数名が無いもの（こちらで決めた色）は "#値" だけ。
変数名の頭の ! は、文字に使うと目安（4.5:1）に届かないため、配布元の意味づけより濃い段を選んだ印。
"""
import argparse, json, pathlib, re, subprocess, sys, tempfile
HERE = pathlib.Path(__file__).resolve().parent
ROLES = ['bg', 'surface', 'sunk', 'ink', 'muted', 'rule', 'primary', 'weak', 'accent', 'ok', 'gold']
HAND = {'standard', 'editorial', 'blueprint', 'sketch'}   # CSS を手で書いたトーン（standard は CSS なし）

def systems(): return json.loads((HERE / 'systems.json').read_text(encoding='utf-8'))   # {名前: 1 つのデザインシステム}
def save(S):   # 短い並びは 1 行に
    t = json.dumps(dict(sorted(S.items())), ensure_ascii=False, indent=1)
    (HERE / 'systems.json').write_text(re.sub(r'\[\s*("[^"\n]*"(?:,\s*"[^"\n]*")*)\s*\]', lambda m: '[' + re.sub(r',\s*', ', ', m[1]) + ']', t) + '\n', encoding='utf-8')
def hexof(c): return c if isinstance(c, str) else c[0]
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def rgba(h, a): return 'rgba(%d,%d,%d,%s)' % (*rgb(h), a)
def blend(t, b, a): return '#%02x%02x%02x' % tuple(round(a * x + (1 - a) * y) for x, y in zip(rgb(t), rgb(b)))
def lin(v): v /= 255; return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
def lum(h): r, g, b = map(lin, rgb(h)); return .2126 * r + .7152 * g + .0722 * b
def ratio(a, b): x, y = sorted((lum(a), lum(b)), reverse=True); return (x + .05) / (y + .05)   # WCAG 2 のコントラスト比（1〜21、単位なし）

def themes(s):
    """(接尾辞, 呼び名, 明るい画面の色, 暗い画面の色) を、もとの配色と配色ちがいの順に"""
    yield '', '', s['light'], s['dark']
    for k, v in s.get('variants', {}).items(): yield '-' + k, v['look'], {**s['light'], **v['light']}, {**s['dark'], **v['dark']}

# ── CSS を作る ─────────────────────────────────────────
def hero(c, form, dark):
    """表紙の面と字の色。ink・primary は暗い画面だと明るすぎるので、沈んだ面に替える"""
    if form == 'none': return {}
    bg, fg = {'weak': (c['weak'], c['ink']), 'sunk': (c['sunk'], c['ink']), 'glow': (c['weak'], c['ink']),
              'ink': (c['sunk'], c['ink']) if dark else (c['ink'], c['surface']), 'primary': (c['weak'], c['ink']) if dark else (c['primary'], c['surface']),
              'card': (c['weak'], c['ink']) if dark else (c['primary'], c['surface'])}[form]
    return {'t-bg': bg, 't-fg': fg, 't-mute': blend(fg, bg, .88)}

def tokens(c, dark, form):
    c = {r: hexof(c[r]) for r in ROLES}; a = .09 if dark else .07; l = .36 if dark else .32
    v = {'bg': c['bg'], 'surface': c['surface'], 'sunk': c['sunk'], 'ink': c['ink'], 'muted': c['muted'], 'rule': c['rule'],
         'navy': c['primary'], 'navy-soft': rgba(c['primary'], a), 'navy-line': rgba(c['primary'], l),
         'wine': c['accent'], 'wine-soft': rgba(c['accent'], a), 'wine-line': rgba(c['accent'], l),
         'ok': c['ok'], 'ok-soft': rgba(c['ok'], a), 'gold': c['gold'], 'gold-soft': rgba(c['gold'], a),
         'grid': rgba(c['primary'], .06), 'grid-major': rgba(c['primary'], .12),
         'tok-kw': c['primary'], 'tok-str': c['ok'], 'tok-num': c['gold'], 'tok-fn': c['accent'],
         'c-bg': c['surface'], 'c-fg': c['ink'], 'c-mute': c['muted'], 'c-line': c['rule'], 'c-surface': c['sunk'], 'c-acc': c['primary'],
         'c-acc-weak': c['weak'], 'c-acc2': c['ok'], 'c-warn': c['accent'], 'c-ok': c['ok'], **hero(c, form, dark)}
    return ';'.join(f'--{k}:{x}' for k, x in v.items()) + (';color-scheme:dark' if dark else '')

CARDS = '.box,.monitor,ul.fields,.table-wrap,.math,figure.code,.sig-board,.quiz,.roadmap'
HEAD = {   # 見出しの形（.sec-head＝章の見出し、.phase-no＝項目の番号）
 'line': '.sec-head .rule{height:2px;background:linear-gradient(90deg,var(--navy) 0 64px,var(--rule) 64px)!important}',
 'bar': '.sec h2{border-left:10px solid var(--navy);padding:.1em 0 .1em .6em}.sec-head .rule{display:none}.phase{border-top:0}.phase h3{border-bottom:2px solid var(--navy);padding-bottom:.25em}',
 'rule': '.sec-head{border-top:6px solid var(--ink);padding-top:16px}.sec+.sec{border-top:0}.sec-head .rule{display:none}.phase-no{border:0;background:var(--navy)}.phase-no b,.phase-no small{color:var(--surface)}',
 'under': '.sec h2{border-bottom:1px solid var(--rule);padding-bottom:.35em}.sec-head .rule{display:none}.sec+.sec{border-top:0}.sec-head .label,.viz-no{justify-self:start;border:1px solid var(--navy-line);background:var(--navy-soft);border-radius:99px;padding:.15em .8em;letter-spacing:.04em}',
 'pill': '.sec-head .label{justify-self:start;background:var(--navy);color:var(--surface)!important;border-radius:99px;padding:.3em 1.1em;letter-spacing:.06em}.sec-head .rule{display:none}.sec+.sec{border-top:0}',
 'double': '.sec-head{border-top:4px double var(--ink);border-bottom:1px solid var(--ink);padding-block:14px 12px;text-align:center}.sec-head .rule{display:none}.sec+.sec{border-top:0}.hero-title{border-block:6px double var(--ink);padding-block:18px;text-align:center}',
 'dot': '.sec h2::before{content:"";display:inline-block;width:.62em;height:.62em;margin-right:.45em;border-radius:50%;background:var(--navy);vertical-align:.02em}.sec-head .rule{height:1px;background:var(--rule)!important}',
 'chip': '.sec-head{justify-items:start}.sec h2{background:var(--ink);color:var(--bg);border-radius:14px;padding:.3em .8em}.sec h2 small{color:inherit;opacity:.8}.sec-head .rule{display:none}.sec+.sec{border-top:0}'}
BOX = {   # 囲みの形
 'outline': '.box{box-shadow:none}',
 'fill': '.box:not(.calc):not(.column){border-color:transparent}.box.steps{background:var(--navy-soft)}',
 'left': '.box:not(.column){border-width:0 0 0 4px;border-style:solid;border-radius:0!important;background:transparent}.box.steps{border-color:var(--navy)}.box.check{border-color:var(--ok)}.box.calc{border-color:var(--gold)}.box.warn,.box.ts{border-color:var(--wine)}.box.note{border-color:var(--navy)}',
 'rules': '.box:not(.column){border-width:1px 0;border-style:solid;border-color:var(--ink);background:transparent}'}
FIG = {   # 図の枠
 'card': '.viz:hover{box-shadow:none;transform:none}',
 'rule': '.viz{border:0;border-top:2px solid var(--ink);background:transparent}.viz:hover{box-shadow:none;transform:none}',
 'soft': '.viz{border-color:transparent;box-shadow:0 1px 3px rgba(0,0,0,.12)}.viz:hover{transform:none}'}
SLIDE = {   # スライドの端の飾り（文字の置き場所の外：左 48px・上 40px の内側に入らない）
 'none': '', 'left': '.vk-s::before{content:"";position:absolute;left:0;top:0;bottom:0;width:16px;background:var(--c-acc)}',
 'top': '.vk-s::before{content:"";position:absolute;left:0;right:0;top:0;height:10px;background:var(--c-fg)}',
 'bottom': '.vk-s::before{content:"";position:absolute;left:0;right:0;bottom:0;height:10px;background:var(--c-acc)}',
 'chip': '.vk-s::before{content:"";position:absolute;right:0;top:0;width:120px;height:16px;border-radius:0 0 0 16px;background:var(--c-acc)}'}

COVER = '.vk-s:has(.tx[style*="font-size: 56px"])'   # 表紙と章の扉（56px の表題がある枚）
def cover(form):
    if form == 'none': return ''
    bg = 'linear-gradient(120deg,var(--t-bg) 30%,var(--wine-soft) 100%),var(--surface)' if form == 'glow' else 'var(--t-bg)'
    full = 'margin-top:24px;padding-inline:40px;border-radius:24px' if form == 'card' else 'box-shadow:0 0 0 100vmax var(--t-bg);clip-path:inset(0 -100vmax)' if form != 'glow' else 'border-radius:0 0 32px 32px;padding-inline:40px'
    return (f'.hero{{--ink:var(--t-fg);--muted:var(--t-mute);color:var(--t-fg);background:{bg};{full}}}.shell{{padding-top:36px}}'
            f'{COVER}{{background:{bg}}}{COVER} .tx{{color:var(--t-fg)!important}}{COVER} .deco:empty{{background:var(--t-fg)!important}}')

def css(id, s, suffix, look, light, dark):
    f, m, src = s['font'], s['form'], s['source']
    fam = lambda n, kind='sans-serif': f'"{n}","Hiragino Mincho ProN","Yu Mincho",serif' if 'Mincho' in n else f'"{n}","Hiragino Sans","Yu Gothic UI","Meiryo",{kind}'
    r = m['radius']; url = '&'.join('family=' + g.replace(' ', '+') for g in f['google'])
    fonts = f'--f-sans:{fam(f["body"])};--f-head:{fam(f["head"])};--vk-font:{fam(f.get("slide", f["body"]))};--vk-head:{fam(f["head"])}'
    if f.get('mono'): fonts += f';--f-mono:"{f["mono"]}",ui-monospace,Consolas,monospace'
    out = [f'/* tone: {id}{suffix} — {s["look"]}{"（" + look + "）" if look else ""}',
           f' * tones.py build が systems.json の {id} から作る。手で直さない',
           f' * 色の値：{src["system"]}（{src["npm"]} {src["version"]}、{src["license"]}、{src["copyright"]}）から選び、役目を付け替えた。許可文は LICENSES.md',
           ' * 提供元の公式の資料ではない。ロゴ・商標・専用の書体は使っていない */',
           f'@import url("https://fonts.googleapis.com/css2?{url}&display=swap");',
           f':root{{{tokens(light, 0, m['hero'])};{fonts}}}',
           f'@media (prefers-color-scheme:dark){{:root:not([data-theme="light"]){{{tokens(dark, 1, m['hero'])}}}}}',
           f':root[data-theme="dark"]{{{tokens(dark, 1, m['hero'])}}}',
           f'body{{line-height:{m["leading"]}{";font-size:%dpx" % m["size"] if m.get("size") else ""}}}',
           f'.hero h1 .main,.sec h2,.sec h3,.phase h3,h2,h3{{font-family:var(--f-head);font-weight:{m["weight"]}}}',
           f'{CARDS}{{border-radius:{r}px;box-shadow:none}}.viz{{border-radius:{r}px}}.viz .bx{{rx:{min(r, 14)}}}.phase-no{{border-radius:{min(r, 14)}px}}',
           f'.tag,.sig,.sec .chip{{border-radius:{m["tag"]}px}}',
           cover(m['hero']), '.sec-head .label:empty{display:none}', HEAD[m['head']], BOX[m['box']], FIG[m['fig']], SLIDE[m['slide']],
           '.sec-head .label,.viz-no,.tag{font-family:var(--f-mono)}' if m.get('label') == 'mono' else '',
           '.vk-s .tx[style*="font-weight: 700"]{font-family:var(--vk-head)}']
    return '\n'.join(x for x in out if x) + '\n'

def outputs():
    for id, s in systems().items():
        if id in HAND: continue
        for suf, look, l, d in themes(s): yield id + suf, css(id, s, suf, look, l, d)

# ── 確かめる ─────────────────────────────────────────
def oklab(rgbl):
    r, g, b = rgbl
    l, m, s = (abs(x) ** (1 / 3) for x in (.4122214708 * r + .5363325363 * g + .0514459929 * b, .2119034982 * r + .6806995451 * g + .1073969566 * b, .0883024619 * r + .2817188376 * g + .6299787005 * b))
    return .2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s
CVD = {'一般色覚': None,   # Machado ほか 2009、重症度 1.0
 '1型': ((.152286, 1.052583, -.204868), (.114503, .786281, .099216), (-.003882, -.048116, 1.051998)),
 '2型': ((.367322, .860646, -.227968), (.280085, .672501, .047413), (-.01182, .04294, .968881))}
def dist(a, b, m):
    f = lambda h: (lambda c: oklab(c if m is None else [min(1, max(0, sum(x * y for x, y in zip(row, c)))) for row in m]))([lin(v) for v in rgb(h)])
    return sum((x - y) ** 2 for x, y in zip(f(a), f(b))) ** .5   # OKLab の色差（単位なし、0 が同じ色）

def measure(c, form='none', dark=False):
    c = {r: hexof(c[r]) for r in ROLES}
    text = {(t, b): ratio(c[t], c[b]) for t in ('ink', 'muted', 'primary', 'accent', 'ok', 'gold') for b in ('surface', 'bg', 'sunk')}
    text[('ink', 'weak')] = ratio(c['ink'], c['weak']); text[('primary', 'weak')] = ratio(c['primary'], c['weak'])
    for t in ('primary', 'accent', 'ok', 'gold'): text[(t, t + 'の薄い面')] = ratio(c[t], blend(c[t], c['surface'], .08))   # 囲みの薄い面（同じ色を 7〜9% 重ねた色）
    if h := hero(c, form, dark): text[('ink', '表紙')], text[('muted', '表紙')] = ratio(h['t-fg'], h['t-bg']), ratio(h['t-mute'], h['t-bg'])
    pair = {k: dist(c['primary'], c['accent'], m) for k, m in CVD.items()}
    return text, pair

def check():
    bad = 0
    for id, s in systems().items():
        if id in HAND: continue
        for suf, _, l, d in themes(s):
            for mode, c in (('明', l), ('暗', d)):
                text, pair = measure(c, s['form']['hero'], mode == '暗'); k = min(text, key=text.get); p = min(pair, key=pair.get)
                ng = [f'{a}/{b} {v:.2f}' for (a, b), v in text.items() if v < 4.5] + [f'主と強調の色差（{n}）{v:.3f}' for n, v in pair.items() if v < .1]
                bad += len(ng); print(f'{id + suf:20}{mode}  コントラスト比の最小 {text[k]:5.2f}（{k[0]}/{k[1]}、目安 4.5 以上）  主と強調の色差の最小 {pair[p]:.3f}（{p}、目安 0.10 以上）' + ('  ✗ ' + '、'.join(ng) if ng else ''))
    for name, text in outputs():
        p = HERE / f'{name}.css'
        if not p.exists() or p.read_text(encoding='utf-8') != text: bad += 1; print(f'✗ {name}.css が古い（tones.py build を回す）')
    print(f'指摘 {bad} 件'); return bad

# ── 選ぶ ─────────────────────────────────────────
def pick(a):
    S = systems(); ids = {**{k: k for k in S}, **{s['name']: k for k, s in S.items()}}
    if a.name:
        base = a.name if a.name in ids else a.name.split('-')[0]
        if base not in ids: sys.exit(f'「{a.name}」は台帳に無い。ある物：' + '、'.join(ids))
        print(f'名前の指定を優先：{ids[base]}（{S[ids[base]]["name"]}）。3 案は出さない。\n注意：{S[ids[base]]["pick"]["note"]}'); return
    ctx = set(a.content + a.reader + a.place)
    def score(s):
        p = s['pick']
        if set(p['avoid']) & (ctx | set(a.no)) or p.get('only') and not set(p['content']) & set(a.content): return -1   # only：中身が合うときだけ出す
        return 6 * len(set(p['content']) & set(a.content)) + 2 * len(set(p['reader']) & set(a.reader)) + len(set(p['place']) & set(a.place)) - next((.1 * i for i, c in enumerate(p['content']) if c in a.content), 0) + (.5 if '解説' in p['content'] else 0)   # 中身が合わない比べる案は、読み物に広く使える物を先に
    rank = sorted(S, key=lambda k: (-score(S[k]), k != 'standard', k))
    top = rank[0] if score(S[rank[0]]) >= 5 and '決裁・監査' not in a.content else 'standard'   # 中身が合う物が無いときと、決裁・監査は標準
    three = [top] + (['standard'] if top != 'standard' else [])
    for k in rank:
        if len(three) == 3: break
        if score(S[k]) >= 0 and S[k]['pick']['family'] not in {S[t]['pick']['family'] for t in three}: three.append(k)
    for n, k in zip(('推奨', '比べる案', '比べる案'), three):
        p = S[k]['pick']; why = '・'.join(sorted(set(p['content'] + p['reader'] + p['place']) & ctx)) or '迷ったときの既定'
        print(f'{n}: {k}（{S[k]["name"]}）｜{S[k]["look"]}｜合う点：{why}｜{p["note"]}' + ('｜配色ちがい：' + '・'.join(f'{v["look"]}={k}-{q}' for q, v in S[k]['variants'].items()) if S[k].get('variants') else ''))

def listing():
    print('| 名前（`tone:` に書く） | 見た目 | 合う内容 | 合う読み手 | 合う場 | 注意 |\n|---|---|---|---|---|---|')
    for k in sorted(systems(), key=lambda k: (k not in HAND, k != 'standard', k)):
        s = systems()[k]; p = s['pick']; v = s.get('variants')
        print(f'| `{k}`（{s["name"]}）' + (''.join(f'<br>`{k}-{q}`（{x["look"]}）' for q, x in v.items()) if v else '') + f' | {s["look"]} | {"、".join(p["content"])} | {"、".join(p["reader"])} | {"、".join(p["place"])} | {p["note"]} |')

# ── 配布元から色を取る ─────────────────────────────────────────
def tohex(v):
    v = {'white': '#ffffff', 'black': '#000000'}.get(v.strip().lower(), v.strip().lower())
    if m := re.fullmatch(r'#([0-9a-f]{3})', v): return '#' + ''.join(x * 2 for x in m[1])
    if re.fullmatch(r'#[0-9a-f]{6}', v): return v
    if (m := re.fullmatch(r'rgba?\(([^)]+)\)', v)) and (p := [float(x) for x in m[1].split(',')]) and (len(p) == 3 or p[3] == 1): return '#%02x%02x%02x' % tuple(map(int, p[:3]))

def upstream(s, root):
    """配布元の変数を {名前: '#値'} にする。暗い画面のファイル・区画は 'D|名前'"""
    src = s['source']; pre = src['prefix']; out = {}
    if src['file'] == 'carbon':   # DTCG 形式の JSON
        pal = json.loads((root.parent.parent / 'carbon__colors/package/tokens/colors.tokens.json').read_text())
        def res(v):   # {色.段} の参照をたどる。色の段でない参照は使わない
            if isinstance(v, str) and (m := re.fullmatch(r'\{(\w+)(?:\.(\w+))?\}', v)): v = (pal.get(m[1], {}).get(m[2], {}) if m[2] else pal.get(m[1], {})).get('$value')
            return v.get('hex') if isinstance(v, dict) else v
        out = {f'{h}-{n}': res(t['$value']) for h, g in pal.items() if isinstance(g, dict) and not h.startswith('$') for n, t in g.items() if isinstance(t, dict) and '$value' in t}
        for th in ('white', 'g100'):
            for k, t in json.loads((root / f'tokens/themes/{th}/theme.tokens.json').read_text()).items():
                if isinstance(t, dict) and '$value' in t: out[f'{th}|{k}'] = res(t['$value'])
        return {k: h for k, v in out.items() if isinstance(v, str) and (h := tohex(v))}
    raw = {}
    def scan(text, tag=''):
        for sel, body in re.findall(r'([^{}]*)\{([^{}]*)\}', re.sub(r'/\*.*?\*/', '', text, flags=re.S)):
            t = tag or ('D|' if 'wpds-dark' in sel and ':root' not in sel else '')
            for k, v in re.findall(r'--([\w-]+)\s*:\s*([^;]+)', body): raw.setdefault(t + '--' + k, ' '.join(v.split()))
    scan((root / src['file']).read_text(encoding='utf-8'))
    if src.get('darkfile'): scan((root / src['darkfile']).read_text(encoding='utf-8'), 'D|')
    def res(k, t, n=0):
        v = raw.get(t + k) or raw.get(k)
        return res('--' + m[1], t, n + 1) if v and n < 9 and (m := re.fullmatch(r'var\(\s*--([\w-]+)\s*\)', v)) else v and tohex(v)
    for full in raw:
        t, _, k = full.rpartition('|'); t = t + '|' if t else ''
        if k.startswith(pre) and (h := res(k, t)): out[t + k[len(pre):]] = h
    return out

def pull(id, d):
    S = systems(); s = S[id]; src = s['source']
    if d: root = pathlib.Path(d)
    else:
        tmp = pathlib.Path(tempfile.mkdtemp())
        for pk in [f'{src["npm"]}@{src["version"]}'] + (['@carbon/colors'] if src['file'] == 'carbon' else []):
            q = tmp / re.sub(r'^@', '', re.sub(r'(?<=.)@[\d.]+$', '', pk)).replace('/', '__'); q.mkdir()
            tgz = subprocess.run(['npm', 'pack', pk, '--silent'], cwd=q, capture_output=True, text=True, check=True).stdout.split()[-1]; subprocess.run(['tar', 'xzf', tgz], cwd=q, check=True)
        root = tmp / src['npm'][1:].replace('/', '__') / 'package'
    U = upstream(s, root); changed = 0
    for c in [s['light'], s['dark']] + [x for v in s.get('variants', {}).values() for x in (v['light'], v['dark'])]:
        for r, v in c.items():
            name = v[1] if isinstance(v, list) else v
            if name.startswith('#'): c[r] = name.lower(); continue
            h = U.get(name.lstrip('!'))
            if not h: sys.exit(f'{id}: 配布元に「{name}」が無い（または透ける色）')
            changed += c[r] != [h, name]; c[r] = [h, name]
    save(S); print(f'{id}: 値を直した所 {changed}')

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest='cmd', required=True)
    for c in ('list', 'build', 'check'): sp.add_parser(c)
    q = sp.add_parser('pick')
    for o in ('--content', '--reader', '--place'): q.add_argument(o, nargs='*', default=[])
    q.add_argument('--not', dest='no', nargs='*', default=[]); q.add_argument('--name')
    q = sp.add_parser('pull'); q.add_argument('id'); q.add_argument('--dir')
    a = ap.parse_args()
    if a.cmd == 'list': listing()
    elif a.cmd == 'build': [((HERE / f'{n}.css').write_text(t, encoding='utf-8'), print(f'{n}.css')) for n, t in outputs()]
    elif a.cmd == 'check': sys.exit(1 if check() else 0)
    elif a.cmd == 'pick': pick(a)
    else: pull(a.id, a.dir)
