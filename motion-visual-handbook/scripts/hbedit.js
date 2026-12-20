/* hbedit.js — ページをその場で直す編集モード（motion-visual-handbook。見た目は hbedit.css）。build.mjs がテンプレートの最後に入れる。
 * handbook 以外のページ（レポートなど）には、先に window.HB_CONFIG で場所の決まりを渡す（下の CFG。scripts/hbedit_report.js が例）。
 * ページは source.md と figs.js から毎回描き直すので、直したことは「操作の記録」（#hb-edits の JSON）として持ち、描いたあとに順に当て直す。
 * - 文章：見出し・段落・箇条書き・表のマス・図の題と説明を、その場で直す（Enter で段落を分ける、Shift+Enter で改行）
 * - 図の部品：図（SVG）の箱・文字・線・矢印を選んで、動かす・大きさ・文字・色・重ね順・複製・削除。箱・文字・矢印を足す
 *   1 回目のクリックでまとまり（グループ）、もう一度クリックで中の部品（PowerPoint と同じ）。Esc で 1 つ上のまとまりへ
 * - 並べ替え：節・段落・図・表を ↑↓・複製・削除。段落・見出し・箇条書き・注記・画像・白紙の図を足す
 * - 保存：直した HTML（記録を埋め込む。開くと同じ見た目になる）と、変更の記録（JSON。Claude に渡すと source.md・figs.js に反映できる）
 * - 上書き保存（Ctrl+S）：overwrite.js（window.VKOW。build.mjs・add_hbedit.py がこのファイルの前に入れる）で、Claude のページなら同じ URL の新しい版に、
 *   Chrome・Edge で開いた手元のファイルなら同じファイルに書き戻す。どちらも使えない所ではダウンロード。VKOW が無い古いページもダウンロード
 * - 公開に保存（db、前の方式。上書き保存が使えないときだけ出る）：公開した Artifact の db（コレクション edits、ドキュメント hb.<docId>）に記録を 1 件書く。開いた人全員に直した見た目で出る。
 *   使えるのは db・user を宣言して公開したときの Editor 以上だけ。無ければ何も出ない（HTML・JSON の保存は変わらない）
 * - 幅の 3 段切替（狭・標準・広）：道具帯のボタン、Alt+1／2／3。本文の幅を --hb-doc-w で切り替える（widthTarget）。選んだ幅は localStorage と、保存 HTML の data-hb-width に残す
 * - E キーで編集に入る（入力欄の外で）。#edit を付けて開いても入る
 */
