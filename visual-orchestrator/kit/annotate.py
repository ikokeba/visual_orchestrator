#!/usr/bin/env python3
"""実際の画面の写しに、番号つきの枠と、下に並ぶ説明を付ける。

使い方:
  python3 annotate.py 元の画面.png 印.json 出力.png [--font NotoSansJP.ttf]

印.json の形（座標は元の画面のピクセル）:
  {"crop": [x, y, 幅, 高さ],            # 省略すると画面全体
   "marks": [{"box": [x, y, 幅, 高さ], "label": "味方の兵士", "text": "青い点が1人ずつ"}]}

必要なもの: Pillow。日本語の書体（Noto Sans JP など）のファイル。
"""
import argparse
import json
import os
import subprocess

from PIL import Image, ImageDraw, ImageFont

ACCENT = (232, 93, 4)
INK = (31, 35, 40)
SUB = (87, 96, 106)


def find_font(path):
    if path:
        return path
    if os.environ.get("VK_FONT"):
        return os.environ["VK_FONT"]
    out = subprocess.run(["fc-match", "-f", "%{file}", "sans:lang=ja"], capture_output=True, text=True)
    if out.stdout:
        return out.stdout
    raise SystemExit("日本語の書体が見つかりません。--font で指定してください")


def font(path, size, bold=False):
    f = ImageFont.truetype(path, size)
    try:
        f.set_variation_by_axes([700 if bold else 400])
    except OSError:
        pass  # 太さを変えられない書体
    return f


def wrap(draw, text, f, width):
    lines, cur = [], ""
    for ch in text:
        if cur and draw.textlength(cur + ch, font=f) > width and ch not in "。、）」":
            lines.append(cur)
            cur = ch
        else:
            cur += ch
    return lines + [cur]


def badge(draw, x, y, r, n, f):
    draw.ellipse([x - r - 3, y - r - 3, x + r + 3, y + r + 3], fill="white")
    draw.ellipse([x - r, y - r, x + r, y + r], fill=ACCENT)
    draw.text((x, y), str(n), font=f, fill="white", anchor="mm")


def annotate(src, spec, out, font_path):
    im = Image.open(src).convert("RGB")
    cx, cy, cw, ch = spec.get("crop", [0, 0, *im.size])
    im = im.crop((cx, cy, cx + cw, cy + ch))
    k = 1600 / cw
    im = im.resize((1600, round(ch * k)), Image.LANCZOS)
    big, head, body = font(font_path, 32, True), font(font_path, 32, True), font(font_path, 28)
    d = ImageDraw.Draw(im)
    for i, m in enumerate(spec["marks"], 1):
        x, y, w, h = [v * k for v in (m["box"][0] - cx, m["box"][1] - cy, m["box"][2], m["box"][3])]
        d.rounded_rectangle([x - 3, y - 3, x + w + 3, y + h + 3], 12, outline="white", width=10)
        d.rounded_rectangle([x, y, x + w, y + h], 10, outline=ACCENT, width=5)
        bx, by = m.get("badge", [None, None])
        px = x if bx is None else (bx - cx) * k
        py = y if by is None else (by - cy) * k
        badge(d, min(max(px, 28), 1572), min(max(py, 28), im.height - 28), 23, i, big)
    # 説明の欄
    rows, y = [], 28
    for i, m in enumerate(spec["marks"], 1):
        lx = 100 + d.textlength(m["label"], font=head) + 28
        lines = wrap(d, m["text"], body, 1560 - lx)
        rows.append((y, i, m["label"], lx, lines))
        y += max(58, 42 * len(lines) + 16)
    sheet = Image.new("RGB", (1600, im.height + y + 14), "white")
    sheet.paste(im, (0, 0))
    d = ImageDraw.Draw(sheet)
    for ry, i, label, lx, lines in rows:
        ty = im.height + ry
        badge(d, 56, ty + 20, 22, i, big)
        d.text((100, ty + 20), label, font=head, fill=INK, anchor="lm")
        for j, line in enumerate(lines):
            d.text((lx, ty + 20 + j * 42), line, font=body, fill=SUB, anchor="lm")
    sheet.save(out, optimize=True)
    print(out, sheet.size, f"{os.path.getsize(out) / 1e6:.2f}MB")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("src")
    p.add_argument("marks")
    p.add_argument("out")
    p.add_argument("--font")
    a = p.parse_args()
    annotate(a.src, json.load(open(a.marks, encoding="utf-8")), a.out, find_font(a.font))
