{
const $=id=>document.getElementById(id);
const PI=Math.PI;
const DEF={auto:1,margin:50,enf:true,f:0,mode:"lam",kind:"woven",tr:1.5,vT:3.8,lock:true,r:80,k:1,L:378,xc:500,fab:"200,1.0,woven",gsm:200,n:5,R:1,rf:2.55,rr:1.15,rho:1,PL:4,mb:400,fit:25,Lmax:900,wc:250,tc:150,rd:20,pd:250};
const NUM=["vT","xc","gsm","rf","rr","rho","PL","mb","fit","Lmax","margin"];
let S={...DEF};
try{const j=JSON.parse(localStorage.getItem("tankSizer3")||"null");if(j)S={...DEF,...j}}catch(e){}
for(const k in DEF)if(typeof DEF[k]==="number"&&!Number.isFinite(S[k]))S[k]=DEF[k];
// realistic resin:fibre mass ratios [from, to, level, short label, warning]
const ZONES={
 woven:[[0,0.45,"bad","Too dry","Woven glass can't be properly wetted out below a ratio of about 0.45 (over ~69% fibre by mass) without prepreg and an autoclave. Expect dry spots, voids and a leaky tank."],
  [0.45,0.75,"ok","Vacuum bag / infusion range",""],
  [0.75,1.3,"ok","Typical hand lay-up range",""],
  [1.3,2,"warn","Resin-rich","This much resin makes the laminate heavier and more brittle with no gain in strength. Squeegee out the excess, or vacuum bag it."],
  [2,99,"bad","Mostly resin","With this much resin the cloth is just floating in epoxy. Hand lay-up of woven cloth rarely goes above about 1.5."]],
 csm:[[0,1.5,"bad","Too dry for mat","Below a ratio of about 1.5 (over 40% fibre by mass), chopped strand mat won't fully wet out: the binder stays undissolved and the fibres stay dry."],
  [1.5,2,"warn","Tight for mat","This ratio is only reachable with vacuum bagging or hard rolling."],
  [2,3,"ok","Typical hand lay-up range for mat",""],
  [3,4,"warn","Resin-rich mat","This much resin makes the mat laminate heavier with no gain in strength."],
  [4,99,"bad","Mostly resin","Above a ratio of 4 the mat is barely reinforcing the resin at all."]]};
const ZC={ok:"var(--ok)",warn:"var(--warn)",bad:"var(--bad)"};
const zoneOf=(kind,R)=>ZONES[kind].find(z=>R>=z[0]&&R<z[1]);
function lamChecks(c){
 const out=[],fl={};
 const put=(lv,msg,id)=>{out.push([lv,msg]);if(id)fl[id]=lv};
 if(S.rr<1.05||S.rr>1.35)put("warn",`Epoxy density ${S.rr} g/cm³ is unusual: cured laminating epoxies are about 1.10–1.25.`,"rr");
 if(S.rho<0.8||S.rho>1.3)put("warn",`Liquid density ${S.rho} kg/L is unusual for a water-based liquid (water is 1.00).`,"rho");
 if(c.pure){
  put("warn",`Pure epoxy: unreinforced resin is brittle, with roughly a tenth of the laminate's strength and almost no impact toughness, so a hard landing could crack it. Brushed on a mould, each coat is only about 0.2–0.4 mm before it sags, so ${fx(S.tr,1)} mm takes around ${Math.ceil(S.tr/0.3)} coats. Casting it in a two-part mould avoids that.`,"trN");
  if(S.tr>6)put("bad",`At ${S.tr} mm, a thick epoxy section can overheat as it cures (runaway exotherm). Use a slow hardener and build it up in layers.`,"trN");
  return {out,fl};
 }
 if(S.rf<2.4||S.rf>2.7)put("warn",`Glass density ${S.rf} g/cm³ is unusual: E-glass is about 2.54–2.60 and S-glass about 2.46.`,"rf");
 const z=zoneOf(S.kind,S.R);
 if(z&&z[2]!=="ok")put(z[2],`Resin ratio ${S.R}: ${z[4]}`,"RN");
 if(S.kind==="woven"){
  if(S.gsm<25)put("bad",`${S.gsm} g/m² is lighter than any common glass cloth (the finest is about 25 g/m²).`,"gsm");
  else if(S.gsm>600)put("warn",`${S.gsm} g/m² is a very heavy cloth that will struggle to drape round the tank's curved corners.`,"gsm");
  if(S.n<2)put("warn","A single ply of cloth often weeps through pinholes. Use at least 2 plies, or add a resin seal coat inside, to make the tank watertight.","nN");
 }else{
  if(S.gsm<100)put("bad",`Chopped strand mat isn't normally made lighter than about 100 g/m² (the common weights are 225, 300, 450 and 600).`,"gsm");
  else if(S.gsm>900)put("warn",`${S.gsm} g/m² mat is unusually heavy.`,"gsm");
  put("warn","Most chopped strand mat uses a binder that only polyester resin dissolves, so epoxy won't wet it out properly. Buy emulsion-bound (epoxy-compatible) mat, or use woven cloth.","");
 }
 return {out,fl};
}
function zones(c){
 const lo=0.3,hi=4.5;
 $("zones").innerHTML=ZONES[S.kind].map(z=>{const a=Math.max(z[0],lo),b=Math.min(z[1],hi);if(b<=a)return"";return `<i style="left:${(a-lo)/(hi-lo)*100}%;width:${(b-a)/(hi-lo)*100}%;background:color-mix(in srgb,${ZC[z[2]]} 70%,transparent)"></i>`}).join("");
 const z=zoneOf(S.kind,S.R)||ZONES[S.kind][0];
 const Wf=1/(1+S.R),Vf=(1/S.rf)/(1/S.rf+S.R/S.rr);
 $("rstat").innerHTML=`<b style="--c:${ZC[z[2]]}">${z[3]}</b> · ${fx(Wf*100)}% fibre by mass, ${fx(Vf*100)}% by volume`;
}
const fx=(x,d=0)=>Number.isFinite(x)?x.toLocaleString("en-GB",{minimumFractionDigits:d,maximumFractionDigits:d}):"–";
const halfP=(a,b)=>PI*(3*(a+b)-Math.sqrt((3*a+b)*(a+3*b)))/2;
// section: rectangle 2a wide × h deep on top, half-ellipse 2a wide × b deep below; total depth D = k·a, h = f·D
const sec=(a,k,f)=>{const D=k*a,h=f*D,b=D-h,Sec=2*a*h+PI*a*b/2,cur=b>1e-9?halfP(a,b):2*a,per=2*a+2*h+cur;return {D,h,b,Sec,cur,per}};
const areaOf=(a,k,f,L)=>{const q=sec(a,k,f);return q.per*L+2*q.Sec};

function calc(s){
 if(!s.auto)return calc0(s);
 let t={...s,lock:true};
 for(let i=0;i<8;i++){const c=calc0(t),v=(s.PL+s.margin/1000-c.dry)/s.rho;if(!(v>0.05))break;t.vT=v}
 const c=calc0(t);c.vAuto=t.vT;return c;
}
function calc0(s){
 const a=s.r/1000,V=s.vT/1000,q=sec(a,s.k,s.f),{D,h,b,Sec}=q;
 const L=s.lock?V/Sec:s.L/1000;
 const Vact=Sec*L;
 const A=areaOf(a,s.k,s.f,L);
 const zc=(2*a*h*h/2+PI*a*b/2*(h+4*b/(3*PI)))/Sec;
 const pure=s.mode==="resin";
 const tply=pure?s.tr:s.gsm*(1/s.rf+s.R/s.rr)/1000;
 const t=pure?s.tr:s.n*tply;
 const rhoL=pure?s.rr*1000:1000*(1+s.R)/(1/s.rf+s.R/s.rr);
 const fib=pure?0:s.n*s.gsm/1000*A,res=pure?rhoL*A*t/1000:fib*s.R,shell=fib+res;
 const fit=s.fit/1000;
 const tB=Math.max(0,(s.mb/1000-fit))/(rhoL*A)*1000;
 const m2=rhoL*A*0.002,m3=rhoL*A*0.003;
 const water=Vact*1000*s.rho;
 const dry=shell+fit,total=water+dry;
 const spare=(s.PL+s.margin/1000-dry)/s.rho;
 const kgm2=pure?rhoL*t/1000:s.n*s.gsm/1000*(1+s.R);
 let aOpt=0.03,best=1e9;
 for(let x=0.01;x<=0.4;x+=0.0005){const Lx=V/sec(x,s.k,s.f).Sec,Ax=areaOf(x,s.k,s.f,Lx);if(Ax<best){best=Ax;aOpt=x}}
 const LOpt=V/sec(aOpt,s.k,s.f).Sec;
 return {pure,q,D,h,zc,a,b,L,V,Vact,A,tply,t,fib,res,shell,rhoL,tB,m2,m3,water,fit,dry,total,spare,aOpt,LOpt,AOpt:best,kgm2};
}

function readForm(){
 for(const k of NUM){const v=parseFloat($(k).value);if(Number.isFinite(v))S[k]=v}
 S.lock=$("lock").checked;S.fab=$("fab").value;
}
function writeForm(c){
 const act=force?null:document.activeElement;
 for(const k of NUM)if(act!==$(k))$(k).value=S[k];
 $("lock").checked=S.lock;$("fab").value=S.fab;$("mode").value=S.mode;$("kind").value=S.kind;
 $("lamBox").hidden=c.pure;$("resBox").hidden=!c.pure;
 $("rgl").innerHTML=c.pure?"Total resin <span>g · sets thickness</span>":"Total resin <span>g · sets the ratio</span>";
 const Lmm=Math.round(c.L*1000);
 if(S.lock)S.L=Lmm;
 const sets=[["r","rN",S.r],["k","kN",S.k],["f","fN",S.f],["L","LN",Lmm],["n","nN",S.n],["R","RN",S.R],["tr","trN",S.tr]];
 for(const[g,n,v]of sets){$(g).value=v;if(act!==$(n))$(n).value=v}
 $("L").disabled=$("LN").disabled=S.lock||S.auto;$("enf").checked=S.enf;$("auto").checked=!!S.auto;$("vT").disabled=!!S.auto;if(S.auto&&c.vAuto&&act!==$("vT"))$("vT").value=+c.vAuto.toFixed(3);$("lock").disabled=!!S.auto;

 $("Llab").innerHTML=(S.lock||S.auto)?"Length L <span>mm · set by volume, untick Hold volume to edit</span>":"Length L <span>mm</span>";
 if(act!==$("rg"))$("rg").value=Math.round(c.res*1000);
}

function update(){
 const G=Store.d.geom;S.wc=G.wRoot;S.tc=G.hChord;S.rd=G.rodD;S.pd=Store.d.prop.dia*25.4;
 const c=calc(S);
 writeForm(c);
 try{localStorage.setItem("tankSizer3",JSON.stringify(S))}catch(e){}
 Store.set("tankOut",{dry:c.dry*1000,water:c.water,total:c.total,xc:S.xc,L:c.L*1000,W:2*S.r,Dp:c.D*1000,h:c.h*1000,b:c.b*1000,a:S.r,t:c.t,pure:c.pure,ply:S.n,gsm:S.gsm,mb:S.mb,PL:S.PL});
 zones(c);reads(c);drawLayup();$("exs").textContent=`Current tank: inside ${fx(2*S.r)} wide × ${fx(c.D*1000)} deep × ${fx(c.L*1000)} long (mm), wall ${fx(c.t,2)} mm, dry ${fx(c.dry*1000)} g.`;warns(c);pbar(c);sums(c);drawSide();drawXS();drawChart();
}

function reads(c){
 const over=c.dry*1000>S.mb;
 const R=[
  ["Volume",fx(c.Vact*1000,2),"L",`${fx(2*S.r)} × ${fx(c.D*1000)} × ${fx(c.L*1000)} mm`],
  ["Wall",fx(c.t,2),"mm",c.pure?"solid epoxy":`${S.n} × ${fx(c.tply,2)} mm plies`,true],
  ["Dry tank",fx(c.dry*1000),"g",c.pure?`all resin · limit ${fx(S.mb)}`:`${fx(c.fib*1000)} glass + ${fx(c.res*1000)} resin`,true],
  ["Max wall in limit",fx(c.tB,2),"mm",c.pure?`over ${fx(c.A,3)} m²`:`≈ ${fx(c.tB/c.tply,1)} plies · ${fx(c.A,3)} m²`],
  ["At 2–3 mm",`${fx(c.m2*1000)}–${fx(c.m3*1000)}`,"g",c.pure?"pure resin":`${Math.ceil(2/c.tply)}–${Math.ceil(3/c.tply)} plies`],
  ["Water for "+fx(S.PL,1)+" kg",fx(Math.max(0,c.spare),2),"L",`incl. ${fx(S.margin)} g spill margin${over?" · tank over limit":""}`]
 ];
 $("reads").innerHTML=R.map(([k,v,u,s,h])=>`<div class="rd${h?" hot":""}"><div class="k">${k}</div><div class="v">${v}<small>${u}</small></div><div class="s">${s}</div></div>`).join("");
}

function warns(c){
 const W=[],Lmm=c.L*1000,f=S.xc-Lmm/2,b=S.xc+Lmm/2;
 if(Lmm>S.Lmax)W.push(["bad",`Tank is ${fx(Lmm)} mm long; your max is ${fx(S.Lmax)} mm.`]);
 if(f<0||b>1500)W.push(["bad",`Tank runs from ${fx(f)} to ${fx(b)} mm, beyond the 0–1500 mm rod.`]);
 const cnt=Math.floor(c.total*10+1e-9)/10;
 if(cnt<S.PL-1e-9)W.push(["bad",`Payload is ${fx(c.total,3)} kg, which the weigh-in rounds down to ${fx(cnt,1)} kg (W 4.8), so round 3 scores ${fx(cnt,1)} kg, not ${fx(S.PL,1)} kg. Add ${fx((S.PL-c.total)*1000+1)} g of water or more.`]);
 else if(c.total-S.PL<0.03)W.push(["warn",`Only ${fx((c.total-S.PL)*1000)} g above ${fx(S.PL,1)} kg. Any spill or leak before the weigh-in drops the score to ${fx(S.PL-0.1,1)} kg.`]);
 if(c.total>S.PL+0.2)W.push(["warn",`Payload is ${fx(c.total,2)} kg. Anything above ${fx(S.PL,1)} kg doesn't score (W 9.9) but still has to be lifted.`]);
 if(c.dry*1000>S.mb)W.push(["bad",`Dry tank is ${fx(c.dry*1000)} g, ${fx(c.dry*1000-S.mb)} g over the ${fx(S.mb)} g limit.`]);
 if(f<60)W.push(["warn",`The tank's front edge is ${fx(f)} mm from the nose, inside the propeller disc area. Check prop clearance.`]);
 if(Math.abs(S.xc-500)>2)W.push(["warn",`The tank centre is ${fx(S.xc-500)} mm from the CG, so the CG will shift and the trim will change as it drains.`]);
 if(c.t<0.5)W.push(["warn",`The wall is under 0.5 mm. Expect it to weep and be fragile unless it's gel-coated or lined.`]);
 if(!W.length)W.push(["ok",`This tank fits the length limit and the ${fx(S.mb)} g container limit, and scores the full ${fx(S.PL,1)} kg.`]);
 const lc=lamChecks(c);
 for(const id of ["RN","gsm","rf","rr","rho","nN","trN"]){$(id).classList.toggle("fb",lc.fl[id]==="bad");$(id).classList.toggle("fw",lc.fl[id]==="warn")}
 W.push(...lc.out.map(([lv,m])=>[lv,"Material: "+m]));
 const col={bad:"var(--bad)",warn:"var(--warn)",ok:"var(--ok)"};
 $("warn").innerHTML=W.map(([k,t])=>`<li class="${k}" style="--c:${col[k]}">${t}</li>`).join("");
 const nb=W.filter(w=>w[0]==="bad").length,nw=W.filter(w=>w[0]==="warn").length;
 $("wtab").textContent=`Checks${nb+nw?` (${nb+nw})`:""}`;$("wtab").classList.toggle("bad",nb>0);
 const dryOk=c.dry*1000<=S.mb,payOk=Math.floor(c.total*10+1e-9)/10>=S.PL-1e-9;
 $("status").innerHTML=`<span class="pill ${dryOk?"ok":"bad"}">Dry tank ${fx(c.dry*1000)} / ${fx(S.mb)} g</span><span class="pill ${payOk?"ok":"bad"}">Payload ${fx(c.total,2)} kg, scores ${fx(Math.min(S.PL,Math.floor(c.total*10+1e-9)/10),1)}</span>`+(nb+nw?`<button type="button" class="pill${nb?" bad":""}" id="goW" style="cursor:pointer">${nb+nw} check${nb+nw>1?"s":""} to read</button>`:"");
 const gw=$("goW");if(gw)gw.onclick=()=>openTab("a","wp");
}

function pbar(c){
 const top=Math.max(S.PL,c.total)*1.08,p=x=>(x/top*100).toFixed(2)+"%";
 $("pt").textContent=`Payload ${fx(c.total,2)} kg · target ${fx(S.PL,1)} kg`;
 $("pbar").innerHTML=`<i style="width:${p(c.water)};background:var(--water)"></i><i style="width:${p(c.shell)};background:var(--acc)"></i><i style="width:${p(c.fit)};background:var(--mute)"></i><b class="lim" style="left:${p(S.PL)}"></b>`;
}

function sums(c){
 const a=fx(S.r),b=fx(c.b*1000),h=fx(c.h*1000),L=fx(c.L*1000),q=c.q;
 /* independent numerical versions, used only for the Check column */
 const aa=S.r/1000,Dn=S.k*aa,hn=S.f*Dn,bn=Dn-hn,N=4000;
 let ellA=0,zM=0;
 for(let i=0;i<N;i++){const y=(i+.5)/N*bn,w=2*aa*Math.sqrt(Math.max(0,1-(y/bn)**2)),dy=bn/N;if(bn>1e-9){ellA+=w*dy;zM+=(hn+y)*w*dy}}
 const SecN=2*aa*hn+ellA,zcN=(2*aa*hn*hn/2+zM)/SecN;
 let curN=0;if(bn>1e-9){for(let i=0;i<N;i++){const t=(i+.5)/N*PI;curN+=Math.sqrt((aa*Math.sin(t))**2+(bn*Math.cos(t))**2)*PI/N}}else curN=2*aa;
 const perN=2*aa+2*hn+curN,LN=S.lock?c.V/SecN:S.L/1000,AN=perN*LN+2*SecN;
 const tplyN=S.gsm*(1/S.rf+S.R/S.rr)/1000,rhoN=1000*(1+S.R)/(1/S.rf+S.R/S.rr),fibN=S.n*S.gsm/1000*AN,resN=c.pure?S.rr*1000*AN*S.tr/1000:fibN*S.R;
 const tBN=Math.max(0,S.mb-S.fit)/1000/(c.rhoL*AN)*1000;
 let lo=0.01,hi=0.4,mA=x=>{const e=c.V/sec(x,S.k,S.f).Sec;return areaOf(x,S.k,S.f,e)};
 for(let i=0;i<80;i++){const m1=lo+(hi-lo)/3,m2=hi-(hi-lo)/3;if(mA(m1)<mA(m2))hi=m2;else lo=m1}
 const AminN=mA((lo+hi)/2);
 const rows=[
  ["Total depth","D = k·a",`${S.k} × ${a} mm`,`${fx(c.D*1000)} mm`,Dn,c.D],
  ["Rectangle / oval depth","h = f·D, b = D − h",`f = ${S.f}`,`h ${h}, b ${b} mm`,hn,c.h],
  ["Section area","2ah + πab/2",`2·${a}·${h} + π·${a}·${b}/2 mm²`,`${fx(q.Sec*1e6)} mm²`,SecN,q.Sec,"numerical integral of the shape"],
  [S.lock?"Length for volume":"Length (set by you)",S.lock?"L = V / section":"L = the length you entered",S.lock?`${fx(c.V*1000,2)} L / ${fx(q.Sec*1e6)} mm²`:`${fx(S.L)} mm`,`${L} mm`,LN,c.L],
  ["Volume","section × L","",`${fx(c.Vact*1000,3)} L`,SecN*LN,c.Vact],
  ["Curved edge","½·π[3(a+b) − √((3a+b)(a+3b))]",`a ${a}, b ${b}`,`${fx(q.cur*1000)} mm`,curN,q.cur,"numerical arc length",0.003],
  ["Section perimeter","2a + 2h + curved",`${fx(2*S.r)} + ${fx(2*c.h*1000)} + ${fx(q.cur*1000)} mm`,`${fx(q.per*1000)} mm`,perN,q.per,"",0.003],
  ["Shell area","perimeter·L + 2·section",`${fx(q.per*c.L,4)} + ${fx(2*q.Sec,4)} m²`,`${fx(c.A,4)} m²`,AN,c.A,"",0.003],
  ...(c.pure?[
  ["Resin mass","ρr·A·t",`${S.rr*1000} kg/m³·${fx(c.A,4)} m²·${S.tr} mm`,`${fx(c.res*1000)} g`,resN*1000,c.res*1000,"",0.003]]:[
  ["Ply thickness","w(1/ρf + k_r/ρr)",`${fx(S.gsm)}·(1/${S.rf} + ${S.R}/${S.rr}) µm`,`${fx(c.tply,3)} mm`,tplyN,c.tply],
  ["Laminate density","(1+k_r)/(1/ρf + k_r/ρr)",`k_r = ${S.R}`,`${fx(c.rhoL)} kg/m³`,rhoN,c.rhoL],
  ["Glass mass","n·w·A",`${S.n}·${S.gsm} g/m²·${fx(c.A,4)} m²`,`${fx(c.fib*1000)} g`,fibN*1000,c.fib*1000,"",0.003],
  ["Resin mass","k_r × glass",`${S.R} × ${fx(c.fib*1000)} g`,`${fx(c.res*1000)} g`,resN*1000,c.res*1000,"",0.003]]),
  ["Thickest wall within limit","(m_max − fittings)/(ρ·A)",`(${S.mb} − ${S.fit}) g / (${fx(c.rhoL)}·${fx(c.A,4)})`,`${fx(c.tB,2)} mm`,tBN,c.tB,"",0.003],
  ["Lightest shape at this k, f","min A over a",`k = ${S.k}, f = ${S.f}`,`a ${fx(c.aOpt*1000)}, L ${fx(c.LOpt*1000)} mm`,AminN,c.AOpt,"shell area at the best width, found by a finer search",0.003],
  ["Water centre","area-weighted, below flat top","rectangle at h/2, oval at h + 4b/3π",`${fx(c.zc*1000,1)} mm`,zcN,c.zc,"numerical centroid"]
 ];
 let ok=0,bad=0;
 const body=rows.map(r=>{
  const [qn,fm,nm,res,mine,tool,how,tol]=r,t=tol||0.002;let ck="";
  if(Number.isFinite(mine)&&Number.isFinite(tool)){
   if(Math.abs(mine-tool)<=Math.max(1e-9,t*Math.abs(tool))){ok++;ck=`<span class="ck ok" title="${how?"Recomputed by "+how+"; matches the tool":"Recomputed from the formula; matches the tool"}">✓</span>`}
   else{bad++;ck=`<span class="ck bad" title="The formula gives a different value from the tool">⚠ ${fx(mine,4)} vs ${fx(tool,4)}</span>`}
  }
  return `<tr><td>${qn}</td><td><code>${fm}</code></td><td><code>${nm}</code></td><td class="n">${res}</td><td class="c">${ck}</td></tr>`;
 }).join("");
 $("sums").innerHTML="<tr><th>Quantity</th><th>Formula</th><th>Numbers</th><th>Result</th><th>Check</th></tr>"+body+`<tr class="sh"><th colspan="5" class="${bad?"bad":"ok"}" style="color:var(${bad?"--bad":"--ok"})">${bad?`⚠ ${bad} of ${ok+bad} checks differ`:`✓ ${ok} checks match the tool (areas, lengths and the water centre are recomputed by numerical integration)`}</th></tr>`;
}

function foil(x0,y0,ch,s,tk){
 const up=[],lo=[];
 for(let i=0;i<=40;i++){const x=(1-Math.cos(PI*i/40))/2;const yt=5*tk*(0.2969*Math.sqrt(x)-0.126*x-0.3516*x*x+0.2843*x**3-0.1015*x**4);const yc=0.04*(x<0.4?(2*0.4*x-x*x)/0.16:((1-0.8)+2*0.4*x-x*x)/0.36);up.push([x0+x*ch*s,y0-(yc+yt)*ch*s]);lo.push([x0+x*ch*s,y0-(yc-yt)*ch*s])}
 return "M"+up.map(p=>p.join(",")).join(" L")+" L"+lo.reverse().map(p=>p.join(",")).join(" L")+"Z";
}

function drawSide(){
 const sv=$("side"),W=sv.clientWidth,H=sv.clientHeight;if(!W)return;
 const c=calc(S),Lmm=c.L*1000,bmm=c.D*1000;
 const above=Math.max(S.pd/2,S.wc*0.16+S.rd/2+8);
 const below=Math.max(S.pd/2,S.rd/2+12+bmm);
 const s=Math.min((W-40)/1540,(H-90)/(above+below));
 const x0=(W-1500*s)/2+10*s,X=x=>x0+x*s;
 const used=(above+below)*s+70,cy=34+Math.max(0,(H-30-used)/2)+above*s,rr=Math.max(2,S.rd*s/2);
 let g="";
 const pr=S.pd/2*s;
 g+=`<rect x="${X(0)}" y="${cy-rr*1.6}" width="${45*s}" height="${rr*3.2}" rx="2" fill="var(--line)" stroke="var(--ink)"/>`;
 g+=`<ellipse cx="${X(-6)}" cy="${cy-pr/2}" rx="3" ry="${pr/2}" fill="var(--ink)"/><ellipse cx="${X(-6)}" cy="${cy+pr/2}" rx="3" ry="${pr/2}" fill="var(--ink)" opacity=".45"/>`;
 g+=`<path d="M${X(-6)},${cy-rr*1.6} Q${X(-22)},${cy} ${X(-6)},${cy+rr*1.6}Z" fill="var(--ink)"/>`;
 g+=`<rect x="${X(40)}" y="${cy-rr}" width="${1460*s}" height="${2*rr}" rx="${rr}" fill="var(--line)" stroke="var(--ink)"/>`;
 const le=500-S.wc/4;
 g+=`<path d="${foil(X(le),cy-rr-2,S.wc,s,0.12)}" fill="var(--panel)" stroke="var(--ink)" stroke-width="1.5"/>`;
 const tle=1500-S.tc;
 g+=`<path d="${foil(X(tle),cy-rr-1,S.tc,s,0.09)}" fill="var(--panel)" stroke="var(--ink)" stroke-width="1.2"/>`;
 const tx=X(S.xc-Lmm/2),tw=Lmm*s,tt=cy+rr+10*s,th=bmm*s;
 const bad=Lmm>S.Lmax||S.xc-Lmm/2<0||S.xc+Lmm/2>1500;
 const hx=[S.xc-Lmm*0.35,S.xc+Lmm*0.35];
 for(const h of hx)g+=`<rect x="${X(h)-2}" y="${cy+rr-1}" width="4" height="${tt-cy-rr+1}" fill="var(--ink)"/>`;
 const rnd=Math.min(c.b*1000*s,tw/2,14);
 g+=`<path d="M${tx},${tt} H${tx+tw} V${tt+th-rnd} Q${tx+tw},${tt+th} ${tx+tw-rnd},${tt+th} H${tx+rnd} Q${tx},${tt+th} ${tx},${tt+th-rnd}Z" fill="color-mix(in srgb,var(--water) 45%,transparent)" stroke="${bad?"var(--bad)":"var(--acc)"}" stroke-width="2"/>`;
 const cx=X(500);
 g+=`<line x1="${cx}" y1="${cy-S.wc*0.14*s-14}" x2="${cx}" y2="${tt+th+6}" stroke="var(--ink)" stroke-dasharray="3 3"/>`;
 g+=`<circle cx="${cx}" cy="${cy}" r="7" fill="var(--panel)" stroke="var(--ink)" stroke-width="1.5"/><path d="M${cx},${cy} L${cx+7},${cy} A7 7 0 0 1 ${cx},${cy+7}Z M${cx},${cy} L${cx-7},${cy} A7 7 0 0 1 ${cx},${cy-7}Z" fill="var(--ink)"/>`;
 g+=`<text x="${cx}" y="${cy-S.wc*0.14*s-20}" text-anchor="middle">CG 500 mm · ¼ chord</text>`;
 if(W>=480)g+=`<text class="m" x="${X(1500-S.tc/2)}" y="${cy-S.tc*0.1*s-12}" text-anchor="middle">tailplane</text>`;
 const dy=Math.min(H-34,tt+th+20);
 g+=`<line x1="${tx}" y1="${dy}" x2="${tx+tw}" y2="${dy}" stroke="var(--acc)" stroke-width="1.5"/><line x1="${tx}" y1="${dy-6}" x2="${tx}" y2="${dy+6}" stroke="var(--acc)"/><line x1="${tx+tw}" y1="${dy-6}" x2="${tx+tw}" y2="${dy+6}" stroke="var(--acc)"/>`;
 const lx=Math.min(Math.max(tx+tw/2,90),W-90);
 g+=`<text x="${lx}" y="${dy+17}" text-anchor="middle">tank ${fx(Lmm)} mm · ${fx(S.xc-Lmm/2)} to ${fx(S.xc+Lmm/2)}</text>`;
 const step=W<520?500:250;
 for(let x=0;x<=1500;x+=step)g+=`<text class="m" x="${X(x)}" y="${H-6}" text-anchor="${x==0?"start":x==1500?"end":"middle"}">${x}</text>`;
 g+=`<text class="m" x="12" y="18">Side view to scale, mm from nose</text>`;
 sv.innerHTML=g;
}

function drawXS(){
 const sv=$("xs"),W=sv.clientWidth,H=sv.clientHeight;if(!W)return;
 const c=calc(S),Dm=c.D*1000,hm=c.h*1000,bm=c.b*1000;
 const s=Math.min((W-150)/(2*S.r),(H-100)/(S.rd+12+Dm)),cx=W/2;
 const rodc=38+S.rd/2*s,tt=38+(S.rd+12)*s,a=S.r*s,h=hm*s,b=bm*s,D=Dm*s;
 const bad=c.L*1000>S.Lmax;
 let g=`<defs><marker id="ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8Z" fill="var(--ink)"/></marker></defs>`;
 g+=`<text class="m" x="12" y="18">Section, looking forward</text>`;
 g+=`<rect x="${cx-2}" y="${rodc}" width="4" height="${tt-rodc}" fill="var(--ink)"/>`;
 g+=`<circle cx="${cx}" cy="${rodc}" r="${Math.max(3,S.rd/2*s)}" fill="var(--line)" stroke="var(--ink)"/>`;
 g+=`<path d="M${cx-a},${tt} H${cx+a} V${tt+h} A${a} ${Math.max(b,0.01)} 0 0 1 ${cx-a},${tt+h}Z" fill="color-mix(in srgb,var(--water) 40%,transparent)" stroke="${bad?"var(--bad)":"var(--acc)"}" stroke-width="2"/>`;
 if(h>1&&b>1)g+=`<line x1="${cx-a}" x2="${cx+a}" y1="${tt+h}" y2="${tt+h}" stroke="var(--ink)" stroke-dasharray="3 3" opacity=".6"/>`;
 g+=`<line x1="${cx}" x2="${cx}" y1="${tt}" y2="${tt+D+6}" stroke="var(--ink)" stroke-dasharray="6 3 1 3" opacity=".7"/>`;
 const ay=tt+Math.max(14,Math.min(D*0.35,h>18?h/2:D*0.3));
 g+=`<line x1="${cx}" x2="${cx+a}" y1="${ay}" y2="${ay}" stroke="var(--ink)" stroke-width="1.3" marker-end="url(#ar)"/>`;
 g+=`<text x="${cx+a/2}" y="${ay-6}" text-anchor="middle">a ${fx(S.r)}</text>`;
 const wy=tt+D+16;
 g+=`<line x1="${cx-a}" x2="${cx+a}" y1="${wy}" y2="${wy}" stroke="var(--ink)" stroke-width="1.3" marker-start="url(#ar)" marker-end="url(#ar)"/>`;
 g+=`<text x="${cx}" y="${wy+18}" text-anchor="middle">2a = ${fx(2*S.r)} mm wide</text>`;
 const dx=cx+a+14;
 g+=`<line x1="${dx-5}" x2="${dx+5}" y1="${tt}" y2="${tt}" stroke="var(--ink)"/><line x1="${dx-5}" x2="${dx+5}" y1="${tt+D}" y2="${tt+D}" stroke="var(--ink)"/><line x1="${dx}" x2="${dx}" y1="${tt}" y2="${tt+D}" stroke="var(--ink)"/>`;
 if(h>1&&b>1){g+=`<line x1="${dx-5}" x2="${dx+5}" y1="${tt+h}" y2="${tt+h}" stroke="var(--ink)"/>`;
  g+=`<text x="${dx+8}" y="${tt+h/2+4}">h ${fx(hm)}</text><text x="${dx+8}" y="${tt+h+b/2+4}">b ${fx(bm)}</text>`}
 else g+=`<text x="${dx+8}" y="${tt+D/2+4}">${h>1?"h":"b"} ${fx(Dm)}</text>`;
 g+=`<circle cx="${cx}" cy="${tt+c.zc*1000*s}" r="3.5" fill="var(--ink)"/>`;
 g+=`<text class="m" x="${cx}" y="${Math.min(H-6,wy+36)}" text-anchor="middle">depth ${fx(Dm)} · dot: water centre</text>`;
 sv.innerHTML=g;
}

function nice(v){const p=10**Math.floor(Math.log10(v)),m=v/p;return (m<=1?1:m<=2?2:m<=5?5:10)*p}

function drawChart(){
 const sv=$("ch"),W=sv.clientWidth,H=sv.clientHeight;if(!W)return;
 const c=calc(S),V=c.V,kg=c.kgm2,narrow=W<520,K=S.k;
 const ml=narrow?46:58,mr=narrow?46:62,mt=22,mbm=44;
 const r0=30,r1=200,pts=[];
 for(let r=r0;r<=r1;r+=1){const a=r/1000,L=V/sec(a,K,S.f).Sec;pts.push([r,kg*areaOf(a,K,S.f,L)*1000+S.fit,L*1000,kg*areaOf(a,1,0,2*V/(PI*a*a))*1000+S.fit])}
 const mOpt=kg*c.AOpt*1000+S.fit;
 const yMax=nice(Math.max(mOpt*2.2,S.mb*1.3,c.dry*1000*1.2)/5)*5;
 const LMax=nice(Math.min(2000,Math.max(...pts.map(p=>p[2])))/4)*4;
 const X=r=>ml+(r-r0)/(r1-r0)*(W-ml-mr),Y=m=>mt+(1-Math.min(m,yMax*1.05)/yMax)*(H-mt-mbm),YL=l=>mt+(1-Math.min(l,LMax)/LMax)*(H-mt-mbm);
 let g=`<defs><clipPath id="cp"><rect x="${ml}" y="${mt-2}" width="${W-ml-mr}" height="${H-mt-mbm+2}"/></clipPath></defs>`;
 const rL=Math.sqrt(V/(S.Lmax/1000*sec(1,K,S.f).Sec))*1000;
 if(rL>r0)g+=`<rect x="${X(r0)}" y="${mt}" width="${X(Math.min(rL,r1))-X(r0)}" height="${H-mt-mbm}" fill="color-mix(in srgb,var(--bad) 12%,transparent)"/>`;
 const ys=yMax/5;for(let v=0;v<=yMax+1e-6;v+=ys){g+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text class="m" x="${ml-6}" y="${Y(v)+4}" text-anchor="end">${fx(v)}</text>`}
 for(let v=0;v<=LMax+1e-6;v+=LMax/4)g+=`<text class="m" x="${W-mr+6}" y="${YL(v)+4}">${fx(v)}</text>`;
 const xs=narrow?40:20;for(let r=40;r<=r1;r+=xs)g+=`<text class="m" x="${X(r)}" y="${H-mbm+18}" text-anchor="middle">${r}</text>`;
 g+=`<text class="m" x="${(ml+W-mr)/2}" y="${H-6}" text-anchor="middle">half-width a (mm)</text>`;
 g+=`<text class="m" x="${ml}" y="${mt-8}">${narrow?"mass g":"dry tank mass (g)"}</text><text class="m" x="${W-mr+4}" y="${mt-8}" text-anchor="end">${narrow?"L mm":"length (mm)"}</text>`;
 g+=`<g clip-path="url(#cp)">`;
 g+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(S.mb)}" y2="${Y(S.mb)}" stroke="var(--ink)" stroke-dasharray="5 4"/>`;
 g+=`<polyline fill="none" stroke="var(--mute)" stroke-width="1.5" points="${pts.map(p=>X(p[0])+","+YL(p[2])).join(" ")}"/>`;
 if(Math.abs(K-1)>0.01||S.f>0.001)g+=`<polyline fill="none" stroke="var(--acc)" stroke-width="1.5" stroke-dasharray="4 4" opacity=".7" points="${pts.map(p=>X(p[0])+","+Y(p[3])).join(" ")}"/>`;
 g+=`<polyline fill="none" stroke="var(--acc)" stroke-width="3" stroke-linejoin="round" points="${pts.map(p=>X(p[0])+","+Y(p[1])).join(" ")}"/></g>`;
 g+=`<text x="${W-mr-4}" y="${Y(S.mb)-6}" text-anchor="end">limit ${fx(S.mb)} g</text>`;
 const ro=c.aOpt*1000;
 if(ro>=r0&&ro<=r1)g+=`<circle cx="${X(ro)}" cy="${Y(mOpt)}" r="6" fill="var(--panel)" stroke="var(--ink)" stroke-width="2"/><text x="${X(ro)}" y="${Y(mOpt)+22}" text-anchor="middle">lightest: ${fx(2*ro)} W × ${fx(c.LOpt*1000)} L</text>`;
 if(S.lock&&S.r>=r0&&S.r<=r1){const m=c.dry*1000;g+=`<circle cx="${X(S.r)}" cy="${Y(m)}" r="7" fill="var(--acc)" stroke="var(--panel)" stroke-width="2"/><text x="${X(S.r)+(S.r>150?-10:10)}" y="${Y(m)-10}" text-anchor="${S.r>150?"end":"start"}">you: ${fx(m)} g</text>`}
 sv.innerHTML=g;
 $("ct").textContent=`Lightest ${fx(c.V*1000,2)} L tank at this section shape: ${fx(2*ro)} mm wide × ${fx(ro*S.k)} deep × ${fx(c.LOpt*1000)} long, ${fx(mOpt)} g`;
}

const ro1=new ResizeObserver(()=>{drawSide();drawXS();drawChart();drawLayup()});
ro1.observe($("side"));ro1.observe($("xs"));ro1.observe($("ch"));ro1.observe($("lay"));

let force=false;
const over=st=>st.enf&&calc(st).dry*1000>st.mb+1e-6;
let last=over(S)?null:{...S},tt=0;
function toast(m){U.toast(m)}
window.TankOpt={get S(){return S},calc:s=>calc(s),apply(p){Object.assign(S,p);force=true;update();force=false;last=over(S)?null:{...S}}};
function fitToLimit(st){
 // shrink the wall (plies or resin thickness) until the dry tank fits
 if(st.mode==="resin"){let lo=0.05,hi=st.tr;if(over({...st,tr:lo}))return false;for(let i=0;i<40;i++){const m=(lo+hi)/2;over({...st,tr:m})?hi=m:lo=m}st.tr=Math.floor(lo*100)/100;return true}
 while(st.n>1&&over(st))st.n--;return !over(st);
}
function commit(key){
 force=false;
 if(over(S)){
  force=true;
  const tried=calc(S).dry*1000;
  if(key==="mb"||key==="enf"||!last){
   const name=S.mode==="resin"?"wall thickness":"plies";
   if(fitToLimit(S))toast(`Dry tank would be ${fx(tried)} g, over the ${fx(S.mb)} g limit, so I reduced the ${name} to fit.`);
   else if(last){toast(`Can't fit under ${fx(S.mb)} g even with the thinnest wall. Limit not changed.`);S={...last}}
  }else{
   const nv=S[key],ov=last[key];
   if(typeof nv==="number"&&typeof ov==="number"&&!over({...S,[key]:ov})){
    if(key==="n"){let v=nv;while(v!==ov&&over({...S,n:v}))v+=v>ov?-1:1;S.n=v}
    else{let lo=ov,hi=nv;for(let i=0;i<50;i++){const m=(lo+hi)/2;over({...S,[key]:m})?hi=m:lo=m}
     const d=key==="R"||key==="k"||key==="f"||key==="tr"||key==="vT"?100:1;S[key]=lo<hi?Math.floor(lo*d)/d:Math.ceil(lo*d)/d;if(over(S))S[key]=ov}
    toast(`Stopped at the ${fx(S.mb)} g limit: going further makes the dry tank ${fx(tried)} g.`);
   }else{const t2={...S};
    if(["mode","fab","kind","lock"].includes(key)&&fitToLimit(t2)){S=t2;toast(`At ${fx(tried)} g that was over the ${fx(S.mb)} g limit, so I reduced the ${S.mode==="resin"?"wall thickness":"plies"} to fit.`)}
    else{S={...last};toast(`Not allowed: that would make the dry tank ${fx(tried)} g, over the ${fx(S.mb)} g limit.`)}}
  }
 }
 update();
 if(!over(S))last={...S};
}
const pair=(rng,num,key,int)=>{
 $(rng).addEventListener("input",()=>{S[key]=+$(rng).value;commit(key)});
 $(num).addEventListener("input",()=>{const v=parseFloat($(num).value);if(Number.isFinite(v)&&(v>0||(key==="f"&&v>=0))){if(key==="f"&&v>1)return;S[key]=int?Math.round(v):v;commit(key)}});
 $(num).addEventListener("change",()=>update());
};
pair("r","rN","r",false);pair("k","kN","k",false);pair("f","fN","f",false);pair("L","LN","L",false);pair("n","nN","n",true);pair("R","RN","R",false);pair("tr","trN","tr",false);
$("mode").addEventListener("change",()=>{S.mode=$("mode").value;commit("mode")});
$("lock").addEventListener("change",()=>{S.lock=$("lock").checked;commit("lock")});
$("auto").addEventListener("change",()=>{S.auto=$("auto").checked?1:0;commit("lock")});
window.addEventListener("store",e=>{if(/^(geom|prop|\*)/.test(e.detail))update()});
$("enf").addEventListener("change",()=>{S.enf=$("enf").checked;commit("enf")});
$("fab").addEventListener("change",()=>{const v=$("fab").value;S.fab=v;if(v!=="custom"){const p=v.split(",");S.gsm=+p[0];S.R=+p[1];S.kind=p[2]}commit("fab")});
$("kind").addEventListener("change",()=>{S.kind=$("kind").value;S.fab="custom";commit("kind")});
for(const k of NUM){$(k).addEventListener("input",()=>{const v=parseFloat($(k).value);if(!Number.isFinite(v))return;S[k]=v;if(k==="gsm")S.fab="custom";commit(k)});$(k).addEventListener("change",()=>update())}
$("rg").addEventListener("input",()=>{const v=parseFloat($("rg").value);const c=calc(S);if(c.pure&&Number.isFinite(v)&&v>0){S.tr=Math.round(v/1000/(c.rhoL*c.A)*1000*100)/100;commit("tr");return}if(Number.isFinite(v)&&v>=0&&c.fib>0){S.R=Math.round(v/(c.fib*1000)*100)/100;commit("R")}});
$("rg").addEventListener("change",()=>update());
$("reset").addEventListener("click",()=>{S={...DEF};last=null;commit("enf")});
// ---------- Excel / CSV ----------
const nm=(x,d=3)=>Number.isFinite(x)?+x.toFixed(d):"";
function plyRows(c){
 const pure=c.pure,n=pure?Math.max(1,Math.ceil(S.tr/0.3-1e-9)):S.n,th=pure?S.tr/n:c.tply;
 const rows=[[pure?"Coat":"Ply","Thickness (mm)","Cumulative (mm)","Glass (g)","Resin (g)","Epoxy to mix incl. 25% waste (g)"]];
 for(let i=0;i<n;i++)rows.push([i+1,nm(th,3),nm(th*(i+1),3),nm(c.fib*1000/n,1),nm(c.res*1000/n,1),nm(c.res*1000*1.25/n,1)]);
 rows.push(["Total",nm(c.t,3),"",nm(c.fib*1000,1),nm(c.res*1000,1),nm(c.res*1000*1.25,1)]);
 return rows;
}
function sheetRows(){
 const c=calc(S),pure=c.pure,Vf=pure?0:(1/S.rf)/(1/S.rf+S.R/S.rr),mOpt=c.kgm2*c.AOpt*1000+S.fit;
 const r=[["UAV water tank sizer","",""],["Exported",new Date().toISOString().slice(0,16).replace("T"," "),""],[],
 ["Inputs","Value","Unit"],
 ["Water volume used",nm(c.V*1000),"L"],["Auto-fill to payload target",S.auto?"TRUE":"FALSE",""],["Hold volume constant",S.lock?"TRUE":"FALSE",""],
 ["Half-width a",nm(S.r,2),"mm"],["Total depth / a (k)",nm(S.k,3),""],["Rectangular share of depth (f)",nm(S.f,3),""],
 ["Tank centre from nose",nm(S.xc,1),"mm"],
 ["Material",pure?"Pure epoxy":"Glass/epoxy laminate",""],
 ...(pure?[["Resin wall thickness",nm(S.tr,3),"mm"]]:[["Reinforcement",S.kind==="woven"?"Woven cloth":"Chopped strand mat",""],["Cloth areal weight",nm(S.gsm,1),"g/m²"],["Plies",S.n,""],["Resin : fibre (mass)",nm(S.R,3),""]]),
 ["Glass density",nm(S.rf,3),"g/cm³"],["Epoxy density",nm(S.rr,3),"g/cm³"],["Liquid density",nm(S.rho,3),"kg/L"],
 ["Payload target (round 3)",nm(S.PL,3),"kg"],["Spill margin",nm(S.margin,0),"g"],["Auto-fill water",S.auto?"TRUE":"FALSE",""],["Max dry tank",nm(S.mb,1),"g"],["Hard limit on",S.enf?"TRUE":"FALSE",""],["Fittings",nm(S.fit,1),"g"],["Max tank length",nm(S.Lmax,1),"mm"],
 [],["Geometry","Value","Unit"],
 ["Width 2a",nm(2*S.r,2),"mm"],["Total depth D",nm(c.D*1000,2),"mm"],["Rectangle depth h",nm(c.h*1000,2),"mm"],["Oval depth b",nm(c.b*1000,2),"mm"],
 ["Length L",nm(c.L*1000,2),"mm"],["Front of tank from nose",nm(S.xc-c.L*500,1),"mm"],["Rear of tank from nose",nm(S.xc+c.L*500,1),"mm"],
 ["Section area",nm(c.q.Sec*1e6,1),"mm²"],["Section perimeter",nm(c.q.per*1000,2),"mm"],["Volume",nm(c.Vact*1000,4),"L"],["Shell area",nm(c.A,5),"m²"],
 ["Water centre below top face",nm(c.zc*1000,2),"mm"],
 [],["Wall and mass","Value","Unit"],
 ["Ply / coat thickness",nm(pure?S.tr:c.tply,4),"mm"],["Wall thickness",nm(c.t,4),"mm"],["Laminate density",nm(c.rhoL,1),"kg/m³"],
 ["Fibre fraction by mass",nm(pure?0:100/(1+S.R),2),"%"],["Fibre fraction by volume",nm(Vf*100,2),"%"],
 ["Glass mass",nm(c.fib*1000,2),"g"],["Resin mass",nm(c.res*1000,2),"g"],["Dry tank mass",nm(c.dry*1000,2),"g"],
 ["Water mass",nm(c.water,4),"kg"],["Total payload",nm(c.total,4),"kg"],
 ["Thickest wall within dry limit",nm(c.tB,4),"mm"],["Plies within dry limit",pure?"":Math.floor(c.tB/c.tply+1e-9),""],
 ["Mass at 2 mm wall",nm(c.m2*1000,1),"g"],["Mass at 3 mm wall",nm(c.m3*1000,1),"g"],["Water for target incl. margin",nm(Math.max(0,c.spare),4),"L"],
 ["Cloth to cut (+15%)",pure?"":nm(c.A*S.n*1.15,4),"m²"],["Epoxy to mix (+25%)",nm(c.res*1000*1.25,1),"g"],
 [],["Lightest shape at this k and f","Value","Unit"],
 ["Half-width a",nm(c.aOpt*1000,2),"mm"],["Length",nm(c.LOpt*1000,2),"mm"],["Dry tank mass",nm(mOpt,2),"g"],
 [],["Layup schedule"],...plyRows(c)];
 return r;
}
function chartRows(){
 const c=calc(S),V=c.V,rows=[["Half-width a (mm)","Width 2a (mm)","Depth D (mm)","Length L (mm)","Shell area (m²)","Dry tank (g)","Semicircle dry tank (g)","Within max length"]];
 for(let r=30;r<=200;r+=2){const a=r/1000,L=V/sec(a,S.k,S.f).Sec,A=areaOf(a,S.k,S.f,L),Lc=2*V/(PI*a*a);
  rows.push([r,2*r,nm(r*S.k,2),nm(L*1000,1),nm(A,5),nm(c.kgm2*A*1000+S.fit,1),nm(c.kgm2*areaOf(a,1,0,Lc)*1000+S.fit,1),L*1000<=S.Lmax?"TRUE":"FALSE"])}
 return rows;
}
const escH=v=>String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
async function copyRows(rows,label){
 const tsv=rows.map(r=>r.map(v=>v==null?"":String(v)).join("\t")).join("\r\n");
 const html=`<table>${rows.map(r=>`<tr>${r.map(v=>`<td>${escH(v??"")}</td>`).join("")}</tr>`).join("")}</table>`;
 try{
  if(window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write)await navigator.clipboard.write([new ClipboardItem({"text/plain":new Blob([tsv],{type:"text/plain"}),"text/html":new Blob([html],{type:"text/html"})})]);
  else await navigator.clipboard.writeText(tsv);
  toast(`${label} copied. Click a cell in Excel and paste (Ctrl+V).`);
 }catch(e){
  try{await navigator.clipboard.writeText(tsv);toast(`${label} copied. Click a cell in Excel and paste (Ctrl+V).`)}
  catch(e2){$("cliptxt").value=tsv;$("clip").hidden=false;$("cliptxt").focus();$("cliptxt").select()}
 }
}
$("clipx").addEventListener("click",()=>{$("clip").hidden=true});
$("xl").addEventListener("click",()=>copyRows(sheetRows(),"All values"));
$("xlch").addEventListener("click",()=>copyRows(chartRows(),"Chart data"));
$("layi").addEventListener("click",e=>{if(e.target.closest("#xlply"))copyRows(plyRows(calc(S)),"Layup schedule")});
$("csv").addEventListener("click",async()=>{
 const q=v=>{v=v==null?"":String(v);return /[",\n]/.test(v)?`"${v.replace(/"/g,'""')}"`:v};
 const text="﻿"+sheetRows().map(r=>r.map(q).join(",")).join("\r\n");
 const blob=new Blob([text],{type:"text/csv"}),name="water_tank.csv";
 if(DL){try{await DL.save({filename:name,data:blob});toast("Saved "+name+".")}catch(e){toast(e&&e.code==="declined"?"Download cancelled.":"Saving isn't available here. Use Copy for Excel instead.")}return}
 if(window.claude){toast("Saving isn't available in this view. Use Copy for Excel instead.");return}
 const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);toast("Downloaded "+name+".");
});
$("copy").addEventListener("click",async()=>{
 const c=calc(S);
 const t=`Tank ${fx(2*S.r)} W × ${fx(c.D*1000)} D × ${fx(c.L*1000)} L mm (rectangle ${fx(c.h*1000)} deep over half-oval ${fx(c.b*1000)} deep), volume ${fx(c.Vact*1000,2)} L\n${c.pure?"Pure epoxy":`Laminate ${S.n} × ${S.gsm} g/m², resin:fibre ${S.R}`} → ${fx(c.t,2)} mm wall, dry tank ${fx(c.dry*1000)} g of ${S.mb} g (${fx(c.fib*1000)} g glass + ${fx(c.res*1000)} g resin)\nPayload ${fx(c.total,2)} kg of ${S.PL} kg`;
 try{await navigator.clipboard.writeText(t);$("copy").textContent="Copied"}catch(e){$("copy").textContent="Copy blocked"}
 setTimeout(()=>$("copy").textContent="Copy summary",1600);
});
// ---------- layup visualiser ----------
const RES="light-dark(#f2d48a,#6b5520)",GL="light-dark(#ffffff,#d9e2ea)",GLs="light-dark(#8a97a6,#9fb0c2)";
function drawLayup(){
 const sv=$("lay"),W=sv.clientWidth,H=sv.clientHeight;if(!W)return;
 const c=calc(S),pure=c.pure,narrow=W<520;
 const n=pure?Math.max(1,Math.ceil(S.tr/0.3-1e-9)):S.n,th=pure?S.tr/n:c.tply;
 const maxN=pure?0:Math.floor(c.tB/c.tply+1e-9),ghost=Math.max(0,Math.min(30,maxN)-n);
 const showT=Math.max(c.t,pure?c.tB:(n+ghost)*th,0.1)*1.04;
 const top=50,bot=H-8,wsH=18,yIn=bot-wsH-2;
 const sc=Math.min((yIn-top-18)/showT,160);
 const x0=narrow?52:64,x1=narrow?W-12:W-200;
 let g=`<defs><clipPath id="lc"><rect x="${x0}" y="0" width="${x1-x0}" height="${H}"/></clipPath></defs>`;
 g+=`<rect x="${x0}" y="${yIn}" width="${x1-x0}" height="${wsH}" fill="color-mix(in srgb,var(--water) 45%,transparent)"/>`;
 g+=`<text x="${x0+8}" y="${yIn+wsH-5}">Inside: water</text>`;
 const Vf=pure?0:(1/S.rf)/(1/S.rf+S.R/S.rr);
 let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 g+=`<g clip-path="url(#lc)">`;
 for(let i=0;i<n;i++){
  const yb=yIn-i*th*sc,h=th*sc,yt=yb-h;
  g+=`<rect x="${x0}" y="${yt}" width="${x1-x0}" height="${h}" fill="${RES}"/>`;
  if(!pure){
   if(h<7){g+=`<rect x="${x0}" y="${yb-h*(0.5+Vf/2)}" width="${x1-x0}" height="${h*Vf}" fill="${GL}" opacity=".9"/>`}
   else if(S.kind==="woven"){
    const ry=h*Math.min(0.42,Math.max(0.18,Vf*0.7)),rx=ry*2.6,pitch=rx*2.6,ym=yt+h/2;
    let d=`M${x0},${ym}`;for(let x=x0;x<=x1+pitch;x+=pitch/8){d+=` L${x},${ym+Math.sin((x-x0)/pitch*PI)*ry*0.9}`}
    for(let x=x0+pitch/2;x<x1+rx;x+=pitch)g+=`<ellipse cx="${x}" cy="${ym}" rx="${rx}" ry="${ry}" fill="${GL}" stroke="${GLs}" stroke-width=".8"/>`;
    g+=`<path d="${d}" fill="none" stroke="${GLs}" stroke-width="${Math.max(1,ry*0.55)}" stroke-linecap="round"/>`;
   }else{
    const m=Math.round((x1-x0)/6*Vf*2);
    for(let k=0;k<m;k++){const x=x0+rnd()*(x1-x0),y=yt+h*0.15+rnd()*h*0.7,l=8+rnd()*22,a=(rnd()-.5)*0.5;g+=`<line x1="${x}" y1="${y}" x2="${x+l*Math.cos(a)}" y2="${y+l*Math.sin(a)}" stroke="${GLs}" stroke-width="1.2"/>`}
   }
  }
  g+=`<line x1="${x0}" x2="${x1}" y1="${yt}" y2="${yt}" stroke="var(--ink)" stroke-width="${pure?.6:.8}" ${pure?'stroke-dasharray="4 3"':""} opacity=".55"/>`;
 }
 for(let i=n;i<n+ghost;i++){const yb=yIn-i*th*sc,h=th*sc;g+=`<rect x="${x0+.5}" y="${yb-h+.5}" width="${x1-x0-1}" height="${Math.max(0,h-1)}" fill="none" stroke="var(--mute)" stroke-dasharray="4 4" opacity=".7"/>`}
 g+=`</g>`;
 const yT=yIn-c.t*sc;
 g+=`<line x1="${x0}" x2="${x1}" y1="${yT}" y2="${yT}" stroke="var(--ink)" stroke-width="1.5"/>`;
 g+=`<text x="${x0+8}" y="${Math.max(16,yT-8)}">Outside: air</text>`;
 if(S.enf||c.tB<showT){const yL=yIn-c.tB*sc;if(yL>top-10){g+=`<line x1="${x0}" x2="${x1}" y1="${yL}" y2="${yL}" stroke="var(--bad)" stroke-width="1.5" stroke-dasharray="6 4"/>`;
  g+=`<text x="${x1-6}" y="${yL-6}" text-anchor="end" style="fill:var(--bad)">${fx(S.mb)} g limit · ${fx(c.tB,2)} mm</text>`}}
 const step=[0.05,0.1,0.25,0.5,1,2].find(v=>v*sc>=(narrow?34:26))||2;
 g+=`<line x1="${x0-10}" x2="${x0-10}" y1="${yIn}" y2="${yIn-showT*sc}" stroke="var(--mute)"/>`;
 for(let v=0;v<=showT+1e-9;v+=step){const y=yIn-v*sc;g+=`<line x1="${x0-15}" x2="${x0-10}" y1="${y}" y2="${y}" stroke="var(--mute)"/><text class="m" x="${x0-18}" y="${y+4}" text-anchor="end">${+v.toFixed(2)}</text>`}
 g+=`<text class="m" x="${x0-18}" y="${Math.max(30,yIn-showT*sc-12)}" text-anchor="end">mm</text>`;
 if(!narrow){
  const lx=x1+12,h=th*sc,lab=i=>`${pure?"Coat":"Ply"} ${i+1} · ${fx(th,2)} mm`;
  if(h>=17){for(let i=0;i<n;i++)g+=`<text x="${lx}" y="${yIn-(i+.5)*h+4}">${lab(i)}</text>`}
  else{g+=`<text x="${lx}" y="${yIn-h/2+4}">${lab(0)}</text>`;if(n>1)g+=`<text x="${lx}" y="${Math.min(yIn-h/2-16,yIn-(n-.5)*h+4)}">${lab(n-1)}</text>`}
  const bx=x1+128;
  g+=`<path d="M${bx-6},${yIn} H${bx} V${yT} H${bx-6}" fill="none" stroke="var(--acc)" stroke-width="1.5"/>`;
  g+=`<text x="${bx+6}" y="${(yIn+yT)/2+4}" style="font-weight:600">${fx(c.t,2)} mm</text>`;
  if(ghost)g+=`<text class="m" x="${lx}" y="${yIn-(n+ghost/2)*h+4}">${ghost} more ${ghost>1?"plies fit":"ply fits"}</text>`;
 }
 g+=`<text class="m" x="${x0}" y="16">Slice through the wall, magnified · water side at the bottom</text>`;
 sv.innerHTML=g;
 const Wf=pure?0:1/(1+S.R),A=c.A,waste=1.25,ovl=1.15;
 const rows=pure?[
  ["Layup",`Pure epoxy, ${n} brushed coat${n>1?"s":""}`],
  ["Each coat",`${fx(th,2)} mm · ${fx(c.res*1000/n)} g`],
  ["Wall",`${fx(c.t,2)} mm`],
  ["Dry tank",`${fx(c.dry*1000)} g of ${fx(S.mb)} g`],
  ["Surface area",`${fx(A,3)} m²`],
  ["Epoxy to mix",`≈ ${fx(c.res*1000*waste)} g in total`],
  ["Thickest in limit",`${fx(c.tB,2)} mm`]
 ]:[
  ["Layup",`${n} × ${fx(S.gsm)} g/m² ${S.kind==="woven"?"woven glass":"chopped strand mat"}`],
  ["Each ply",`${fx(th,3)} mm = ${fx(S.gsm/S.rf/1000,3)} glass + ${fx(S.gsm*S.R/S.rr/1000,3)} resin`],
  ["Fibre content",`${fx(Wf*100)}% by mass, ${fx(Vf*100)}% by volume`],
  ["Wall",`${fx(c.t,2)} mm`],
  ["Dry tank",`${fx(c.dry*1000)} g (${fx(c.fib*1000)} glass + ${fx(c.res*1000)} resin)`],
  ["Cloth to cut",`≈ ${fx(A*n*ovl,2)} m² (${n} × ${fx(A,3)} m², +15% overlaps)`],
  ["Epoxy to mix",`≈ ${fx(c.res*1000*waste)} g in total, ${fx(c.res*1000*waste/n)} g a ply`],
  ["Max in limit",`${maxN} ${maxN===1?"ply":"plies"} (${fx(maxN*th,2)} mm)`]
 ];
 $("layi").innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px"><h3 style="margin:0">${pure?"Resin build-up":"Ply schedule"}</h3><button type="button" class="b" id="xlply" style="min-height:32px;padding:0 10px">Copy for Excel</button></div><dl>${rows.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join("")}</dl><p class="note" style="margin:8px 0 0">Cloth and mix amounts are estimates: overlaps add about 15% cloth, and cups, brushes and drips waste about 25% of the epoxy. The thicknesses assume full wet-out with no voids.</p>`;
}

// ---------- export ----------
const r3=x=>Math.round(x*1000)/1000;
function dims(){const c=calc(S);return {a:S.r,h:c.h*1000,b:c.b*1000,L:c.L*1000,t:c.t,c}}
function fusionPy(){
 const g=dims();
 return `# Water tank for Autodesk Fusion, generated by the UAV water tank sizer
# Inner cavity: ${fx(2*g.a)} mm wide x ${fx(g.h+g.b)} mm deep x ${fx(g.L)} mm long, wall ${fx(g.t,2)} mm
# Section: rectangle ${fx(g.h)} mm deep over a half-oval ${fx(g.b)} mm deep.
# Axes: length along Z (centred on the origin), Y up, inner top face at Y = 0.
import adsk.core, adsk.fusion, traceback, math

A_MM = ${r3(g.a)}   # inner half-width a
H_MM = ${r3(g.h)}   # rectangular depth h
B_MM = ${r3(g.b)}   # oval depth b (0 = flat bottom)
L_MM = ${r3(g.L)}   # inner length L
T_MM = ${r3(g.t)}   # wall thickness


def cm(v):
    return v / 10.0   # the Fusion API works in centimetres


def section(sk, A, y_top, y_rect, B):
    P = adsk.core.Point3D.create
    lines = sk.sketchCurves.sketchLines
    if B > 0.05:
        pts = adsk.core.ObjectCollection.create()
        n = 48
        for i in range(n + 1):
            th = math.pi * i / n
            pts.add(P(cm(A * math.cos(th)), cm(y_rect - B * math.sin(th)), 0))
        curve = sk.sketchCurves.sketchFittedSplines.add(pts)
    else:
        curve = lines.addByTwoPoints(P(cm(A), cm(y_rect), 0), P(cm(-A), cm(y_rect), 0))
    right = curve.startSketchPoint
    left = curve.endSketchPoint
    if y_top - y_rect > 0.01:
        top = lines.addByTwoPoints(P(cm(-A), cm(y_top), 0), P(cm(A), cm(y_top), 0))
        lines.addByTwoPoints(top.endSketchPoint, right)
        lines.addByTwoPoints(left, top.startSketchPoint)
    else:
        lines.addByTwoPoints(right, left)
    return sk.profiles.item(0)


def plane_at(comp, z_mm):
    inp = comp.constructionPlanes.createInput()
    inp.setByOffset(comp.xYConstructionPlane, adsk.core.ValueInput.createByReal(cm(z_mm)))
    return comp.constructionPlanes.add(inp)


def run(context):
    ui = None
    try:
        app = adsk.core.Application.get()
        ui = app.userInterface
        design = adsk.fusion.Design.cast(app.activeProduct)
        if not design:
            ui.messageBox('Open or create a Fusion design first, then run this script.')
            return
        occ = design.rootComponent.occurrences.addNewComponent(adsk.core.Matrix3D.create())
        comp = occ.component
        comp.name = 'Water tank'
        V = adsk.core.ValueInput.createByReal
        ext = comp.features.extrudeFeatures
        flat = B_MM <= 0.05

        # outer solid: inner shape grown by the wall thickness
        sk_o = comp.sketches.add(plane_at(comp, -L_MM / 2 - T_MM))
        sk_o.name = 'Outer section'
        prof_o = section(sk_o, A_MM + T_MM, T_MM, -H_MM - (T_MM if flat else 0), 0 if flat else B_MM + T_MM)
        outer = ext.addSimple(prof_o, V(cm(L_MM + 2 * T_MM)), adsk.fusion.FeatureOperations.NewBodyFeatureOperation)
        body = outer.bodies.item(0)
        body.name = 'Tank shell'

        # cut the inner cavity
        sk_i = comp.sketches.add(plane_at(comp, -L_MM / 2))
        sk_i.name = 'Inner section'
        prof_i = section(sk_i, A_MM, 0, -H_MM, 0 if flat else B_MM)
        cut = ext.createInput(prof_i, adsk.fusion.FeatureOperations.CutFeatureOperation)
        cut.setDistanceExtent(False, V(cm(L_MM)))
        cut.participantBodies = [body]
        ext.add(cut)

        ui.messageBox('Water tank created: inner %.0f x %.0f x %.0f mm, wall %.2f mm.\\n'
                      'Assign a physical material to check its mass.' % (2 * A_MM, H_MM + B_MM, L_MM, T_MM))
    except:
        if ui:
            ui.messageBox('Tank script failed:\\n{}'.format(traceback.format_exc()))
`;
}
function secPts(A,yTop,yRect,B){
 const p=[[-A,yTop],[A,yTop],[A,yRect]],n=64;
 if(B>0.05)for(let i=1;i<n;i++){const th=PI*i/n;p.push([A*Math.cos(th),yRect-B*Math.sin(th)])}
 p.push([-A,yRect]);
 const q=p.filter((v,i)=>{const u=p[(i+p.length-1)%p.length];return Math.hypot(v[0]-u[0],v[1]-u[1])>1e-6});
 return q.reverse();
}
function prism(P,z0,z1,flip,out){
 const add=(a,b,c)=>out.push(flip?[a,c,b]:[a,b,c]);
 const n=P.length;
 for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];add([a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1]);add([a[0],a[1],z0],[b[0],b[1],z1],[a[0],a[1],z1])}
 for(let i=1;i<n-1;i++){add([P[0][0],P[0][1],z1],[P[i][0],P[i][1],z1],[P[i+1][0],P[i+1][1],z1]);add([P[0][0],P[0][1],z0],[P[i+1][0],P[i+1][1],z0],[P[i][0],P[i][1],z0])}
}
function tankSTL(){
 const g=dims(),flat=g.b<=0.05,T=[];
 prism(secPts(g.a+g.t,g.t,flat?-g.h-g.t:-g.h,flat?0:g.b+g.t),-g.L/2-g.t,g.L/2+g.t,false,T);
 prism(secPts(g.a,0,-g.h,flat?0:g.b),-g.L/2,g.L/2,true,T);
 const f=x=>x.toExponential(6);
 let o="solid water_tank\n";
 for(const [a,b,c] of T){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0];const m=Math.hypot(nx,ny,nz)||1;
  o+=` facet normal ${f(nx/m)} ${f(ny/m)} ${f(nz/m)}\n  outer loop\n`+[a,b,c].map(p=>`   vertex ${f(p[0])} ${f(p[1])} ${f(p[2])}\n`).join("")+"  endloop\n endfacet\n"}
 return o+"endsolid water_tank\n";
}
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
function zip(files){
 const enc=new TextEncoder(),parts=[],cen=[];let off=0;
 for(const [name,text] of files){
  const nm=enc.encode(name),d=enc.encode(text),crc=crc32(d);
  const h=new DataView(new ArrayBuffer(30));
  h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,0,true);h.setUint16(12,0x5821,true);
  h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nm.length,true);h.setUint16(28,0,true);
  const c=new DataView(new ArrayBuffer(46));
  c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);c.setUint16(12,0,true);c.setUint16(14,0x5821,true);
  c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);c.setUint16(28,nm.length,true);c.setUint32(42,off,true);
  parts.push(new Uint8Array(h.buffer),nm,d);cen.push(new Uint8Array(c.buffer),nm);off+=30+nm.length+d.length;
 }
 const cs=cen.reduce((s,x)=>s+x.length,0),e=new DataView(new ArrayBuffer(22));
 e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
 return new Blob([...parts,...cen,new Uint8Array(e.buffer)],{type:"application/zip"});
}
let DL=null;
try{if(window.claude&&window.claude.use)window.claude.use("downloads").then(d=>{DL=d},()=>{})}catch(e){}
const exmsg=m=>{$("exmsg").textContent=m};
$("dlzip").addEventListener("click",async()=>{
 const g=dims();
 const readme=`Water tank export from the UAV water tank sizer\nInner: ${fx(2*g.a)} wide x ${fx(g.h+g.b)} deep x ${fx(g.L)} long (mm), wall ${fx(g.t,2)} mm, dry tank about ${fx(g.c.dry*1000)} g.\n\nWaterTank/  Fusion script: Utilities > Add-ins > Scripts and Add-ins > + > Script or add-in from device > pick this folder > Run.\nwater_tank.stl  Mesh in millimetres: Insert > Insert Mesh.\n\nAxes: length along Z centred on the origin, Y up, inside top face at Y = 0.\n`;
 const manifest=JSON.stringify({autodeskProduct:"Fusion",type:"script",author:"",description:{"":"Builds the hollow water tank from the UAV tank sizer"},supportedOS:"windows|mac",editEnabled:true},null,2);
 const blob=zip([["WaterTank/WaterTank.py",fusionPy()],["WaterTank/WaterTank.manifest",manifest],["water_tank.stl",tankSTL()],["README.txt",readme]]);
 const name="water_tank_fusion.zip";
 if(DL){try{await DL.save({filename:name,data:blob});exmsg("Saved "+name+".")}catch(e){exmsg(e&&e.code==="declined"?"Download cancelled.":"This view can't save files. Use Copy Fusion script instead, or open the downloaded HTML file in a browser.")}return}
 if(window.claude){exmsg("Saving isn't available in this view. Use Copy Fusion script, or open the HTML file version in a browser.");return}
 const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);
 exmsg("Downloaded "+name+": check your downloads folder.");
});
$("cppy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(fusionPy());exmsg("Fusion script copied: paste it into a new Python script in Fusion.")}catch(e){exmsg("Clipboard blocked by the browser. Use the zip download instead.")}});
function openTab(g,id){
 const bar=document.querySelector(`#page-tank .tabbar[data-g="${g}"]`);
 for(const b of bar.querySelectorAll("button")){const on=b.dataset.p===id;b.setAttribute("aria-selected",on);$(b.dataset.p).hidden=!on}
 try{localStorage.setItem("tankTab"+g,id)}catch(e){}
}
for(const bar of document.querySelectorAll("#page-tank .tabbar"))bar.addEventListener("click",e=>{const b=e.target.closest("button[data-p]");if(b)openTab(bar.dataset.g,b.dataset.p)});
try{for(const g of ["c","a"]){const t=localStorage.getItem("tankTab"+g);if(t&&$(t))openTab(g,t)}}catch(e){}
if(over(S))commit("enf");else update();
}