(function(){
'use strict';
/* 書き出す HTML に入れる、元のページのスクリプト：#hb-snap の後ろから、このスクリプト自身まで。読み込みの最中に控える
   （保存のときに画面から拾うと、Claude の画面が後から差し込むスクリプトまで入るため） */
const ME=document.currentScript,AFTER=(()=>{const sn=document.getElementById('hb-snap');if(!ME||!sn)return null;const out=[];let on=false;
 for(const n of document.body.children){if(n===sn){on=true;continue}if(on&&/^(SCRIPT|TEMPLATE)$/.test(n.tagName)&&n.id!=='hb-edits')out.push(n.outerHTML);if(n===ME)break}return out})();
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
/* 場所の決まり。handbook は既定のまま。page＝編集の対象の範囲、content＝並べ替えの対象にする範囲（節・段落…）、
   text＝その場で直す文の要素、unit＝並べ替え・複製・削除の塊、notext＝直さない所、big＝節のような大きな塊（複製しない・＋は最後に足す）、
   dyn＝スクリプトが中身を書き換える入れ物（その中は直さない）、atoms＝文の中の動かせない部品（数式など）、nodup＝複製できない塊、
   kinds＝塊の呼び名 [[selector,名]…]、figs＝図（SVG の部品）の編集を出すか、img＝画像を足すときの図の HTML を返す関数、docId＝公開に保存の文書 ID、
   widthTarget＝幅の 3 段切替で max-width を変える要素（セレクタ。既定は content の親。親が body なら content 自身）、widthNarrow＝「狭」の幅 px（既定 760）、
   widthInner＝本文の中で自前の max-width を持つ要素（セレクタ。幅を切り替えている間は上限を外して、本文に追従させる）。handbook の #content は自動 */
const CFG=Object.assign({page:'#page',content:'#content',
 text:'h1,h2,h3,h4,h5,p,li,td,th,figcaption,dt,dd,.viz-title,.box-title,.lead,.pre,.fields .val',
 unit:'section.sec,article.phase,figure,.table-wrap,p,ul,ol,li,blockquote,h3,h4,aside.box,.quiz,details',
 notext:'svg,pre,.code-bar,button,.toc,.phase-no,.viz-no,.math,.hb-ui,script,style,template,iframe,.ext-fig .viz-body',
 big:'section.sec,article.phase',dyn:'',atoms:'',nodup:'',kinds:[],figs:true,img:null,docId:'',db:true,widthTarget:'',widthNarrow:760,widthInner:''},window.HB_CONFIG||{});
const pick=x=>typeof x==='string'?$(x):x;
const page=pick(CFG.page),content=pick(CFG.content);if(!page||!content||window.__hbEdit)return;window.__hbEdit=true;
const inContent=n=>!!n.closest(CFG.content);
const NS='http://www.w3.org/2000/svg';
let editing=false,last=null,actFig=null,sp=null,chain=[],dragS=null;
const isMac=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent),CTRL=isMac?'⌘':'Ctrl';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const h=(t,c,html)=>{const e=document.createElement(t);if(c)e.className=c;if(html!=null)e.innerHTML=html;return e};
const ser=n=>{if(!n.querySelector('[contenteditable]'))return n.innerHTML;const c=n.cloneNode(true);c.querySelectorAll('[contenteditable]').forEach(x=>x.removeAttribute('contenteditable'));return c.innerHTML};
const plain=n=>(n.innerText!=null?n.innerText:n.textContent).replace(/​/g,'').replace(/[ \t]+\n/g,'\n').trim();

/* ── 番号を振る：描いた直後の並びで、文章の塊（data-hb）と図の部品（data-hp）に番号を振る。記録はこの番号で場所を指す ── */
const TEXT=CFG.text,UNIT=CFG.unit,NOTEXT=CFG.notext;
const isDyn=n=>!!CFG.dyn&&!!n.closest(CFG.dyn);
const isText=n=>n.matches(TEXT)&&!n.closest(NOTEXT)&&!isDyn(n)&&!n.querySelector('p,ul,ol,div,table,figure,h1,h2,h3,h4,li,blockquote');
const isUnit=n=>n.matches(UNIT)&&!n.closest('svg,pre,.toc,.hb-ui,td,th,.viz-head,.code-bar')&&inContent(n)&&!isDyn(n);
const isBig=n=>!!CFG.big&&n.matches(CFG.big);
const noDup=n=>isBig(n)||!!n.querySelector('canvas,iframe,input,select,textarea')||n.matches('canvas,iframe,input,select,textarea')||(!!CFG.nodup&&(n.matches(CFG.nodup)||!!n.querySelector(CFG.nodup)));
let k=0;
$$(TEXT+','+UNIT,page).forEach(n=>{if(isText(n)||isUnit(n))n.dataset.hb='b'+(k++)});
const stampSvg=(f,pre)=>{let i=0;$$('.viz-body svg',f).forEach(svg=>{svg.setAttribute('data-hp',pre+':r'+i);svg.querySelectorAll('*').forEach(n=>n.setAttribute('data-hp',pre+':'+(i++)))})};
if(CFG.figs)$$('figure.viz',page).forEach(f=>{if(f.dataset.hb&&!f.classList.contains('ext-fig'))stampSvg(f,f.dataset.hb)});
/* 元の姿の目印：番号を振った直後の文章の並びのハッシュ。公開に保存した記録が、今のページ用かを確かめる */
const fnv=s=>{let x=0x811c9dc5;for(let i=0;i<s.length;i++){x=(x^s.charCodeAt(i))>>>0;x=Math.imul(x,16777619)>>>0}return('00000000'+x.toString(16)).slice(-8)};
const SIG=fnv($$('[data-hb]',page).map(n=>n.tagName+(n.textContent||'').replace(/\s+/g,' ').trim().slice(0,40)).join('|'));
/* 番号を振り終えた。待たせていた図の置き直し（テンプレートの promote）を動かす */
if(window.__hbWait){window.__hbWait=false;if(window.__hbPromote)window.__hbPromote()}
const B=id=>page.querySelector('[data-hb="'+id+'"]'),P=id=>page.querySelector('[data-hp="'+id+'"]');

/* ── 記録と、取り消し ── */
const logEl=$('#hb-edits');let LOG=[];try{LOG=JSON.parse(logEl&&logEl.textContent||'[]')}catch(e){LOG=[]}
let undoS=[],redoS=[],dirty=false,nid=0;LOG.forEach(o=>{const m=JSON.stringify(o).match(/"n(\d+)/g);(m||[]).forEach(x=>nid=Math.max(nid,+x.slice(2)+1))});
const newId=()=>'n'+(nid++);
const outer=n=>(n.parentNode&&n.parentNode.getAttribute&&n.parentNode.getAttribute('data-hbw'))?n.parentNode:n;
function wrap(n){const p=n.parentNode;if(p.getAttribute&&p.getAttribute('data-hbw'))return p;const g=document.createElementNS(NS,'g');g.setAttribute('data-hbw',n.getAttribute('data-hp'));p.insertBefore(g,n);g.appendChild(n);return g}
function restamp(root,nb){/* 複製したものに新しい番号を振る（id は外す：目次や飛び先が重ならないように） */
 if(root.removeAttribute){root.removeAttribute('id')}let j=0,i=0;
 if(root.dataset&&root.dataset.hb!==undefined)root.dataset.hb=nb;
 root.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
 root.querySelectorAll('[data-hb]').forEach(x=>x.dataset.hb=nb+'.'+(j++));
 if(root.getAttribute&&root.getAttribute('data-hp'))root.setAttribute('data-hp',nb);
 root.querySelectorAll('[data-hp]').forEach(x=>x.setAttribute('data-hp',nb+':'+(i++)));
 root.querySelectorAll('[data-hbw]').forEach(x=>x.setAttribute('data-hbw',x.firstElementChild?x.firstElementChild.getAttribute('data-hp'):''))}
const tocLi=sec=>sec&&sec.id?[...$$('#toc-list>li[data-sec="'+sec.id+'"]'),...$$('#toc-dots>li[data-sec="'+sec.id+'"]')]:[];
const SHAPES='rect,circle,ellipse,path,line,polyline,polygon,text,tspan,use,image';
function shapesOf(n,k){const all=n.matches(SHAPES)?[n]:[...n.querySelectorAll(SHAPES)];return all.filter(x=>{const tx=/^(text|tspan)$/i.test(x.tagName);if(k==='tfill')return tx&&x.tagName.toLowerCase()==='text';if(tx)return false;
  const v=x.getAttribute(k)||getComputedStyle(x)[k==='fill'?'fill':'stroke'];return v&&v!=='none'})}
function ensureMarker(svg,c){const id='hb-arr-'+c.replace(/[^a-z0-9]/gi,'');if(svg.querySelector('#'+id))return id;let d=svg.querySelector(':scope>defs');if(!d){d=document.createElementNS(NS,'defs');svg.prepend(d)}
 d.insertAdjacentHTML('beforeend','<marker id="'+id+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--'+c+')"/></marker>');return id}
/* 塊のすぐ後ろに続くスクリプト・スタイル（その塊を動かす・消すとき、一緒に動かす。再生のとき、スクリプトが塊より前で動かないように） */
const ATT=/^(SCRIPT|STYLE)$/;
function grp(n){const g=[n];for(let x=n.nextElementSibling;x&&ATT.test(x.tagName);x=x.nextElementSibling)g.push(x);return g}
/* 1 つの操作を当てる。戻り値は「元に戻す」関数（当てられなければ null） */
function apply(o){
 switch(o.t){
 case 'multi':{const us=o.ops.map(apply);if(us.some(u=>!u)){us.reverse().forEach(u=>u&&u());return null}return ()=>us.slice().reverse().forEach(u=>u())}
 case 'html':{const n=B(o.b);if(!n)return null;const pv=n.innerHTML;n.innerHTML=o.v;syncToc(n);return ()=>{n.innerHTML=pv;syncToc(n)}}
 case 'badd':{const r=o.after?B(o.after):null;const par=o.into?B(o.into)||$(o.into):null;if(!r&&!par)return null;const t=document.createElement('template');t.innerHTML=o.html;const n=t.content.firstElementChild;if(!n)return null;
  if(r)r.after(n);else par.prepend(n);prep(n);renum();return ()=>{n.remove();renum()}}
 case 'bdel':{const n=B(o.b);if(!n)return null;const g=grp(n),p=n.parentNode,nx=g[g.length-1].nextSibling,tl=tocLi(n).map(l=>[l,l.parentNode,l.nextSibling]);g.forEach(x=>x.remove());tl.forEach(([l])=>l.remove());renum();
  return ()=>{g.forEach(x=>p.insertBefore(x,nx));tl.forEach(([l,lp,ln])=>lp.insertBefore(l,ln));renum()}}
 case 'bdup':{const n=B(o.b);if(!n||noDup(n))return null;const c=n.cloneNode(true);restamp(c,o.nb);n.after(c);prep(c);renum();return ()=>{c.remove();renum()}}
 case 'bmove':{const n=B(o.b);if(!n)return null;const g=grp(n);let s=o.d<0?n.previousElementSibling:g[g.length-1].nextElementSibling;while(s&&ATT.test(s.tagName))s=o.d<0?s.previousElementSibling:s.nextElementSibling;
  if(!s||!s.dataset.hb)return null;const p=n.parentNode,nx=g[g.length-1].nextSibling,gs=grp(s);
  if(o.d<0)gs[0].before(...g);else gs[gs.length-1].after(...g);const tl=tocLi(n),ts=tocLi(s);tl.forEach((l,i)=>{const m=ts[i];if(m){if(o.d<0)m.before(l);else m.after(l)}});renum();
  return ()=>{g.forEach(x=>p.insertBefore(x,nx));tl.forEach((l,i)=>{const m=ts[i];if(m){if(o.d<0)m.after(l);else m.before(l)}});renum()}}
 case 'sxf':{const n=P(o.n);if(!n)return null;const w=wrap(n);const pv=w.getAttribute('transform');w.setAttribute('transform',o.v);return ()=>{if(pv)w.setAttribute('transform',pv);else w.removeAttribute('transform')}}
 case 'stxt':{const n=P(o.n);if(!n)return null;const pv=n.textContent;n.textContent=o.v;return ()=>{n.textContent=pv}}
 case 'sline':{const n=P(o.n);if(!n)return null;const ks=['x1','y1','x2','y2'],pv=ks.map(q=>n.getAttribute(q));ks.forEach((q,i)=>n.setAttribute(q,o.v[i]));return ()=>ks.forEach((q,i)=>n.setAttribute(q,pv[i]))}
 case 'sattr':{const n=P(o.n);if(!n)return null;const ts=shapesOf(n,o.k);if(!ts.length)return null;const key=o.k==='tfill'?'fill':o.k;
  const pv=ts.map(x=>[x,x.getAttribute(key),x.getAttribute('marker-end'),x.getAttribute('marker-start')]);
  ts.forEach(x=>{x.setAttribute(key,o.v);if(key==='stroke'&&/hb-arr-/.test(x.getAttribute('marker-end')||'')){const svg=x.ownerSVGElement;const c=(o.v.match(/--([\w-]+)/)||[])[1];if(c)x.setAttribute('marker-end','url(#'+ensureMarker(svg,c)+')')}});
  return ()=>pv.forEach(([x,v,me])=>{if(v==null)x.removeAttribute(key);else x.setAttribute(key,v);if(me)x.setAttribute('marker-end',me)})}
 case 'sdel':{const n=P(o.n);if(!n)return null;const t=outer(n),p=t.parentNode,nx=t.nextSibling;t.remove();return ()=>p.insertBefore(t,nx)}
 case 'sdup':{const n=P(o.n);if(!n)return null;const t=outer(n);const c=t.cloneNode(true);const inner=c.getAttribute&&c.getAttribute('data-hbw')?c.firstElementChild:c;restamp(inner,o.nn);t.after(c);const w=c!==inner?c:wrap(inner);w.setAttribute('data-hbw',o.nn);
  const m=(w.transform.baseVal.consolidate()||{matrix:new DOMMatrix()}).matrix;w.setAttribute('transform',mstr(new DOMMatrix().translate(o.dx||12,o.dy||12).multiply(DOMMatrix.fromMatrix(m))));return ()=>outer(inner).remove()}
 case 'sadd':{const f=B(o.f);const svg=f&&$('.viz-body svg',f);if(!svg)return null;if(o.mk)ensureMarker(svg,o.mk);svg.insertAdjacentHTML('beforeend',o.html);const n=svg.lastElementChild;return ()=>n.remove()}
 case 'sorder':{const n=P(o.n);if(!n)return null;const t=outer(n),p=t.parentNode,nx=t.nextSibling;if(o.d==='front')p.appendChild(t);else{const first=[...p.children].find(x=>!/^(defs|style|title|desc)$/i.test(x.tagName));p.insertBefore(t,first)}return ()=>p.insertBefore(t,nx)}
 }return null}
const mstr=m=>'matrix('+[m.a,m.b,m.c,m.d,m.e,m.f].map(v=>Math.round(v*1000)/1000).join(' ')+')';
function syncToc(n){const sec=n.closest&&n.closest('.sec-head')&&n.closest('section.sec');if(!sec||n.tagName!=='H2')return;const t=(n.firstChild&&n.firstChild.textContent||'').trim();tocLi(sec).forEach(l=>{const a=$('a',l);if(!a)return;const tip=$('.tip',a);if(tip)tip.textContent=t;else{const sp=[...a.childNodes].reverse().find(x=>x.nodeType===3||x.tagName==='SPAN');if(sp&&sp.nodeType===3)sp.textContent=t}})}
/* 図の番号を振り直す（テンプレートの numberFigs と同じ数え方） */
function renum(){const cnt={};$$('.viz .viz-no',page).forEach(e=>{const l=e.closest('.viz').dataset.lab||'図';cnt[l]=(cnt[l]||0)+1;e.textContent=l+' '+cnt[l]})}
function prep(n){if(!editing)return;const ts=n.matches&&isText(n)?[n]:[];$$('[data-hb]',n).forEach(x=>{if(isText(x))ts.push(x)});ts.forEach(x=>setCE(x,true))}
/* 記録を当て直す（開いたとき） */
const DB={r:null,doc:'hb.'+(CFG.docId||page.dataset.docid||'doc'),stale:false,from:''};
let booted=false;
function boot(ops,from){if(booted)return;booted=true;DB.from=from||'';let miss=0;
 ops.forEach(o=>{const m=JSON.stringify(o).match(/"n(\d+)/g);(m||[]).forEach(x=>nid=Math.max(nid,+x.slice(2)+1))});
 LOG=ops.filter(o=>{const u=apply(o);if(!u)miss++;else undoS.push({o,u});return !!u});/* 保存したときの変更も、取り消せるように積んでおく */
 if(miss)console.warn('hbedit: 当てられなかった変更 '+miss+' 件（本文や図を作り直したため）');try{syncTools()}catch(e){}}
/* 公開に保存の記録を読む（db・user を宣言して公開したページだけ）。無い・使えない・元のページと合わない → null */
async function dbInit(){const cl=window.claude;if(!CFG.db||!cl||!cl.use)return null;let db=null,user=null;try{db=await cl.use('db')}catch(e){}if(!db)return null;try{user=await cl.use('user')}catch(e){}
 const r={coll:db.collection('edits'),can:false,uid:null};try{r.can=user?!!(await user.canEdit()):false}catch(e){}try{r.uid=user&&user.id?await user.id():null}catch(e){}DB.r=r;
 try{const d=await r.coll.doc(DB.doc).get();if(d.exists){const x=d.data()||{};if(x.base===SIG)return JSON.parse(x.ops);DB.stale=true}}catch(e){}return null}
if(CFG.db&&window.claude&&window.claude.use){const embedded=LOG.slice();LOG=[];let t0=setTimeout(()=>boot(embedded),3000);dbInit().then(ops=>{clearTimeout(t0);boot(ops||embedded,ops?'db':'')},()=>{clearTimeout(t0);boot(embedded)})}else{const embedded=LOG.slice();LOG=[];boot(embedded)}

/* ── 幅の 3 段切替（狭・標準・広）：html の data-hb-width="narrow|wide"（標準は無し）。CSS（hbedit.css）が --hb-doc-w を読んで、
   widthTarget の要素（data-hb-wt）の max-width を変える。目次などの横の列（side）は、標準の状態で測って足す。選んだ幅は localStorage、保存 HTML には属性で残す ── */
const WID=(()=>{const AT='data-hb-width',root=document.documentElement,KEY='hb-width:'+(CFG.docId||page.dataset.docid||'doc');
 const ok=v=>v==='narrow'||v==='wide'?v:'standard';
 const cEls=typeof CFG.content==='string'?$$(CFG.content):[content];
 let tg=[];if(CFG.widthTarget){try{tg=$$(CFG.widthTarget)}catch(e){}}
 /* 既定：content の親。親が grid・flex の子（目次の列と並ぶ本文の列）なら、その外側（列を持つ入れ物）を対象にして、本文の列（親）を側の列の測りに使う */
 const colOf=new Map(),dsp=e=>getComputedStyle(e).display;
 if(!tg.length)tg=[...new Set(cEls.map(c=>{const p=c.parentElement;if(!p||/^(BODY|HTML)$/.test(p.tagName))return c;
  const g=p.parentElement;if(g&&!/^(BODY|HTML)$/.test(g.tagName)&&/grid|flex/.test(dsp(g))){colOf.set(g,p);return g}return p}))];
 const pairs=tg.map(t=>[t,colOf.get(t)||(t.contains(content)&&t!==content?content:cEls.find(c=>c!==t&&t.contains(c))||null)]);
 pairs.forEach(([t,c])=>{t.setAttribute('data-hb-wt','');if(c){c.setAttribute('data-hb-wc','');if(colOf.has(t))cEls.forEach(x=>{if(c.contains(x))x.setAttribute('data-hb-wc','')})}});
 if(CFG.widthInner){try{$$(CFG.widthInner).forEach(e=>e.setAttribute('data-hb-wc',''))}catch(e){}}
 const w=n=>n.getBoundingClientRect().width;
 let cur=ok(root.getAttribute(AT));
 if(!root.hasAttribute(AT)){try{cur=ok(localStorage.getItem(KEY))}catch(e){}}
 const meas=()=>{const keep=root.getAttribute(AT);root.removeAttribute(AT);const sb=Math.max(0,window.innerWidth-root.clientWidth);
  const p=pairs[0],std=p?w(p[1]||p[0]):760;root.setAttribute('data-hb-m','');const side=p&&p[1]?Math.max(0,w(p[0])-w(p[1])):0;root.removeAttribute('data-hb-m');
  if(keep)root.setAttribute(AT,keep);
  const nw=Math.max(480,Math.min(CFG.widthNarrow||760,Math.round(std)-64));
  root.style.setProperty('--hb-side',Math.round(side)+'px');root.style.setProperty('--hb-narrow',nw+'px');root.style.setProperty('--hb-sbw',sb+'px')};
 const btns=[];
 const sync=()=>btns.forEach(([b,v])=>b.setAttribute('aria-pressed',String(v===cur)));
 /* 計算して描く図（canvas）は、resize で描き直すものが多い。幅を変えたら、レイアウトが決まってから resize を知らせる */
 const redraw=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>window.dispatchEvent(new Event('resize'))));
 const set=(v,user)=>{v=ok(v);cur=v;if(v==='standard')root.removeAttribute(AT);else{root.setAttribute(AT,v);meas()}
  if(user){try{localStorage.setItem(KEY,v)}catch(e){}}sync();redraw()};
 let raf=0;const again=()=>{if(cur==='standard'||raf)return;raf=requestAnimationFrame(()=>{raf=0;meas()})};
 window.addEventListener('resize',again);window.addEventListener('load',again);document.addEventListener('click',again);
 set(cur,false);window.addEventListener('load',()=>{if(cur!=='standard')redraw()});
 return{get:()=>cur,set:v=>set(v,true),btns,sync}})();
document.addEventListener('keydown',ev=>{if(!ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.isComposing)return;const v={Digit1:'narrow',Digit2:'standard',Digit3:'wide'}[ev.code];if(!v)return;
 const q=ev.target;if(q&&(q.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(q.tagName)))return;ev.preventDefault();WID.set(v)});

/* ── 画面：編集ボタン・道具の帯・浮かぶ帯 ── */
const go=h('button','hb-go hb-ui','編集');go.type='button';go.title='この資料をその場で直す（文章・図の部品・並べ替え）';document.body.append(go);
const bar=h('div','hb-bar hb-ui');bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','資料の編集');bar.hidden=true;
const live=h('div','hb-ui');live.setAttribute('aria-live','polite');live.style.cssText='position:absolute;left:-9999px';document.body.append(bar,live);
const B_=(t,l,f,cls)=>{const b=h('button','hb-btn'+(cls?' '+cls:''),t);b.type='button';b.title=l;b.setAttribute('aria-label',l.replace(/（.*）/,''));b.onclick=f;bar.append(b);return b};
const SEP=()=>bar.append(h('span','sep'));
B_('編集を終える','編集を終える（Esc を 2 回）',()=>stop(),'pri');SEP();
const bU=B_('↶','元に戻す（'+CTRL+'+Z）',()=>undo()),bR=B_('↷','やり直し（'+CTRL+'+Y）',()=>redo());SEP();
B_('＋ 段落','選んだ所の後ろに段落を足す',()=>addBlock('p'));B_('＋ 見出し','見出しを足す',()=>addBlock('h3'));B_('＋ 箇条書き','箇条書きを足す',()=>addBlock('ul'));B_('＋ 注記','注記（引用の枠）を足す',()=>addBlock('blockquote'));
B_('＋ 画像','画像を足す（ファイルを選ぶ）',()=>fileIn.click());if(CFG.figs)B_('＋ 白紙の図','箱と矢印を描く白紙の図を足す',()=>addBlock('fig'));SEP();
const figLbl=h('span','lbl','図：');if(CFG.figs)bar.append(figLbl);
const fA=B_('箱','図に箱を足す',()=>addPart('box')),fT=B_('文字','図に文字を足す',()=>addPart('text')),fW=B_('矢印','図に矢印を足す',()=>addPart('arrow'));
const fC=B_('色 ▾','塗り・線・文字の色',ev=>colorMenu(ev.currentTarget)),fO=B_('重ね ▾','前面・背面',ev=>menu(ev.currentTarget,[{t:'最前面へ',f:()=>order('front')},{t:'最背面へ',f:()=>order('back')}])),
 fD=B_('複製','部品を複製（'+CTRL+'+D）',()=>dupPart()),fX=B_('削除','部品を削除（Delete）',()=>delPart());
if(CFG.figs)SEP();else[fA,fT,fW,fC,fO,fD,fX].forEach(b=>b.remove());
{const g=h('span','hb-wgrp');g.append(h('span','lbl','幅：'));bar.append(g);
 [['narrow','狭','読み物向けの幅（約 760px）'],['standard','標準','このページの今の幅'],['wide','広','ほぼ全幅（余白 24px）']].forEach((x,i)=>{const b=B_(x[1],'幅：'+x[1]+'（'+x[2]+'。Alt+'+(i+1)+'）',()=>{WID.set(x[0]);say('幅：'+x[1])},'hb-wbtn');b.setAttribute('aria-label','幅：'+x[1]);g.append(b);WID.btns.push([b,x[0]])});WID.sync();SEP()}
/* 上書きの先の呼び名（保存メニューの一行目） */
const owWhere=()=>{const w=window.VKOW?VKOW.where():'download';return w==='art'?'このページ（新しい版）':w==='file'?'開いているファイル':w==='wait'?'準備中':'ダウンロード'};
const owLost=()=>{if(!window.VKOW)return null;const p=VKOW.pending('hb');if(!p)return null;if(p.data===JSON.stringify(LOG)){VKOW.dropPending('hb');return null}return p};
B_('保存 ▾','保存（'+CTRL+'+S で上書き保存）',ev=>menu(ev.currentTarget,[{lb:'直した内容：'+LOG.length+' 件'+(DB.from==='db'?'（公開の保存を読み込み済み）':'')},{t:'上書き保存（'+owWhere()+'）　'+CTRL+'+S',f:()=>save('html')},{t:'HTML をダウンロード（別のファイルとして）',f:()=>save('dl')},
 ...(window.VKOW&&VKOW.where()==='file'?[{t:'上書きするファイルを選び直す',f:async()=>{await VKOW.resetFile();save('html')}}]:[]),
 ...(owLost()?[{t:'保存できなかった内容をコピー（'+JSON.parse(owLost().data).length+' 件）',f:()=>save('lost')}]:[]),{t:'変更の記録（JSON）を保存',f:()=>save('json')},{t:'変更の記録をコピー（チャットに貼る）',f:()=>save('copy')},
 ...(DB.r&&DB.r.can&&!(window.VKOW&&VKOW.where()==='art')?[{lb:'公開ページ（開いた人全員に見える）'},{t:'公開に保存',f:()=>dbSave()},{t:'公開の保存を消して元に戻す',f:()=>dbClear()}]:[])]));
B_('?','操作の一覧（?）',()=>help());
const msg=h('span','hb-msg');msg.setAttribute('role','status');bar.append(msg);
const say=t=>{msg.textContent=t;live.textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>msg.textContent='',5000)};
const fileIn=h('input');fileIn.type='file';fileIn.accept='image/*';fileIn.hidden=true;fileIn.className='hb-ui';document.body.append(fileIn);
fileIn.onchange=()=>{const f=fileIn.files[0];fileIn.value='';if(f)addImage(f)};
const flt=h('div','hb-float hb-ui');flt.hidden=true;document.body.append(flt);
const selBox=h('div','hb-sel hb-ui');selBox.hidden=true;const grpBox=h('div','hb-sel grp hb-ui');grpBox.hidden=true;document.body.append(grpBox,selBox);

/* ── 編集の出し入れ ── */

function setCE(n,on){if(on){n.setAttribute('contenteditable',ceMode());n.spellcheck=false;if(CFG.atoms)$$(CFG.atoms,n).forEach(a=>a.setAttribute('contenteditable','false'))}else n.removeAttribute('contenteditable')}
let CEM=null;function ceMode(){if(CEM)return CEM;const t=document.createElement('div');t.contentEditable='plaintext-only';return CEM=t.contentEditable==='plaintext-only'?'plaintext-only':'true'}
const barRO=new ResizeObserver(()=>document.body.style.setProperty('--hb-bar',bar.offsetHeight+'px'));barRO.observe(bar);
function start(){if(editing)return;editing=true;document.body.classList.add('hb-editing');bar.hidden=false;go.hidden=true;$$('[data-hb]',page).forEach(n=>{if(isText(n))setCE(n,true)});syncTools();say(DB.stale?'公開の保存は、元のページが変わったため使っていません':CFG.figs?'編集中：文字はクリックして直す。図は部品をクリック。? で操作の一覧':'編集中：文字はクリックして直す。? で操作の一覧');}
function stop(){if(!editing)return;flush();editing=false;document.body.classList.remove('hb-editing');bar.hidden=true;go.hidden=false;flt.hidden=true;setFig(null);$$('[contenteditable]',page).forEach(n=>n.removeAttribute('contenteditable'));if(LOG.length)go.textContent='編集（未保存 '+LOG.length+' 件）'}
go.onclick=start;if(location.hash==='#edit')setTimeout(start,300);
addEventListener('beforeunload',ev=>{if(dirty){ev.preventDefault();ev.returnValue=''}});

/* ── 記録に足す ── */
function push(o,u){/* 削除は元の文を残す（原稿に当てるときの手がかり） */if(o.t==='bdel'&&!o.txt){const n=B(o.b);if(n)o.txt=plain(n).slice(0,200)}if(!u)u=apply(o);if(!u){say('この操作はできませんでした');return false}LOG.push(o);undoS.push({o,u});redoS=[];dirty=true;syncTools();return true}
function undo(){flush();const x=undoS.pop();if(!x)return;x.u();const i=LOG.lastIndexOf(x.o);if(i>=0)LOG.splice(i,1);redoS.push(x);dirty=true;afterChange();say('元に戻しました')}
function redo(){const x=redoS.pop();if(!x)return;const u=apply(x.o);if(!u)return;LOG.push(x.o);undoS.push({o:x.o,u});dirty=true;afterChange();say('やり直しました')}
function afterChange(){$$('[data-hb]',page).forEach(n=>{if(editing&&isText(n)&&!n.hasAttribute('contenteditable'))setCE(n,true)});if(sp&&!sp.isConnected)selPart(null);drawSel();syncTools()}
function syncTools(){bU.disabled=!undoS.length;bR.disabled=!redoS.length;const on=!!actFig;[figLbl,fA,fT,fW].forEach(b=>b.disabled=!on);[fC,fO,fD,fX].forEach(b=>b.disabled=!sp);figLbl.style.opacity=on?1:.4}

/* ── 文章：フォーカスが外れたら、変わった分を 1 手として記録する ── */
let focusB=null,focusV='';
page.addEventListener('focusin',ev=>{if(!editing)return;const n=ev.target.closest&&ev.target.closest('[data-hb][contenteditable]');if(!n)return;flush();focusB=n;focusV=ser(n);last=unitOf(n)||last});
page.addEventListener('focusout',ev=>{if(!editing)return;setTimeout(()=>{if(focusB&&!focusB.contains(document.activeElement))flush()},0)});
function flush(){if(!focusB)return;const n=focusB,pv=focusV;focusB=null;if(!n.isConnected)return;const v=ser(n);if(v===pv)return;
 push({t:'html',b:n.dataset.hb,v,pv:plainOf(pv)},()=>{n.innerHTML=pv;syncToc(n)});syncToc(n)}
const plainOf=html=>{const d=document.createElement('div');d.innerHTML=html;d.querySelectorAll('annotation').forEach(x=>x.remove());return plain(d)};
page.addEventListener('keydown',ev=>{if(!editing)return;const n=ev.target.closest&&ev.target.closest('[data-hb][contenteditable]');if(!n)return;
 if(ev.isComposing||ev.keyCode===229)return;
 if(ev.key==='Enter'&&ev.shiftKey){ev.preventDefault();document.execCommand('insertLineBreak');return}
 if(ev.key==='Enter'&&!/^(TD|TH|FIGCAPTION)$/.test(n.tagName)&&!n.classList.contains('viz-title')){ev.preventDefault();splitBlock(n);return}
 if(ev.key==='Backspace'&&!plain(n)&&isUnit(n)){ev.preventDefault();const prev=n.previousElementSibling;flush();push({t:'bdel',b:n.dataset.hb});if(prev&&prev.hasAttribute('contenteditable')){prev.focus();caretEnd(prev)}return}
 if(ev.altKey&&ev.shiftKey&&(ev.key==='ArrowUp'||ev.key==='ArrowDown')){ev.preventDefault();const u=unitOf(n);if(u){flush();moveUnit(u,ev.key==='ArrowUp'?-1:1);n.focus()}}});
function caretEnd(n){const r=document.createRange();r.selectNodeContents(n);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r)}
/* Enter：段落を分ける（後ろ半分を新しい段落へ。箇条書きなら次の項目） */
function splitBlock(n){const s=getSelection();if(!s.rangeCount)return;const r=s.getRangeAt(0);const rr=document.createRange();rr.setStart(r.endContainer,r.endOffset);rr.setEnd(n,n.childNodes.length);
 const frag=rr.cloneContents();const tmp=document.createElement('div');tmp.append(frag);const tail=tmp.innerHTML.replace(/ contenteditable="[^"]*"/g,'');
 const keep=document.createRange();keep.setStart(n,0);keep.setEnd(r.startContainer,r.startOffset);const kd=document.createElement('div');kd.append(keep.cloneContents());kd.querySelectorAll('[contenteditable]').forEach(x=>x.removeAttribute('contenteditable'));
 const tag=n.tagName==='LI'?'li':'p';const nb=newId();
 const pv=focusB===n?focusV:ser(n);focusB=null;
 const ops=[];if(kd.innerHTML!==pv)ops.push({t:'html',b:n.dataset.hb,v:kd.innerHTML,pv:plainOf(pv)});
 const uAfter=n.tagName==='LI'||isUnit(n)?n:unitOf(n);ops.push({t:'badd',after:uAfter.dataset.hb,html:'<'+tag+' data-hb="'+nb+'">'+(plainOf(tail)?tail:'')+'</'+tag+'>'});
 n.innerHTML=pv;$$(CFG.atoms||'.hb-none',n).forEach(a=>a.setAttribute('contenteditable','false'));push(ops.length>1?{t:'multi',ops}:ops[0]);const m=B(nb);if(m){m.focus();const r2=document.createRange();r2.setStart(m,0);r2.collapse(true);s.removeAllRanges();s.addRange(r2)}}

/* ── 並べ替え・複製・削除の浮かぶ帯 ── */
const unitOf=n=>{for(let x=n;x&&x!==page;x=x.parentElement){if(x.dataset&&x.dataset.hb&&isUnit(x))return x}return null};
const KIND={SECTION:'節',ARTICLE:'項目',FIGURE:'図',P:'段落',UL:'箇条書き',OL:'番号付きの箇条書き',LI:'項目',BLOCKQUOTE:'注記',H3:'見出し',H4:'見出し',ASIDE:'枠',DETAILS:'折りたたみ'};
let fltFor=null,fltT=0;
page.addEventListener('pointermove',ev=>{if(!editing||dragS)return;const t=ev.target;if(t.closest('.hb-ui'))return;const u=t.closest('svg')?t.closest('figure[data-hb]'):unitOf(t);if(u&&u!==fltFor)showFloat(u);else if(!u&&fltFor){clearTimeout(fltT);fltT=setTimeout(()=>{if(!flt.matches(':hover'))hideFloat()},400)}});
flt.addEventListener('pointerleave',()=>{clearTimeout(fltT);fltT=setTimeout(hideFloat,400)});
function hideFloat(){flt.hidden=true;fltFor=null}
function showFloat(u){clearTimeout(fltT);fltFor=u;const kd0=(CFG.kinds||[]).find(([q])=>u.matches(q));const kind=kd0?kd0[1]:u.classList.contains('table-wrap')?'表':(KIND[u.tagName]||'塊');flt.replaceChildren(h('span','who',esc(kind)));
 const Bt=(t,l,f)=>{const b=h('button','',t);b.type='button';b.title=l;b.setAttribute('aria-label',kind+'を'+l);b.onclick=()=>{flush();f();};flt.append(b)};
 Bt('↑','上へ（Alt+Shift+↑）',()=>moveUnit(u,-1));Bt('↓','下へ（Alt+Shift+↓）',()=>moveUnit(u,1));if(!noDup(u))Bt('複製','複製',()=>{const nb=newId();push({t:'bdup',b:u.dataset.hb,nb});say(kind+'を複製しました')});
 Bt('削除','削除',()=>{push({t:'bdel',b:u.dataset.hb});hideFloat();say(kind+'を削除しました（'+CTRL+'+Z で戻せます）')});Bt('＋','後ろに段落を足す',()=>{last=u;addBlock('p')});
 const r=u.getBoundingClientRect();flt.hidden=false;const w=flt.offsetWidth;flt.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+scrollX+'px';flt.style.top=Math.max(52,r.top-flt.offsetHeight-4)+scrollY+'px'}
function moveUnit(u,d){if(!push({t:'bmove',b:u.dataset.hb,d}))say('これ以上は動かせません');else{u.scrollIntoView({block:'nearest',behavior:'smooth'});showFloat(u);say(d<0?'上へ動かしました':'下へ動かしました')}}
page.addEventListener('pointerdown',ev=>{if(!editing)return;const u=unitOf(ev.target);if(u)last=u},true);

/* ── 足す ── */
const TPL={p:'<p data-hb="$">新しい段落</p>',h3:'<h3 data-hb="$">新しい見出し</h3>',ul:'<ul data-hb="$"><li data-hb="$.0">項目</li></ul>',blockquote:'<blockquote data-hb="$"><p data-hb="$.0">注記</p></blockquote>',
 fig:'<figure class="viz" data-hb="$" data-made="edit"><div class="viz-head"><span class="viz-no">図</span><span class="viz-title" data-hb="$.0">図の題</span></div><div class="viz-body"><svg viewBox="0 0 960 360" role="img" aria-label="図" data-hp="$:r0" style="width:100%;height:auto;font-family:inherit"><g data-hp="$:0"><rect data-hp="$:1" x="380" y="140" width="200" height="80" rx="10" fill="var(--navy-soft)" stroke="var(--navy)" stroke-width="2"/><text data-hp="$:2" x="480" y="187" text-anchor="middle" font-size="22" fill="var(--ink)">箱</text></g></svg></div><figcaption data-hb="$.1">図の説明</figcaption></figure>'};
function where(){let u=last&&last.isConnected?last:null;if(!u){say('先に、足したい場所の段落か図をクリックしてください');return null}if(u.matches('li')&&!u.parentElement.matches('ul,ol'))u=unitOf(u.parentElement)||u;
 /* 節や項目の全体を選んでいたら、その最後に足す */return u}
function addBlock(kind,html){const u=where();if(!u)return;const nb=newId();
 const code=(html||TPL[kind]).replace(/\$/g,nb);let o;
 if(isBig(u)){const lastKid=[...u.children].reverse().find(x=>x.dataset&&x.dataset.hb);o=lastKid?{t:'badd',after:lastKid.dataset.hb,html:code}:{t:'badd',into:u.dataset.hb,html:code}}
 else if(kind!=='p'&&u.matches('li')){o={t:'badd',after:(unitOf(u.parentElement)||u).dataset.hb,html:code}}
 else if(kind==='p'&&u.matches('li')){o={t:'badd',after:u.dataset.hb,html:code.replace(/^<p/,'<li').replace(/<\/p>$/,'</li>')}}
 else o={t:'badd',after:u.dataset.hb,html:code};
 if(!push(o))return;const n=B(nb);if(!n)return;n.scrollIntoView({block:'center',behavior:'smooth'});
 const f=n.matches('[contenteditable]')?n:$('[contenteditable]',n);if(f&&kind!=='fig'&&kind!=='img'){f.focus();const r=document.createRange();r.selectNodeContents(f);const s=getSelection();s.removeAllRanges();s.addRange(r)}
 if(kind==='fig'){setFig(n);say('白紙の図を足しました。上の「図：」の道具で箱・文字・矢印を足せます')}last=n}
function addImage(file){const fr=new FileReader();fr.onload=()=>{const img=new Image();img.onload=()=>{const mx=1600;let w=img.naturalWidth,hh=img.naturalHeight;const kk=Math.min(1,mx/Math.max(w,hh));w=Math.round(w*kk);hh=Math.round(hh*kk);
  let url=fr.result;if(kk<1||file.size>500000){const cv=document.createElement('canvas');cv.width=w;cv.height=hh;cv.getContext('2d').drawImage(img,0,0,w,hh);url=/png|gif/.test(file.type)&&file.size<500000?cv.toDataURL('image/png'):cv.toDataURL('image/jpeg',.86)}
  const nb='$';const alt=esc(file.name.replace(/\.[^.]+$/,''));
  addBlock('img',CFG.img?CFG.img(nb,url,alt):'<figure class="viz shot" data-hb="'+nb+'" data-made="edit"><div class="viz-head"><span class="viz-no">図</span><span class="viz-title" data-hb="'+nb+'.0">'+alt+'</span></div><div class="viz-body"><img src="'+url+'" alt="'+alt+'"></div><figcaption data-hb="'+nb+'.1">図の説明</figcaption></figure>');
  say('画像を足しました（題と説明はクリックで直せます）')};img.src=fr.result};fr.readAsDataURL(file)}
/* addBlock は $ を新しい番号に置き換える（画像の html でも同じ） */

/* ── 図の部品 ── */
function setFig(f){if(actFig===f)return;if(actFig)actFig.classList.remove('hb-act');actFig=f;if(f)f.classList.add('hb-act');selPart(null);syncTools()}
const rootSvg=f=>$('.viz-body svg',f);
function chainOf(t,svg){const c=[];for(let x=t;x&&x!==svg;x=x.parentNode){if(x.nodeType!==1)continue;if(x.getAttribute('data-hbw'))continue;if(/^(tspan)$/i.test(x.tagName))continue;if(!x.getAttribute('data-hp'))continue;c.push(x)}return c}
function selPart(n,ch){sp=n;chain=ch||chain;drawSel();syncTools();if(n){const d=desc(n);live.textContent=d}}
function desc(n){const t=n.tagName.toLowerCase();const nm={g:'まとまり',rect:'箱',text:'文字',line:'線',path:'線・形',circle:'円',ellipse:'楕円',polygon:'多角形',polyline:'折れ線',image:'画像',use:'部品'}[t]||t;const tx=(n.textContent||'').trim().slice(0,24);return nm+(tx?'「'+tx+'」':'')}
function drawSel(){selBox.hidden=grpBox.hidden=true;selBox.replaceChildren();if(!sp||!editing||!sp.isConnected)return;
 const r=sp.getBoundingClientRect();place(selBox,r,4);selBox.hidden=false;
 const par=chain[chain.indexOf(sp)+1];if(par&&par.tagName.toLowerCase()==='g'){place(grpBox,par.getBoundingClientRect(),8);grpBox.hidden=false}
 if(sp.tagName.toLowerCase()==='line'){const m=sp.getScreenCTM();const pts=[[+sp.getAttribute('x1'),+sp.getAttribute('y1')],[+sp.getAttribute('x2'),+sp.getAttribute('y2')]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(m));
  pts.forEach((p,i)=>{const d=h('div','hb-hd');d.dataset.end=i;d.style.left=(p.x-r.left+4)+'px';d.style.top=(p.y-r.top+4)+'px';d.style.borderRadius='50%';d.style.cursor='move';d.title='端を動かす';selBox.append(d)});return}
 [[0,0,'nwse'],[1,0,'nesw'],[1,1,'nwse'],[0,1,'nesw'],[.5,0,'ns'],[1,.5,'ew'],[.5,1,'ns'],[0,.5,'ew']].forEach(([x,y,c])=>{const d=h('div','hb-hd');d.dataset.hx=x;d.dataset.hy=y;d.style.left=(x*100)+'%';d.style.top=(y*100)+'%';d.style.cursor=c+'-resize';selBox.append(d)})}
function place(b,r,pad){b.style.left=(r.left+scrollX-pad)+'px';b.style.top=(r.top+scrollY-pad)+'px';b.style.width=(r.width+2*pad)+'px';b.style.height=(r.height+2*pad)+'px'}
addEventListener('resize',()=>{drawSel()});addEventListener('scroll',()=>{if(sp)drawSel()},{passive:true});
document.addEventListener('pointerdown',ev=>{if(!editing||ev.button!==0)return;
 if(ev.target.closest('.hb-ui,.hb-menu,.hb-dlg,.hb-in'))
 {const hd=ev.target.closest('.hb-hd');if(hd&&sp){ev.preventDefault();startHandle(ev,hd)}return}
 const fig=ev.target.closest('figure.viz[data-hb]');const svg=CFG.figs&&fig&&ev.target.closest('.viz-body svg');
 if(!svg||fig.classList.contains('ext-fig')){if(!ev.target.closest('figure.viz'))setFig(null);else if(fig!==actFig)setFig(fig);return}
 ev.preventDefault();flush();if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
 setFig(fig);const ch=chainOf(ev.target,svg);if(!ch.length){selPart(null,[]);return}
 /* 1 回目は一番外のまとまり、選んだものをもう一度押すと 1 つ内側（PowerPoint と同じ） */
 const top=ch[ch.length-1];let pick=top,descend=false;
 if(sp&&ch.includes(sp)){const i=ch.indexOf(sp);pick=sp;descend=i>0?ch[i-1]:null}
 else if(sp){/* 同じまとまりの中の別の部品なら、同じ深さの部品を選ぶ */const c=chain[chain.indexOf(sp)+1];if(c&&ch.includes(c)){const i=ch.indexOf(c);if(i>0)pick=ch[i-1]}}
 selPart(pick,ch);
 dragS={k:'move',n:pick,x0:ev.clientX,y0:ev.clientY,moved:false,descend};document.addEventListener('pointermove',onDrag);document.addEventListener('pointerup',endDrag,{once:true})});
function consol(w){if(!w||!w.transform)return new DOMMatrix();const c=w.transform.baseVal.consolidate();return c?DOMMatrix.fromMatrix(c.matrix):new DOMMatrix()}
function parentInv(n){const w=outer(n)===n?n.parentNode:outer(n).parentNode;const m=w.getScreenCTM();return m?m.inverse():new DOMMatrix()}
function onDrag(ev){const s=dragS;if(!s)return;const dx=ev.clientX-s.x0,dy=ev.clientY-s.y0;if(!s.moved&&Math.hypot(dx,dy)<3)return;
 if(!s.moved){s.moved=true;s.w=wrap(s.n);s.m0=consol(s.w);s.inv=s.w.parentNode.getScreenCTM().inverse();document.body.style.userSelect='none'}
 if(s.k==='move'){let ddx=dx,ddy=dy;if(ev.shiftKey){if(Math.abs(dx)>Math.abs(dy))ddy=0;else ddx=0}const v=vec(s.inv,ddx,ddy);s.w.setAttribute('transform',mstr(new DOMMatrix().translate(v[0],v[1]).multiply(s.m0)))}
 else if(s.k==='size'){const r=s.r0;let w=r.width+(s.hx===0?-dx:s.hx===1?dx:0),hh=r.height+(s.hy===0?-dy:s.hy===1?dy:0);w=Math.max(6,w);hh=Math.max(6,hh);
  let sx=s.hx===.5?1:w/r.width,sy=s.hy===.5?1:hh/r.height;if((s.txt||ev.shiftKey)&&s.hx!==.5&&s.hy!==.5){const k=Math.abs(sx-1)>Math.abs(sy-1)?sx:sy;sx=sy=k}else if(s.txt){const k=s.hx===.5?sy:sx;sx=sy=k}
  const A=new DOMPoint(s.ax,s.ay).matrixTransform(s.inv);s.w.setAttribute('transform',mstr(new DOMMatrix().translate(A.x,A.y).scale(sx,sy).translate(-A.x,-A.y).multiply(s.m0)))}
 else if(s.k==='end'){const p=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(s.n.getScreenCTM().inverse());const i=s.end;s.n.setAttribute(i?'x2':'x1',Math.round(p.x*10)/10);s.n.setAttribute(i?'y2':'y1',Math.round(p.y*10)/10)}
 drawSel()}
const vec=(m,dx,dy)=>[m.a*dx+m.c*dy,m.b*dx+m.d*dy];
function endDrag(){document.removeEventListener('pointermove',onDrag);document.body.style.userSelect='';const s=dragS;dragS=null;if(!s)return;
 if(!s.moved){if(s.descend){selPart(s.descend);say(desc(s.descend)+'を選びました（Esc で外側へ）')}else if(s.descend===null&&sp)say(desc(sp)+'を選びました');return}
 if(s.k==='end'){const v=['x1','y1','x2','y2'].map(q=>s.n.getAttribute(q));const pv=s.pv;push({t:'sline',n:s.n.getAttribute('data-hp'),v},()=>['x1','y1','x2','y2'].forEach((q,i)=>s.n.setAttribute(q,pv[i])));return}
 const v=s.w.getAttribute('transform'),m0=s.m0,w=s.w;push({t:'sxf',n:s.n.getAttribute('data-hp'),v},()=>w.setAttribute('transform',mstr(m0)));drawSel()}
function startHandle(ev,hd){const n=sp;flush();const r=n.getBoundingClientRect();
 if(hd.dataset.end!=null){dragS={k:'end',n,end:+hd.dataset.end,x0:ev.clientX,y0:ev.clientY,moved:true,pv:['x1','y1','x2','y2'].map(q=>n.getAttribute(q))}}
 else{const hx=+hd.dataset.hx,hy=+hd.dataset.hy;const w=wrap(n);dragS={k:'size',n,w,hx,hy,r0:r,x0:ev.clientX,y0:ev.clientY,moved:true,m0:consol(w),inv:w.parentNode.getScreenCTM().inverse(),
  ax:hx===.5?r.left+r.width/2:hx?r.left:r.right,ay:hy===.5?r.top+r.height/2:hy?r.top:r.bottom,txt:/^(text|g)$/i.test(n.tagName)&&!!n.querySelector('text')||n.tagName.toLowerCase()==='text'}}
 document.addEventListener('pointermove',onDrag);document.addEventListener('pointerup',endDrag,{once:true})}
/* 文字：ダブルクリックで、その場で直す */
document.addEventListener('dblclick',ev=>{if(!editing)return;const svg=ev.target.closest('figure.viz[data-hb] .viz-body svg');if(!svg)return;let t=ev.target;if(!/^(text|tspan)$/i.test(t.tagName))return;
 if(t.tagName.toLowerCase()==='text'&&t.querySelector('tspan'))t=t.querySelector('tspan');ev.preventDefault();editSvgText(t)});
function editSvgText(t){const r=t.getBoundingClientRect();const inp=h('input','hb-in hb-ui');inp.value=t.textContent;inp.style.left=(r.left+scrollX-6)+'px';inp.style.top=(r.top+scrollY-4)+'px';inp.style.width=Math.max(120,r.width+40)+'px';inp.style.fontSize=Math.max(13,r.height*.75)+'px';
 document.body.append(inp);inp.focus();inp.select();let done=false;const fin=ok=>{if(done)return;done=true;const v=inp.value;inp.remove();if(ok&&v!==t.textContent){const pv=t.textContent;push({t:'stxt',n:t.getAttribute('data-hp'),v,pv})}drawSel()};
 inp.addEventListener('keydown',e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==='Enter'){e.preventDefault();fin(true)}if(e.key==='Escape'){e.preventDefault();fin(false)}});inp.addEventListener('blur',()=>fin(true))}
function addPart(kind){if(!actFig)return;const svg=rootSvg(actFig);if(!svg)return;const vb=svg.viewBox.baseVal;const W=vb&&vb.width||svg.clientWidth||600,H=vb&&vb.height||svg.clientHeight||300,X=vb?vb.x:0,Y=vb?vb.y:0;
 const s=Math.max(.6,Math.min(2,W/900));const cx=X+W/2,cy=Y+H/2;const nn=newId();let html,mk;
 if(kind==='box')html='<g data-hp="'+nn+'"><rect data-hp="'+nn+':0" x="'+(cx-90*s)+'" y="'+(cy-34*s)+'" width="'+180*s+'" height="'+68*s+'" rx="'+8*s+'" fill="var(--navy-soft)" stroke="var(--navy)" stroke-width="'+2*s+'"/><text data-hp="'+nn+':1" x="'+cx+'" y="'+(cy+7*s)+'" text-anchor="middle" font-size="'+20*s+'" fill="var(--ink)">箱</text></g>';
 if(kind==='text')html='<text data-hp="'+nn+'" x="'+cx+'" y="'+cy+'" text-anchor="middle" font-size="'+20*s+'" fill="var(--ink)">文字</text>';
 if(kind==='arrow'){mk='navy';html='<line data-hp="'+nn+'" x1="'+(cx-80*s)+'" y1="'+cy+'" x2="'+(cx+80*s)+'" y2="'+cy+'" stroke="var(--navy)" stroke-width="'+2.5*s+'" marker-end="url(#hb-arr-navy)"/>'}
 if(!push({t:'sadd',f:actFig.dataset.hb,html,mk}))return;const n=P(nn);selPart(n,chainOf(n,svg));say({box:'箱',text:'文字',arrow:'矢印'}[kind]+'を足しました（ドラッグで動かす。文字はダブルクリックで直す）')}
const PAL=['ink','muted','navy','wine','ok','gold','rule','surface','sunk','navy-soft','wine-soft','ok-soft','gold-soft'];
const PALN={ink:'文字の色',muted:'薄い文字',navy:'紺',wine:'えんじ',ok:'緑',gold:'金',rule:'罫線の灰',surface:'白（面）',sunk:'薄い灰',
 'navy-soft':'薄い紺','wine-soft':'薄いえんじ','ok-soft':'薄い緑','gold-soft':'薄い金'};
function colorMenu(b){if(!sp)return;const row=(lab,k)=>{const r=h('div','');r.style.cssText='display:flex;flex-wrap:wrap;gap:4px;padding:4px 10px 8px';(k==='tfill'?[]:['none']).concat(PAL).forEach(c=>{const x=h('button','hb-chip'+(c==='none'?' none':''));x.type='button';x.title=c==='none'?'なし':PALN[c];x.setAttribute('aria-label',lab+'：'+x.title);x.style.background=c==='none'?'transparent':'var(--'+c+')';
  x.onclick=()=>{closeMenu();if(!push({t:'sattr',n:sp.getAttribute('data-hp'),k,v:c==='none'?'none':'var(--'+c+')'}))say('この部品には'+lab+'がありません');drawSel()};r.append(x)});return [h('div','lb',esc(lab)),r]};
 menu(b,[],m=>{m.append(...row('塗り','fill'),...row('線','stroke'),...row('文字の色','tfill'))})}
function order(d){if(!sp)return;push({t:'sorder',n:sp.getAttribute('data-hp'),d});drawSel();say(d==='front'?'最前面へ':'最背面へ')}
function dupPart(){if(!sp)return;const nn=newId();if(push({t:'sdup',n:sp.getAttribute('data-hp'),nn})){const n=P(nn);selPart(n,chainOf(n,rootSvg(actFig)));say('複製しました')}}
function delPart(){if(!sp)return;push({t:'sdel',n:sp.getAttribute('data-hp')});selPart(null,[]);say('削除しました（'+CTRL+'+Z で戻せます）')}
function nudge(dx,dy){const n=sp;const w=wrap(n);const m0=consol(w);const inv=w.parentNode.getScreenCTM().inverse();const v=vec(inv,dx,dy);const nv=mstr(new DOMMatrix().translate(v[0],v[1]).multiply(m0));
 const L=LOG[LOG.length-1],U=undoS[undoS.length-1];if(L&&L.t==='sxf'&&L.n===n.getAttribute('data-hp')&&U&&U.o===L&&Date.now()-(nudge.t||0)<800){L.v=nv;w.setAttribute('transform',nv)}else push({t:'sxf',n:n.getAttribute('data-hp'),v:nv},()=>w.setAttribute('transform',mstr(m0)));
 if(!(L&&L.t==='sxf'))w.setAttribute('transform',nv);nudge.t=Date.now();drawSel()}

/* ── キー ── */
document.addEventListener('keydown',ev=>{if(!editing){if((ev.key==='e'||ev.key==='E')&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&!ev.shiftKey&&!ev.isComposing&&ev.keyCode!==229){const q=ev.target;if(q&&(q.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(q.tagName)))return;ev.preventDefault();start()}return}const t=ev.target;const k=ev.key,mod=ev.ctrlKey||ev.metaKey;
 if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))){if(k==='Escape'&&t.isContentEditable){t.blur();say('文字の編集を終えました（もう一度 Esc で編集を終える）')}if(mod&&(k==='s'||k==='S')){ev.preventDefault();flush();save('html')}return}
 if(menuEl&&k==='Escape'){closeMenu();return}if(dlg&&k==='Escape'){closeDlg();return}
 if(mod&&(k==='z'||k==='Z')&&!ev.shiftKey){ev.preventDefault();undo();return}
 if(mod&&(k==='y'||k==='Y'||((k==='z'||k==='Z')&&ev.shiftKey))){ev.preventDefault();redo();return}
 if(mod&&(k==='s'||k==='S')){ev.preventDefault();save('html');return}
 if(k==='?'){ev.preventDefault();help();return}
 if(sp){if(k==='Delete'||k==='Backspace'){ev.preventDefault();delPart();return}if(mod&&(k==='d'||k==='D')){ev.preventDefault();dupPart();return}
  if(k==='Escape'){const i=chain.indexOf(sp);const p=chain[i+1];if(p){selPart(p);say(desc(p)+'を選びました')}else{selPart(null,[]);}return}
  if(/^Arrow/.test(k)){ev.preventDefault();const st=ev.shiftKey?10:1;nudge(k==='ArrowLeft'?-st:k==='ArrowRight'?st:0,k==='ArrowUp'?-st:k==='ArrowDown'?st:0);return}
  if(k==='Enter'||k==='F2'){const tx=sp.tagName.toLowerCase()==='text'?sp:sp.querySelector('text');if(tx){ev.preventDefault();editSvgText(tx.querySelector('tspan')||tx)}return}}
 if(k==='Escape'){if(actFig){setFig(null);return}if(Date.now()-(stop.t||0)<1500){stop();return}stop.t=Date.now();say('もう一度 Esc で編集を終えます')}});

