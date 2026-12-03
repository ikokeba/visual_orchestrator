// mathplot のグラフ（svg[data-export]）を、図版用の見た目で SVG に書き出す。PDF・PNG は cairosvg で作る。
// 使い方：node export_svg.js <URL> <出力の接頭辞> [前処理の式]   例：node export_svg.js http://127.0.0.1:8770/test.html out/wk "__wk.look('plate')"
const {chromium}=require('playwright');const fs=require('fs');const {execFileSync}=require('child_process');
(async()=>{const [url,prefix,pre=""]=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:1000}});
  await p.route('https://cdnjs.cloudflare.com/**',r=>r.abort());await p.route('https://fonts.**',r=>r.abort());
  await p.goto(url);await p.waitForTimeout(1500);if(pre)await p.evaluate(pre);await p.waitForTimeout(500);
  const out=await p.evaluate(()=>[...document.querySelectorAll('svg[data-export]')].filter(s=>s.dataset.export).map(svg=>{
    const cs=getComputedStyle(svg.closest('.vz')||svg),c=svg.cloneNode(true);
    for(const el of c.querySelectorAll('*'))for(const a of ['fill','stroke']){const v=el.getAttribute(a);if(v&&v.startsWith('var('))el.setAttribute(a,cs.getPropertyValue(v.slice(4,-1).split(',')[0].trim()).trim()||v)}
    for(const r of c.querySelectorAll('rect[fill="transparent"],[visibility]'))r.remove();
    c.setAttribute('xmlns','http://www.w3.org/2000/svg');c.setAttribute('font-family','Noto Sans CJK JP');
    const head=svg.closest('.vz').querySelector('.vz-title')?.textContent||'';return [svg.dataset.export,c.outerHTML,head]}));
  await b.close();
  for(const [id,s] of out){const f=`${prefix}_${id}.svg`;fs.writeFileSync(f,s);
    execFileSync('python3',['-c',`import cairosvg,sys;cairosvg.svg2pdf(url=sys.argv[1],write_to=sys.argv[1][:-4]+'.pdf');cairosvg.svg2png(url=sys.argv[1],write_to=sys.argv[1][:-4]+'.png',output_width=1920)`,f]);console.log('wrote',f)}})();
