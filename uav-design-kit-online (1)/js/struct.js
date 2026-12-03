/* Wing spar, flight envelope, payload hanger loads */
(function(){
const {$,fx}=U,pg=$("page-struct");
pg.innerHTML=`
<div class="phead"><h1>Structures</h1><p class="sub">Wing spar sizing at ultimate load (limit × safety factor) for the full-payload aircraft, using a Schrenk lift distribution. The report marks ask for the flight envelope, shear and bending diagrams and a strength estimate checked by testing.</p></div>
<div class="tool">
 <div class="box tin" id="st-in"></div>
 <div class="tout">
  <div class="kpis" id="st-k"></div>
  <div class="card"><div class="hdr"><h2 id="st-ct">Shear force and bending moment along the half-span</h2><button type="button" class="b" id="st-xl">Copy for Excel</button></div><p class="note">At ultimate load. Root on the left, tip on the right.</p><div class="chartbox"><svg id="st-ch" role="img" aria-label="Shear and bending moment along the wing"></svg></div></div>
  <div class="row2">
   <div class="card"><h2>Flight envelope (V-n)</h2><p class="note">Positive and negative stall lines, limit load factors and the design dive speed.</p><div class="chartbox" style="height:270px"><svg id="st-vn" role="img" aria-label="V-n flight envelope"></svg></div></div>
   <div class="card"><h2>Checks</h2><ul class="checks" id="st-w"></ul><h2 style="margin-top:12px">Materials used</h2><div class="scroll"><table id="st-m"></table></div><p class="note" style="margin-top:6px">Typical first-pass values. Use your Granta or supplier data in the report, and confirm with a load test.</p></div>
  </div>
 </div>
</div>`;
const mats=Object.keys(C.MATS).map(k=>[k,k]);
function spec(){const t=Store.d.struct.type;return [
 ["h","Loads"],
 {k:"struct.nLim",label:"Positive limit load factor",unit:"g",step:0.5,range:[2,8]},
 {k:"struct.nNeg",label:"Negative limit load factor",unit:"g",step:0.5},
 {k:"struct.sf",label:"Safety factor",unit:"",step:0.1},
 {k:"struct.relief",label:"Subtract wing weight (relief)",type:"check"},
 {k:"struct.Vd",label:"Design dive speed",unit:"m/s",step:1},
 ["h","Main spar"],
 {k:"struct.mat",label:"Material",opts:mats},
 {k:"struct.type",label:"Section",opts:[["tube","Round tube"],["rect","Solid rectangle"],["caps","Two caps (I-beam, webs ignored)"]]},
 ...(t==="tube"?[{k:"struct.od",label:"Outside diameter",unit:"mm",step:0.5,range:[4,30]},{k:"struct.wall",label:"Wall",unit:"mm",step:0.1}]:
  t==="rect"?[{k:"struct.w",label:"Width",unit:"mm",step:0.5},{k:"struct.h",label:"Depth",unit:"mm",step:0.5,range:[3,40]}]:
  [{k:"struct.capW",label:"Cap width",unit:"mm",step:0.5},{k:"struct.capT",label:"Cap thickness",unit:"mm",step:0.1},{k:"struct.h",label:"Overall depth",unit:"mm",step:0.5,range:[5,40]}]),
 {k:"struct.nSpar",label:"Number of identical spars",unit:"",step:1,min:1},
 ["p","The spar depth can't exceed the wing's thickness at the spar: about 12% of the root chord for a NACA 2412 at 25–30% chord."]
]}
let lastType=null;
function build(){const o=$("st-in"),n=o.cloneNode(false);o.replaceWith(n);U.fields(n,spec(),k=>{if(k==="struct.type")setTimeout(build)});lastType=Store.d.struct.type}
build();
function render(){
 if(!pg.classList.contains("on"))return;
 if(Store.d.struct.type!==lastType)build();
 const R=All(),S=R.S,D=R.D,M=R.M,st=D.struct;
 const depth=st.type==="tube"?st.od:st.h,avail=D.geom.wRoot*0.12;
 const hang=M.p3/1000*9.81*S.nU/2;
 const K=[
  ["Ultimate load factor",fx(S.nU,1),"g",`${fx(st.nLim,1)} × ${fx(st.sf,1)} at ${fx(M.gross,2)} kg`],
  ["Root bending moment",fx(S.Mroot,1),"N·m",`root shear ${fx(S.Vroot)} N`],
  ["Spar stress",fx(S.sig),"MPa",`allowable ${fx(S.mat.sc)} MPa in compression`,S.SFc<1?"bad":S.SFc<1.15?"":"good"],
  ["Strength margin",fx((S.SFc-1)*100),"%","beyond ultimate load",S.SFc<1?"bad":""],
  ["Tip deflection",fx(S.tip*1000),"mm",`at limit load, ${fx(S.tip*1000/(D.geom.wSpan/2)*100,1)}% of semi-span`],
  ["Spar mass",fx(S.sparKg*1000),"g",`${st.nSpar} × ${fx(D.geom.wSpan)} mm`],
  ["Each tank hanger",fx(hang),"N",`${fx(M.p3/1000,2)} kg × ${fx(S.nU,1)} g ÷ 2`],
  ["Manoeuvre speed",fx(S.Va,1),"m/s","above this, full elevator can overstress"]
 ];
 $("st-k").innerHTML=K.map(([k,v,u,s,c])=>`<div class="kpi ${c||""}"><div class="k">${k}</div><div class="v">${v}<small>${u}</small></div><div class="s">${s}</div></div>`).join("");
 const ys=S.ys.map(y=>y*1000),Vmax=Math.max(...S.V),Mmax=Math.max(...S.M);
 U.chart($("st-ch"),{x:{min:0,max:ys.at(-1),label:"distance from root (mm)"},y:{min:0,max:(t=>Math.ceil(Vmax*1.1/t)*t)(U.nice(Vmax/4)),label:"shear (N)"},y2:{min:0,max:(t=>Math.ceil(Mmax*1.1/t)*t)(U.nice(Mmax/4)),label:"moment (N·m)"},
  series:[{pts:ys.map((y,i)=>[y,S.V[i]]),col:"var(--water)",w:2.5,label:"shear",lpos:0.3},{pts:ys.map((y,i)=>[y,S.M[i]]),col:"var(--acc)",w:3,axis:"y2",label:"bending moment",lpos:0.15,fill:null}]});
 $("st-ct").textContent=`Root bending moment ${fx(S.Mroot,1)} N·m at ${fx(S.nU,1)} g`;
 /* V-n */
 const Vd=st.Vd,pos=[],neg=[];
 for(let v=0;v<=Vd;v+=0.25){pos.push([v,Math.min(S.nPos(v),st.nLim)]);neg.push([v,Math.max(-S.nPos(v)*Math.abs(D.aero.clmin)/(D.aero.clmax*D.aero.clmaxF),st.nNeg)])}
 const Vs1=R.A3.Vs;
 U.chart($("st-vn"),{x:{min:0,max:Math.ceil(Vd/5)*5+5,label:"airspeed (m/s)"},y:{min:Math.floor(st.nNeg)-1,max:Math.ceil(st.nLim)+1,label:"load factor n"},
  series:[{pts:pos,col:"var(--acc)",w:2.5},{pts:neg,col:"var(--acc)",w:2.5},{pts:[[Vd,st.nNeg],[Vd,st.nLim]],col:"var(--acc)",w:2.5}],
  hlines:[{y:1,col:"var(--mute)",dash:"2 4",label:"1 g"}],vlines:[{x:Vs1,label:"Vs",col:"var(--mute)"},{x:S.Va,label:"Va",dy:16,col:"var(--mute)"},{x:Vd,label:"Vd",dy:32,col:"var(--mute)"}]});
 const W=[];
 if(S.SFc<1)W.push(["bad",`Spar fails at ultimate load: ${fx(S.sig)} MPa against ${fx(S.mat.sc)} MPa allowable. Make it deeper, use a stronger material or add a spar.`]);
 else W.push(["ok",`Spar holds ultimate load with ${fx((S.SFc-1)*100)}% to spare.`]);
 if(depth>avail)W.push(["bad",`Spar depth ${fx(depth,1)} mm is more than the wing is thick at the root (about ${fx(avail,1)} mm).`]);
 if(S.tip*1000>0.08*D.geom.wSpan/2)W.push(["warn",`Tip bends ${fx(S.tip*1000)} mm at limit load: flutter and aileron reversal risk. Stiffen the spar.`]);
 if(st.type==="tube"&&st.od/st.wall>25)W.push(["warn",`Tube diameter ÷ wall is ${fx(st.od/st.wall,0)}: a wall this thin can buckle or crush locally (at the root fitting, or where ribs clamp it) before reaching the bending stress shown. Keep it under about 25, or sleeve the root.`]);
 if(st.nLim<2.5)W.push(["warn","A limit load factor under 2.5 g leaves little for gusts and pull-ups at full payload."]);
 W.push(["warn",`Each hanger and its fixing must carry ${fx(hang)} N at ultimate load. Load-test the tank mount; the rules require it to be secure (W 4.3).`]);
 $("st-w").innerHTML=U.checksHTML(W);
 $("st-m").innerHTML=`<thead><tr><th>Material</th><th class="n" style="text-align:right">σ tension</th><th class="n" style="text-align:right">σ comp.</th><th class="n" style="text-align:right">E (GPa)</th><th class="n" style="text-align:right">ρ (kg/m³)</th></tr></thead><tbody>`+Object.entries(C.MATS).map(([k,m])=>`<tr${k===st.mat?` style="font-weight:600"`:""}><td>${k}</td><td class="n">${m.st}</td><td class="n">${m.sc}</td><td class="n">${m.E}</td><td class="n">${m.rho}</td></tr>`).join("")+`</tbody>`;
}
$("st-xl").addEventListener("click",()=>{const S=All().S;U.copyRows([["Distance from root (mm)","Running load (N/m)","Shear (N)","Bending moment (N·m)"],...S.ys.filter((_,i)=>i%5===0).map((y,j)=>{const i=j*5;return [+(y*1000).toFixed(1),+S.w[i].toFixed(2),+S.V[i].toFixed(2),+S.M[i].toFixed(3)]})],"Shear and bending table")});
window.addEventListener("store",render);window.addEventListener("pageshow-struct",render);
new ResizeObserver(render).observe($("st-ch"));
})();
