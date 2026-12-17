/* スライドの図：概要の模式図（kit/glyphs.js）。図の名前は glyphs の名前（tree・mlp・cnn・ppg_parts など）。
 * 値 labels：key（既定。読ませたい所だけ名札）／none／all。点（anchors）は結ぶ線の端に使える。 */
(function(){const G=window.GLYPHS;if(!G)return;
 G.list().forEach(g=>{if(VK.figs[g.name])return;const d=G.draw(g.name);
  VK.figs[g.name]={label:g.label+'（模式図）',w:d.w,h:d.h,fit:'meet',params:{labels:'key'},labels:{labels:'名札（key・none・all）'},
   render:p=>G.draw(g.name,{labels:p.labels}).svg,anchors:p=>G.draw(g.name,{labels:p.labels}).pts}});})();
