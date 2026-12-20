/* スライドの図：根拠を主にした配置の型（slide-patterns）で使う小さな図。
 * mark … 丸の中の番号。図の読みどころと、右の読み取りの行を結ぶ。値 text・color（塗りの色の名前）
 * num  … 揃えて置く数値。値 text・unit・color・align。箱の高さが文字の高さになる
 * frame … 図の一部を囲む枠（拡大の型で、全体の図のどこを拡大したかを示す）。値 color
 * leader … 図の点（x1,y1 に点）から名札・注記（x2,y2）への引き出し線。値は枠の中の px（w・h は枠の大きさ）
 * svgraw … 手で描いた SVG をそのまま置く（corefig の拡大図の中身）。値 svg（SVG の文字列）。組み立ての 2s で箱・線・文字に分かれる
 * あわせて、型のレイアウト（p-evidence など）を編集画面の「レイアウト ▾」の一覧に足す */
(function(){
 const em=s=>[...String(s)].reduce((a,c)=>a+(/[0-9]/.test(c)?.58:/[%％]/.test(c)?.82:/[mwMW]/.test(c)?.92:/[A-Z]/.test(c)?.7:/[a-z]/.test(c)?.6:/[\s]/.test(c)?.28:/[.,:〜~\-−+]/.test(c)?.4:1),0);
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 VK.figs.mark={label:'番号の丸',w:40,h:40,params:{text:'1',color:'acc'},labels:{text:'番号',color:'色'},
  render:p=>'<svg viewBox="0 0 40 40" style="width:100%;height:100%;overflow:visible"><circle cx="20" cy="20" r="18" fill="'+VK.col(p.color||'acc')+'" stroke="'+VK.col('bg')+'" stroke-width="2.5"/><text x="20" y="27" text-anchor="middle" font-size="21" font-weight="700" fill="'+VK.col('bg')+'" style="font-family:var(--vk-font)">'+esc(p.text)+'</text></svg>'};
 VK.figs.num={label:'数値',w:300,h:80,params:{text:'90',unit:'',color:'fg',align:'left'},labels:{text:'数値',unit:'単位',color:'色',align:'寄せ'},
  render:p=>{const u=p.unit?String(p.unit):'';const W=Math.max(1,(em(p.text)+(u?em(u)*.45+.15:0)))*100;
   const pa={left:'xMinYMid',center:'xMidYMid',right:'xMaxYMid'}[p.align]||'xMinYMid';
   return '<svg viewBox="0 0 '+W.toFixed(0)+' 100" preserveAspectRatio="'+pa+' meet" style="width:100%;height:100%;overflow:visible">'+
    '<text x="0" y="86" font-size="100" font-weight="700" fill="'+VK.col(p.color||'fg')+'" style="font-family:var(--vk-font);font-variant-numeric:tabular-nums">'+esc(p.text)+
    (u?'<tspan font-size="45" dx="10" font-weight="500" fill="'+VK.col('mute')+'">'+esc(u)+'</tspan>':'')+'</text></svg>'}};
 VK.figs.svgraw={label:'SVG の図',w:400,h:240,params:{svg:''},labels:{},
  render:p=>String(p.svg||'').replace(/<svg\b(?![^>]*style=)/,'<svg style="width:100%;height:100%"')};
 VK.figs.frame={label:'囲みの枠',w:200,h:120,params:{color:'acc'},labels:{color:'色'},
  render:p=>'<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="width:100%;height:100%;overflow:visible"><rect x="0" y="0" width="100" height="100" fill="none" stroke="'+VK.col(p.color||'acc')+'" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>'};
 VK.figs.leader={label:'引き出し線',w:120,h:60,params:{x1:6,y1:54,x2:114,y2:6,w:120,h:60,color:'fg'},labels:{color:'色'},
  render:p=>'<svg viewBox="0 0 '+p.w+' '+p.h+'" style="width:100%;height:100%;overflow:visible"><line x1="'+p.x1+'" y1="'+p.y1+'" x2="'+p.x2+'" y2="'+p.y2+'" stroke="'+VK.col(p.color||'fg')+'" stroke-width="1.6"/><circle cx="'+p.x1+'" cy="'+p.y1+'" r="5.5" fill="'+VK.col('acc')+'" stroke="'+VK.col('bg')+'" stroke-width="2"/></svg>'};
 /* 数値の桁を揃える（表の数値・本文の数値） */
 if(typeof document!=='undefined'&&!document.getElementById('vk-pat-css')){const st=document.createElement('style');st.id='vk-pat-css';st.textContent='.vk-s .el .tx,.vk-s table.tb td{font-variant-numeric:tabular-nums}';document.head.append(st)}
 /* 型のレイアウト：表題・図・読み取り・出典の枠と、表題の下の印・出典の上の罫 */
 const T={ph:'title',x:64,y:40,w:1152,h:92,size:'lead',bold:true,valign:'middle',hint:'このページの結論を 1 文で（副題は付けない）'};
 const SRC={ph:'source',x:64,y:634,w:1152,h:30,size:'note',color:'mute',valign:'middle',hint:'出典　資料名 ／ n ／ 期間・条件'};
 const DECO=[{k:'rect',x:64,y:140,w:56,h:5,fill:'acc'},{k:'rect',x:64,y:625,w:1152,h:1.5,fill:'line'}];
 const F=(ph,x,y,w,h,hint)=>({ph,type:'ph',x,y,w,h,hint:hint||'図を入れる\n（ダブルクリック）'});
 const B=(ph,x,y,w,h,hint,o)=>Object.assign({ph,x,y,w,h,size:'small',list:true,hint},o||{});
 const L={
  'p-scene':['型：入口の図＋見どころ',[F('figure',64,164,760,448,'対象の人・物・場所の絵（anatomy-bio・scene3d・bio-micro・anatomy）'),B('body',864,164,352,448,'見どころ（3 つまで）。番号の丸を絵の上に置く')]],
  'p-scene-wide':['型：横長の入口の図＋見どころ',[F('figure',64,164,1152,300),B('body',64,488,1152,124,'見どころ（3 つまで）')]],
  'p-case':['型：個別の例＋読み取り',[F('figure',64,164,760,448,'良い例・中央・悪い例（kit/dataplots の fig_cases）'),B('body',864,164,352,448,'読み取り。出典の帯に選び方と n')]],
  'p-case-wide':['型：横長の個別の例＋読み取り',[F('figure',64,164,1152,300),B('body',64,488,1152,124,'読み取り。出典の帯に選び方と n')]],
  'p-evidence':['型：図＋読み取り',[F('figure',64,164,760,448),B('body',864,164,352,448,'読み取り（3 つまで、1 つ 40 字まで）。番号の丸を図の読みどころに置く')]],
  'p-evidence-wide':['型：横長の図＋読み取り',[F('figure',64,164,1152,300),B('body',64,488,1152,124,'読み取り（3 つまで）')]],
  'p-figures':['型：数値と条件＋図',[B('body',64,164,470,448,'数値｜単位｜何の値か｜条件（大きな数値は「数値」の図で）'),F('figure',574,164,642,448)]],
  'p-pair':['型：同じ目盛りの 2 図',[F('figure',64,216,556,286,'図 A（目盛りを B とそろえる）'),F('figure2',660,216,556,286,'図 B'),B('body',64,518,556,94,'A の読み取り'),B('body2',660,518,556,94,'B の読み取り')]],
  'p-zoom':['型：図の一部の拡大',[F('figure',64,204,560,408,'全体の図'),F('zoom',672,204,544,300,'拡大した部分'),B('body',672,528,544,84,'拡大で分かること')]],
  'p-flow':['型：段と弱いところ',[B('body',64,164,1152,448,'段の名前｜見るもの｜弱いところ（原稿の flow 型で組むと横に並ぶ）')]],
  'p-matrix':['型：比べる表',[B('body',64,164,1152,448,'項目と観点の表。推す行を 1 つだけ色で示す',{list:false})]],
  'p-table':['型：条件と n の結果表',[B('body',64,164,1152,448,'条件・n・値の表。数値は右に揃える',{list:false})]],
  'p-summary':['型：結論・根拠・参照',[B('body',64,164,1152,448,'結論｜根拠の数値｜参照ページ')]],
  'p-limits':['型：分かっていること／まだのこと',[B('body',64,214,552,398,'分かっていること'),B('body2',664,214,552,398,'まだ確かめていないこと')]]};
 Object.keys(L).forEach(k=>{if(!VK.layouts[k])VK.layouts[k]={name:L[k][0],ph:[T].concat(L[k][1],k==='p-summary'||k==='p-limits'||k==='p-flow'?[]:[SRC]),deco:k==='p-summary'||k==='p-limits'||k==='p-flow'?DECO.slice(0,1):DECO,foot:true}});
})();
