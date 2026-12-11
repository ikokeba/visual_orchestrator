#!/usr/bin/env python3
"""スライドの HTML を、PowerPoint で直せる PPTX にする。
使い方: uv run --no-project --with python-pptx python to_pptx.py slides.html [--out slides.pptx] [--dark] [--font "Yu Gothic UI"]
- 文字・表・線・四角は PowerPoint の部品になる（そのまま直せる）。
- 図（SVG）・3D・動く図・結ぶ線は PNG になる。3D と動く図は静止画で、押すと HTML 版が開く。
- 発表者ノートはノートへ移す。段階表示は全部を出した 1 枚にする。アニメーションとページの切り替えは付けない。
- 組んだ HTML（編集して保存した版でもよい）を読むので、画面で見えている位置・字の大きさ・色がそのまま使われる。
（ファイル名が pptx.py でないのは、ライブラリの pptx と名前がぶつかるため）
"""
import argparse, base64, io, json, math, pathlib, subprocess, sys, tempfile

try:
    from pptx import Presentation
    from pptx.dml.color import RGBColor
    from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
    from pptx.enum.dml import MSO_LINE_DASH_STYLE
    from pptx.enum.text import PP_ALIGN, MSO_ANCHOR, MSO_AUTO_SIZE
    from pptx.oxml.ns import qn
    from pptx.util import Emu, Pt
except ImportError:
    sys.exit('python-pptx がありません。uv run --no-project --with python-pptx python to_pptx.py … で呼んでください')
from lxml import etree

K = pathlib.Path(__file__).resolve().parent
PX = 9525                      # 1280×720 px = 13.333×7.5 in
ALIGN = {'left': PP_ALIGN.LEFT, 'center': PP_ALIGN.CENTER, 'right': PP_ALIGN.RIGHT}
ANCHOR = {'top': MSO_ANCHOR.TOP, 'middle': MSO_ANCHOR.MIDDLE, 'bottom': MSO_ANCHOR.BOTTOM}

def emu(v): return Emu(int(round(v * PX)))
def rgb(c): return RGBColor.from_string(c['hex'].upper())
def pt(px): return Pt(round(px * 0.75 * 2) / 2)

def set_font(run, font, size, color, bold):
    f = run.font; f.size = pt(size); f.bold = bold; f.name = font
    if color: f.color.rgb = rgb(color)
    rPr = run._r.get_or_add_rPr()
    for tag in ('a:ea', 'a:cs'):          # 日本語の字も同じ書体にする
        e = rPr.find(qn(tag))
        if e is None:
            e = etree.SubElement(rPr, qn(tag))
        e.set('typeface', font)

def frame(tf, pad_x=0, pad_y=0):
    tf.word_wrap = True; tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.margin_left = tf.margin_right = emu(pad_x); tf.margin_top = tf.margin_bottom = emu(pad_y)

def bullet(p, line, color):
    pPr = p._p.get_or_add_pPr(); size = line['size']; indent = size * 1.05
    left = indent + (size * 1.1 if line.get('sub') else 0)
    pPr.set('marL', str(int(emu(left)))); pPr.set('indent', str(-int(emu(indent))))
    if color:
        c = etree.SubElement(pPr, qn('a:buClr')); etree.SubElement(c, qn('a:srgbClr')).set('val', color['hex'].upper())
    etree.SubElement(pPr, qn('a:buSzPct')).set('val', '70000')
    etree.SubElement(pPr, qn('a:buFont')).set('typeface', 'Arial')
    etree.SubElement(pPr, qn('a:buChar')).set('char', '○' if line.get('sub') else '●')

def add_text(slide, it, font):
    x, w = it['x'], it['w']
    # PowerPoint の字は画面より少し幅が出ることがあるので、枠を揃えの向きに少し広げる
    extra = max(6, w * 0.03) if not it.get('nowrap') else max(24, w * 0.15)
    if it['align'] == 'right': x -= extra
    elif it['align'] == 'center': x -= extra / 2
    box = slide.shapes.add_textbox(emu(x), emu(it['y']), emu(w + extra), emu(it['h']))
    tf = box.text_frame; frame(tf, it.get('pad', 0), it.get('pad', 0)); tf.vertical_anchor = ANCHOR[it['valign']]
    if it.get('nowrap'): tf.word_wrap = False
    box.rotation = it.get('rot', 0)
    for i, line in enumerate(it['lines']):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = ALIGN[it['align']]; p.line_spacing = pt(line['lh'])
        if line.get('gap') and i < len(it['lines']) - 1: p.space_after = pt(line['gap'])
        if line.get('bullet'): bullet(p, line, it.get('bulletColor') if not line.get('sub') else line['color'])
        r = p.add_run(); r.text = line['text']; set_font(r, font, line['size'], line['color'], line['bold'])

