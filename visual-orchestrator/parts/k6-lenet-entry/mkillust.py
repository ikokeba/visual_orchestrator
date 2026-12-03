# nn-arch のページを、背景なし・名札なしで撮れる版（illust.html）にする
import sys,re
src,dst=sys.argv[1:3]; post=sys.argv[3] if len(sys.argv)>3 else None
s=open(src,encoding="utf-8").read()
s=s.replace("new THREE.WebGLRenderer({antialias:true})","new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})",1)
s=s.replace('scene.background=cin?new THREE.Color(0x020812):new THREE.Color(getComputedStyle(card).getPropertyValue("--stage").trim()||"#f3f5f7");','scene.background=null;R.setClearColor(0,0);',1)
s=s.replace("total:()=>","ranks:()=>A.ranks,total:()=>",1)
if post:
    inj="<script>"+open("/tmp/ai-3d/post_common.js").read()+open(post).read()+"</script>"
    s=s.replace('<script type="importmap">',inj+'<script type="importmap">',1)
    s=s.replace("  const bb=new THREE.Box3().setFromObject(G)","  if(window.__illustPost)window.__illustPost({THREE,scene,G,A,BOX,PANELS,cam,hemi,key});\n  const bb=new THREE.Box3().setFromObject(G)",1)
open(dst,"w",encoding="utf-8").write(s)
