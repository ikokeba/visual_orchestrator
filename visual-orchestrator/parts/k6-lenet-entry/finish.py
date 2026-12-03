import sys
from PIL import Image
src,dst=sys.argv[1:3]; W=int(sys.argv[3]) if len(sys.argv)>3 else 2400
im=Image.open(src).convert("RGBA"); im=im.crop((6,6,im.width-6,im.height-10)); bb=im.getchannel("A").point(lambda a:255 if a>8 else 0).getbbox()
p=int(0.02*(bb[2]-bb[0])); bb=(max(0,bb[0]-p),max(0,bb[1]-p),min(im.width,bb[2]+p),min(im.height,bb[3]+p))
im=im.crop(bb); h=round(im.height*W/im.width); im.resize((W,h),Image.LANCZOS).save(dst,optimize=True); print(dst,W,h)