def paint(shape, fill, stroke, sw):
    if fill: shape.fill.solid(); shape.fill.fore_color.rgb = rgb(fill)
    else: shape.fill.background()
    if stroke: shape.line.color.rgb = rgb(stroke); shape.line.width = pt(sw)
    else: shape.line.fill.background()
    shape.shadow.inherit = False

def add_shape(slide, it):
    kind = {'ellipse': MSO_SHAPE.OVAL, 'round': MSO_SHAPE.ROUNDED_RECTANGLE}.get(it.get('shape'), MSO_SHAPE.RECTANGLE)
    s = slide.shapes.add_shape(kind, emu(it['x']), emu(it['y']), emu(it['w']), emu(it['h']))
    if kind == MSO_SHAPE.ROUNDED_RECTANGLE: s.adjustments[0] = min(0.5, it.get('radius', 12) / max(1, min(it['w'], it['h'])))
    paint(s, it.get('fill'), it.get('stroke'), it.get('sw', 1)); s.rotation = it.get('rot', 0)

def add_line(slide, it):
    cx, cy, half, a = it['x'] + it['w'] / 2, it['y'] + it['h'] / 2, it['w'] / 2, math.radians(it.get('rot', 0))
    dx, dy = half * math.cos(a), half * math.sin(a)
    c = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, emu(cx - dx), emu(cy - dy), emu(cx + dx), emu(cy + dy))
    c.line.color.rgb = rgb(it['stroke'] or {'hex': '000000'}); c.line.width = pt(it['sw'])
    if it.get('dash'): c.line.dash_style = MSO_LINE_DASH_STYLE.DASH
    ln = c.line._get_or_add_ln()
    for tag, on in (('a:headEnd', it.get('arrow') == 'both'), ('a:tailEnd', it.get('arrow') in ('end', 'both'))):
        if on: etree.SubElement(ln, qn(tag)).set('type', 'triangle')
    c.shadow.inherit = False

def cell_border(cell, tag, color, width):
    tcPr = cell._tc.get_or_add_tcPr(); ln = etree.Element(qn(tag))
    if color and width:
        ln.set('w', str(int(emu(width))))
        etree.SubElement(etree.SubElement(ln, qn('a:solidFill')), qn('a:srgbClr')).set('val', color['hex'].upper())
    else:
        ln.set('w', '0'); etree.SubElement(ln, qn('a:noFill'))
    # tcPr の中は、罫線が塗りより前に並ぶ決まり
    order = ['a:lnL', 'a:lnR', 'a:lnT', 'a:lnB']
    pos = sum(1 for e in tcPr if e.tag in [qn(t) for t in order[:order.index(tag)]])
    tcPr.insert(pos, ln)

def add_table(slide, it, font):
    rows, ncol = it['rows'], max(len(r['cells']) for r in it['rows'])
    gf = slide.shapes.add_table(len(rows), ncol, emu(it['x']), emu(it['y']), emu(it['w']), emu(sum(r['h'] for r in rows)))
    t = gf.table; t.first_row = False; t.horz_banding = False
    for k, w in enumerate(it['cols'][:ncol]): t.columns[k].width = emu(w)
    for i, r in enumerate(rows):
        t.rows[i].height = emu(r['h'])
        for k, c in enumerate(r['cells']):
            cell = t.cell(i, k); cell.fill.background()
            for tag in ('a:lnL', 'a:lnR'): cell_border(cell, tag, None, 0)
            cell_border(cell, 'a:lnT', None if i == 0 else rows[i - 1]['cells'][k]['border'], 0 if i == 0 else rows[i - 1]['cells'][k]['bw'])
            cell_border(cell, 'a:lnB', c['border'], c['bw'])
            cell.margin_left = cell.margin_right = emu(c['padX']); cell.margin_top = cell.margin_bottom = emu(max(0, c['padY'] - 2))
            cell.vertical_anchor = MSO_ANCHOR.TOP
            p = cell.text_frame.paragraphs[0]; run = p.add_run(); run.text = c['text']; set_font(run, font, c['size'], c['color'], c['bold'])

