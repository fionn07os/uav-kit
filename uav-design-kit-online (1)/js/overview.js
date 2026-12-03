/* Overview: predicted score, one card per tool, team settings */
(function(){
const {$,fx,esc}=U,pg=$("page-overview");
pg.innerHTML=`
<div class="phead"><h1 id="ov-h">Design overview</h1><p class="sub">Every number here comes from the tools. Change something anywhere and it updates. Your numbers are saved in this browser; use Export to share them with the team.</p></div>
<div class="hero">
 <div class="card"><div class="k note" style="margin:0">Predicted flight score (before normalising)</div><div class="big" id="ov-score">–</div><div id="ov-break" style="margin-top:6px"></div><div id="ov-comp" class="comp"></div></div>
 <div class="card"><h2>Score against empty weight</h2><div class="chartbox" style="height:210px"><svg id="ov-ch" role="img" aria-label="Flight score versus empty weight"></svg></div></div>
</div>
<div class="ovgrid" id="ov-cards"></div>
<div class="ovgrid">
 <div class="card"><h2>Team and data</h2><div id="ov-set"></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="b" id="ov-exp">Export design (.json)</button><label class="b" style="display:inline-flex;align-items:center;cursor:pointer;min-height:40px;padding:0 16px">Import design<input type="file" id="ov-imp" accept=".json,application/json" hidden></label><button type="button" class="b" id="ov-xl">Copy summary for Excel</button><button type="button" class="b" id="ov-reset">Reset all</button></div>
  <p class="note" style="margin-top:8px">The tank tool keeps its own settings in this browser; its results are included in the export.</p></div>
 <div class="card"><h2>Failing or worth a look</h2><ul class="checks" id="ov-checks"></ul></div>
</div>`;
U.fields($("ov-set"),[{k:"team.name",label:"Team name",type:"text"},{k:"team.ref",label:"Reference number",type:"text"}]);
const tag=l=>l==="bad"?`<span class="tag bad-t">fix</span>`:l==="warn"?`<span class="tag warn-t">check</span>`:`<span class="tag ok-t">ok</span>`;
function card(href,title,lvl,rows){return `<a class="ovcard" href="#${href}"><h2>${title}${tag(lvl)}</h2><dl>${rows.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl></a>`}
function render(){
 if(!pg.classList.contains("on"))return;
 const R=All(),{M,A3,A0,pr,S,T,D}=R,ck=Checks(R),lv=p=>ck.some(c=>c[2]===p&&c[0]==="bad")?"bad":ck.some(c=>c[2]===p)?"warn":"ok";
 $("ov-h").textContent=`${D.team.name}: design overview`;
 $("ov-score").textContent=fx(M.flight,1);
 $("ov-break").innerHTML=`<div class="kpis"><div class="kpi"><div class="k">Qualifying</div><div class="v">30</div></div><div class="kpi"><div class="k">Round 2</div><div class="v">${fx(M.s2,1)}</div><div class="s">${fx(M.cnt2/1000,1)} kg ÷ ${fx(M.emptyR)} g</div></div><div class="kpi"><div class="k">Round 3</div><div class="v">${fx(M.s3,1)}</div><div class="s">${fx(M.cnt3/1000,1)} kg ÷ ${fx(M.emptyR)} g</div></div><div class="kpi hot"><div class="k">Each 10 g saved</div><div class="v">+${fx(-M.dScore10,2)}</div></div></div>`;
 $("ov-comp").innerHTML=`<div class="note" style="margin:0 0 6px">Where the points come from</div><div class="stack" role="img" aria-label="Score split: qualifying 30, round 2 ${fx(M.s2,1)}, round 3 ${fx(M.s3,1)}"><i style="flex:30;background:var(--mute)"></i><i style="flex:${M.s2};background:var(--water)"></i><i style="flex:${M.s3};background:var(--acc)"></i></div><div class="legend" style="margin-top:6px"><span style="--c:var(--mute)">Qualifying 30</span><span style="--c:var(--water)">Round 2 ${fx(M.s2,1)}</span><span style="--c:var(--acc)">Round 3 ${fx(M.s3,1)}</span></div>`;
 const pts=[];for(let e=600;e<=3000;e+=20)pts.push([e,30+(M.cnt2+M.cnt3)/e*80]);
 U.chart($("ov-ch"),{x:{min:600,max:3000,label:"empty weight (g)"},y:{min:0,max:Math.max(300,U.nice((30+(M.cnt2+M.cnt3)/600*80)/2)*2),label:"flight score"},series:[{pts,col:"var(--acc)",w:3}],marks:[{x:M.emptyR,y:M.flight,label:`${fx(M.emptyR)} g`}]});
 $("ov-cards").innerHTML=[
  card("weight","Weight and CG",lv("weight"),[["Empty (rounded up)",`${fx(M.emptyR)} g`],["Empty CG / target",`${fx(M.cg)} / ${fx(D.mass.cgTarget)} mm`],["CG at full payload",`${fx(M.cgFull)} mm`],["Battery for target CG",`${fx(M.batX)} mm`]]),
  card("tank","Tank",lv("tank"),T?[["Empty tank",`${fx(T.dry)} of ${fx(T.mb)} g`],["Round 3 payload",`${fx(T.total,3)} kg`],["Size",`${fx(T.W)} × ${fx(T.Dp)} × ${fx(T.L)} mm`],["Wall",`${fx(T.t,2)} mm ${T.pure?"resin":`(${T.ply} × ${T.gsm} g/m²)`}`]]:[["Status","Open the Tank tool once"]]),
  card("aero","Wing and stability",lv("aero"),[["Wing",`${fx(D.geom.wSpan)} mm span, ${fx(A3.G.S,3)} m²`],["Stall full / empty",`${fx(A3.Vs,1)} / ${fx(A0.Vs,1)} m/s`],["Ground run (full)",Number.isFinite(A3.sTO)?`${fx(A3.sTO)} m`:"no takeoff"],["Static margin",`${fx(A3.SM*100)}%`]]),
  card("power","Propulsion",lv("power"),[["Prop",`${fx(D.prop.dia,1)}×${fx(D.prop.pitch,1)}`],["Static thrust",`${fx(pr.T0g)} g`],["Current",`${fx(pr.I,1)} A`],["Top speed (full)",Number.isFinite(A3.Vmax)?`${fx(A3.Vmax,1)} m/s`:"–"]]),
  card("struct","Structures",lv("struct"),[["Ultimate load factor",fx(S.nU,1)],["Root moment",`${fx(S.Mroot,1)} N·m`],["Spar stress / allowable",`${fx(S.sig)} / ${fx(S.mat.sc)} MPa`],["Tip deflection",`${fx(S.tip*1000)} mm`]]),
  card("rules","Rules and dates",lv("rules"),[["Checklist",`${Object.values(D.rules.done||{}).filter(Boolean).length} items done`],["Isolator to prop",`${fx(R.isoDist)} mm`],["Drawings due","10 May 2027"],["Competition","9–10 June 2027"]])
 ].join("");
 $("ov-checks").innerHTML=ck.length?U.checksHTML(ck.map(([l,t,p])=>[l,`${esc(t)} <a href="#${p}">open</a>`])):U.checksHTML([["ok","Nothing failing."]]);
}
$("ov-exp").addEventListener("click",()=>{let tank=null;try{tank=JSON.parse(localStorage.getItem("tankSizer3")||"null")}catch(e){}U.save(`${(Store.d.team.name||"team").replace(/[^\w-]+/g,"_")}_uav_design.json`,JSON.stringify({kit:Store.d,tank},null,1),"application/json")});
$("ov-imp").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const j=JSON.parse(await f.text());if(!j.kit)throw 0;localStorage.setItem("uavKit1",JSON.stringify(j.kit));if(j.tank)localStorage.setItem("tankSizer3",JSON.stringify(j.tank));U.toast("Design imported. Reloading…");setTimeout(()=>location.reload(),700)}catch(err){U.toast("That file isn't a design export from this kit.")}});
$("ov-reset").addEventListener("click",e=>{const b=e.currentTarget;if(b.dataset.armed){Store.resetAll();try{localStorage.removeItem("tankSizer3")}catch(x){}location.reload()}else{b.dataset.armed=1;b.textContent="Click again to reset everything";setTimeout(()=>{delete b.dataset.armed;b.textContent="Reset all"},4000)}});
$("ov-xl").addEventListener("click",()=>{const R=All(),{M,A3,pr,S,T,D}=R;U.copyRows([["Quantity","Value","Unit"],["Team",D.team.name,""],["Empty weight (rounded)",M.emptyR,"g"],["Empty CG",+M.cg.toFixed(1),"mm"],["CG full payload",+M.cgFull.toFixed(1),"mm"],["Round 2 payload counted",M.cnt2/1000,"kg"],["Round 3 payload counted",M.cnt3/1000,"kg"],["Round 2 score",+M.s2.toFixed(2),""],["Round 3 score",+M.s3.toFixed(2),""],["Flight score",+M.flight.toFixed(2),""],["Tank empty mass",T?+T.dry.toFixed(1):"","g"],["Wing span",D.geom.wSpan,"mm"],["Wing area",+A3.G.S.toFixed(4),"m²"],["Stall speed (full)",+A3.Vs.toFixed(2),"m/s"],["Ground run (full)",+A3.sTO.toFixed(1),"m"],["Static margin",+(A3.SM*100).toFixed(1),"%"],["Prop",`${D.prop.dia}x${D.prop.pitch}`,""],["Static thrust",+pr.T0g.toFixed(0),"g"],["Full-throttle current",+pr.I.toFixed(1),"A"],["Root bending moment",+S.Mroot.toFixed(2),"N·m"],["Spar stress",+S.sig.toFixed(0),"MPa"]],"Summary")});
window.addEventListener("store",render);window.addEventListener("pageshow-overview",render);
new ResizeObserver(render).observe($("ov-ch"));
})();
