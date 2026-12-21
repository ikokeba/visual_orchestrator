# visual-tones：図の部品（§7.2 人形グラフ・路線図・拡大鏡・図への注記）

**このファイルを読むとき**：figs.js に人形グラフ（`isotype`）・路線図（`metro`）・拡大鏡（`zoom`）・図への注記（`note`）を貼って使うとき（[../SKILL.md](../SKILL.md) から移した）。

**関連**：[../SKILL.md](../SKILL.md)（§7.1 文中の技・決まり）

### 7.2 図の部品（figs.js の先頭に貼る）

下の JS を figs.js の先頭に貼ると、`add()` の中で使える。figkit の `S`・`T`・`L` を使い、色はトーンの変数（`--navy` `--wine` `--ok` `--gold` `--muted` `--surface` `--ink`）に従う。

| 部品 | 伝えること | 置き換える前の図 |
|---|---|---|
| `isotype(題, [{n,cls,name,txt}], {per,cols,gap,lw})` | 人数・件数の割合を「人」として見せる | 割合の横棒・円グラフ |
| `metro(題, [体の線, 車の線], {w,join})` | 2 つの流れが合流する時点 | 2 段の時間軸 |
| `zoom(題, W, H, 全体の絵, [x,y,w,h], cx, cy, r, レンズの中の絵)` | 全体のどこを見ているかと、その細部 | 箱の流れ図・別々の 2 枚の図 |
| `note(x, y, tx, ty, 文, 色, r)`（色は wine・navy・ok） | 図の 1 点に直接の注記（凡例を読みに行かせない） | 凡例・図の下の説明文 |

スライド（kit/slides）の読み取りは、slide-patterns 決まり 3 の 8 つの書き方（名札・図だけ・注記・大きな数字・対比・横に一言・数字の列・番号つき）を patterns.py が自動で当てる。名札と注記の引き出し線は figs_patterns.js の `leader` で描くので、スライドではこの `note` を重ねない。番号の丸は結論を支える key の枚だけ（内容の枚の 2 割まで）。`note` は handbook と単独の図で使う。

使い方の例：

```js
F["phase-1"]=[];   // 同じ節の既存の図を置き換えるとき
add("phase-1",[{t:"亡くなった運転者の 55% は、心臓の病気だった",cap:"…人形 1 つ ≈ 5 人で並べました。…",
 svg:isotype("病気ごとの人数",[{n:286,cls:"n",name:"心臓の病気",txt:"286 人"},{n:71,cls:"w",name:"大動脈瘤・解離",txt:"71 人"},{n:59,cls:"g",name:"脳の病気",txt:"59 人"},{n:107,name:"その他・不明",txt:"107 人"}],{per:5,cols:13,gap:30,lw:230})}]);
add("phase-5",[{t:"体の変化が先に起き、少し遅れて車の操作が止まる",cap:"…",
 svg:metro("体の線と車の線",[{name:"体",cls:"w",stops:[{t:"前ぶれ",s:"ふらつき"},{t:"意識が途切れる",s:"6〜8 秒",hot:1},{t:"操作が止まる",s:"手が離れる",hot:1}]},
  {name:"車",cls:"n",stops:[{t:"ふつうの運転"},{t:"ふらつく運転"}]}],{w:860,join:2})}]);
```

決まり：
- 値は計算して描く（motion-visual-handbook の原則）。人形グラフの `per` は丸めるので、正確な人数は名札（`txt`）に書く。
- 拡大鏡の中の絵が模式なら、説明文（cap）に「模式」と書く。
- 1 つの資料で同じ技を 3 回以上使わない。技は「この図でしか言えないこと」があるときだけ使う。
- 同じ節の図を置き換えるときは `F["key"]=[]` で空にしてから `add`。節に図が複数あるときは、残す図を `slice` で取り分けてから戻す。

