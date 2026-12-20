---
name: "visual-tones"
description: "資料（handbook）・スライド（kit/slides）・図の見た目のトーン（標準・エディトリアル・設計図・手描き）を選んで当て、人形グラフ・路線図・拡大鏡・図への注記・打ち消し線などの表現の技を使うときに使う。"
---

# visual-tones

同じ中身を、場と読み手に合う「顔」で見せるための部品集。motion-visual-handbook と visual-orchestrator から呼ぶ。2 つを持つ。

1. **トーン**：色・書体・罫・角・背景を持つ CSS 1 枚。組み立てたページに差し込むだけで、資料とスライドの見た目が入れ替わる。図（figkit・kit/slides）は色を変数で持つので、図も一緒に変わる。
2. **表現の技**：トーンを問わず使える図と文字の部品（人形グラフ・路線図・拡大鏡・図への注記・打ち消し線・蛍光ペン・言葉の札）。

元にした考え方：beautiful-html-templates（MIT。型ごとに雰囲気と改まり度を台帳に持ち、違う 3 案の表紙を本物の題で試作して選ばせる）、html-ppt-skill（MIT。テーマはトークンだけを持つ CSS 1 枚で、骨組みと分ける）。

## 1. トーンの台帳

| トーン | 雰囲気 | 受け入れられやすさ | 向く場 | 避ける場 |
|---|---|---|---|---|
| `standard`（標準） | 紺・ワイン・灰、Noto Sans JP、白いカード | 高 | 定例・進捗・手順書・初めての相手 | 記憶に残したい発表 |
| `editorial`（エディトリアル） | 明朝の見出し、細い罫、深緑と弁柄、余白 | 高 | 解説・年次の報告・役員向け・社外の読み物 | 手順書（明朝の見出しは拾い読みに向かない） |
| `blueprint`（設計図） | 方眼、等幅の札、角のない枠。暗い設定では青図 | 高 | 設計の解説・仕様・技術発表・技術者向け | 一般の人向け、感情に訴える話 |
| `sketch`（手描き） | 手書きの見出しと図の文字、点の方眼、少し揺れる線 | 中 | 勉強会・ワークショップ・初学者向け・検討中の案 | 決裁・監査・確定した数値の報告 |

- 方針のページで試した残りのトーン（和モダン・新聞の一面・ダーク・ポップ）は、まだ CSS にしていない。頼まれたら同じ形で足す。
- **明朝と生成り色、黒地に蛍光の 1 色は、生成 AI のページに多い見た目でもある。** トーンは場に合うから選ぶものとし、毎回の既定にしない。既定は `standard`。
- **場に合わせた推奨**（2026-12-09。リッチな既定の組 [rich-defaults.md](../visual-orchestrator/references/rich-defaults.md) と合わせる）：推奨を下書きに書いて見せ、利用者が選び直せるようにする。

  | 場 | 推奨のトーン | 合わせる表現 |
  |---|---|---|
  | 役員向け・年次の報告・社外の読み物 | `editorial` | 打ち消し線（旧→新）・拡大鏡・注記 |
  | 設計の解説・仕様・技術発表 | `blueprint` | 3D の 3 面図・寸法・路線図 |
  | 勉強会・初学者向け | `sketch` | 人形グラフ・言葉の札・蛍光ペン |
  | 論文紹介・技術の入口の場面（暗い 3D） | `standard`＋NHK 風の入口（[policy-paper-intro.md](../visual-orchestrator/references/policy-paper-intro.md)） | 光の粒・縁の光る 3D |
  | 手順書・決裁・監査・進捗 | `standard` | 路線図（工程）・注記 |

## 2. 選び方（聞き取りで決める。迷うときだけ下書きで 3 案の表紙）

1. トーンは聞き取りで 1 問として聞く（visual-orchestrator [steps/1-hearing.md](../visual-orchestrator/steps/1-hearing.md) の「トーンの聞き方」）。読み手と場から §1 の推奨を 1 つ決め、印のある比較の見本（[parts/tone-covers](../visual-orchestrator/parts/tone-covers/README.md)）を見せて選んでもらう。答えは聞き取りシートの `voice.tone` に書く。
2. 利用者が「下書きの表紙を見て決めたい」を選んだときだけ、下書きで**互いに違う 3 案**の表紙（最初の画面）を、本物の題で撮って並べる。3 案は「推奨」「標準」「もう 1 つの読み方」にする（同じ系統を 3 つ並べない）。
3. 3 案を撮るときは本文ができていないので、題とリードだけの source.md で組み立てて撮る（§4 の手順）。副題（`arch`）は付けない。
4. 選ばれたトーンは front matter の `tone:` に書く（build.mjs は知らない欄として無視する。§3 で差し込む）。

## 3. 当て方

組み立てたあとに、`<style id="tone">` を最初の `</style>` の直後に差し込む。**元のテンプレートと deck.css は変えない。** トーンの CSS・技の CSS・差し込みの道具は、visual-orchestrator の `kit/tones/` にある本物のファイルを使う（書き写さない）：`editorial.css`・`blueprint.css`・`sketch.css`・`moves.css`・`inject.py`。`standard` は `moves.css` だけを差し込む。

