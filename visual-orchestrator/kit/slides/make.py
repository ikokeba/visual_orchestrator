#!/usr/bin/env python3
"""スライドを組む道はこれ 1 本：md2deck → patterns（型と検査） → explode（図を部品に） → layoutcheck（並び方） → figlint（色と文字） → poster（3D の静止画） → build → トーン → check（撮影・はみ出し・文章・豊かさ） → PPTX。
使い方:
  python3 <kit>/slides/make.py slides.md [--out slides.html] [--tone 名前（kit/tones/tones.py list）]
                               [--figs figs.js …] [--dark] [--no-check] [--no-pptx] [--draft]
                               [--skeleton] [--brief brief.yaml] [--no-brief]
- 0 番は聞き取りシート（brief.yaml、原稿と同じ場所）の関所：推測で埋めた項目、原稿と食い違う文体があると止まる（終了コード 2）。
  本番は骨格の了承（plan.approved: yes）も要る。骨格（--skeleton）は了承の前に見せる版で、`<!-- todo: … -->` の灰色の箱を許す。
  本番に `<!-- todo` が残っていると止まる。--no-brief は visual-orchestrator を通さない単独の試しだけ。
- 型を使わない原稿でも同じ道を通す（patterns.py は型のないスライドに出典の帯だけ付ける）。
- figs_patterns.js は build.py が必ず入れる。自分の figs.js は --figs で足す。
- 編集は editor.js（PowerPoint 型）に一本化。公開ページの db に保存する層（kit/dbsave）は build.py が入れる。公開の capabilities は {"downloads":true,"db":{"rules":[{"path":"edits","read":"view","write":"admin"}]},"user":{}}。
- 2s は、種類（kind）の無い大きな図（fig。本文域の 15% 以上）を、編集画面で動かせる箱・線・文字に分ける（explode.mjs）。曲線や波形は小さな線画に残る。分けたくない図には kind を付ける。
- 2a は、種類（kind）の無い大きな 1 枚絵があると下書き・骨格でも止まる（終了コード 2。layoutcheck.py）。
  新しい資料（brief.yaml の plan.rules が 2026-12-20 以降）では、核の図の 3D に変化を描いた拡大図が無い枚でも止まる（無い資料は注意だけ）。
- 2d は色と文字の検査（figlint.py）：コントラスト・組の外の色・派手すぎ・字の大きさの種類・つながらない箱。新しい資料では止まり、作りかけの資料は注意だけ。
- 最後に「注意」の件数をまとめて出す。1 件でも残ると終了コード 1（失敗）で終わる。途中の確認だけなら --draft（件数を出して 0 で終わる）。
- front matter の style（常体・敬体）は必須。無いと md2deck で止まる。
"""
import argparse, os, pathlib, re, subprocess, sys

