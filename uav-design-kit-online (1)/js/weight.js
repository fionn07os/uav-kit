/* Weight, CG and score */
(function(){
const {$,fx,esc}=U,pg=$("page-weight");
pg.innerHTML=`
<div class="phead"><h1>Weight, CG and score</h1><p class="sub">Flight score per payload round = payload ÷ empty weight × 80. Empty weight includes the battery but not the tank (W 1.1, W 4.10).</p></div>
<div class="tool">
 <div class="box tin" id="wt-in"></div>
 <div class="tout">
  <div class="kpis" id="wt-k"></div>
  <div class="card"><div class="hdr"><h2>Balance along the fuselage</h2><span class="note">Dot size = mass. Distances from the nose.</span></div><div class="chartbox" style="height:200px"><svg id="wt-beam" role="img" aria-label="Masses along the fuselage with CG markers"></svg></div></div>
  <div class="card"><div class="hdr"><h2>Mass list</h2><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="b" id="wt-add">Add item</button><button type="button" class="b" id="wt-xl">Copy for Excel</button></div></div>
   <p class="note">Grey rows are estimated from the wing, tail and fuselage sizes and the densities on the left. Replace estimates with weighed parts as you build.</p>
   <div class="scroll"><table class="bom"><thead><tr><th>Item</th><th style="text-align:right">Mass (g)</th><th style="text-align:right">x from nose (mm)</th><th style="text-align:right">Moment (g·m)</th><th></th></tr></thead><tbody id="wt-tb"></tbody><tfoot id="wt-tf"></tfoot></table></div>
  </div>
  <div class="card"><h2 id="wt-ct">Flight score against empty weight</h2><p class="note">Qualification 30 + round 2 + round 3, with the payloads you're carrying. Normalised against the best team on the day (W 10.5).</p><div class="chartbox"><svg id="wt-ch" role="img" aria-label="Flight score versus empty weight"></svg></div></div>
 </div>
</div>`;
U.fields($("wt-in"),[
 ["h","Targets"],
 {k:"mass.cgTarget",label:"CG target",unit:"mm from nose",step:5},
 {k:"mass.r2",label:"Round 2 payload carried",unit:"kg (water + tank)",step:0.01},
 ["p","Round 3 payload comes from the Tank tool."],
 ["h","Estimates for unbuilt parts"],
 {k:"mass.wingAreal",label:"Wing",unit:"g per m² of wing",step:10,range:[300,2000]},
 {k:"mass.tailAreal",label:"Tail surfaces",unit:"g/m²",step:10,range:[200,1500]},
 {k:"mass.rodLin",label:"Fuselage rod",unit:"g per metre",step:5,range:[30,400]},
 ["p","A built-up balsa or bamboo wing with film is usually 600–1100 g/m²; foam-core with glass skins 900–1500 g/m². A 20 mm carbon tube with 1.5 mm wall is about 135 g/m."]
]);
function rowHTML(it,i){
 const a=!!it.auto,r=it.g*it.x/1000;
 return `<tr class="${it.fixed?"fixed":""}${a?" auto":""}" data-i="${i}">
 <td>${a?`${esc(it.name)} <span class="auto">estimate</span>`:`<input type="text" value="${esc(it.name)}" data-f="name" aria-label="Item name">`}</td>
 <td class="n">${a?fx(it.g):`<input type="number" value="${it.g}" data-f="g" step="1" min="0" style="width:84px" aria-label="Mass">`}</td>
 <td class="n">${a?fx(it.x):`<input type="number" value="${it.x}" data-f="x" step="5" style="width:84px" aria-label="Position">`}</td>
 <td class="n">${fx(r,1)}</td>
 <td class="x">${a||it.fixed?"":`<button type="button" data-del="${i}" aria-label="Remove ${esc(it.name)}">×</button>`}</td></tr>`;
}
function renderTable(R){
 const its=R.M.its;
 $("wt-tb").innerHTML=its.map(rowHTML).join("");
 $("wt-tf").innerHTML=`<tr><th>Empty aircraft</th><th class="n" style="text-align:right">${fx(R.M.empty)}</th><th class="n" style="text-align:right">CG ${fx(R.M.cg)}</th><th class="n" style="text-align:right">${fx(R.M.empty*R.M.cg/1000,1)}</th><th></th></tr>`;
}
$("wt-tb").addEventListener("input",e=>{
 const t=e.target,tr=t.closest("tr");if(!tr||!t.dataset.f)return;
 const items=Store.d.mass.items,i=+tr.dataset.i;let v=t.value;
 if(t.dataset.f!=="name"){v=parseFloat(v);if(!Number.isFinite(v))return}
 items[i][t.dataset.f]=v;Store.set("mass.items",items);
});
$("wt-tb").addEventListener("click",e=>{const b=e.target.closest("[data-del]");if(!b)return;const items=Store.d.mass.items;items.splice(+b.dataset.del,1);Store.set("mass.items",items);renderTable(All())});
$("wt-add").addEventListener("click",()=>{const items=Store.d.mass.items;items.splice(items.findIndex(i=>i.auto),0,{id:"u"+Date.now(),name:"New item",g:10,x:500});Store.set("mass.items",items);renderTable(All())});
$("wt-xl").addEventListener("click",()=>{const R=All();U.copyRows([["Item","Mass (g)","x from nose (mm)","Moment (g·m)","Estimate"],...R.M.its.map(i=>[i.name,+(+i.g).toFixed(1),+(+i.x).toFixed(1),+(i.g*i.x/1000).toFixed(2),i.auto?"TRUE":"FALSE"]),[],["Empty aircraft",+R.M.empty.toFixed(1),+R.M.cg.toFixed(1)],["Empty, rounded up (W 4.10)",R.M.emptyR],["CG with round 3 payload","",+R.M.cgFull.toFixed(1)],["Round 2 score",+R.M.s2.toFixed(2)],["Round 3 score",+R.M.s3.toFixed(2)],["Total flight score",+R.M.flight.toFixed(2)]],"Mass list")});

function render(){
 if(!pg.classList.contains("on"))return;
 const R=All(),M=R.M,D=R.D,off=M.cg-D.mass.cgTarget;
 if(document.activeElement?.closest?.("#wt-tb")==null)renderTable(R);
 const K=[
  ["Empty weight",fx(M.emptyR),"g",`${fx(M.empty,1)} g, rounded up to 10 g`,"hot"],
  ["Flight score",fx(M.flight,1),"",`30 + ${fx(M.s2,1)} + ${fx(M.s3,1)}`,"hot"],
  ["Each 10 g saved",`+${fx(-M.dScore10,2)}`,"pts","on the flight score"],
  ["Empty CG",fx(M.cg),"mm",`${off>=0?"+":""}${fx(off)} mm from target`,Math.abs(off)>10?"bad":"good"],
  ["CG, round 3",fx(M.cgFull),"mm",`with ${fx(M.p3/1000,2)} kg at ${fx(M.tankX)} mm`],
  ["Battery for target CG",fx(M.batX),"mm","from the nose"]
 ];
 $("wt-k").innerHTML=K.map(([k,v,u,s,c])=>`<div class="kpi ${c||""}"><div class="k">${k}</div><div class="v">${v}<small>${u}</small></div><div class="s">${s}</div></div>`).join("");
 /* balance beam */
 const sv=$("wt-beam"),W=sv.clientWidth,H=sv.clientHeight;
 if(W){const x0=30,x1=W-20,X=x=>x0+(x+60)/(1620)*(x1-x0),y=H/2+8,mx=Math.max(...M.its.map(i=>+i.g||0));
  let g=`<line x1="${X(0)}" x2="${X(1500)}" y1="${y}" y2="${y}" stroke="var(--line)" stroke-width="8" stroke-linecap="round"/>`;
  const sorted=[...M.its].sort((a,b)=>b.g-a.g);
  sorted.forEach((it,j)=>{const r=3+14*Math.sqrt((+it.g||0)/mx);g+=`<circle cx="${X(+it.x)}" cy="${y}" r="${r}" fill="${it.auto?"var(--mute)":"var(--ink)"}" fill-opacity="${it.auto?0.35:0.55}"><title>${esc(it.name)}: ${fx(it.g)} g at ${fx(it.x)} mm</title></circle>`;
   if(j<4&&W>560)g+=`<text class="m" x="${X(+it.x)}" y="${y+r+16+(j%2)*14}" text-anchor="middle">${esc(it.name.split(/[ (]/)[0])}</text>`});
  if(M.p3)g+=`<rect x="${X(M.tankX)-14}" y="${y+12}" width="28" height="10" rx="3" fill="var(--water)" opacity=".7"><title>Payload ${fx(M.p3)} g</title></rect>`;
  const mk=(x,lab,col,dy,an)=>`<line x1="${X(x)}" x2="${X(x)}" y1="${y-30-dy}" y2="${y+4}" stroke="${col}" stroke-width="2"/><text x="${X(x)+(an==="start"?4:an==="end"?-4:0)}" y="${y-36-dy}" text-anchor="${an}" style="fill:${col}">${lab}</text>`;
  g+=mk(D.mass.cgTarget,"target "+fx(D.mass.cgTarget),"var(--ink)",0,M.cg<D.mass.cgTarget?"start":"end")+mk(M.cg,"empty CG "+fx(M.cg),"var(--acc)",22,M.cg<D.mass.cgTarget?"end":"start")+mk(M.cgFull,"full CG "+fx(M.cgFull),"var(--water)",44,M.cgFull<D.mass.cgTarget?"end":"start");
  g+=`<text class="m" x="${X(0)}" y="${H-6}">nose 0</text><text class="m" x="${X(1500)}" y="${H-6}" text-anchor="end">1500 mm</text>`;
  sv.innerHTML=g}
 /* score curve */
 const pts=[],pr3=[];for(let e=500;e<=3000;e+=20){pts.push([e,30+(M.cnt2+M.cnt3)/e*80]);pr3.push([e,M.cnt3/e*80])}
 U.chart($("wt-ch"),{x:{min:500,max:3000,label:"empty weight (g)"},y:{min:0,max:Math.max(300,U.nice(30+(M.cnt2+M.cnt3)/600*80/2)*2),label:"flight score"},
  series:[{pts,col:"var(--acc)",w:3,label:"total",lpos:0.12},{pts:pr3,col:"var(--water)",label:"round 3 only",lpos:0.08}],
  marks:[{x:M.emptyR,y:M.flight,label:`you: ${fx(M.emptyR)} g → ${fx(M.flight)}`}]});
 $("wt-ct").textContent=`At ${fx(M.emptyR)} g empty you score ${fx(M.flight)} flight points; at ${fx(M.emptyR-200)} g it would be ${fx(C.score(M.emptyR-200,M.p2,M.p3))}`;
}
window.addEventListener("store",e=>{if(e.detail!=="mass.items"||document.activeElement?.closest?.("#wt-tb")==null)render();else render()});
window.addEventListener("pageshow-weight",render);
new ResizeObserver(render).observe($("wt-ch"));
})();
