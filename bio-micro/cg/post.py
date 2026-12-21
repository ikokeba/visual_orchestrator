"""描いたコマに光のにじみ（ブルーム）・周辺の暗がり・細かな粒・文字を足す。
使い方：python3 post.py in.png out.png [--labels]   /  python3 post.py --dir frames outdir"""
import numpy as np, sys, os, glob
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter
BLOOM = 0.25   # 光のにじみの強さ（ka の決まり：弱め 0.25 前後、上限 0.3。tools/check_bloom.py が見る）。前は 3 つの重みの和が 1.35 で強かった
FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc"
def fx(img, seed=0, labels=False):
    a = np.asarray(img.convert("RGB"), np.float32) / 255; h, w, _ = a.shape; s = w / 1280
    lum = a @ [.2126, .7152, .0722]; m = np.clip((lum - .55) / .45, 0, 1)[..., None] * a
    bloom = sum(wt * np.stack([gaussian_filter(m[..., c], r * s) for c in range(3)], -1) for r, wt in ((3, .41 * BLOOM), (12, .33 * BLOOM), (40, .26 * BLOOM)))
    o = 1 - (1 - a) * (1 - np.clip(bloom, 0, 1))                       # スクリーンで重ねる
    yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)); o *= (1 - .38 * np.clip(r - .45, 0, 1) ** 1.6)[..., None]
    rng = np.random.default_rng(seed); o += rng.normal(0, .008, o.shape)
    out = Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8))
    return out
def legend(out, s):
    d = ImageDraw.Draw(out); f2 = ImageFont.truetype(FONT, int(16 * s)); f3 = ImageFont.truetype(FONT, int(13 * s)); w, h = out.size
    x = int(40 * s); y = h - int(52 * s)
    for c, lab in (((90, 140, 255), "青 470 nm"), ((80, 230, 120), "緑 530 nm"), ((255, 90, 70), "赤 620 nm"), ((240, 240, 240), "表面の反射")):
        d.ellipse((x, y + int(6 * s), x + int(12 * s), y + int(18 * s)), fill=c); d.text((x + int(18 * s), y), lab, font=f2, fill=(210, 220, 232)); x += int(d.textlength(lab, font=f2) + 44 * s)
    note = "模式図。層の厚さと光の通り道は計算値。毛細血管 2.2 倍・赤血球 3 倍・血管叢 1.5 倍に太くしている"
    d.text((w - int(40 * s) - d.textlength(note, font=f3), h - int(48 * s)), note, font=f3, fill=(140, 152, 170))
    # 目盛り（0.5 mm）
    return out
def title(out, s):
    d = ImageDraw.Draw(out); f1 = ImageFont.truetype(FONT, int(26 * s)); f2 = ImageFont.truetype(FONT, int(16 * s))
    d.text((int(40 * s), int(32 * s)), "顔の皮膚に入った光は、血に吸われながら戻ってくる", font=f1, fill=(235, 240, 248))
    d.text((int(40 * s), int(72 * s)), "青は浅い所で、緑は毛細血管のあたりで、赤は深い所で散乱して戻る（計算した光子の通り道）", font=f2, fill=(170, 185, 205))
    return out
if __name__ == "__main__":
    if sys.argv[1] == "--dir":
        src, dst = sys.argv[2], sys.argv[3]; os.makedirs(dst, exist_ok=True); lab = "--labels" in sys.argv
        for i, f in enumerate(sorted(glob.glob(src + "/f*.png"))):
            im = fx(Image.open(f), i); s = im.size[0] / 1280
            if lab: im = legend(title(im, s), s)
            im.save(dst + "/" + os.path.basename(f))
    else:
        im = fx(Image.open(sys.argv[1])); s = im.size[0] / 1280
        if "--labels" in sys.argv: im = legend(title(im, s), s)
        im.save(sys.argv[2])
