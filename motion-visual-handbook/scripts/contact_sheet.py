"""contact_sheet.py — verify.js の撮影結果を数枚ずつ縦に並べた確認用の画像にまとめる。
使い方: python3 contact_sheet.py shots [1枚あたりの図の数=6]
出力: shots/sheet0.png, sheet1.png, ...
"""
import glob, os, sys
from PIL import Image

def main():
    d = sys.argv[1] if len(sys.argv) > 1 else "shots"
    per = int(sys.argv[2]) if len(sys.argv) > 2 else 6
    files = sorted(glob.glob(os.path.join(d, "[0-9]*.png")))
    for k in range(0, len(files), per):
        ims = [Image.open(f) for f in files[k:k + per]]
        w = max(i.width for i in ims)
        sheet = Image.new("RGB", (w, sum(i.height for i in ims) + 10 * len(ims)), "white")
        y = 0
        for im in ims:
            sheet.paste(im, (0, y))
            y += im.height + 10
        sheet.save(os.path.join(d, f"sheet{k // per}.png"))
    print(f"{len(files)} images -> {(len(files) + per - 1) // per} sheets")

if __name__ == "__main__":
    main()
