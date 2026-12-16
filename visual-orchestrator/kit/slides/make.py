#!/usr/bin/env python3
"""スライドを組む道はこれ 1 本：md2deck → patterns（型と検査） → layoutcheck（並び方） → poster（3D の静止画） → build → トーン → check（撮影・はみ出し・文章・豊かさ） → PPTX。
使い方:
  python3 <kit>/slides/make.py slides.md [--out slides.html] [--tone standard|editorial|blueprint|sketch]
                               [--figs figs.js …] [--dark] [--no-check] [--no-pptx] [--draft]
- 型を使わない原稿でも同じ道を通す（patterns.py は型のないスライドに出典の帯だけ付ける）。
- figs_patterns.js は必ず入る。自分の figs.js は --figs で足す。
- 編集は editor.js（PowerPoint 型）に一本化。公開ページの db に保存する層（kit/dbsave）は build.py が入れる。公開の capabilities は {"downloads":true,"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}}。
- 最後に「注意」の件数をまとめて出す。1 件でも残ると終了コード 1（失敗）で終わる。途中の確認だけなら --draft（件数を出して 0 で終わる）。
- front matter の style（常体・敬体）は必須。無いと md2deck で止まる。
"""
import argparse, os, pathlib, subprocess, sys

K = pathlib.Path(__file__).resolve().parent          # kit/slides
KIT = K.parent
TONES = ('standard', 'editorial', 'blueprint', 'sketch')

def run(step, cmd):
    print(f'── {step}', flush=True)
    env = {**os.environ, 'PYTHONUTF8': '1', 'PYTHONIOENCODING': 'utf-8'}   # Windows の子の Python も UTF-8 で出す
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace', env=env)
    out = (r.stdout or '') + (r.stderr or '')
    print(out.rstrip())
    return r.returncode, out

def main():
    ap = argparse.ArgumentParser(description='slides.md から slides.html まで 1 本で組む')
    ap.add_argument('md'); ap.add_argument('--out'); ap.add_argument('--tone', default='standard', choices=TONES)
    ap.add_argument('--figs', nargs='*', default=[]); ap.add_argument('--dark', action='store_true')
    ap.add_argument('--no-check', action='store_true', help='撮影の検査を飛ばす（途中の確認だけのとき）')
    ap.add_argument('--no-poster', action='store_true', help='embed の poster を撮らない（途中の確認だけのとき）')
    ap.add_argument('--pptx', action='store_true', help='PPTX を出す（既定でも出る）')
    ap.add_argument('--no-pptx', action='store_true', help='PPTX を出さない')
    ap.add_argument('--draft', action='store_true', help='途中の確認。注意が残っても失敗にしない（仕上げには使わない）')
    a = ap.parse_args()
    md = pathlib.Path(a.md).resolve(); out = pathlib.Path(a.out or md.with_suffix('.html')).resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    deck = out.with_suffix('.deck.json'); py = sys.executable
    notes = 0
    c, o = run('1 md2deck', [py, str(K / 'md2deck.py'), str(md), '--out', str(deck)])
    if c: sys.exit('md2deck で止まりました')
    c, o = run('2 patterns（型と検査）', [py, str(K / 'patterns.py'), str(md), str(deck)])
    if c: sys.exit('patterns で止まりました')
    notes += o.count('注意:')
    c, o = run('2a 並び方（絵 1 枚の枚・同じレイアウトの続き）', [py, str(K / 'layoutcheck.py'), str(deck)])
    notes += o.count('注意:')
    c, o = run('2c 文章（文体の混ざりは数える。撮影の検査が回らなくても止める）', ['node', str(KIT / 'textlint.mjs'), str(deck), '--slides'])
    notes += sum(1 for ln in o.splitlines() if ln.strip().startswith('[文体]'))
    if not a.no_poster:  # embed（3D・動く図）に poster が無ければ撮る。一覧・PDF・動きを減らす設定で出る（rich-defaults.md）
        c, o = run('2b poster（3D の静止画）', ['node', str(K / 'poster.mjs'), str(deck), '--base', str(out.parent)])
        notes += o.count('注意:')
    c, o = run('3 build', [py, str(K / 'build.py'), str(deck), '--out', str(out), '--figs', str(K / 'figs_patterns.js'), *a.figs, '--standalone'])
    if c: sys.exit('build で止まりました')
    css = [] if a.tone == 'standard' else [str(KIT / 'tones' / f'{a.tone}.css')]
    c, o = run(f'4 トーン（{a.tone}）', [py, '-I', str(KIT / 'tones' / 'inject.py'), str(out), *css, str(KIT / 'tones' / 'moves.css'), '--out', str(out)])
    if c: sys.exit('トーンの差し込みで止まりました')
    if a.no_check:  # check.mjs は文章の検査（textlint）も中で回すので、飛ばすときだけ単独で回す
        c, o = run('5 textlint（文章）', ['node', str(KIT / 'textlint.mjs'), str(md), '--slides'])
        notes += sum(1 for ln in o.splitlines() if ln.strip().startswith('[') and not ln.strip().startswith('[文体]'))   # 文体は 2c で数えた
    else:
        c, o = run('5 check（撮影・はみ出し・文章）', ['node', str(K / 'check.mjs'), str(out), '--out', str(out.parent / 'check'), '--no-style'] + (['--dark'] if a.dark else []))
        if c and ('playwright' in o.lower() or "executable doesn't exist" in o.lower() or 'cannot find module' in o.lower()):
            print('\n！！ 撮影の検査を回せなかった（Playwright と Chromium が無い）。はみ出し・文体・編集画面は確かめていない ！！')
            notes += 1
        elif c: notes += 1
    if not a.no_pptx:  # PowerPoint で直せる版も出す（文字・表・線は部品、図と 3D は画像）
        c, o = run('6 pptx（PowerPoint 版）', ['node', str(K / 'to_pptx.mjs'), str(out)] + (['--dark'] if a.dark else []))
        notes += o.count('注意:')
        if c: print('注意: PPTX を作れなかった（HTML はできている）'); notes += 1
    print(f'\n{out}\n注意・指摘 {notes} 件' + ('（0 にしてから仕上げる）' if notes else ''))
    if notes and not a.draft:
        sys.exit(1)

if __name__ == '__main__': main()