```js
/* ---- 表現の技（visual-tones） ---- */
// 人形グラフ：groups=[{n:人数,cls:"n"|"w"|"g"|"",name}]、per=人形 1 つの人数
const isotype=(label,groups,o={})=>{const per=o.per||1,cols=o.cols||10,g=o.gap||34,sc=g/34;
  const marks=[];groups.forEach(gr=>{const k=Math.round(gr.n/per);for(let i=0;i<k;i++)marks.push(gr.cls||"")});
  const rows=Math.ceil(marks.length/cols),lw=o.lw??190,W=lw+cols*g+20,H=Math.max(rows*g*1.45+30,groups.length*34+40);
  const fill=c=>c?`var(--${{n:"navy",w:"wine",g:"ok",y:"gold"}[c]})`:"color-mix(in srgb,var(--muted) 35%,var(--surface))";
  let s="";marks.forEach((c,i)=>{const x=lw+(i%cols)*g,y=14+Math.floor(i/cols)*g*1.45;
    s+=`<g class="anim" style="--i:${Math.floor(i/cols)}" transform="translate(${x},${y}) scale(${sc})" fill="${fill(c)}"><circle cx="14" cy="7" r="6.2"/><path d="M4 38 Q4 16 14 16 Q24 16 24 38 Z"/></g>`;});
  groups.forEach((gr,i)=>{const y=30+i*34;s+=`<rect x="0" y="${y-13}" width="16" height="16" rx="3" fill="${fill(gr.cls)}"/>`+T(24,y,gr.name+(gr.txt?"　"+gr.txt:""),"vt"+(gr.cls?" vb":""),"start");});
  if(per>1)s+=T(0,30+groups.length*34+8,`人形 1 つ ≈ ${per} 人`,"vs","start");
  return S(W,H,label,s);};
// 図への注記：点 (x,y) を丸で囲み、引き出し線で (tx,ty) に文を置く。cls は navy・wine・ok
const note=(x,y,tx,ty,text,cls="wine",r=12)=>{const dir=tx>=x?1:-1;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" class="ln ${cls}" style="stroke-width:2.2"/>`+
   L(`M${x+dir*r*.7} ${y+(ty<y?-r*.7:r*.7)} L${tx} ${ty} H${tx+dir*16}`,cls)+T(tx+dir*22,ty+5,text,`vt vb ${ {wine:"vw",navy:"vn",ok:"vg"}[cls]||""}`,dir>0?"start":"end");};
// 路線図：lines=[{name,cls,stops:[{t,s,hot}]}]。2 本目は join の駅で 1 本目に合流する
const metro=(label,lines,o={})=>{const W=o.w||760,x0=150,x1=W-90,ys=[86,196],n=lines[0].stops.length,dx=(x1-x0)/(n-1),join=o.join??n-1;
  const col=c=>`var(--${{n:"navy",w:"wine",g:"ok"}[c]||"muted"})`;let s="";
  const l2=lines[1];if(l2){const jx=x0+join*dx;s+=`<path d="M${x0} ${ys[1]} H${jx-34} Q${jx} ${ys[1]} ${jx} ${ys[1]-34} V${ys[0]+14}" fill="none" stroke="${col(l2.cls)}" stroke-width="10" stroke-linecap="round"/>`;
    s+=T(20,ys[1]+6,l2.name,"vt vb","start");l2.stops.forEach((st,i)=>{const x=x0+i*dx;s+=`<circle cx="${x}" cy="${ys[1]}" r="10" fill="var(--surface)" stroke="var(--ink)" stroke-width="4"/>`+T(x,ys[1]+36,st.t,"vt vb")+(st.s?T(x,ys[1]+56,st.s,"vs"):"");});}
  s+=`<path d="M${x0} ${ys[0]} H${x1}" stroke="${col(lines[0].cls)}" stroke-width="10" stroke-linecap="round"/>`+T(20,ys[0]+6,lines[0].name,"vt vb","start");
  lines[0].stops.forEach((st,i)=>{const x=x0+i*dx;s+=`<g class="anim" style="--i:${i}"><circle cx="${x}" cy="${ys[0]}" r="12" fill="var(--surface)" stroke="${st.hot?"var(--wine)":"var(--ink)"}" stroke-width="5"/>`+T(x,ys[0]-42,st.t,"vt vb"+(st.hot?" vw":""))+(st.s?T(x,ys[0]-22,st.s,"vs"):"")+"</g>";});
  if(o.foot)s+=T(20,ys[1]+92,o.foot,"vs","start");
  return S(W,ys[1]+(o.foot?104:70),label,s);};
// 拡大鏡：main（全体の絵）の中の枠 box=[x,y,w,h] を、中心 (cx,cy)・半径 r のレンズに拡大して inner（レンズ内の絵、原点は中心）を描く
const zoom=(label,W,H,main,box,cx,cy,r,inner)=>{const id="z"+Math.random().toString(36).slice(2,7);const [bx,by,bw,bh]=box;
  return S(W,H,label,main+`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="none" class="ln navy" style="stroke-width:2"/>`+
   L(`M${bx+bw} ${by} L${cx-r*.55} ${cy-r*.83} M${bx+bw} ${by+bh} L${cx-r*.55} ${cy+r*.83}`,"navy")+
   `<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--sunk)"/>`+
   `<g clip-path="url(#${id})"><g transform="translate(${cx},${cy})">${inner}</g></g><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" class="ln navy" style="stroke-width:3"/>`);};
```
