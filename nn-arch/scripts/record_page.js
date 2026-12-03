// ページを1コマずつ撮って MP4 にする（Blender なしの動画）。
// 使い方：node record_page.js <URL> <時刻を進める式（ms を $T と書く）> <秒数> <出力.mp4> [幅 高さ 前処理の式]
// 例：node record_page.js http://127.0.0.1:8767/test.html "__micro.t($T)" 4 out.mp4 1280 800 "__micro.mode('face')"
const {chromium}=require('playwright');const {execFileSync}=require('child_process');const fs=require('fs'),path=require('path');
(async()=>{const [url,expr,sec,out,W="1280",H="800",pre=""]=process.argv.slice(2);const fps=24,N=Math.round(+sec*fps);
  const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'rec-'));
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:+W,height:+H},deviceScaleFactor:1,colorScheme:process.env.SCHEME||'light'});
  await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('three@0.160.0/')[1];r.fulfill({path:(process.env.THREE_DIR||'node_modules/three/')+'/'+f,contentType:'text/javascript'})});
  await p.route('https://fonts.**',r=>r.abort());
  await p.goto(url);await p.waitForFunction(()=>window.__micro||window.__msptt||window.__nn||window.__wk||window.__rp,null,{timeout:60000});
  await p.evaluate(()=>{(window.__micro||window.__msptt||window.__nn||window.__wk||window.__rp).pause()});if(pre)await p.evaluate(pre);await p.waitForTimeout(1500);
  const stage=(await p.$('#stage'))||(await p.$('#card'));
  for(let i=0;i<N;i++){const t=i*1000/fps;await p.evaluate(e=>eval(e),expr.split("$T").join(String(t)));await stage.screenshot({path:path.join(dir,`f${String(i).padStart(4,'0')}.png`)})}
  await b.close();
  execFileSync('ffmpeg',['-y','-loglevel','error','-framerate',String(fps),'-i',path.join(dir,'f%04d.png'),'-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',out]);
  fs.rmSync(dir,{recursive:true});console.log('wrote',out,N,'frames')})();