def add_picture(slide, src, x, y, w, h, alt):
    pic = slide.shapes.add_picture(src, emu(x), emu(y), emu(w), emu(h))
    pic._element.nvPicPr.cNvPr.set('descr', alt or '')
    return pic

def add_image(slide, it):
    data = io.BytesIO(base64.b64decode(it['data'].split(',', 1)[1]))
    x, y, w, h = it['x'], it['y'], it['w'], it['h']; ar = it['nw'] / it['nh']
    if it.get('fit') == 'cover':
        pic = add_picture(slide, data, x, y, w, h, it['alt'])
        if ar > w / h: pic.crop_left = pic.crop_right = (1 - (w / h) / ar) / 2
        else: pic.crop_top = pic.crop_bottom = (1 - ar / (w / h)) / 2
    else:
        if w / h > ar: nw = h * ar; x += (w - nw) / 2; w = nw
        else: nh = w / ar; y += (h - nh) / 2; h = nh
        pic = add_picture(slide, data, x, y, w, h, it['alt'])
    pic.rotation = it.get('rot', 0)

def build(layout, work, font, link):
    prs = Presentation(); prs.slide_width, prs.slide_height = emu(1280), emu(720)
    blank = prs.slide_layouts[6]; counts = dict(text=0, table=0, line=0, shape=0, picture=0)
    for no, s in enumerate(layout['slides'], 1):
        slide = prs.slides.add_slide(blank)
        fill = slide.background.fill; fill.solid(); fill.fore_color.rgb = rgb(s['bg'])
        if s.get('bgFile'): add_picture(slide, str(work / s['bgFile']), 0, 0, 1280, 720, '背景')
        for it in s['items']:
            k = it['kind']
            if k == 'text': add_text(slide, it, font); counts['text'] += 1
            elif k == 'table': add_table(slide, it, font); counts['table'] += 1
            elif k == 'line': add_line(slide, it); counts['line'] += 1
            elif k == 'shape': add_shape(slide, it); counts['shape'] += 1
            elif k == 'rect': add_shape(slide, {**it, 'shape': 'rect', 'stroke': None}); counts['shape'] += 1
            elif k == 'image': add_image(slide, it); counts['picture'] += 1
            elif k == 'shot':
                pic = add_picture(slide, str(work / it['file']), it['x'], it['y'], it['w'], it['h'], it['alt']); counts['picture'] += 1
                if it.get('embed'):
                    if link: pic.click_action.hyperlink.address = link
                    if not it.get('hasPoster'): print(f'注意: {no} 枚目の 3D・動く図に静止画（poster）がありません')
        if s['notes']: slide.notes_slide.notes_text_frame.text = s['notes']
    return prs, counts

def main():
    ap = argparse.ArgumentParser(description='スライドの HTML を PPTX にする')
    ap.add_argument('html'); ap.add_argument('--out'); ap.add_argument('--dark', action='store_true')
    ap.add_argument('--font', default='Yu Gothic UI', help='PowerPoint で使う書体（Windows 標準。太字が効き、画面の字の幅に近い）')
    a = ap.parse_args()
    html = pathlib.Path(a.html).resolve(); out = pathlib.Path(a.out or html.with_suffix('.pptx')).resolve()
    with tempfile.TemporaryDirectory() as tmp:
        work = pathlib.Path(tmp)
        r = subprocess.run(['node', str(K / 'rasterize.mjs'), str(html), '--out', str(work)] + (['--dark'] if a.dark else []),
                           capture_output=True, text=True, encoding='utf-8', errors='replace')
        print((r.stdout + r.stderr).rstrip())
        if r.returncode: sys.exit('rasterize で止まりました')
        layout = json.loads((work / 'layout.json').read_text(encoding='utf-8'))
        prs, c = build(layout, work, a.font, html.name if html.parent == out.parent else html.as_uri())
        prs.core_properties.title = layout.get('title', '')
        prs.save(out)
    print(f'{out} ・ スライド {len(layout["slides"])} 枚 ・ 直せる部品：文字 {c["text"]}・表 {c["table"]}・線 {c["line"]}・図形 {c["shape"]} ／ 画像 {c["picture"]}')

if __name__ == '__main__': main()
