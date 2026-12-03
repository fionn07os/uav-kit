/* Wing, tail, stability and performance */
(function(){
const {$,fx}=U,pg=$("page-aero");
pg.innerHTML=`
<div class="phead"><h1>Wing and stability</h1><p class="sub">Sizing, static margin and performance at full payload (round 3), using thrust from the Propulsion tool and CG from the Weight tool.</p></div>
<div class="tool">
 <div class="box tin" id="ae-in"></div>
 <div class="tout">
  <div class="card"><div class="hdr"><h2>Plan view to scale</h2><span class="note">Dot: CG at full payload · ring: neutral point · dashed: mean aerodynamic chord</span></div><div class="chartbox" style="height:340px"><svg id="ae-plan" role="img" aria-label="Plan view of the aircraft with CG and neutral point"></svg></div></div>
  <div class="kpis" id="ae-k"></div>
  <div class="row2">
   <div class="card"><h2 id="ae-ct">Thrust and drag against airspeed</h2><p class="note">Full payload, full throttle. Where the curves cross is top speed; the gap is what you have to climb.</p><div class="chartbox" style="height:280px"><svg id="ae-ch" role="img" aria-label="Thrust available and drag versus airspeed"></svg></div></div>
   <div class="card"><div class="hdr"><h2>Checks</h2><button type="button" class="b" id="ae-xl">Copy for Excel</button></div><ul class="checks" id="ae-w"></ul></div>
  </div>
 </div>
</div>`;
const foils=Object.keys(C.FOILS).map(k=>[k,k]).concat([["Custom","Custom (type your own values)"]]);
U.fields($("ae-in"),[
 ["h","Wing"],
 {k:"geom.wSpan",label:"Span",unit:"mm",step:10,range:[1000,3500]},
 {k:"geom.wRoot",label:"Root chord",unit:"mm",step:5,range:[120,450]},
 {k:"geom.wTip",label:"Tip chord",unit:"mm",step:5,range:[60,450]},
 {k:"geom.wQC",label:"Quarter chord from nose",unit:"mm",step:5},
 {k:"geom.wDih",label:"Dihedral",unit:"degrees",step:0.5},
 {k:"aero.foil",label:"Aerofoil",opts:foils},
 {k:"aero.clmax",label:"Section CLmax",unit:"",step:0.05},
 {k:"aero.cd0",label:"Section CD min",unit:"",step:0.0005},
 {k:"aero.clmaxF",label:"Wing CLmax ÷ section CLmax",unit:"",step:0.05},
 {k:"aero.dCD0",label:"Extra drag (rod, tank, gear)",unit:"ΔCD0",step:0.005},
 {k:"geom.ailC",label:"Aileron chord",unit:"fraction of chord",step:0.01},
 {k:"geom.ailS",label:"Aileron span",unit:"fraction of semi-span",step:0.05},
 ["h","Tail"],
 {k:"geom.tail",label:"Layout",opts:[["T-tail","T-tail"],["Conventional","Conventional"]]},
 {k:"geom.hSpan",label:"Tailplane span",unit:"mm",step:10,range:[200,1000]},
 {k:"geom.hChord",label:"Tailplane chord",unit:"mm",step:5,range:[60,300]},
 {k:"geom.hTE",label:"Tail trailing edge from nose",unit:"mm",step:10},
 {k:"geom.elevC",label:"Elevator chord",unit:"fraction",step:0.05},
 {k:"geom.vH",label:"Fin height",unit:"mm",step:5},
 {k:"geom.vRoot",label:"Fin root chord",unit:"mm",step:5},
 {k:"geom.vTip",label:"Fin tip chord",unit:"mm",step:5},
 {k:"geom.rudC",label:"Rudder chord",unit:"fraction",step:0.05},
 {k:"aero.etaT",label:"Tail efficiency η",unit:"",step:0.05},
 ["h","Fuselage"],
 {k:"geom.fusLen",label:"Rod length",unit:"mm",step:10},
 {k:"geom.rodD",label:"Rod diameter",unit:"mm",step:1},
 ["h","Flight"],
 {k:"aero.cruiseF",label:"Cruise speed ÷ stall speed",unit:"",step:0.05},
 {k:"aero.bank",label:"Bank angle in turns",unit:"degrees",step:5},
 {k:"aero.mu",label:"Runway rolling friction",unit:"about 0.03 tarmac, 0.08–0.1 mown grass",step:0.01},
 ["p","Section values are approximate for Re 200k–300k. For the report, take polars from XFLR5 or airfoiltools at your Reynolds number."]
],(k,v)=>{if(k==="aero.foil"&&C.FOILS[v]){const f=C.FOILS[v];Store.set("aero.clmax",f.clmax,1);Store.set("aero.cd0",f.cd0,1);Store.set("aero.cm",f.cm);U.sync($("ae-in"))}});

function render(){
 if(!pg.classList.contains("on"))return;
 const R=All(),A=R.A3,G=A.G,D=R.D,Gm=D.geom;
 const WL=R.M.gross/G.S;
 const K=[
  ["Wing area",fx(G.S,3),"m²",`AR ${fx(G.AR,1)} · MAC ${fx(G.mac*1000)} mm`],
  ["Wing loading",fx(WL,1),"kg/m²",`${fx(WL*10)} g/dm² at ${fx(R.M.gross,2)} kg`],
  ["Stall speed",fx(A.Vs,1),"m/s",`empty: ${fx(R.A0.Vs,1)} m/s`,"hot"],
  ["Ground run",Number.isFinite(A.sTO)?fx(A.sTO):"no takeoff","m",`to ${fx(A.Vto,1)} m/s (1.2 × stall)`,A.sTO>60||!Number.isFinite(A.sTO)?"bad":""],
  ["Climb rate",fx(A.RC,2),"m/s",`best at ${fx(A.VRC,1)} m/s`,A.RC<0.5?"bad":""],
  ["Top speed",Number.isFinite(A.Vmax)?fx(A.Vmax,1):"–","m/s",`L/D max ${fx(A.LDmax,1)} at ${fx(A.Vmd,1)} m/s`],
  ["Static margin",fx(A.SM*100),"%",`NP ${fx(A.xnp*1000)} mm, CG ${fx(A.xcg*1000)} mm`,A.SM<0.05?"bad":A.SM>0.2?"":"good"],
  ["Tail volumes",fx(G.Vh,2),"Vh",`Vv ${fx(G.Vv,3)} · tail arm ${fx(G.lt*1000)} mm`],
  ["Turn radius",fx(A.Rturn),"m",`${fx(D.aero.bank)}° bank at ${fx(A.Vturn,1)} m/s, ${fx(A.n,2)} g`]
 ];
 $("ae-k").innerHTML=K.map(([k,v,u,s,c])=>`<div class="kpi ${c||""}"><div class="k">${k}</div><div class="v">${v}<small>${u}</small></div><div class="s">${s}</div></div>`).join("");
 const W=[];
 if(A.SM<0.05)W.push(["bad",`Static margin ${fx(A.SM*100)}%: move the CG forward or enlarge the tail.`]);else if(A.SM>0.3)W.push(["warn",`Static margin ${fx(A.SM*100)}% is large: the elevator will struggle to rotate for takeoff.`]);else if(A.SM>0.2||R.A0.SM>0.3)W.push(["warn",`Static margin ${fx(A.SM*100)}% at full payload, ${fx(R.A0.SM*100)}% empty: more than it needs. Very stable, but the elevator needs more up-trim (extra drag) and may struggle to rotate empty. 10–20% is plenty; a smaller tailplane or a CG further aft would get there.`]);else W.push(["ok",`Static margin ${fx(A.SM*100)}% at full payload, ${fx(R.A0.SM*100)}% empty.`]);
 if(G.Vh<0.35||G.Vh>0.8)W.push(["warn",`Tailplane volume ${fx(G.Vh,2)}: model aircraft usually sit between 0.35 and 0.7.`]);
 if(G.Vv<0.02||G.Vv>0.06)W.push(["warn",`Fin volume ${fx(G.Vv,3)}: usually 0.02–0.05.`]);
 if(!(A.Vmax>1.3*A.Vto))W.push(["bad",`Top speed ${fx(A.Vmax,1)} m/s is less than 1.3 × takeoff speed: almost no spare thrust at 4 kg. More wing area, a lower-drag tank or a better-matched prop would help.`]);
 if(A.sTO>60||!Number.isFinite(A.sTO))W.push(["warn",`Ground run ${Number.isFinite(A.sTO)?fx(A.sTO)+" m":"doesn't converge"}: the aircraft must be airborne before pylon one (W 9.4).`]);
 if(G.AR<6)W.push(["warn",`Aspect ratio ${fx(G.AR,1)} is low: more induced drag when heavy.`]);
 if(G.lam<0.4)W.push(["warn",`Taper ratio ${fx(G.lam,2)}: strongly tapered wings tip-stall first.`]);
 $("ae-w").innerHTML=U.checksHTML(W);
 /* plan view */
 const sv=$("ae-plan"),w=sv.clientWidth,h=sv.clientHeight;
 if(w){const span=G.b*1000,len=Gm.fusLen+60,sc=Math.min((w-60)/len,(h-40)/span),ox=(w-len*sc)/2+30*sc,oy=h/2,X=x=>ox+x*sc,Y=z=>oy+z*sc;
  const cr=Gm.wRoot,ct=Gm.wTip,qc=Gm.wQC,b2=span/2;
  let g=`<rect x="${X(40)}" y="${Y(-Gm.rodD/2)}" width="${(Gm.fusLen-40)*sc}" height="${Math.max(2,Gm.rodD*sc)}" fill="var(--line)" stroke="var(--ink)" stroke-width=".8"/>`;
  g+=`<rect x="${X(0)}" y="${Y(-16)}" width="${45*sc}" height="${32*sc}" fill="var(--line)" stroke="var(--ink)" stroke-width=".8"/><rect x="${X(-12)}" y="${Y(-D.prop.dia*12.7)}" width="${Math.max(2,6*sc)}" height="${D.prop.dia*25.4*sc}" fill="var(--ink)" opacity=".5"/>`;
  const T=R.T;if(T)g+=`<rect x="${X(T.xc-T.L/2)}" y="${Y(-T.W/2)}" width="${T.L*sc}" height="${T.W*sc}" rx="4" fill="color-mix(in srgb,var(--water) 35%,transparent)" stroke="var(--water)"/>`;
  const wing=[[qc-cr/4,0],[qc-ct/4,-b2],[qc+3*ct/4,-b2],[qc+3*cr/4,0],[qc+3*ct/4,b2],[qc-ct/4,b2]];
  g+=`<polygon points="${wing.map(p=>X(p[0])+","+Y(p[1])).join(" ")}" fill="color-mix(in srgb,var(--panel) 70%,transparent)" stroke="var(--ink)" stroke-width="1.5"/>`;
  const ail=(s)=>{const z0=s*b2*(1-Gm.ailS),z1=s*b2,c=z=>cr+(ct-cr)*Math.abs(z)/b2,te=z=>qc+3*c(z)/4;return `<polygon points="${X(te(z0)-c(z0)*Gm.ailC)},${Y(z0)} ${X(te(z1)-c(z1)*Gm.ailC)},${Y(z1)} ${X(te(z1))},${Y(z1)} ${X(te(z0))},${Y(z0)}" fill="color-mix(in srgb,var(--acc) 25%,transparent)" stroke="var(--acc)"/>`};
  g+=ail(-1)+ail(1);
  const hLE=Gm.hTE-Gm.hChord,hs=Gm.hSpan/2;
  g+=`<rect x="${X(hLE)}" y="${Y(-hs)}" width="${Gm.hChord*sc}" height="${Gm.hSpan*sc}" fill="color-mix(in srgb,var(--panel) 70%,transparent)" stroke="var(--ink)" stroke-width="1.2"/><rect x="${X(Gm.hTE-Gm.hChord*Gm.elevC)}" y="${Y(-hs)}" width="${Gm.hChord*Gm.elevC*sc}" height="${Gm.hSpan*sc}" fill="color-mix(in srgb,var(--acc) 25%,transparent)" stroke="var(--acc)"/>`;
  const ym=G.ymac*1000,xm=G.xLEmac*1000;
  g+=`<line x1="${X(xm)}" x2="${X(xm+G.mac*1000)}" y1="${Y(-ym)}" y2="${Y(-ym)}" stroke="var(--ink)" stroke-dasharray="5 3" stroke-width="1.5"/><text class="m" x="${X(xm+G.mac*1000)+6}" y="${Y(-ym)+4}">MAC ${fx(G.mac*1000)}</text>`;
  const cg=A.xcg*1000,np=A.xnp*1000;
  g+=`<line x1="${X(cg)}" x2="${X(cg)}" y1="${Y(-b2)-6}" y2="${Y(b2)+6}" stroke="var(--acc)" stroke-width="1.5"/><circle cx="${X(cg)}" cy="${oy}" r="6" fill="var(--acc)" stroke="var(--panel)" stroke-width="2"/>`;
  g+=`<circle cx="${X(np)}" cy="${oy}" r="6" fill="var(--panel)" stroke="var(--ink)" stroke-width="2"/>`;
  g+=`<text x="${X(cg)-8}" y="${Y(b2)+4}" text-anchor="end" style="fill:var(--acc)">CG ${fx(cg)}</text><text x="${X(np)+8}" y="${Y(b2)+4}">NP ${fx(np)}</text>`;
  g+=`<text class="m" x="12" y="18">span ${fx(span)} mm · rod ${fx(Gm.fusLen)} mm · nose on the left</text>`;
  sv.innerHTML=g}
 /* thrust vs drag */
 const pd=[],pt=[],V1=Math.max(25,(A.Vmax||20)*1.25);
 for(let v=Math.max(4,A.Vs*0.7);v<=V1;v+=0.25){pd.push([v,A.drag(v)]);pt.push([v,A.T(v)])}
 const ymax=U.nice(Math.max(...pt.map(p=>p[1]))*1.2/4)*4;
 U.chart($("ae-ch"),{x:{min:0,max:Math.ceil(V1/5)*5,label:"airspeed (m/s)"},y:{min:0,max:ymax,label:"force (N)"},
  series:[{pts:pt,col:"var(--acc)",w:3,label:"thrust",lpos:0.2},{pts:pd,col:"var(--ink)",w:2,label:"drag",lpos:0.75}],
  bands:[{x0:0,x1:A.Vs}],vlines:[{x:A.Vs,label:"stall",col:"var(--bad)"},{x:A.Vto,label:"takeoff",dy:16}],
  marks:Number.isFinite(A.Vmax)?[{x:A.Vmax,y:A.drag(A.Vmax),label:`top ${fx(A.Vmax,1)} m/s`}]:[]});
}
$("ae-xl").addEventListener("click",()=>{const R=All(),A=R.A3,G=A.G;U.copyRows([["Quantity","Value","Unit"],["Wing area",+G.S.toFixed(4),"m²"],["Aspect ratio",+G.AR.toFixed(2),""],["MAC",+(G.mac*1000).toFixed(1),"mm"],["Tailplane area",+G.Sh.toFixed(4),"m²"],["Fin area",+G.Sv.toFixed(4),"m²"],["Aileron area (both)",+G.Sail.toFixed(4),"m²"],["Elevator area",+G.Selev.toFixed(4),"m²"],["Rudder area",+G.Srud.toFixed(4),"m²"],["Tail arm",+(G.lt*1000).toFixed(0),"mm"],["Vh",+G.Vh.toFixed(3),""],["Vv",+G.Vv.toFixed(4),""],["Gross mass (round 3)",+R.M.gross.toFixed(3),"kg"],["Wing loading",+(R.M.gross/G.S).toFixed(2),"kg/m²"],["Oswald e",+A.e.toFixed(3),""],["CD0",+A.CD0.toFixed(4),""],["CLmax (wing)",+A.CLmax.toFixed(3),""],["Stall speed",+A.Vs.toFixed(2),"m/s"],["Takeoff speed",+A.Vto.toFixed(2),"m/s"],["Ground run",+A.sTO.toFixed(1),"m"],["Max climb rate",+A.RC.toFixed(2),"m/s"],["Top speed",+A.Vmax.toFixed(2),"m/s"],["L/D max",+A.LDmax.toFixed(2),""],["Neutral point",+(A.xnp*1000).toFixed(1),"mm"],["CG (round 3)",+(A.xcg*1000).toFixed(1),"mm"],["Static margin",+(A.SM*100).toFixed(1),"%"],["Turn radius",+A.Rturn.toFixed(1),"m"]],"Wing and stability")});
window.addEventListener("store",render);window.addEventListener("pageshow-aero",render);
new ResizeObserver(render).observe($("ae-plan"));
})();
