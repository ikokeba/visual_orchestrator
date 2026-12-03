// 元：/mnt/project-files/famous-papers/report/ai/section.html の <script>（学習済みの重み ai-data の JSON は除いた。元の L213）（2026-12-03 に写した切り出し。元が正。）

(function(){
/*CORE-START*/
var AI = {};
AI.conv = function(x, H, W, Ci, w, b, Co){ // x[(i*W+j)*Ci+c], w[kh][kw][ci][co], SAME 3x3
  var y = new Float64Array(H*W*Co);
  for (var i=0;i<H;i++) for (var j=0;j<W;j++) for (var o=0;o<Co;o++){
    var s=b[o];
    for (var a=0;a<3;a++){ var ii=i+a-1; if(ii<0||ii>=H) continue;
      for (var c=0;c<3;c++){ var jj=j+c-1; if(jj<0||jj>=W) continue;
        for (var k=0;k<Ci;k++) s += x[(ii*W+jj)*Ci+k]*w[a][c][k][o]; } }
    y[(i*W+j)*Co+o]=s; }
  return y; };
AI.pool = function(x, H, W, C){
  var h=H/2, w=W/2, y=new Float64Array(h*w*C);
  for (var i=0;i<h;i++) for (var j=0;j<w;j++) for (var c=0;c<C;c++){
    y[(i*w+j)*C+c]=(x[((2*i)*W+2*j)*C+c]+x[((2*i)*W+2*j+1)*C+c]+x[((2*i+1)*W+2*j)*C+c]+x[((2*i+1)*W+2*j+1)*C+c])/4; }
  return y; };
AI.tanh = function(a){ for (var i=0;i<a.length;i++) a[i]=Math.tanh(a[i]); return a; };
AI.softmax = function(z){ var m=Math.max.apply(null,z), s=0, e=z.map(function(v){var t=Math.exp(v-m); s+=t; return t;}); return e.map(function(v){return v/s;}); };
AI.shift = function(img, dx){ // img[8][8]; dx>0 右へ、端は 0
  var o=[]; for (var i=0;i<8;i++){ var r=[]; for (var j=0;j<8;j++){ var s=j-dx; r.push(s<0||s>7?0:img[i][s]); } o.push(r); } return o; };
AI.cnn = function(P, img){
  var x=new Float64Array(64); for (var i=0;i<8;i++) for (var j=0;j<8;j++) x[i*8+j]=img[i][j];
  var h1=AI.tanh(AI.conv(x,8,8,1,P.w1,P.b1,6));
  var h2=AI.tanh(AI.conv(AI.pool(h1,8,8,6),4,4,6,P.w2,P.b2,12));
  var f=AI.pool(h2,4,4,12), z=[];
  for (var o=0;o<10;o++){ var s=P.b3[o]; for (var k=0;k<48;k++) s+=f[k]*P.w3[k][o]; z.push(s); }
  return {h1:h1, logits:z}; };
AI.mlp = function(P, img){
  var x=[]; for (var i=0;i<8;i++) for (var j=0;j<8;j++) x.push(img[i][j]);
  var h=[]; for (var u=0;u<16;u++){ var s=P.b1[u]; for (var k=0;k<64;k++) s+=x[k]*P.w1[k][u]; h.push(Math.tanh(s)); }
  var z=[]; for (var o=0;o<10;o++){ var t=P.b2[o]; for (var u2=0;u2<16;u2++) t+=h[u2]*P.w2[u2][o]; z.push(t); }
  return z; };
AI.argmax = function(z){ var b=0; for (var i=1;i<z.length;i++) if (z[i]>z[b]) b=i; return b; };
AI.antiMean = function(A){ var s=0; for (var i=0;i<8;i++) s+=A[i][7-i]; return s/8; };
/*CORE-END*/
if (typeof window === 'undefined') { module.exports = AI; return; }

var D = JSON.parse(document.getElementById('ai-data').textContent);
var root = document.getElementById('field-ai');
var NS = 'http://www.w3.org/2000/svg';
function tok(name){ return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
var cc = document.createElement('canvas'); cc.width = cc.height = 1; var cx = cc.getContext('2d');
function rgb(c){ cx.clearRect(0,0,1,1); cx.fillStyle = '#808080'; cx.fillStyle = c; cx.fillRect(0,0,1,1); var d = cx.getImageData(0,0,1,1).data; return [d[0],d[1],d[2]]; }
function mix(a,b,t){ t = Math.max(0,Math.min(1,t)); return 'rgb('+Math.round(a[0]+(b[0]-a[0])*t)+','+Math.round(a[1]+(b[1]-a[1])*t)+','+Math.round(a[2]+(b[2]-a[2])*t)+')'; }
function el(tag, attrs, parent){ var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
var C = {};
function colors(){ C.bg = rgb(tok('--bg')||'#fff'); C.fg = rgb(tok('--fg')||'#111'); C.sf = rgb(tok('--surface')||'#eee'); C.acc = rgb(tok('--acc')||'#c8571b'); C.acc2 = rgb(tok('--acc2')||'#1f4e8c'); C.line = tok('--line')||'#999'; }

/* ───────── k6 ───────── */
var K6 = D.k6, k6sel = 0, k6dx = 0;
var dg = document.getElementById('k6-digits'), k6svg = document.getElementById('k6-svg');
function k6draw(){
  colors(); while (k6svg.firstChild) k6svg.removeChild(k6svg.firstChild);
  var img = AI.shift(K6.imgs[k6sel], k6dx);
  var r = AI.cnn(K6.cnn, img), zc = r.logits, zm = AI.mlp(K6.mlp, img);
  var pc = AI.argmax(zc), pm = AI.argmax(zm), prc = AI.softmax(zc)[pc], prm = AI.softmax(zm)[pm];
  var ans = K6.labels[k6sel];
  function grid(x0,y0,s,n,val,cm){ for (var i=0;i<n;i++) for (var j=0;j<n;j++) el('rect',{x:x0+j*s,y:y0+i*s,width:s,height:s,fill:cm(val(i,j)),stroke:'none'},k6svg);
    el('rect',{x:x0,y:y0,width:n*s,height:n*s,fill:'none',stroke:C.line,'stroke-width':.8},k6svg); }
  var gray = function(v){ return mix(C.sf, C.fg, v); };
  var div = function(m){ return function(v){ var t = v/m; return t>=0 ? mix(C.sf, C.acc, t) : mix(C.sf, C.acc2, -t); }; };
  var t = el('text',{x:4,y:12,'font-size':11},k6svg); t.textContent = '入力（8×8）';
  grid(4,18,12,8,function(i,j){return img[i][j];},gray);
  var t2 = el('text',{x:112,y:12,'font-size':11},k6svg); t2.textContent = '3×3 のフィルタ → 特徴マップ';
  var vm = 0; K6.cnn.w1.forEach(function(a){a.forEach(function(b){b[0].forEach(function(v){vm=Math.max(vm,Math.abs(v));});});});
  for (var f=0; f<6; f++){
    var col = f%3, row = (f/3)|0, bx = 112 + col*74, by = 20 + row*110;
    grid(bx, by, 8, 3, function(i,j){return K6.cnn.w1[i][j][0][f];}, div(vm));
    var tt = el('text',{x:bx,y:by+34,'font-size':9},k6svg); tt.textContent = 'フィルタ '+(f+1);
    grid(bx, by+40, 8, 8, function(i,j){return r.h1[(i*8+j)*6+f];}, div(1));
  }
  var leg = el('text',{x:4,y:160,'font-size':9},k6svg); leg.textContent = '特徴マップ・フィルタ：';
  var leg2 = el('text',{x:4,y:172,'font-size':9},k6svg); leg2.textContent = '橙＝正、青＝負、薄＝0';
  document.getElementById('k6-pc').textContent = pc;
  document.getElementById('k6-pcp').textContent = '（確からしさ ' + (100*prc).toFixed(1) + ' %）' + (pc===ans ? '○' : '×');
  document.getElementById('k6-pm').textContent = pm;
  document.getElementById('k6-pmp').textContent = '（確からしさ ' + (100*prm).toFixed(1) + ' %）' + (pm===ans ? '○' : '×');
  document.getElementById('k6-ans').textContent = ans;
  document.getElementById('k6-note').textContent = (k6dx===0 ? '' : (k6dx>0 ? '右へ' : '左へ') + ' 1 画素ずらした画像です。') +
    'この 1 枚の結果です。テスト 597 枚全体の誤り率（種 0 のネット）は、そのままで畳み込み ' + K6.test_err_seed0.cnn.toFixed(2) + ' %・全結合 ' + K6.test_err_seed0.mlp.toFixed(2) + ' %、1 画素ずらしで畳み込み ' + K6.shift_err_seed0.cnn.toFixed(2) + ' %・全結合 ' + K6.shift_err_seed0.mlp.toFixed(2) + ' % です（make_figs.py と同じ学習の再実行）。';
}
function k6buttons(){
  dg.innerHTML = '';
  K6.imgs.forEach(function(im, n){
    var b = document.createElement('button'); b.type = 'button'; b.className = 'pick dig'; b.setAttribute('aria-label', '数字の画像 ' + (n+1) + '（正解 ' + K6.labels[n] + '）'); b.setAttribute('aria-pressed', n===k6sel ? 'true':'false');
    var c = document.createElement('canvas'); c.width = c.height = 8; c.style.cssText = 'width:44px;height:44px;image-rendering:pixelated;display:block';
    var g = c.getContext('2d'), id = g.createImageData(8,8);
    for (var i=0;i<64;i++){ var v = im[(i/8)|0][i%8]; var q = Math.round(255*(1-v)); id.data[i*4]=id.data[i*4+1]=id.data[i*4+2]=q; id.data[i*4+3]=255; }
    g.putImageData(id,0,0); b.appendChild(c);
    b.addEventListener('click', function(){ k6sel = n; k6buttons(); k6draw(); });
    dg.appendChild(b);
  });
}
var sh = document.getElementById('k6-shift');
sh.addEventListener('input', function(){ k6dx = +sh.value; document.getElementById('k6-shift-v').textContent = (k6dx>0?'+':'') + k6dx; k6draw(); });

/* ───────── k7 ───────── */
var K7 = D.k7, k7i = 0, k7row = 0, k7svg = document.getElementById('k7-svg');
var sq = document.getElementById('k7-seqs');
function k7model(){ return document.getElementById('k7-pe').checked ? K7.pe : K7.nope; }
var k7boxes = [], k7out = null, k7rows = [], k7A = null;
function k7set(i){
  k7row = i; var w = k7A[i], S = 35, Y0 = 52;
  for (var j=0;j<8;j++){ k7boxes[j].setAttribute('fill', mix(C.sf, C.acc, w[j])); k7boxes[j].setAttribute('stroke', w[j]>0.3 ? 'rgb('+C.acc.join(',')+')' : C.line); k7boxes[j].setAttribute('stroke-width', w[j]>0.3 ? 2.5 : 1); }
  k7out.setAttribute('y', Y0+14+i*S);
  var best = 0; for (var q=1;q<8;q++) if (w[q]>w[best]) best = q;
  document.getElementById('k7-sel').textContent = '出力 '+(i+1)+' 番目 → 入力 '+(best+1)+' 番目（重み '+w[best].toFixed(2)+'）';
}
function k7draw(){
  colors(); while (k7svg.firstChild) k7svg.removeChild(k7svg.firstChild);
  var M = k7model(), avg = document.getElementById('k7-avg').checked;
  var seq = K7.seqs[k7i], A = avg ? M.mean_A : M.A[k7i]; k7A = A;
  var X0 = 74, S = 35, Y0 = 52;
  var t0 = el('text',{x:X0,y:12,'font-size':11},k7svg); t0.textContent = '見に行く入力の位置 [番目]（下は数字）';
  k7boxes = [];
  for (var j=0;j<8;j++){
    var g = el('g',{},k7svg);
    k7boxes.push(el('rect',{x:X0+j*S+1,y:16,width:S-2,height:32,rx:5,fill:'none'},g));
    var a = el('text',{x:X0+j*S+S/2,y:28,'text-anchor':'middle','font-size':9},g); a.textContent = (j+1);
    var b = el('text',{x:X0+j*S+S/2,y:44,'text-anchor':'middle','font-size':14,'font-weight':700},g); b.textContent = avg ? '·' : seq[j];
  }
  var t1 = el('text',{x:2,y:Y0+8,'font-size':10},k7svg); t1.textContent = '出力の位置 と 出力';
  k7rows = [];
  for (var i=0;i<8;i++){
    (function(i){
      var best = A[i].indexOf(Math.max.apply(null,A[i]));
      var g = el('g',{tabindex:0,role:'button','aria-label':'出力 '+(i+1)+' 番目の行。最大の重みは入力の '+(best+1)+' 番目'+(avg?'':'、出力は '+M.pred[k7i][i])},k7svg);
      g.style.cursor = 'pointer'; k7rows.push(g);
      el('rect',{x:0,y:Y0+14+i*S,width:360,height:S,fill:'transparent'},g);
      var l = el('text',{x:6,y:Y0+14+i*S+S/2+5,'font-size':12},g); l.textContent = (i+1)+'番目';
      var p = el('text',{x:54,y:Y0+14+i*S+S/2+5,'text-anchor':'middle','font-size':14,'font-weight':700},g); p.textContent = avg ? '·' : M.pred[k7i][i];
      for (var j=0;j<8;j++){
        el('rect',{x:X0+j*S,y:Y0+14+i*S,width:S,height:S,fill:mix(C.sf,C.acc,A[i][j]),stroke:C.line,'stroke-width':.5},g);
        if (A[i][j]>=0.1){ var v = el('text',{x:X0+j*S+S/2,y:Y0+14+i*S+S/2+4,'text-anchor':'middle','font-size':10},g); v.textContent = A[i][j].toFixed(2); v.style.fill = A[i][j]>0.55 ? 'rgb('+C.bg.join(',')+')' : 'rgb('+C.fg.join(',')+')'; }
      }
      function pick(){ if (k7row!==i) k7set(i); }
      g.addEventListener('mouseenter', pick); g.addEventListener('click', pick); g.addEventListener('focus', pick);
      g.addEventListener('keydown', function(e){ var d = e.key==='ArrowDown' ? 1 : e.key==='ArrowUp' ? -1 : 0; if (d){ e.preventDefault(); var n = Math.max(0,Math.min(7,i+d)); k7set(n); k7rows[n].focus(); } });
    })(i);
  }
  k7out = el('rect',{x:X0-1,y:Y0+14,width:8*S+2,height:S,fill:'none',stroke:'rgb('+C.fg.join(',')+')','stroke-width':2.5,'pointer-events':'none'},k7svg);
  k7set(k7row);
  if (avg){
    document.getElementById('k7-pred').textContent = '（平均では表示なし）';
    document.getElementById('k7-match').textContent = '–';
    document.getElementById('k7-anti').textContent = AI.antiMean(A).toFixed(3) + '（2,000 列の平均）';
  } else {
    var pr = M.pred[k7i], ok = 0; for (var u=0;u<8;u++) if (pr[u]===seq[7-u]) ok++;
    document.getElementById('k7-pred').textContent = pr.join(' ');
    document.getElementById('k7-match').textContent = ok + ' / 8';
    document.getElementById('k7-anti').textContent = AI.antiMean(A).toFixed(3);
  }
}
function k7buttons(){
  sq.innerHTML = '';
  K7.seqs.forEach(function(s, n){
    var b = document.createElement('button'); b.type = 'button'; b.className = 'pick'; b.textContent = s.join(' ');
    b.setAttribute('aria-label', '入力の列 ' + s.join(' ')); b.setAttribute('aria-pressed', n===k7i ? 'true':'false');
    b.addEventListener('click', function(){ k7i = n; document.getElementById('k7-avg').checked = false; k7buttons(); k7draw(); });
    sq.appendChild(b);
  });
}
document.getElementById('k7-pe').addEventListener('change', k7draw);
document.getElementById('k7-avg').addEventListener('change', k7draw);

function all(){ k6draw(); k7draw(); }
k6buttons(); k7buttons(); all();
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', all); } catch(e){}
try { new MutationObserver(all).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme','class']}); } catch(e){}
})();
