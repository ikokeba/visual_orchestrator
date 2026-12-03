/* kit/dbsave/deck_share.js — スライドの PowerPoint 型の編集（kit/slides/editor.js）の保存先に、公開ページの db を足す。
   HTML／JSON のダウンロード（deck.js の app.save）は今までどおり。ここは「公開ページに保存」を足すだけ。
   db の edits に、1 枚 1 件（s.<スライドの id>）＋ 並び順 1 件（deck）＋ 新しく入れた画像（a.<画像の id>）。
   1 件は 256 KiB までなので、デッキ全体を 1 件にしない。元の原稿が変わったスライドの保存は適用せず、知らせる。 */
(function(){
'use strict';
var V=window.VKS;if(!V)return;
var MAX=240000;
V.attachDeck=function(app){
  var S={r:null,docs:new Map(),loaded:false,sig:'',pend:false,stale:0,saving:false,subs:[]};
  var rep=function(k,v){return k[0]==='_'?undefined:v};
  var ser=function(s){return JSON.stringify(s,rep)};
  var orig=app.deck.slides.map(function(s){return JSON.parse(ser(s))});          /* 描く前の元の姿 */
  var oh=new Map(orig.map(function(s){return [s.id,V.fnv(ser(s))]}));
  var base=V.fnv(orig.map(function(s){return s.id}).join(','));
  var origAssets=Object.assign({},app.deck.assets||{});
  var sigNow=function(){return V.fnv(ser(app.deck.slides)+'|'+Object.keys(app.deck.assets||{}).length)};
  var notify=function(){S.subs.forEach(function(f){try{f()}catch(e){}})};
  S.sig=sigNow();

  function compute(){
    var m=new Map(),stale=0;orig.forEach(function(s){m.set(s.id,s)});
    var extra=[];
    S.docs.forEach(function(d,id){
      if(id.slice(0,2)!=='s.'||typeof d.json!=='string')return;var sid=id.slice(2),sl;
      try{sl=JSON.parse(d.json)}catch(e){return}
      if(d.orig==='new'){m.set(sid,sl);if(!oh.has(sid))extra.push(sid)}
      else if(oh.get(sid)===d.orig)m.set(sid,sl);
      else stale++;
    });
    var dk=S.docs.get('deck'),order=null;
    if(dk&&Array.isArray(dk.order)){if(dk.base===base)order=dk.order;else stale++}
    var ids=order||orig.map(function(s){return s.id}).concat(extra);
    return {slides:ids.filter(function(id){return m.has(id)}).map(function(id){return JSON.parse(JSON.stringify(m.get(id)))}),stale:stale};
  }
  function apply(){
    var c=compute();S.stale=c.stale;
    S.docs.forEach(function(d,id){if(id.slice(0,2)==='a.'&&typeof d.data==='string')app.deck.assets[id.slice(2)]=d.data});
    var same=ser(c.slides)===ser(app.deck.slides);
    if(!same){app.deck.slides=c.slides;S.sig=sigNow();app.redraw&&app.redraw()}
    else S.sig=sigNow();
    notify();
  }
  S.ok=function(){return !!(S.r&&S.r.can)};
  S.dirty=function(){return S.loaded&&sigNow()!==S.sig};
  S.stale_=function(){return S.stale};
  S.onChange=function(f){S.subs.push(f)};
  S.settle=function(){if(S.pend){S.pend=false;apply()}};   /* 編集中に届いた他の人の保存は、編集を出てから反映する */
  S.save=async function(say){
    say=say||function(){};
    if(!S.ok()){say('この画面では公開ページに保存できません');return false}
    if(!S.loaded){say('保存先を読み込み中です');return false}
    if(S.saving)return false;S.saving=true;
    try{
      var cur=app.deck.slides,r=S.r,ops=[],skipped=0,n=0,ids=new Set(cur.map(function(s){return s.id}));
      cur.forEach(function(s){
        var json=ser(s),o=oh.get(s.id),id='s.'+s.id,had=S.docs.get(id);
        if(o!==undefined&&V.fnv(json)===o){if(had)ops.push(V.del(r,id).then(function(){S.docs.delete(id)}));return}
        if(had&&had.json===json&&had.orig===(o===undefined?'new':o))return;
        if(json.length>MAX){skipped++;return}
        var d={orig:o===undefined?'new':o,json:json};n++;
        ops.push(V.put(r,id,d).then(function(){S.docs.set(id,d)}));
      });
      S.docs.forEach(function(d,id){if(id.slice(0,2)==='s.'&&!ids.has(id.slice(2)))ops.push(V.del(r,id).then(function(){S.docs.delete(id)}))});
      /* 新しく入れた画像（元のページに無いもの） */
      var used=new Set();cur.forEach(function(s){s.els.forEach(function(e){if(e.type==='image'&&e.asset)used.add(e.asset)})});
      used.forEach(function(a){
        if(origAssets[a]!==undefined||S.docs.has('a.'+a))return;var data=app.deck.assets[a];
        if(typeof data!=='string'||data.length>MAX){skipped++;return}
        ops.push(V.put(r,'a.'+a,{data:data}).then(function(){S.docs.set('a.'+a,{data:data})}));
      });
      S.docs.forEach(function(d,id){if(id.slice(0,2)==='a.'&&!used.has(id.slice(2)))ops.push(V.del(r,id).then(function(){S.docs.delete(id)}))});
      /* 並び順 */
      var ord=cur.map(function(s){return s.id}),same=ord.join(',')===orig.map(function(s){return s.id}).join(','),dk=S.docs.get('deck');
      if(same){if(dk)ops.push(V.del(r,'deck').then(function(){S.docs.delete('deck')}))}
      else if(!dk||dk.base!==base||dk.order.join(',')!==ord.join(',')){var dd={base:base,order:ord};ops.push(V.put(r,'deck',dd).then(function(){S.docs.set('deck',dd)}))}
      await Promise.all(ops);
      S.sig=sigNow();notify();
      say(skipped?('保存しました。大きすぎて共有できない分が '+skipped+' 件あります（HTML で保存してください）'):'公開ページに保存しました（変わった '+n+' 枚）');
      return true;
    }catch(e){say(V.errMsg(e));return false}
    finally{S.saving=false}
  };
  /* 公開ページの保存をすべて消して、元の原稿に戻す */
  S.reset=async function(say){
    if(!S.ok())return false;var ids=[];S.docs.forEach(function(d,id){ids.push(id)});
    try{await Promise.all(ids.map(function(id){return V.del(S.r,id)}));S.docs.clear();S.pend=false;
      app.deck.slides=JSON.parse(JSON.stringify(orig));S.sig=sigNow();app.redraw&&app.redraw();notify();say&&say('公開ページの保存を消して、元に戻しました');return true}
    catch(e){say&&say(V.errMsg(e));return false}
  };
  S.info=function(){var n=0;S.docs.forEach(function(d,id){if(id.slice(0,2)==='s.')n++});return !S.loaded?(S.r?'読み込み中':''):(n?('公開ページに保存済み '+n+' 枚'):'公開ページへの保存はまだありません')+(S.stale?'／元の原稿が変わったため適用していない保存 '+S.stale+' 件':'')};
  app.share=S;

  V.ready().then(function(r){
    if(!r)return;S.r=r;
    var t=setTimeout(function(){if(!S.loaded){notify()}},10000);
    try{r.coll.onSnapshot(function(snap){
      snap.docChanges().forEach(function(c){if(c.type==='removed')S.docs.delete(c.doc.id);else S.docs.set(c.doc.id,c.doc.data()||{})});
      var first=!S.loaded;S.loaded=true;clearTimeout(t);
      if(S.saving&&!first)return;
      if(app.editing&&app.editing()){S.pend=true;notify();return}
      apply();
    },function(){notify()})}catch(e){}
    notify();
  });
  addEventListener('beforeunload',function(e){if(S.ok()&&S.dirty()){e.preventDefault();e.returnValue=''}});
  return S;
};
})();
