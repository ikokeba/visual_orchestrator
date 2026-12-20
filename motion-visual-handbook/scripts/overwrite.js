/* overwrite.js — 編集画面の「上書き保存」（Ctrl+S）。資料（motion-visual-handbook の hbedit.js）とスライド（kit/slides の editor.js）で共通。
 * 写し：visual-orchestrator/kit/dbsave/overwrite.js と motion-visual-handbook/scripts/overwrite.js は同じ中身（tools/check_skill_docs.py が確かめる）。
 *
 * 保存先は、開いている場所で決まる（上から順に試す）：
 *   1. Claude のページ（claude.ai の Artifact）：capability "artifact" の publish で、同じ URL の新しい版にする。前の版は版の履歴に残る。
 *      公開のとき capabilities に {"artifact":{}} が要る。書けるのは、その Artifact を編集できる人だけ。
 *      まず files の形（{"index.html":…}。3D の図などほかのファイルはそのまま残る）、使えない所では html の形で出す。
 *   2. 手元のファイル（Chrome・Edge で開いた HTML）：File System Access API で、同じファイルに書き戻す。
 *      最初の 1 回だけ保存先を選ぶ（開いているファイルを選ぶと上書き）。選んだ先は IndexedDB に覚え、次からは聞かない。
 *   3. どちらも使えない所（Firefox・Safari など）：今までどおりダウンロード（呼び出し側の download を使う）。
 *
 * 書き出す HTML は、呼び出し側が「元の姿＋記録」から組み立てたもの（hbedit の snapshotHTML、スライドの VK.htmlFile）。
 * 画面の DOM をそのまま書き出さない（Claude の画面が差し込むスクリプトが入るため）。
 *
 * 他の所で先に保存されていたとき（conflict）：画面は最新の版に読み直される。今回の内容は sessionStorage に控え、
 * 次に開いたとき、呼び出し側が「保存できなかった内容」として取り出せる（VKOW.pending）。
 *
 * 使い方：
 *   VKOW.init()                                   … 読み込みの直後に 1 回（artifact の準備を先に始める）
 *   await VKOW.save(html,{name,say,download,keep}) … 'art'｜'file'｜'download'｜false を返す
 *        name＝ダウンロードと保存先の名前、say＝知らせる関数、download(name,data)＝今までの保存（Promise<bool>。知らせは自分で出す）、
 *        keep＝conflict のときに控える文字列（省くと html）、
 *        extra＝files の形のときだけ一緒に出す JSON のファイル {"_saved/edits.json":"…"}（Claude が小さいファイルだけ読んで、原稿に当てられるように）
 *   VKOW.where()   … 今の上書きの先：'art'（Claude のページ）｜'file'（手元のファイル）｜'download'｜'wait'（まだ分からない）
 *   VKOW.resetFile() … 手元のファイルの保存先を忘れる（次の保存で選び直す）
 *   VKOW.pending(key)／VKOW.dropPending(key) … 保存できなかった内容（無ければ null）
 */
