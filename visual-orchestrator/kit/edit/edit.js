/* kit/edit/edit.js — 文章をその場で直す部品（レポート・スライド・資料の共通）。
   保存先は Artifact の db（コレクション edits、ドキュメント＝eid）。ページ全体の再公開はしない。
   add_edit.py が data-eid を付けて埋め込む。スライドのように後から描かれる文は、この中で付ける。 */
(function(){
'use strict';
if(window.__VE)return;window.__VE=1;
var OK={B:1,I:1,STRONG:1,EM:1,CODE:1,SUB:1,SUP:1,BR:1};
var CAND='p,h1,h2,h3,h4,h5,h6,li,td,th,figcaption,dd,dt,.credit';
var SLIDE='.ln,td';
var DYN={TABLE:1,TBODY:1,THEAD:1,TFOOT:1,TR:1,UL:1,OL:1,DL:1,P:1,SPAN:1,LI:1,TD:1,TH:1,DD:1,DT:1,OUTPUT:1,LABEL:1};
var EXC='math,svg,canvas,iframe,pre,script,style,textarea,select,button,label,output,noscript,template,nav,summary,[data-noedit],.noedit,#ve-ui,.vk-bar,.vk-notes-view,.vk-edit,.phbox';
var EXC_SL=EXC.replace('button,','').replace('label,','');   /* スライドの一覧の絵は button の中にある */
var S={db:null,coll:null,can:false,uid:null,edits:new Map(),stale:new Map(),on:false,loaded:false,failed:false,msg:'',q:{},list:false};
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var label=window.VK?'文章を直す':'編集';

/* ── 文字の扱い（add_edit.py と同じ手順） ── */
function norm(t){return String(t||'').replace(/​/g,'').replace(/\s+/g,' ').trim()}
function fnv(s){var h=0x811c9dc5;for(var i=0;i<s.length;i++){h=(h^s.charCodeAt(i))>>>0;h=Math.imul(h,16777619)>>>0}return ('00000000'+h.toString(16)).slice(-8)}
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function walk(n){var o='';Array.prototype.forEach.call(n.childNodes,function(c){
  if(c.nodeType===3)o+=esc(c.nodeValue);
  else if(c.nodeType===1){var tg=c.tagName;
    if(tg==='BR')o+='<br>';
    else if(OK[tg]){var inner=walk(c);if(inner){var l=tg.toLowerCase();o+='<'+l+'>'+inner+'</'+l+'>'}}
    else o+=walk(c)}});return o}
function clean(h){var t=document.createElement('template');t.innerHTML=String(h||'');return walk(t.content).replace(/(<br>)+$/,'')}   /* 許可した印だけ残す */
function plain(h){return !!String(h).replace(/<[^>]*>/g,'').replace(/[​\s]|&nbsp;/g,'')}
function text(h){var t=document.createElement('template');t.innerHTML=h;return norm(t.content.textContent)}

/* ── 直せる文か ── */
function isCand(el){
  if(el.closest(el.closest('.vk-s')?EXC_SL:EXC)||el.id)return false;
  for(var a=el.parentElement;a;a=a.parentElement)if(a.id&&DYN[a.tagName])return false;   /* 動かして書き換える入れ物の中 */
  if(window.VK&&!el.closest('.vk-s'))return false;                  /* スライドの画面では舞台の中だけ */
  var k=el.getElementsByTagName('*');for(var i=0;i<k.length;i++)if(!OK[k[i].tagName])return false;
  return !!norm(el.textContent);
}
function reg(el,h){el._ve={h:h,o:clean(el.innerHTML),cur:null};el._ve.cur=el._ve.o}
function tagList(list,scope,regOnly){
  var cnt={};
  list.forEach(function(el){
    if(el.dataset.eid){reg(el,el.dataset.eh||fnv(norm(el.textContent)));var m=/^(.*)-(\d+)$/.exec(el.dataset.eid);if(m)cnt[m[1]]=Math.max(cnt[m[1]]||0,+m[2]+1);return}
    if(regOnly||!isCand(el))return;
    var h=fnv(norm(el.textContent)),s=h.slice(0,6),n=cnt[s]||0;cnt[s]=n+1;
    el.dataset.eid=(scope?scope+'.':'')+s+'-'+n;el.dataset.eh=h;reg(el,h)});
}
function tagDoc(){var l=$$(CAND).filter(function(e){return !e.closest('.vk-s')});tagList(l,'',l.some(function(e){return e.dataset.eid}))}   /* add_edit.py が付けてあれば、新しくは付けない */
function tagSlide(root){
  if(root.dataset.veDone)return;root.dataset.veDone='1';
  var sid=String(root.dataset.sid||'x').replace(/[^A-Za-z0-9_]/g,'_');
  var list=$$(SLIDE,root);tagList(list,sid);
  var ch=false;list.forEach(function(el){if(el._ve){applyEl(el)&&(ch=true);if(S.on&&el.closest('.vk-box'))mk(el,true)}});
  if(ch)refit(root);
}
function refit(root){try{if(window.VK&&VK.fit&&root.closest('.vk-box,.vk-print'))VK.fit(root)}catch(e){}}

/* ── 編集の反映 ── */
function applyEl(el){   /* 変えたら true */
  var st=el._ve;if(!st)return false;var eid=el.dataset.eid,ed=S.edits.get(eid),was=el.dataset.ve;
  if(!ed){
    if(was==='stale'){delete el.dataset.ve;S.stale.delete(eid);return false}
    if(was){delete el.dataset.ve;st.cur=st.o;if(el!==document.activeElement)el.innerHTML=st.o;return true}
    return false}
  if(ed.orig!==st.h){el.dataset.ve='stale';S.stale.set(eid,ed);return false}
  S.stale.delete(eid);
  var html=clean(ed.html);
  if(el===document.activeElement){st.cur=html;return false}
  var diff=clean(el.innerHTML)!==html;if(diff)el.innerHTML=html;
  el.dataset.ve='1';st.cur=html;return diff||was!=='1';
}
function applyEid(eid){var ch=false;$$('[data-eid="'+eid+'"]').forEach(function(el){if(applyEl(el)){refit(el.closest('.vk-s')||document.body)}})}
function applyAll(ids){ids.forEach(applyEid);ui()}

/* ── 編集の状態 ── */
function region(el){return !window.VK||!!el.closest('.vk-box')}
function mk(el,on){if(on){el.setAttribute('contenteditable','true');el.setAttribute('spellcheck','false')}else{el.removeAttribute('contenteditable');el.removeAttribute('spellcheck')}}
function setOn(on){
  if(on&&!S.loaded)return;S.on=on;document.body.classList.toggle('ve-editing',on);
  $$('[data-eid]').forEach(function(el){mk(el,on&&region(el))});
  if(!on&&document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  hideChip();closeMenu();ui();
}
function inPlay(){return !window.VK||!!$('.vk-play')}

/* ── 画面の部品 ── */
var ui_,btn,bar,chip,menu,list;
function mkEl(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function build(){
  ui_=mkEl('div');ui_.id='ve-ui';ui_.hidden=true;
  btn=mkEl('button','ve-btn',label);btn.type='button';btn.setAttribute('aria-pressed','false');
  btn.onclick=function(){setOn(!S.on)};
  bar=mkEl('div','ve-bar');bar.hidden=true;bar.setAttribute('role','status');
  chip=mkEl('button','ve-chip','↺ 元に戻す');chip.type='button';chip.hidden=true;chip.setAttribute('aria-label','この文を元に戻す');
  chip.onmousedown=function(e){e.preventDefault()};
  chip.onclick=function(){if(chip._el)revertEl(chip._el);hideChip()};
  ui_.append(btn,bar,chip);document.body.append(ui_);
}
function ui(){
  if(!ui_)return;
  if(S.on&&!inPlay()){S.on=false;document.body.classList.remove('ve-editing');$$('[data-eid]').forEach(function(el){mk(el,false)})}
  var show=S.db&&S.can&&inPlay();
  ui_.hidden=!show;if(!show)return;
  btn.hidden=!S.db;btn.disabled=!S.loaded&&!S.on;btn.setAttribute('aria-pressed',S.on?'true':'false');
  btn.textContent=S.on?'終える':label;
  btn.title=S.loaded?'':(S.failed?'保存先に接続できません':'読み込み中');
  var ns=S.stale.size,parts=[];
  bar.textContent='';
  if(S.on)bar.append(mkEl('span','', '編集中・保存済み（'+S.edits.size+' 件）'));
  if(S.msg)bar.append(mkEl('span','',S.msg));
  if(S.failed&&!S.loaded)bar.append(mkEl('span','ve-warn','編集を読み込めません（元の文のまま）'));
  if(ns){bar.append(mkEl('span','ve-warn','元の文が変わっています（'+ns+' 件・適用していません）'));
    var b=mkEl('button','', S.list?'閉じる':'見る');b.type='button';b.onclick=function(){S.list=!S.list;ui()};bar.append(b)}
  bar.dataset.bad=ns||(S.failed&&!S.loaded)?'1':'0';
  bar.hidden=!bar.childNodes.length;
  if(list){list.remove();list=null}
  if(S.list&&ns){list=mkEl('div','ve-list');list.append(mkEl('p','','元の文が変わった編集です。内容を確かめて、要らなければ消してください。'));
    var ul=mkEl('ul');ul.style.cssText='margin:0;padding:0';
    S.stale.forEach(function(ed,eid){var li=mkEl('li');li.append(mkEl('span','',text(clean(ed.html)).slice(0,80)));
      var d=mkEl('button','','消す');d.type='button';d.onclick=function(){drop(eid)};li.append(d);ul.append(li)});
    list.append(ul);ui_.append(list)}
}
function say(t,ms){S.msg=t;ui();clearTimeout(say.t);if(t)say.t=setTimeout(function(){S.msg='';ui()},ms||3000)}
function hideChip(){if(chip){chip.hidden=true;chip._el=null}}
function showChip(el){
  if(!S.on||!el||!el.dataset.ve)return;clearTimeout(showChip.t);
  var r=el.getBoundingClientRect();if(!r.width)return;
  chip.hidden=false;chip._el=el;
  var w=chip.offsetWidth||90,x=Math.max(4,Math.min(innerWidth-w-4,r.right-w)),y=r.top-34;if(y<44)y=Math.min(innerHeight-40,r.bottom+2);
  chip.style.left=x+'px';chip.style.top=y+'px';
}
function closeMenu(){if(menu){menu.remove();menu=null}}
function openMenu(el,x,y){
  closeMenu();menu=mkEl('div','ve-menu');var b=mkEl('button','','元の文に戻す');b.type='button';
  b.onclick=function(){closeMenu();revertEl(el)};menu.append(b);ui_.append(menu);
  menu.style.left=Math.max(4,Math.min(innerWidth-menu.offsetWidth-4,x))+'px';menu.style.top=Math.max(4,Math.min(innerHeight-menu.offsetHeight-4,y))+'px';b.focus();
}

/* ── 保存（1 要素ずつ・変わった時だけ） ── */
function enqueue(eid,fn){var p=(S.q[eid]||Promise.resolve()).then(fn,fn);S.q[eid]=p;return p}
function errMsg(e){return '保存できませんでした（'+((e&&e.code)||'不明')+'）'}
function commit(el){
  var st=el._ve;if(!st||!S.coll)return;var eid=el.dataset.eid,html=clean(el.innerHTML);
  if(html===st.cur)return;
  if(!plain(html)){el.innerHTML=st.cur;return}                       /* 空にしたら戻す */
  var doc=S.coll.doc(eid);
  if(html===st.o){                                                      /* 元の文と同じになった */
    if(!S.edits.has(eid)&&!S.stale.has(eid)){st.cur=html;return}
    enqueue(eid,function(){return doc.delete().then(function(){S.edits.delete(eid);S.stale.delete(eid);applyEid(eid);say('元に戻しました')},function(e){say(errMsg(e),5000)})});return}
  var data={orig:st.h,html:html,by:S.uid,at:new Date().toISOString()};
  say('保存中…',8000);
  enqueue(eid,function(){return doc.set(data).then(function(){
    st.cur=html;S.edits.set(eid,data);S.stale.delete(eid);el.dataset.ve='1';applyEid(eid);ui();say('保存しました');refit(el.closest('.vk-s')||document.body)
  },function(e){say(errMsg(e),6000);el.dataset.veErr='1'})});
}
function revertEl(el){
  var eid=el.dataset.eid;if(document.activeElement===el)el.blur();
  enqueue(eid,function(){return S.coll.doc(eid).delete().then(function(){S.edits.delete(eid);S.stale.delete(eid);applyEid(eid);say('元に戻しました')},function(e){say(errMsg(e),5000)})});
}
function drop(eid){enqueue(eid,function(){return S.coll.doc(eid).delete().then(function(){S.edits.delete(eid);S.stale.delete(eid);applyEid(eid);ui()},function(e){say(errMsg(e),5000)})})}

/* ── 入力まわり ── */
function ed(t){var n=t&&t.nodeType===3?t.parentNode:t;return n&&n.closest?n.closest('[data-eid][contenteditable]'):null}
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
  document.addEventListener('pointerout',function(e){if(chip&&!chip.hidden){clearTimeout(showChip.t);showChip.t=setTimeout(function(){if(document.activeElement!==chip._el&&!chip.matches(':hover'))hideChip()},700)}});
  document.addEventListener('pointerdown',function(e){if(menu&&!menu.contains(e.target))closeMenu()},true);
  addEventListener('scroll',hideChip,true);addEventListener('resize',hideChip);
  /* スライドの発表の操作（キー・クリックで進む）と衝突させない：編集中は発表側へ渡さない。 */
  addEventListener('keydown',function(e){
    if(!S.on)return;
    if(e.key==='Escape'){if(menu)closeMenu();else if(document.activeElement&&document.activeElement.isContentEditable)document.activeElement.blur();else if(!window.VK)setOn(false)}
    else if((e.ctrlKey||e.metaKey)&&/^[biuBIU]$/.test(e.key)&&ed(e.target))e.preventDefault();
    if(window.VK&&$('.vk-play'))e.stopImmediatePropagation();
  },true);
  document.addEventListener('click',function(e){if(S.on&&window.VK&&e.target.closest&&e.target.closest('.vk-view')&&!e.target.closest('button'))e.stopPropagation()},true);
}

/* ── 読み込みと監視 ── */
function onSnap(snap){
  var ids=[];
  snap.docChanges().forEach(function(c){
    var id=c.doc.id;ids.push(id);
    if(c.type==='removed'){S.edits.delete(id);return}
    var d=c.doc.data()||{};
    if(typeof d.html==='string'&&typeof d.orig==='string')S.edits.set(id,d);else S.edits.delete(id)});
  var first=!S.loaded;S.loaded=true;S.failed=false;clearTimeout(S.t);
  applyAll(ids);
  if(first&&!window.VK)S.edits.forEach(function(d,id){if(!$('[data-eid="'+id+'"]')&&!S.stale.has(id))S.stale.set(id,d)});   /* 該当する文が無い編集 */
  ui();
}
function scan(){$$('.vk-s').forEach(tagSlide);if(!S.coll&&!window.VK)return;ui()}
async function init(){
  build();tagDoc();scan();
  var lastPlay=inPlay();
  new MutationObserver(function(ms){var go=false;
    ms.forEach(function(m){var t=m.target.nodeType===1?m.target:m.target.parentNode;if(t&&t.closest&&t.closest('#ve-ui'))return;
      Array.prototype.forEach.call(m.addedNodes,function(n){if(n.nodeType===1&&(n.matches('.vk-s,.vk-play,.vk-print')||n.querySelector('.vk-s,.vk-play,.vk-print')))go=true})});
    if(go)scan();
    var p=inPlay();if(p!==lastPlay){lastPlay=p;ui()}}).observe(document.body,{childList:true,subtree:true});
  var cl=window.claude;if(!cl||!cl.use)return;
  var db=null,user=null;
  try{db=await cl.use('db')}catch(e){}
  if(!db)return;
  try{user=await cl.use('user')}catch(e){}
  try{S.can=user?!!(await user.canEdit()):false}catch(e){}
  try{S.uid=user&&user.id?await user.id():null}catch(e){}
  S.db=db;S.coll=db.collection('edits');wire();
  S.t=setTimeout(function(){if(!S.loaded){S.failed=true;ui()}},10000);
  try{S.coll.onSnapshot(onSnap,function(e){S.failed=true;ui()})}catch(e){S.failed=true}
  ui();
}
window.__VE={S:S,clean:clean,fnv:fnv};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