/* ── メニュー・説明 ── */
let menuEl=null,dlg=null;
function closeMenu(){if(menuEl){menuEl.remove();menuEl=null}}
function menu(b,items,fill){closeMenu();const m=h('div','hb-menu hb-ui');m.setAttribute('role','menu');items.forEach(it=>{if(it.lb){m.append(h('div','lb',esc(it.lb)));return}const x=h('button','',esc(it.t));x.type='button';x.setAttribute('role','menuitem');x.onclick=()=>{closeMenu();it.f()};m.append(x)});if(fill)fill(m);
 document.body.append(m);const r=b.getBoundingClientRect();m.style.left=Math.min(r.left,innerWidth-m.offsetWidth-8)+'px';m.style.top=(r.bottom+4)+'px';menuEl=m;const f=$('button',m);f&&f.focus();
 setTimeout(()=>document.addEventListener('pointerdown',function o(e){if(menuEl&&!menuEl.contains(e.target)){closeMenu()}if(!menuEl)document.removeEventListener('pointerdown',o,true)},true),0)}
function closeDlg(){if(dlg){dlg.remove();dlg=null}}
function dialog(title,html){closeDlg();dlg=h('div','hb-dlg hb-ui');dlg.setAttribute('role','dialog');dlg.setAttribute('aria-modal','true');dlg.setAttribute('aria-label',title);const b=h('div','','<h2>'+esc(title)+'</h2>'+html);const c=h('button','hb-btn','閉じる');c.type='button';c.style.marginTop='12px';c.onclick=closeDlg;b.append(c);dlg.append(b);dlg.onclick=e=>{if(e.target===dlg)closeDlg()};document.body.append(dlg);c.focus()}
function help(){const rows=[['文字をクリック','その場で直す（見出し・段落・箇条書き・表のマス・図の題と説明）'],['Enter／Shift+Enter','段落を分ける／段落の中で改行'],['空の段落で Backspace','段落を消す'],['塊の上に出る帯','↑↓ で並べ替え・複製・削除・＋（後ろに段落）'],['Alt+Shift+↑↓','文字を直しているその塊を並べ替える'],
 ['図の部品をクリック','まとまりを選ぶ。もう一度クリックで 1 つ内側の部品（Esc で外側へ）'],['ドラッグ／□ をドラッグ','動かす（Shift で縦横だけ）／大きさ（Shift で比率を保つ。文字は常に保つ）'],['線の ○ をドラッグ','線・矢印の端を動かす'],['矢印キー','1 ずつ動かす（Shift で 10）'],['ダブルクリック／Enter','図の文字を直す'],
 [CTRL+'+D／Delete','部品の複製／削除'],[CTRL+'+Z／'+CTRL+'+Y','元に戻す／やり直し'],[CTRL+'+S','上書き保存（Claude のページは新しい版に、手元のファイルは同じファイルに。使えない所はダウンロード）'],['Alt+1／2／3','幅を 狭／標準／広 に切り替える（編集の外でも。印刷と 480px 以下は標準）'],['Esc を 2 回','編集を終える']];
 dialog('操作の一覧','<table>'+rows.map(r=>'<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td></tr>').join('')+'</table><p style="font-size:12px;color:var(--muted)">直したことは「変更の記録」として残ります。HTML で保存すると、開いたときに同じ見た目になります。記録（JSON）を Claude に渡すと、元の原稿（source.md・figs.js）に反映できます。3D の模型・外から取り込んだ図・計算して描く図は、部品を直せません。</p>')}