K = pathlib.Path(__file__).resolve().parent          # kit/slides
KIT = K.parent
TONES = ['standard'] + sorted(p.stem for p in (KIT / 'tones').glob('*.css') if p.stem != 'moves')   # kit/tones/tones.py list で台帳を見る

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
    ap.add_argument('--skeleton', action='store_true', help='骨格（絵コンテ）を組む。todo の灰色の箱を許し、撮影・PPTX・poster を飛ばす。了承の前に見せる版')
    ap.add_argument('--brief', help='聞き取りシート（既定は原稿と同じ場所の brief.yaml）')
    ap.add_argument('--no-brief', action='store_true', help='聞き取りシートの関所を外す（単独の試しだけ。成果物には使わない）')
    a = ap.parse_args()
    if a.skeleton: a.draft = a.no_check = a.no_pptx = a.no_poster = True
    md = pathlib.Path(a.md).resolve()
    out = pathlib.Path(a.out or (md.with_name(md.stem + '.skeleton.html') if a.skeleton else md.with_suffix('.html'))).resolve()
    src = md.read_text(encoding='utf-8')
    sys.path.insert(0, str(KIT / 'figref')); import figref   # 配置の見本にした論文の図は載せない（2026-12-22 の利用者の決定）
    mix = figref.audit_text(src)
    if mix: sys.exit('配置の見本の画像が原稿に入っています：' + '、'.join(mix) + '。見本は配置だけを借り、画像は載せない（kit/figref/README.md）')
    if a.no_brief:
        print('！！ 聞き取りシートの関所を外して組む（--no-brief）。成果物には使わない ！！')
    else:
        bf = pathlib.Path(a.brief).resolve() if a.brief else md.parent / 'brief.yaml'
        c, o = run('0 聞き取りシート（' + ('骨格' if a.skeleton else '本番') + '）', ['node', str(KIT / 'brief.mjs'), str(bf), '--stage', 'plan' if a.skeleton else 'build', '--source', str(md)])
        if c: sys.exit('聞き取りシートで止まりました（上の [聞き取り] を直す。利用者に聞く項目は、聞いてから書く）')
    strict = False; rules = ''   # 新しい資料（聞き取りシートの plan.rules が 2026-12-20 以降）は、拡大図・色と文字の検査で止める。無ければ注意だけ。12-21 以降は画像のグラフでも止める
    if not a.no_brief:
        bf = pathlib.Path(a.brief).resolve() if a.brief else md.parent / 'brief.yaml'
        mr = re.search(r'^\s+rules:\s*(\d{4}-\d{2}-\d{2})', bf.read_text(encoding='utf-8'), re.M) if bf.exists() else None
        strict = bool(mr and mr.group(1) >= '2026-12-20'); rules = mr.group(1) if mr else ''
    todo = len(re.findall(r'<!--\s*todo', src))
    if todo and not a.skeleton:
        sys.exit(f'骨格の箱（<!-- todo -->）が {todo} 個残っています。図や部品に置き換えてから本番を組む')
    out.parent.mkdir(parents=True, exist_ok=True)
    deck = out.with_suffix('.deck.json'); py = sys.executable
    notes = 0; nb = False
    c, o = run('1 md2deck', [py, str(K / 'md2deck.py'), str(md), '--out', str(deck)])
    if c: sys.exit('md2deck で止まりました')
    c, o = run('2 patterns（型と検査）', [py, str(K / 'patterns.py'), str(md), str(deck)])
    if c: sys.exit('patterns で止まりました')
    notes += o.count('注意:')
    c, o = run('2s 図を部品に分ける（種類の無い大きな図を、箱・線・文字に）', ['node', str(K / 'explode.mjs'), str(deck), '--figs', *a.figs] if a.figs else ['node', str(K / 'explode.mjs'), str(deck)])
    if c: sys.exit('図を部品に分けるところで止まりました')
    notes += o.count('注意:')
    c, o = run('2a 並び方（大きな 1 枚絵・絵 1 枚の枚・同じレイアウトの続き・核の図の拡大図）', [py, str(K / 'layoutcheck.py'), str(deck)] + (['--strict'] if strict and not a.skeleton else []) + (['--rules', rules] if rules and not a.skeleton else []))
    notes += o.count('注意:')
    if c == 2: sys.exit('並び方で止まりました（上の「止める:」を直す。構造・流れ・比べる図は型の部品で組む。核の図の 3D には変化を描いた拡大図を添える。下書きでも止まる）')
    c, o = run('2d 色と文字（コントラスト・組の外の色・派手すぎ・字の大きさの種類・つながらない箱）', [py, str(K / 'figlint.py'), str(deck)] + (['--strict'] if strict else []) + (['--dark'] if a.dark else []))
    notes += o.count('注意:')
    if c == 2 and not a.skeleton: sys.exit('色と文字で止まりました（上の「止める:」を直す。references/figure-craft.md §6。確かめて残す所は要素に lintOk）')
    c, o = run('2c 文章（文体の混ざりは数える。撮影の検査が回らなくても止める）', ['node', str(KIT / 'textlint.mjs'), str(deck), '--slides'])
    notes += sum(1 for ln in o.splitlines() if ln.strip().startswith('[文体]'))
    if not a.no_poster:  # embed（3D・動く図）に poster が無ければ撮る。一覧・PDF・動きを減らす設定で出る（rich-defaults.md）
        c, o = run('2b poster（3D の静止画）', ['node', str(K / 'poster.mjs'), str(deck), '--base', str(out.parent)])
        notes += o.count('注意:')
    c, o = run('3 build', [py, str(K / 'build.py'), str(deck), '--out', str(out), '--figs', *a.figs, '--standalone'] if a.figs else [py, str(K / 'build.py'), str(deck), '--out', str(out), '--standalone'])
    if c: sys.exit('build で止まりました')
    css = [] if a.tone == 'standard' else [str(KIT / 'tones' / f'{a.tone}.css')]
    c, o = run(f'4 トーン（{a.tone}）', [py, '-I', str(KIT / 'tones' / 'inject.py'), str(out), *css, str(KIT / 'tones' / 'moves.css'), '--out', str(out)])
    if c: sys.exit('トーンの差し込みで止まりました')
    if a.no_check:  # check.mjs は文章の検査（textlint）も中で回すので、飛ばすときだけ単独で回す
        c, o = run('5 textlint（文章）', ['node', str(KIT / 'textlint.mjs'), str(md), '--slides'])
        notes += sum(1 for ln in o.splitlines() if ln.strip().startswith('[') and not ln.strip().startswith('[文体]'))   # 文体は 2c で数えた
    else:
        c, o = run('5 check（撮影・はみ出し・文章）', ['node', str(K / 'check.mjs'), str(out), '--out', str(out.parent / 'check'), '--no-style'] + (['--dark'] if a.dark else []))
        nb = 'ブラウザなしの検査' in o
        if c == 4 or c and not nb and ('playwright' in o.lower() or "executable doesn't exist" in o.lower() or 'cannot find module' in o.lower()):
            print('\n！！ 撮影の検査を回せなかった（ブラウザも、代わりの検査の部品も無い）。はみ出し・文体・編集画面は確かめていない。上の「入れ方」で部品を入れて回し直す ！！')
            notes += 1
        elif c: notes += 1
    if not a.no_pptx:  # PowerPoint で直せる版も出す（文字・表・線は部品、図と 3D は画像）
        c, o = run('6 pptx（PowerPoint 版）', ['node', str(K / 'to_pptx.mjs'), str(out)] + (['--dark'] if a.dark else []))
        notes += o.count('注意:')
        if c: print('注意: PPTX を作れなかった（HTML はできている）'); notes += 1
    if a.skeleton:
        print(f'\n{out}\n骨格ができた（todo の箱 {todo} 個）。利用者に見せ、了承をもらったら brief.yaml の plan.approved を yes | asked にして、todo を図に置き換える')
        return
    if nb: print('\n確かめ方：ブラウザなしの検査（kit/slides/nobrowser.mjs）。絵と PPTX は出たが、3D・動き・編集画面の見え方は未確認。渡すときに、そう伝える')
    print(f'\n{out}\n注意・指摘 {notes} 件' + ('（0 にしてから仕上げる）' if notes else ''))
    if notes and not a.draft:
        sys.exit(1)

if __name__ == '__main__': main()
