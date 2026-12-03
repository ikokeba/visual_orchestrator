#!/usr/bin/env python3
"""スライドを組む道はこれ 1 本：md2deck → patterns（型と検査） → build → トーン → check（撮影・はみ出し・文章）。
使い方:
  python3 <kit>/slides/make.py slides.md [--out slides.html] [--tone standard|editorial|blueprint|sketch]
                               [--figs figs.js …] [--dark] [--no-check] [--no-edit]
- 型を使わない原稿でも同じ道を通す（patterns.py は型のないスライドに出典の帯だけ付ける）。
- figs_patterns.js は必ず入る。自分の figs.js は --figs で足す。
- 最後に 6 で編集機能（kit/edit/add_edit.py）を差し込む（決まり。--no-edit は途中の確認だけのとき）。公開の capabilities は {"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}}。
- 最後に「注意」の件数をまとめて出す。0 にしてから仕上げる（止めはしない）。
"""
import argparse, pathlib, subprocess, sys

K = pathlib.Path(__file__).resolve().parent          # kit/slides
KIT = K.parent
TONES = ('standard', 'editorial', 'blueprint', 'sketch')

def run(step, cmd):
    print(f'── {step}', flush=True)
    r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8')
    out = (r.stdout or '') + (r.stderr or '')
    print(out.rstrip())
    return r.returncode, out

def main():
    ap = argparse.ArgumentParser(description='slides.md から slides.html まで 1 本で組む')
    ap.add_argument('md'); ap.add_argument('--out'); ap.add_argument('--tone', default='standard', choices=TONES)
    ap.add_argument('--figs', nargs='*', default=[]); ap.add_argument('--dark', action='store_true')
    ap.add_argument('--no-check', action='store_true', help='撮影の検査を飛ばす（途中の確認だけのとき）')
    ap.add_argument('--no-edit', action='store_true', help='編集機能を差し込まない（途中の確認だけのとき）')
    a = ap.parse_args()
    md = pathlib.Path(a.md).resolve(); out = pathlib.Path(a.out or md.with_suffix('.html')).resolve()
    deck = out.with_suffix('.deck.json'); py = sys.executable
    notes = 0
    c, o = run('1 md2deck', [py, str(K / 'md2deck.py'), str(md), '--out', str(deck)])
    if c: sys.exit('md2deck で止まりました')
    c, o = run('2 patterns（型と検査）', [py, str(K / 'patterns.py'), str(md), str(deck)])
    if c: sys.exit('patterns で止まりました')
    notes += o.count('注意:')
    c, o = run('3 build', [py, str(K / 'build.py'), str(deck), '--out', str(out), '--figs', str(K / 'figs_patterns.js'), *a.figs, '--standalone'])
    if c: sys.exit('build で止まりました')
    css = [] if a.tone == 'standard' else [str(KIT / 'tones' / f'{a.tone}.css')]
    c, o = run(f'4 トーン（{a.tone}）', [py, '-I', str(KIT / 'tones' / 'inject.py'), str(out), *css, str(KIT / 'tones' / 'moves.css'), '--out', str(out)])
    if c: sys.exit('トーンの差し込みで止まりました')
    if a.no_check:  # check.mjs は文章の検査（textlint）も中で回すので、飛ばすときだけ単独で回す
        c, o = run('5 textlint（文章）', ['node', str(KIT / 'textlint.mjs'), str(md), '--slides'])
        notes += sum(1 for ln in o.splitlines() if ln.strip().startswith('['))
    else:
        c, o = run('5 check（撮影・はみ出し・文章）', ['node', str(K / 'check.mjs'), str(out), '--out', str(out.parent / 'check')] + (['--dark'] if a.dark else []))
        if c: notes += 1
    if not a.no_edit:
        c, o = run('6 edit（編集機能）', [py, str(KIT / 'edit' / 'add_edit.py'), str(out)])
        if c: sys.exit('編集機能の差し込みで止まりました')
    print(f'\n{out}\n注意・指摘 {notes} 件' + ('（0 にしてから仕上げる）' if notes else ''))

if __name__ == '__main__': main()