/* ── 保存 ── */
function sectionOf(n){const s=n&&n.closest&&n.closest('section.sec');const h2=s&&$('.sec-head h2',s);return h2?(h2.firstChild&&h2.firstChild.textContent||h2.textContent).trim():(n&&n.closest&&n.closest('#hero')?'表紙':'')}
function figInfo(id){const fid=String(id).split(/[:.]/)[0];const f=B(fid);return f?{fig:f.dataset.key||'（足した図）',figTitle:(($('.viz-title',f)||{}).textContent||'').trim()}:{}}
/* 記録を、人が読めて Claude が原稿に当てられる形にする（同じ塊への続けた変更は 1 つにまとめる） */
function report(){const out=[];const seen={};
 LOG.forEach(o=>{const one=x=>{if(x.t==='multi'){x.ops.forEach(one);return}
  const n=x.b?B(x.b):x.n?P(x.n):null;
  if(x.t==='html'){const k='h'+x.b;if(seen[k]){seen[k].after=plainOf(x.v);return}const r={kind:'文章を直す',section:sectionOf(n),tag:n?n.tagName.toLowerCase():'',before:x.pv,after:plainOf(x.v)};seen[k]=r;out.push(r);return}
  if(x.t==='badd'){const a=x.after&&B(x.after);out.push({kind:'足す',section:sectionOf(a||n),afterText:a?plain(a).slice(0,80):'',what:(x.html.match(/^<(\w+)/)||[])[1],text:plainOf(x.html).slice(0,400)});return}
  if(x.t==='bdel'){out.push({kind:'消す',section:sectionOf(n),text:x.txt||''});return}
  if(x.t==='bdup'){out.push({kind:'複製',section:sectionOf(n),text:n?plain(n).slice(0,80):''});return}
  if(x.t==='bmove'){out.push({kind:x.d<0?'上へ動かす':'下へ動かす',section:sectionOf(n),text:n?plain(n).slice(0,80):''});return}
  const fi=figInfo(x.n||x.f||x.nn);const part=n?desc(n):'';
  const W={sxf:'図の部品を動かす・大きさを変える',stxt:'図の文字を直す',sline:'線の端を動かす',sattr:'図の色を変える',sdel:'図の部品を消す',sdup:'図の部品を複製',sadd:'図に部品を足す',sorder:'図の重ね順'}[x.t];
  out.push(Object.assign({kind:W},fi,{part},x.t==='stxt'?{before:x.pv,after:x.v}:{},x.t==='sattr'?{attr:{fill:'塗り',stroke:'線',tfill:'文字の色'}[x.k],value:x.v}:{},x.t==='sadd'?{html:x.html}:{},x.t==='sxf'?{transform:x.v}:{}))};one(o)});
 return out}