```bash
python3 -I <orchestrator>/kit/tones/inject.py page.html <orchestrator>/kit/tones/editorial.css <orchestrator>/kit/tones/moves.css --out page.html
```

- **資料**（motion-visual-handbook）：`build.mjs`（または make.mjs）で page.html を作った直後に差し込む。そのあとで verify.js を通す（文字の 10px の下限・重なり・凡例の検査はトーンを入れた状態で行う）。
- **スライド**（kit/slides）：`make.py slides.md --tone <トーン>` が build のあとに差し込む（手で差し込まない）。deck.css の `--c-*` と `--vk-font` をトーンが上書きする。太字の箱（表題）には見出しの書体が付く。そのあとで check.mjs を通す。
- **データの図**（kit/dataplots のプロット・表）は、どのトーンでも論文の図表の作法（visual-orchestrator `kit/dataplots/FIGURE_RULES.md`：白地・役目で固定した色・図の題は図の下）のまま。トーンで色を付け替えない。
- **外部の図**（diagram-design・anatomy・nn-arch などの iframe）は、各スキルの見た目のまま残す（visual-orchestrator の決まり）。トーンが合わないときは、図の台の色だけ合わせ、描き直さない。
- 暗い設定（`prefers-color-scheme: dark` と `data-theme="dark"`）の色も、各トーンが持つ。両方で撮って確かめる。

## 4. 3 案の表紙を撮る

```bash
# 題とリードだけの source.md で組み立て、3 つのトーンを差し込み、最初の画面を撮る
node <handbook>/scripts/build.mjs --md cover.md --figs empty.js --out cover.html
V=<orchestrator>/kit/tones; for t in editorial blueprint sketch; do python3 -I $V/inject.py cover.html $V/$t.css $V/moves.css --out cover-$t.html; done
cp cover.html cover-standard.html
# 撮影：playwright で 1440×900、document.fonts.ready を待ってから page.screenshot。暗い設定も撮る
```

撮った 3〜4 枚を横に並べた 1 枚の画像にして下書きの返答に添え、「どの顔にするか」を推奨つきの選択肢で聞く。

図の案を 3 つ出すときも同じ考えで、1 案ごとに変える軸を 1 つに決める：**色**（色の組と強さ）・**濃さの段**（何を目立たせ、何を引っ込めるか）・**細かさ**（描き込みの量）。並べて見て、はっきり違う案だけを見せる（似た案は 1 つにまとめる）。

## 5. 書体の約束

- Google Fonts から読む（Artifact の CSP で通る）。CSS の `@import` は `<style id="tone">` の先頭に置く。
- 見出しは `--f-head`（資料）・`--vk-head`（スライド）、本文は `--f-sans`・`--vk-font`。本文の書体は読みやすさを優先し、手書きの書体（Klee One）は見出しと図の文字だけに使う。
- 書体が読めないとき（オフライン）は、各トーンの代わりの書体（ヒラギノ・游・メイリオ）に落ちる。報告に「Web フォントの実読み込みは未確認」と書く（visual-orchestrator の決まり）。

## 6. トーンの CSS

`kit/tones/` の `editorial.css`（エディトリアル）・`blueprint.css`（設計図）・`sketch.css`（手描き）。直すときはそのファイルを直す。色・書体・罫の変数（`--c-*`・`--vk-font` など）を上書きするだけの CSS 1 枚ずつ。

## 7. 表現の技

### 7.1 文中の技（CSS。どのトーンでも差し込む。`kit/tones/moves.css`）

`kit/tones/moves.css` を差し込む。

本文（source.md・slides.md）での書き方：

| 技 | 書き方 | 使う場面 |
|---|---|---|
| 打ち消し線 | `~~よくある思い込み~~ ではなく **答え**` | 誤解を正す 1 か所だけ。1 節に 1 回まで |
| 蛍光ペン | `<mark>条件や数値</mark>` | 拾い読みで残したい語句。1 段落に 2 つまで |
| 言葉の札 | `<span class="chip">3.2 秒</span>` | 決め手の数値・判定に使う語。並べて比べる語 |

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

## 8. 確かめ方

1. 明るい設定と暗い設定の両方で、最初の画面と図を撮って目で見る（文字が背景に沈んでいないか、方眼や点が文字に重ならないか）。
2. 資料は verify.js、スライドは check.mjs を、トーンを入れた状態で通す（0 件になるまで直す）。
3. 手描きの揺れる線は図形だけに当て、文字には当てない（CSS がそうなっている）。線が細すぎて消える図があれば、その図の線を 2px 以上にする。
4. 報告には、選んだトーンと、Web フォントの実読み込みが未確認であることを書く。

## 9. 作例

運転中の意識障害の解説（2026-11-28）に、3 トーンと 4 つの技を当てた比較：https://claude.ai/artifact/8vTGRkvYXN783gzBm7Pk31 。方針の全体（トーン 8 種の試作・読み手の 3 段）：https://claude.ai/artifact/A1yhPj2c8UWB43fk6A63tT 。