(function(){
'use strict';
if(window.VKOW)return;
const cl=()=>window.claude&&typeof window.claude.use==='function'?window.claude:null;
const ST={art:undefined,artP:null,fh:null,form:'files'};
const KEY='vkow:'+location.pathname;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* 1 度で終わりの断り（この画面では二度と使えない）。これが来たら、次の保存先へ回る */
const GONE=new Set(['not_writer','not_granted','not_declared','consent_required','capability_disabled','capability_removed']);

function init(){
 if(ST.artP)return ST.artP;
 const c=cl();
 if(!c){ST.art=null;ST.artP=Promise.resolve(null);return ST.artP}
 ST.artP=Promise.resolve().then(()=>c.use('artifact')).then(a=>{ST.art=a&&typeof a.publish==='function'?a:null;return ST.art},()=>{ST.art=null;return null});
 return ST.artP;
}
function fileOK(){return !cl()&&typeof window.showSaveFilePicker==='function'}
function where(){if(ST.art)return 'art';if(ST.art===undefined&&cl())return 'wait';return fileOK()?'file':'download'}

/* 控え（conflict のとき、画面が読み直される前に） */
function stash(key,data){try{sessionStorage.setItem(KEY+':'+key,JSON.stringify({at:new Date().toISOString(),data}))}catch(e){}}
function pending(key){try{const s=sessionStorage.getItem(KEY+':'+key);return s?JSON.parse(s):null}catch(e){return null}}
function dropPending(key){try{sessionStorage.removeItem(KEY+':'+key)}catch(e){}}

/* ── 1. Claude のページ ── */
async function toArt(html,o){
 if(ST.art===undefined)await Promise.race([init(),sleep(4000)]);
 const a=ST.art;
 if(a===undefined){o.say&&o.say('Claude のページへの保存の準備がまだです。少し待ってから、もう一度保存してください');return 'fail'}
 if(!a)return 'skip';
 stash(o.key||'html',o.keep!=null?o.keep:html);
 const files=()=>{const f={'index.html':{content:html,contentType:'text/html'}};Object.keys(o.extra||{}).forEach(k=>{f[k]={content:o.extra[k],contentType:'application/json'}});return f};
 const once=async form=>{try{await a.publish(form==='files'?files():html);return ''}catch(e){return (e&&e.code)||'upstream_error'}};
 let form=ST.form,err=await once(form);
 /* files の形が使えない所（公開で共有したページなど）では html の形で出す */
 if(form==='files'&&(err==='capability_disabled'||err==='capability_removed')){form='html';const e2=await once(form);if(e2!=='capability_disabled'&&e2!=='capability_removed'){err=e2;ST.form='html'}}
 if(err==='upstream_error'){await sleep(500+Math.random()*1000);err=await once(form)}
 if(!err){dropPending(o.key||'html');o.say&&o.say('上書き保存しました（このページの新しい版。前の版は版の履歴に残ります）');return 'done'}
 if(err==='conflict'){o.say&&o.say('ほかの所で先に保存された版があるので、最新の版に読み直します。今回の内容は、保存メニューの「保存できなかった内容」に残します');return 'fail'}
 dropPending(o.key||'html');
 if(err==='rate_limited'){o.say&&o.say('保存が続きすぎました。少し待ってから、もう一度保存してください');return 'fail'}
 if(GONE.has(err)){ST.art=null;o.note='このページは上書きできない設定です（'+err+'）。';return 'skip'}
 if(err==='too_large'){o.note='大きすぎて上書きできません。';return 'skip'}
 o.note='上書きできませんでした（'+err+'）。';return 'skip';
}

/* ── 2. 手元のファイル（File System Access API）── */
function idb(){return new Promise((ok,ng)=>{const r=indexedDB.open('vkow',1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onsuccess=()=>ok(r.result);r.onerror=()=>ng(r.error)})}
async function idbGet(k){try{const d=await idb();return await new Promise(ok=>{const q=d.transaction('h').objectStore('h').get(k);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)})}catch(e){return null}}
async function idbSet(k,v){try{const d=await idb();const t=d.transaction('h','readwrite');v==null?t.objectStore('h').delete(k):t.objectStore('h').put(v,k)}catch(e){}}
function here(name){const p=decodeURIComponent(location.pathname.split('/').pop()||'');return /\.html?$/i.test(p)?p:name}
async function toFile(html,o){
 if(!fileOK())return 'skip';
 try{
  let fh=ST.fh||await idbGet(KEY);
  if(fh&&fh.queryPermission){let p=await fh.queryPermission({mode:'readwrite'});if(p!=='granted'&&fh.requestPermission)p=await fh.requestPermission({mode:'readwrite'});if(p!=='granted')fh=null}
  if(!fh){o.say&&o.say('上書きするファイルを選んでください（開いているファイルを選ぶと、そこに上書きします。次からは聞きません）');
   fh=await window.showSaveFilePicker({suggestedName:here(o.name),types:[{description:'HTML',accept:{'text/html':['.html','.htm']}}]})}
  const w=await fh.createWritable();await w.write(html);await w.close();
  ST.fh=fh;idbSet(KEY,fh);
  o.say&&o.say('上書き保存しました：'+(fh.name||o.name));return 'done';
 }catch(e){
  if(e&&e.name==='AbortError'){o.say&&o.say('保存をやめました');return 'fail'}
  o.note='ファイルに上書きできませんでした（'+((e&&e.name)||'不明')+'）。';return 'skip';
 }
}
async function resetFile(){ST.fh=null;await idbSet(KEY,null)}

async function save(html,o){
 o=Object.assign({name:'page.html'},o||{});
 const r1=await toArt(html,o);if(r1==='done')return 'art';if(r1==='fail')return false;
 const r2=await toFile(html,o);if(r2==='done')return 'file';if(r2==='fail')return false;
 if(!o.download)return false;
 const ok=await o.download(o.name,html);
 if(ok&&o.note&&o.say)o.say(o.note+'代わりにダウンロードしました：'+o.name);
 return ok?'download':false;
}
window.VKOW={init,save,where,resetFile,pending,dropPending,fileOK};
init();
})();
