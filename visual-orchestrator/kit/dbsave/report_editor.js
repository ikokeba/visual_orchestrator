/* kit/dbsave/report_editor.js — レポート（長い 1 本のページ）の編集。操作はスライドの editor.js（PowerPoint 型）に合わせる。
   同じもの：元に戻す（Ctrl+Z）・やり直し（Ctrl+Y／Ctrl+Shift+Z）・ノート・E で編集に入る・? で一覧・道具帯の形と色。
   違うもの：自由配置・吸着・回転は付けない（文章が流れるページ。数式・図・シミュレーションの位置を動かさない）。
   文章はクリックして直接直す。直したら 1 要素ずつ db の edits に保存し、全員に見える。保存の層は dbsave.js。 */
(function(){
'use strict';
var V=window.VKS;if(!V||window.__VE)return;window.__VE=1;
var CAND='p,h1,h2,h3,h4,h5,h6,li,td,th,figcaption,dd,dt,.credit';
var DYN={TABLE:1,TBODY:1,THEAD:1,TFOOT:1,TR:1,UL:1,OL:1,DL:1,P:1,SPAN:1,LI:1,TD:1,TH:1,DD:1,DT:1,OUTPUT:1,LABEL:1};
var EXC='math,svg,canvas,iframe,pre,script,style,textarea,select,button,label,output,noscript,template,nav,summary,[data-noedit],.noedit,#ve-ui';
var OKT={B:1,I:1,STRONG:1,EM:1,CODE:1,SUB:1,SUP:1,BR:1};
var S={r:null,edits:new Map(),stale:new Map(),notes:new Map(),on:false,loaded:false,failed:false,msg:'',list:false,hist:[],redo:[],note:false,key:null};
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var isMac=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent),CTRL=isMac?'⌘':'Ctrl';

/* ── 直せる文か（add_report_editor.py が data-eid を付けてある。付いていなければここで付ける） ── */
function isCand(el){
  if(el.closest(EXC)||el.id)return false;
  for(var a=el.parentElement;a;a=a.parentElement)if(a.id&&DYN[a.tagName])return false;   /* 動かして書き換える入れ物の中 */
  var k=el.getElementsByTagName('*');for(var i=0;i<k.length;i++)if(!OKT[k[i].tagName])return false;
  return !!V.norm(el.textContent);
}
function reg(el,h){el._ve={h:h,o:V.clean(el.innerHTML),cur:null};el._ve.cur=el._ve.o}
function tagDoc(){
  var list=$$(CAND),has=list.some(function(e){return e.dataset.eid}),cnt={};
  list.forEach(function(el){
    if(el.dataset.eid){reg(el,el.dataset.eh||V.fnv(V.norm(el.textContent)));return}
    if(has||!isCand(el))return;
    var h=V.fnv(V.norm(el.textContent)),s=h.slice(0,6),n=cnt[s]||0;cnt[s]=n+1;el.dataset.eid=s+'-'+n;el.dataset.eh=h;reg(el,h)});
}

/* ── 編集の反映 ── */
function applyEl(el){
  var st=el._ve;if(!st)return;var eid=el.dataset.eid,ed=S.edits.get(eid),was=el.dataset.ve;
  if(!ed){
    if(was==='stale'){delete el.dataset.ve;S.stale.delete(eid);return}
    if(was){delete el.dataset.ve;st.cur=st.o;if(el!==document.activeElement)el.innerHTML=st.o}
    return}
  if(ed.orig!==st.h){el.dataset.ve='stale';S.stale.set(eid,ed);return}
  S.stale.delete(eid);
  var html=V.clean(ed.html);
  if(el===document.activeElement){st.cur=html;return}
  if(V.clean(el.innerHTML)!==html)el.innerHTML=html;
  el.dataset.ve='1';st.cur=html;
}
function applyEid(eid){$$('[data-eid="'+eid+'"]').forEach(applyEl)}

/* ── 画面の部品 ── */
var ui_,btnOpen,tb,bUndo,bRedo,bNote,msgEl,note,nta,nhd,chip,menu,list,dlg;
function mk(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function B(t,label,fn,parent){var b=mk('button','ve-btn',t);b.type='button';b.title=label;b.setAttribute('aria-label',label.replace(/（.*）/,''));b.onclick=fn;(parent||tb).append(b);return b}
function build(){
  ui_=mk('div');ui_.id='ve-ui';ui_.hidden=true;
  btnOpen=mk('button','ve-btn ve-open','編集');btnOpen.type='button';btnOpen.title='編集（E）';btnOpen.onclick=function(){setOn(true)};
  tb=mk('div','ve-tb');tb.setAttribute('role','toolbar');tb.setAttribute('aria-label','編集の道具');tb.hidden=true;
  bUndo=B('↶','元に戻す（'+CTRL+'+Z）',undo);bRedo=B('↷','やり直し（'+CTRL+'+Y）',redo);tb.append(mk('span','sep'));
  bNote=B('ノート','ノート：今いる節のメモ。見出しごとに保存され、編集できる人に見える',function(){toggleNote()});bNote.setAttribute('aria-pressed','false');
  B('?','操作の一覧（?）',help);tb.append(mk('span','sep'));
  msgEl=mk('span','ve-msg');msgEl.setAttribute('role','status');tb.append(msgEl);
  B('終える','編集を終える',function(){setOn(false)});
  note=mk('div','ve-note');note.hidden=true;nhd=mk('div','hdr');nta=mk('textarea');nta.id='ve-note';nta.setAttribute('aria-label','ノート');nta.placeholder='この節のメモ（読む人への補足・直した理由など）';
  note.append(nhd,nta);
  nta.addEventListener('focus',function(){nta._b=S.notes.get(S.key)?S.notes.get(S.key).text:'';nta._k=S.key});
  nta.addEventListener('blur',function(){commitNote()});
  chip=mk('button','ve-chip','↺ 元に戻す');chip.type='button';chip.hidden=true;chip.setAttribute('aria-label','この文を元に戻す');
  chip.onmousedown=function(e){e.preventDefault()};
  chip.onclick=function(){if(chip._el)revertEl(chip._el);hideChip()};
  ui_.append(btnOpen,note,tb,chip);document.body.append(ui_);
}
function ui(){
  if(!ui_)return;
  var show=S.r&&S.r.can;ui_.hidden=!show;if(!show)return;
  btnOpen.disabled=!S.loaded;btnOpen.title=S.loaded?'編集（E）':(S.failed?'保存先に接続できません':'読み込み中');
  tb.hidden=!S.on;note.hidden=!(S.on&&S.note);bNote.setAttribute('aria-pressed',S.note?'true':'false');
  bUndo.disabled=!S.hist.length;bRedo.disabled=!S.redo.length;
  bUndo.title='元に戻す（'+CTRL+'+Z）'+(S.hist.length?'：'+S.hist[S.hist.length-1].label:'');
  var ns=S.stale.size,t='';
  if(S.on)t='編集中・保存済み '+S.edits.size+' 件';
  if(S.msg)t=S.msg;
  if(S.failed&&!S.loaded)t='編集を読み込めません（元の文のまま）';
  msgEl.textContent=t;
  var old=$('.ve-warnb',tb);if(old)old.remove();
  if(ns&&S.on){var w=mk('button','ve-btn ve-warnb','元の文が変わっています '+ns+' 件'+(S.list?'（閉じる）':'（見る）'));w.type='button';w.style.color='var(--ui-bad)';w.onclick=function(){S.list=!S.list;ui()};msgEl.after(w)}
  if(list){list.remove();list=null}
  if(S.list&&ns&&S.on){list=mk('div','ve-list');list.append(mk('p','','元の文が変わった編集です（適用していません）。内容を確かめて、要らなければ消してください。'));
    var ul=mk('ul');ul.style.cssText='margin:0;padding:0';
    S.stale.forEach(function(ed,eid){var li=mk('li');li.append(mk('span','',V.text(V.clean(ed.html)).slice(0,80)));
      var d=mk('button','ve-btn','消す');d.type='button';d.onclick=function(){drop(eid)};li.append(d);ul.append(li)});
    list.append(ul);ui_.append(list)}
  note.style.bottom=tb.offsetHeight+'px';
  if(S.on&&S.note)$('body').style.paddingBottom=(tb.offsetHeight+note.offsetHeight+24)+'px';else $('body').style.paddingBottom='';
}
function say(t,ms){S.msg=t;ui();clearTimeout(say.t);say.t=setTimeout(function(){S.msg='';ui()},ms||3000)}
function setOn(on){
  if(on&&!(S.loaded&&S.r&&S.r.can))return;S.on=on;document.body.classList.toggle('ve-editing',on);
  $$('[data-eid]').forEach(function(el){if(on){el.setAttribute('contenteditable','true');el.setAttribute('spellcheck','false')}else{el.removeAttribute('contenteditable');el.removeAttribute('spellcheck')}});
  if(!on&&document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  hideChip();closeMenu();if(on)say('編集モード：? で操作の一覧',4000);else{S.list=false;ui()}
  if(on)curHeading();
}
function hideChip(){if(chip){chip.hidden=true;chip._el=null}}
function showChip(el){
  if(!S.on||!el||!el.dataset.ve)return;
  var r=el.getBoundingClientRect();if(!r.width)return;
  chip.hidden=false;chip._el=el;
  var w=chip.offsetWidth||90,x=Math.max(4,Math.min(innerWidth-w-4,r.right-w)),y=r.top-34;if(y<44)y=Math.min(innerHeight-40,r.bottom+2);
  chip.style.left=x+'px';chip.style.top=y+'px';
}
function closeMenu(){if(menu){menu.remove();menu=null}}
function openMenu(el,x,y){
  closeMenu();menu=mk('div','ve-menu');var b=mk('button','','元の文に戻す');b.type='button';
  b.onclick=function(){closeMenu();revertEl(el)};menu.append(b);ui_.append(menu);
  menu.style.left=Math.max(4,Math.min(innerWidth-menu.offsetWidth-4,x))+'px';menu.style.top=Math.max(4,Math.min(innerHeight-menu.offsetHeight-4,y))+'px';b.focus();
}
function help(){
  if(dlg){dlg.remove();dlg=null;return}
  dlg=mk('div','ve-dlg');var c=mk('div');c.setAttribute('role','dialog');c.setAttribute('aria-label','操作の一覧');
  c.append(mk('h2','','操作の一覧（スライドの編集と同じ）'));var t=mk('table');
  [['E','編集に入る'],['クリック','文章をその場で直す（打てるのは文字だけ。Enter は改行）'],['Esc','入力を抜ける'],[CTRL+'+Z','元に戻す（文の中で入力しているときは、その文の中の取り消し）'],[CTRL+'+Y／'+CTRL+'+Shift+Z','やり直し'],[CTRL+'+S','保存の確認（直すたびに自動で保存されている）'],['右クリック／ホバー','直した文を元の文に戻す'],['ノート','今いる節のメモ（見出しごと）'],['?','この一覧']].forEach(function(r){var tr=mk('tr');tr.append(mk('td','',r[0]),mk('td','',r[1]));t.append(tr)});
  var b=mk('button','ve-btn','閉じる');b.type='button';b.style.marginTop='12px';b.onclick=function(){dlg.remove();dlg=null};
  c.append(t,b);dlg.append(c);dlg.addEventListener('pointerdown',function(e){if(e.target===dlg){dlg.remove();dlg=null}});ui_.append(dlg);b.focus();
}

/* ── 保存・取り消し・やり直し（1 要素 = 1 手） ── */
function fail(e){say(V.errMsg(e),6000);return false}
function persist(el,html){
  var st=el._ve,eid=el.dataset.eid,r=S.r;
  if(html===st.o){
    if(!S.edits.has(eid)&&!S.stale.has(eid)){st.cur=html;return Promise.resolve(true)}
    return V.del(r,eid).then(function(){S.edits.delete(eid);S.stale.delete(eid);st.cur=html;applyEid(eid);return true},fail)}
  var data={orig:st.h,html:html};
  return V.put(r,eid,data).then(function(){S.edits.set(eid,Object.assign({by:r.uid},data));S.stale.delete(eid);st.cur=html;el.dataset.ve='1';applyEid(eid);return true},fail);
}
function push(h){S.hist.push(h);if(S.hist.length>200)S.hist.shift();S.redo=[]}
function commit(el,label){
  var st=el._ve;if(!st||!S.r)return;var eid=el.dataset.eid,html=V.clean(el.innerHTML);
  if(html===st.cur)return;
  if(!V.plain(html)){el.innerHTML=st.cur;return}                       /* 空にしたら戻す */
  var b=st.cur;say('保存中…',8000);
  persist(el,html).then(function(ok){if(!ok){el.dataset.veErr='1';return}push({k:'t',id:eid,b:b,a:html,label:label||'文章の編集'});say('保存しました');ui()});
}
function revertEl(el){
  var st=el._ve;if(!st)return;if(document.activeElement===el)el.blur();
  var b=st.cur;if(b===st.o)return;
  persist(el,st.o).then(function(ok){if(ok){push({k:'t',id:el.dataset.eid,b:b,a:st.o,label:'元の文に戻す'});say('元に戻しました');ui()}});
}
function drop(eid){V.del(S.r,eid).then(function(){S.edits.delete(eid);S.stale.delete(eid);applyEid(eid);ui()},fail)}
function go(h,to){   /* 履歴 1 手を to（b か a）の状態にする */
  var v=h[to];
  if(h.k==='t'){var el=$('[data-eid="'+h.id+'"]');if(!el||!el._ve)return Promise.resolve(false);if(document.activeElement===el)el.blur();
    return persist(el,v).then(function(ok){if(ok){el.scrollIntoView({block:'center',behavior:'auto'})}return ok})}
  return setNote(h.id,v);
}
function undo(){
  if(document.activeElement&&document.activeElement.blur&&(document.activeElement.isContentEditable||document.activeElement===nta))document.activeElement.blur();
  var h=S.hist.pop();if(!h){ui();return}
  go(h,'b').then(function(ok){if(ok){S.redo.push(h);say('元に戻しました：'+h.label)}else S.hist.push(h);ui()});ui();
}
function redo(){
  var h=S.redo.pop();if(!h){ui();return}
  go(h,'a').then(function(ok){if(ok){S.hist.push(h);say('やり直しました：'+h.label)}else S.redo.push(h);ui()});ui();
}

/* ── ノート（見出しごと。doc は note.<見出しの eid>） ── */
function heads(){return $$('h1[data-eid],h2[data-eid],h3[data-eid]')}
function curHeading(){
  if(document.activeElement===nta)return;                 /* ノートを書いている間は節を替えない */
  var hs=heads(),pick=hs[0],lim=innerHeight*.4;
  hs.forEach(function(h){if(h.getBoundingClientRect().top<=lim)pick=h});
  if(pick&&pick.dataset.eid!==S.key){S.key=pick.dataset.eid;showNote(pick)}else if(pick&&!nhd.textContent)showNote(pick);
}
function showNote(h){
  if(document.activeElement===nta)return;
  nhd.textContent='';nhd.append(mk('span','','ノート：'+V.norm(h.textContent).slice(0,60)));
  var n=S.notes.get(S.key);nta.value=n?n.text:'';
}
function toggleNote(){S.note=!S.note;ui();if(S.note)curHeading()}
function setNote(key,text){
  var r=S.r,id='note.'+key;
  var p=text?V.put(r,id,{text:text}).then(function(){S.notes.set(key,{text:text})}):V.del(r,id).then(function(){S.notes.delete(key)});
  return p.then(function(){if(key===S.key&&document.activeElement!==nta)nta.value=text;return true},fail);
}
function commitNote(){
  var k=nta._k;if(k==null||!S.r)return;var b=nta._b||'',a=nta.value.replace(/\s+$/,'');nta._k=null;
  if(a===b)return;say('保存中…',8000);
  setNote(k,a).then(function(ok){if(ok){push({k:'n',id:k,b:b,a:a,label:'ノート'});say('ノートを保存しました');ui()}});
}

/* ── 入力まわり ── */
function ed(t){var n=t&&t.nodeType===3?t.parentNode:t;return n&&n.closest?n.closest('[data-eid][contenteditable]'):null}
function typing(t){return !!(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))}
function wire(){
  document.addEventListener('focusout',function(e){var el=ed(e.target);if(el&&S.on)commit(el)});
  document.addEventListener('focusin',function(e){var el=ed(e.target);if(el)showChip(el)});
  document.addEventListener('beforeinput',function(e){
    if(!ed(e.target))return;var t=e.inputType||'';
    if(t==='insertParagraph'){e.preventDefault();document.execCommand('insertLineBreak')}
    else if(/^format/.test(t)||t==='insertFromDrop'||t==='insertFromYank')e.preventDefault();
  });
  document.addEventListener('paste',function(e){if(!ed(e.target))return;e.preventDefault();
    var t=(e.clipboardData&&e.clipboardData.getData('text/plain'))||'';document.execCommand('insertText',false,t.replace(/\r?\n+/g,' '))});
  document.addEventListener('drop',function(e){if(ed(e.target))e.preventDefault()});
  document.addEventListener('contextmenu',function(e){var el=S.on&&ed(e.target);if(el&&el.dataset.ve){e.preventDefault();openMenu(el,e.clientX,e.clientY)}});
  document.addEventListener('pointerover',function(e){var el=S.on&&ed(e.target);if(el)showChip(el)});
  document.addEventListener('pointerout',function(){if(chip&&!chip.hidden){clearTimeout(showChip.t);showChip.t=setTimeout(function(){if(document.activeElement!==chip._el&&!chip.matches(':hover'))hideChip()},700)}});
  document.addEventListener('pointerdown',function(e){if(menu&&!menu.contains(e.target))closeMenu()},true);
  addEventListener('scroll',function(){hideChip();if(S.on&&S.note){clearTimeout(wire.t);wire.t=setTimeout(curHeading,120)}},true);addEventListener('resize',hideChip);
  /* キーは PowerPoint 型（スライドの editor.js）に合わせる */
  addEventListener('keydown',function(e){
    var k=e.key,mod=e.ctrlKey||e.metaKey,t=e.target;
    if(e.isComposing||e.keyCode===229)return;
    if(!S.on){if((k==='e'||k==='E')&&!mod&&!e.altKey&&!typing(t)&&S.loaded&&S.r&&S.r.can){e.preventDefault();setOn(true)}return}
    if(k==='Escape'){if(dlg){dlg.remove();dlg=null}else if(menu)closeMenu();else if(typing(t)&&t.blur)t.blur();return}
    if(mod&&(k==='s'||k==='S')){e.preventDefault();if(typing(t)&&t.blur)t.blur();say('文章は直すたびに保存されます（保存済み '+S.edits.size+' 件）');return}
    if(mod&&/^[biuBIU]$/.test(k)&&ed(t)){e.preventDefault();return}
    if(typing(t)){return}                                         /* 入力中の Ctrl+Z は、その入力欄の中の取り消し */
    if(mod&&(k==='z'||k==='Z')&&!e.shiftKey){e.preventDefault();undo();return}
    if(mod&&(k==='y'||k==='Y'||((k==='z'||k==='Z')&&e.shiftKey))){e.preventDefault();redo();return}
    if(k==='?'||(mod&&k==='/')){e.preventDefault();help()}
  },true);
}

/* ── 読み込みと監視 ── */
function onSnap(snap){
  var ids=[];
  snap.docChanges().forEach(function(c){
    var id=c.doc.id,d=c.doc.data()||{};
    if(id.slice(0,5)==='note.'){var key=id.slice(5);if(c.type==='removed'||typeof d.text!=='string')S.notes.delete(key);else S.notes.set(key,d);
      if(key===S.key&&document.activeElement!==nta){var n=S.notes.get(key);nta.value=n?n.text:''}return}
    if(id.indexOf('.')>=0&&/^(s|a)\./.test(id))return;                  /* スライドの保存（deck_share.js）は別のページ */
    ids.push(id);
    if(c.type==='removed'){S.edits.delete(id);return}
    if(typeof d.html==='string'&&typeof d.orig==='string')S.edits.set(id,d);else S.edits.delete(id)});
  var first=!S.loaded;S.loaded=true;S.failed=false;clearTimeout(S.t);
  ids.forEach(applyEid);
  if(first)S.edits.forEach(function(d,id){if(!$('[data-eid="'+id+'"]')&&!S.stale.has(id))S.stale.set(id,d)});   /* 該当する文が無い編集 */
  ui();
}
async function init(){
  build();tagDoc();
  var r=await V.ready();if(!r)return;
  S.r=r;wire();
  S.t=setTimeout(function(){if(!S.loaded){S.failed=true;ui()}},10000);
  try{r.coll.onSnapshot(onSnap,function(){S.failed=true;ui()})}catch(e){S.failed=true}
  ui();
}
window.__VE={S:S};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
