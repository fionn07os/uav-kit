/* Propulsion: fixed PO-3541-1070 + 4M-HESC50AV2 + 3S 2200 mAh (W 3.3, 3.5) */
(function(){
const {$,fx}=U,pg=$("page-power");
pg.innerHTML=`
<div class="phead"><h1>Propulsion</h1><p class="sub">Fixed kit: 4-Max PO-3541-1070 (1070 Kv, 33 A continuous, 38 A for 10 s), 50 A ESC, organisers' 3S 2200 mAh 60C pack. You choose the fixed-pitch prop (W 3.8).</p></div>
<div class="tool">
 <div class="box tin" id="pp-in"></div>
 <div class="tout">
  <div class="kpis" id="pp-k"></div>
  <div class="card"><div class="hdr"><h2>Prop options on 3S</h2><button type="button" class="b" id="pp-xl">Copy for Excel</button></div>
   <p class="note">Model calibrated to 4-Max's published figures (shown in the last column). Click a row to use that prop.</p>
   <div class="scroll"><table id="pp-t"></table></div></div>
  <div class="row2">
   <div class="card"><h2>Static thrust and current by prop diameter</h2><p class="note">At your pitch-to-diameter ratio. Red band: over the motor's 38 A burst rating.</p><div class="chartbox" style="height:260px"><svg id="pp-ch" role="img" aria-label="Thrust and current versus prop diameter"></svg></div></div>
   <div class="card"><h2>Battery for one flight</h2><div id="pp-bat"></div><ul class="checks" id="pp-w" style="margin-top:10px"></ul></div>
  </div>
 </div>
</div>`;
U.fields($("pp-in"),[
 ["h","Propeller"],
 {k:"prop.dia",label:"Diameter",unit:"inches",step:0.5,range:[9,15]},
 {k:"prop.pitch",label:"Pitch",unit:"inches",step:0.5,range:[4,10]},
 ["h","Flight plan"],
 {k:"prop.toSec",label:"Full throttle (takeoff and climb)",unit:"seconds",step:5},
 {k:"prop.flightMin",label:"Total flight time",unit:"minutes",step:0.5},
 {k:"prop.usable",label:"Usable battery fraction",unit:"",step:0.05},
 ["p","Two circuits plus an orbit usually take 2–4 minutes; the slot is 6 minutes (W 9.3)."],
 ["h","Model constants"],
 {k:"prop.V",label:"Battery voltage",unit:"V nominal",step:0.1},
 {k:"prop.R",label:"Total resistance",unit:"Ω (battery, ESC, motor, wiring)",step:0.002},
 {k:"prop.ct0",label:"Static Ct at pitch/diameter 0.5",unit:"",step:0.002},
 {k:"prop.cp0",label:"Static Cp at pitch/diameter 0.5",unit:"",step:0.001},
 {k:"prop.jz",label:"Zero-thrust advance ratio ÷ (pitch/diameter)",unit:"",step:0.05},
 {k:"prop.etaP",label:"Prop efficiency in cruise",unit:"",step:0.05},
 {k:"prop.etaM",label:"Motor + ESC efficiency",unit:"",step:0.05},
 ["p","Defaults fit 4-Max's numbers for 11×5.5, 12×6 and 13×6.5 to within about 7%. Replace them with your own thrust-stand results when you have them. Thrust at speed follows APC's published 12×6E curve: the zero-thrust ratio is 1.29 in APC's data; 1.2 allows for wind-tunnel results usually being a little lower."]
]);
const rows=D=>C.PROPS.map(([d,p])=>{const r=C.prop(D.prop,d,p),m=C.MEASURED[`${d}x${p}`];return {d,p,r,m}});
function render(){
 if(!pg.classList.contains("on"))return;
 const R=All(),D=R.D,pr=R.pr,A=R.A3,P=D.prop,M=R.M;
 const TW=pr.T0g/1000/M.gross,Wh=2200*P.V/1000;
 const K=[
  ["Static thrust",fx(pr.T0g),"g",`${fx(D.prop.dia,1)}×${fx(D.prop.pitch,1)} on 3S`,"hot"],
  ["Full-throttle current",fx(pr.I,1),"A",pr.I>38?"over 38 A burst":pr.I>33?"over 33 A continuous":"within motor rating",pr.I>38?"bad":pr.I>33?"":"good"],
  ["Power in",fx(pr.Pin),"W",`${fx(pr.rpm)} rpm`],
  ["Pitch speed",fx(pr.Vp,1),"m/s",`zero thrust at ${fx(pr.Vz,1)} m/s · stall ${fx(A.Vs,1)} m/s`],
  ["Thrust ÷ weight",fx(TW,2),"",`at ${fx(M.gross,2)} kg (round 3)`,TW<0.3?"bad":""],
  ["Battery used",fx(R.mAh),"mAh",`${fx(R.mAh/2200*100)}% of 2200`,R.mAh>2200*P.usable?"bad":"good"]
 ];
 $("pp-k").innerHTML=K.map(([k,v,u,s,c])=>`<div class="kpi ${c||""}"><div class="k">${k}</div><div class="v">${v}<small>${u}</small></div><div class="s">${s}</div></div>`).join("");
 const rs=rows(D);
 $("pp-t").innerHTML=`<thead><tr><th>Prop</th><th class="n" style="text-align:right">Thrust (g)</th><th class="n" style="text-align:right">Current (A)</th><th class="n" style="text-align:right">Pitch speed (m/s)</th><th>Motor</th><th class="n" style="text-align:right">4-Max measured</th></tr></thead><tbody>`+
  rs.map(({d,p,r,m})=>{const sel=d===D.prop.dia&&p===D.prop.pitch,st=r.I>38?`<span class="bad-t">over 38 A</span>`:r.I>33?`<span class="warn-t">over 33 A cont.</span>`:`<span class="ok-t">OK</span>`;
   return `<tr data-d="${d}" data-p="${p}" style="cursor:pointer${sel?";background:color-mix(in srgb,var(--acc) 12%,transparent)":""}" tabindex="0"><td>${d}×${p}${sel?" ●":""}</td><td class="n">${fx(r.T0g)}</td><td class="n">${fx(r.I,1)}</td><td class="n">${fx(r.Vp,1)}</td><td>${st}</td><td class="n">${m?`${fx(m[0])} g, ${fx(m[1],1)} A`:""}</td></tr>`}).join("")+`</tbody>`;
 const pd=D.prop.pitch/D.prop.dia,th=[],cu=[];
 for(let d=8;d<=16;d+=0.25){const r=C.prop(P,d,d*pd);th.push([d,r.T0g]);cu.push([d,r.I])}
 U.chart($("pp-ch"),{x:{min:8,max:16,label:"prop diameter (in)"},y:{min:0,max:3000,label:"thrust (g)"},y2:{min:0,max:75,label:"current (A)"},
  series:[{pts:th,col:"var(--acc)",w:3,label:"thrust",lpos:0.3},{pts:cu,col:"var(--water)",axis:"y2",label:"current",lpos:0.5,lb:true}],
  bands:[{x0:(cu.find(p=>p[1]>38)||[99])[0],x1:16}],
  marks:[{x:D.prop.dia,y:pr.T0g,left:true,label:`${fx(pr.T0g)} g`}]});
 const tC=pr.I*P.toSec/3.6,cC=R.Icr*Math.max(0,P.flightMin*60-P.toSec)/3.6;
 $("pp-bat").innerHTML=`<div class="bar" style="height:24px">${[[tC,"var(--acc)"],[cC,"var(--water)"]].map(([v,c])=>`<i style="width:${Math.min(100,v/22)}%;background:${c}"></i>`).join("")}<b class="lim" style="left:${P.usable*100}%"></b></div>
  <div class="legend" style="margin-top:6px"><span style="--c:var(--acc)">Full throttle ${fx(tC)} mAh</span><span style="--c:var(--water)">Cruise ${fx(cC)} mAh at ${fx(R.Icr,1)} A</span><span>Line: ${fx(P.usable*100)}% usable</span></div>
  <p class="note" style="margin:8px 0 0">Cruise at ${fx(A.Vc,1)} m/s needs about ${fx(A.Pcruise)} W of thrust power, so ${fx(A.Pcruise/(P.etaP*P.etaM))} W from the battery. The pack holds about ${fx(Wh,1)} Wh.</p>`;
 const W=[];
 if(pr.I>38)W.push(["bad",`${fx(pr.I,1)} A at full throttle is over the motor's 38 A, 10-second rating. Use a smaller prop.`]);
 else if(pr.I>33)W.push(["warn",`${fx(pr.I,1)} A is over 33 A continuous. Fine for a short takeoff, but don't hold full throttle.`]);
 else W.push(["ok",`${fx(pr.I,1)} A at full throttle, within the motor and the 50 A ESC.`]);
 if(TW<0.3)W.push(["bad",`Thrust/weight ${fx(TW,2)} at full payload: hand-launch isn't allowed, so the takeoff run will be long.`]);
 if(pr.Vp<1.8*A.Vs)W.push(["warn",`Pitch speed ${fx(pr.Vp,1)} m/s is under 1.8 × stall: thrust fades as the aircraft accelerates. A higher pitch helps top speed.`]);
 if(R.mAh>2200*P.usable)W.push(["bad",`The flight needs ${fx(R.mAh)} mAh, more than the ${fx(2200*P.usable)} mAh usable.`]);else W.push(["ok",`${fx(R.mAh)} mAh for a ${fx(P.flightMin,1)}-minute flight, ${fx(R.mAh/22)}% of the pack.`]);
 $("pp-w").innerHTML=U.checksHTML(W);
}
$("pp-t").addEventListener("click",e=>{const tr=e.target.closest("tr[data-d]");if(!tr)return;Store.set("prop.dia",+tr.dataset.d,1);Store.set("prop.pitch",+tr.dataset.p);U.sync($("pp-in"))});
$("pp-t").addEventListener("keydown",e=>{if(e.key==="Enter")e.target.closest("tr[data-d]")?.click()});
$("pp-xl").addEventListener("click",()=>{const D=Store.d;U.copyRows([["Prop","Diameter (in)","Pitch (in)","Static thrust (g)","Current (A)","Power in (W)","RPM","Pitch speed (m/s)","Measured thrust (g)","Measured current (A)"],...rows(D).map(({d,p,r,m})=>[`${d}x${p}`,d,p,+r.T0g.toFixed(0),+r.I.toFixed(2),+r.Pin.toFixed(0),+r.rpm.toFixed(0),+r.Vp.toFixed(2),m?m[0]:"",m?m[1]:""])],"Prop table")});
window.addEventListener("store",render);window.addEventListener("pageshow-power",render);
new ResizeObserver(render).observe($("pp-ch"));
})();
