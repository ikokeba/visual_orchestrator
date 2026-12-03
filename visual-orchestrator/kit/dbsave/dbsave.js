/* kit/dbsave/dbsave.js — 公開したページで「他の人にも見える保存」をする共通の層（編集の操作そのものは持たない）。
   スライドの editor.js（PowerPoint 型）とレポートの report_editor.js が、同じ db の `edits` に保存するために使う。
   db が無い・ログインしていない・ローカルで開いたときは ready() が null を返し、ページは元のまま動く。 */
(function(){
'use strict';
if(window.VKS)return;
var V=window.VKS={};
var OK={B:1,I:1,STRONG:1,EM:1,CODE:1,SUB:1,SUP:1,BR:1};
/* 文字の扱い（add_report_editor.py と同じ手順。文のハッシュ id の元） */
V.norm=function(t){return String(t||'').replace(/​/g,'').replace(/\s+/g,' ').trim()};
V.fnv=function(s){s=String(s);var h=0x811c9dc5;for(var i=0;i<s.length;i++){h=(h^s.charCodeAt(i))>>>0;h=Math.imul(h,16777619)>>>0}return ('00000000'+h.toString(16)).slice(-8)};
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function walk(n){var o='';Array.prototype.forEach.call(n.childNodes,function(c){
  if(c.nodeType===3)o+=esc(c.nodeValue);
  else if(c.nodeType===1){var tg=c.tagName;
    if(tg==='BR')o+='<br>';
    else if(OK[tg]){var inner=walk(c);if(inner){var l=tg.toLowerCase();o+='<'+l+'>'+inner+'</'+l+'>'}}
    else o+=walk(c)}});return o}
/* 許可した印（b・i・strong・em・code・sub・sup・br）だけ残す。保存するときも読み込むときも通す */
V.clean=function(h){var t=document.createElement('template');t.innerHTML=String(h||'');return walk(t.content).replace(/(<br>)+$/,'')};
V.plain=function(h){return !!String(h).replace(/<[^>]*>/g,'').replace(/[​\s]|&nbsp;/g,'')};
V.text=function(h){var t=document.createElement('template');t.innerHTML=h;return V.norm(t.content.textContent)};
V.errMsg=function(e){return '保存できませんでした（'+((e&&e.code)||'不明')+'）'};
/* 同じ文書への書き込みは 1 つずつ */
var Q={};
V.queue=function(key,fn){var p=(Q[key]||Promise.resolve()).then(fn,fn);Q[key]=p;return p};
/* 保存先：{db, coll（edits）, can（Editor 以上）, uid}。使えないとき null */
var rp=null;
V.ready=function(){
  if(rp)return rp;
  rp=(async function(){
    var cl=window.claude;if(!cl||!cl.use)return null;
    var db=null,user=null;
    try{db=await cl.use('db')}catch(e){}
    if(!db)return null;
    try{user=await cl.use('user')}catch(e){}
    var r={db:db,coll:db.collection('edits'),can:false,uid:null};
    try{r.can=user?!!(await user.canEdit()):false}catch(e){}
    try{r.uid=user&&user.id?await user.id():null}catch(e){}
    return r;
  })();
  return rp;
};
/* 1 件の保存（by・at を付ける） */
V.put=function(r,id,data){return V.queue(id,function(){return r.coll.doc(id).set(Object.assign({},data,{by:r.uid,at:new Date().toISOString()}))})};
V.del=function(r,id){return V.queue(id,function(){return r.coll.doc(id).delete()})};
})();