function snapshotHTML(){const S=window.__hbSnap;if(!S)return null;const json=JSON.stringify(LOG).replace(/</g,'\\u003c');
 const body=S.body.map((x,i)=>i===S.logAt?'<script type="application/json" id="hb-edits">'+json+'<\/script>':x).join('');
 let after=AFTER;if(!after){const snapEl=document.getElementById('hb-snap');after=[];let on=false;[...document.body.children].forEach(n=>{if(n===snapEl){on=true;return}if(on&&/^(SCRIPT|TEMPLATE)$/.test(n.tagName)&&n.id!=='hb-edits')after.push(n.outerHTML)})}
 const wv=WID.get(),hh=S.html.replace(/ data-hb-width="[^"]*"/,'')+(wv==='standard'?'':' data-hb-width="'+wv+'"');
 return '<!doctype html>\n<html'+hh+'><head>'+S.head+'</head><body>'+body+'\n'+after.join('\n')+'\n</body></html>\n'}
async function download(name,data,type){let d=null;try{d=window.claude&&window.claude.use?await window.claude.use('downloads'):null}catch(e){}
 if(d){try{await d.save({filename:name,data});say('保存しました：'+name);return true}catch(e){say(e&&e.code==='declined'?'保存をやめました':'保存できませんでした（'+(e&&e.code||'不明')+'）');return false}}
 if(window.claude&&window.claude.use){say('この画面では保存できません。「変更の記録をコピー」でチャットに貼ってください');return false}
 try{const a=h('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);say('保存しました：'+name);return true}catch(e){say('保存できませんでした');return false}}
async function save(kind){flush();const title=(document.title||'資料').replace(/[\\/:*?"<>|]+/g,'_').trim()||'資料';
 if(kind==='html'||kind==='dl'){const s=snapshotHTML();if(!s){say('この資料は保存の準備がありません（作り直すと使えます）');return}
  if(kind==='html'&&window.VKOW){const r=await VKOW.save(s,{name:title+'.html',say,key:'hb',keep:JSON.stringify(LOG),download:(n,d)=>download(n,d,'text/html'),
   extra:{'_saved/edits.json':JSON.stringify({doc:document.title,docId:(CFG.docId||page.dataset.docid||''),saved:new Date().toISOString(),count:LOG.length,changes:report(),ops:LOG},null,1)}});if(r)dirty=false;return}
  if(await download(title+'.html',s,'text/html'))dirty=false;return}
 if(kind==='lost'){const p=window.VKOW&&VKOW.pending('hb');if(!p)return;const t2=JSON.stringify({doc:document.title,docId:(CFG.docId||page.dataset.docid||''),saved:p.at,note:'上書き保存できなかった内容（ほかの所で先に保存された）',ops:JSON.parse(p.data)},null,1);
  try{await navigator.clipboard.writeText('この資料で、上書き保存できなかった変更の記録です。今の版に当て直してください。\n'+t2);say('保存できなかった内容をコピーしました（チャットに貼ってください）')}catch(e){dialog('保存できなかった内容','<textarea readonly style="width:100%;height:50vh;font:12px ui-monospace,monospace">'+esc(t2)+'</textarea>')}return}
 const rec={doc:document.title,docId:(CFG.docId||page.dataset.docid||''),saved:new Date().toISOString(),count:LOG.length,changes:report(),ops:LOG};const txt=JSON.stringify(rec,null,1);
 if(kind==='json'){await download(title+'.edits.json',txt,'application/json');return}
 try{await navigator.clipboard.writeText('この資料の変更の記録です。source.md と figs.js に反映してください。\n'+txt);say('変更の記録をコピーしました（チャットに貼ってください）')}catch(e){dialog('変更の記録','<textarea readonly style="width:100%;height:50vh;font:12px ui-monospace,monospace">'+esc(txt)+'</textarea>')}}
/* 公開に保存：記録（LOG）を db の edits に 1 件で書く。base＝元のページの目印。元のページが変わると読み込まれない */
async function dbSave(){flush();const r=DB.r;if(!r||!r.can){say('公開に保存できるのは編集権限のある人だけです');return}
 const ops=JSON.stringify(LOG);if(ops.length>230000){say('記録が大きすぎて公開に保存できません（画像を足したときなど）。HTML で保存してください');return}
 try{await r.coll.doc(DB.doc).set({base:SIG,ops,n:LOG.length,by:r.uid,at:new Date().toISOString()});dirty=false;DB.from='db';say('公開に保存しました（開いた人全員に、この見た目で出ます）')}catch(e){say('公開に保存できませんでした（'+((e&&e.code)||'不明')+'）')}}
async function dbClear(){const r=DB.r;if(!r||!r.can)return;if(!confirm('公開の保存を消します。次に開いたとき、元のページに戻ります。よろしいですか？'))return;
 try{await r.coll.doc(DB.doc).delete();DB.from='';say('公開の保存を消しました')}catch(e){say('消せませんでした（'+((e&&e.code)||'不明')+'）')}}
window.HBEDIT={width:WID,start,stop,log:()=>LOG,report,snapshotHTML,sig:SIG,db:DB,dbSave,save};
})();
