/* Optimisers: a short random + local search around the same calculations the pages use.
   Each section gets its own panel: pick what may change and its limits, run, compare before/after, then apply (or undo). */
(function(){
const {$,fx,esc}=U;
const clone=o=>JSON.parse(JSON.stringify(o));
const getp=(o,p)=>p.split(".").reduce((a,k)=>a&&a[k],o);
const setp=(o,p,v)=>{const ks=p.split(".");let a=o;for(let i=0;i<ks.length-1;i++)a=a[ks[i]];a[ks.at(-1)]=v};
const BAD=-1e12,W=1e4;

/* how far a design is outside each limit (0 = fine), as plain fractions */
function viol(R){
 const {A3:A,pr,mAh,D,S}=R,v={};
 v.sm=Math.max(0,0.10-A.SM)/0.10+Math.max(0,A.SM-0.20)/0.20+Math.max(0,R.A0.SM-0.30)/0.30;
 v.spd=Math.max(0,1.3-A.Vmax/A.Vto);
 v.run=Number.isFinite(A.sTO)?Math.max(0,A.sTO-60)/60:5;
 v.cur=Math.max(0,pr.I-33)/33;
 v.bat=Math.max(0,mAh/(2200*D.prop.usable)-1);
 v.str=Math.max(0,1.05-S.SFc)+Math.max(0,1.05-S.SFt);
 v.tip=Math.max(0,S.tip/(D.geom.wSpan/2000)-0.08)*10;
 {const st=D.struct,dp=st.type==="tube"?st.od:st.h;v.fit=Math.max(0,dp-0.12*D.geom.wRoot)/10}
 return v;
}
const vsum=(v,keys)=>keys.reduce((s,k)=>s+(v[k]||0),0);

/* search: random starts, then shrinking local steps, then one-step polish. Values snap to each variable's step. */
function search(vars,x0,score,ms){
 const sn=(v,i)=>{const q=vars[i];return Math.min(q.hi,Math.max(q.lo,Math.round(v/q.step)*q.step))};
 const memo=new Map(),ev=x=>{const k=x.join();if(memo.has(k))return memo.get(k);let s;try{s=score(x)}catch(e){s=BAD}if(!Number.isFinite(s))s=BAD;memo.set(k,s);return s};
 let bx=x0.map(sn),bs=ev(bx);const t0=performance.now(),left=()=>performance.now()-t0<ms;
 const tryx=x=>{const s=ev(x);if(s>bs+1e-12){bs=s;bx=x;return true}return false};
 for(let i=0;i<900&&left();i++)tryx(vars.map((q,j)=>sn(q.lo+Math.random()*(q.hi-q.lo),j)));
 let sc=0.3;
 while(left()&&sc>0.004){let imp=false;for(let r=0;r<70&&left();r++)if(tryx(bx.map((v,j)=>sn(v+(Math.random()*2-1)*sc*(vars[j].hi-vars[j].lo),j))))imp=true;if(!imp)sc*=0.6}
 for(let p=0;p<8&&left();p++){let ch=false;vars.forEach((q,j)=>{for(const d of[-1,1]){const x=bx.slice();x[j]=sn(x[j]+d*q.step,j);if(x[j]!==bx[j]&&tryx(x))ch=true}});if(!ch)break}
 return {x:bx,s:bs,n:memo.size};
}

/* ---------- panel shell ---------- */
function panel(o){
 const host=o.host;if(!host)return;
 const d=document.createElement("details");d.className="card opt";
 d.innerHTML=`<summary><h2>Optimise</h2><span class="optstat"></span></summary><p class="note">${o.intro}</p><div class="optvars"></div><div class="optx"></div><div class="optbar"><button type="button" class="b orun">Optimise</button><button type="button" class="b oapp" hidden>Apply these values</button><button type="button" class="b ound" hidden>Undo</button></div><div class="optres"></div>`;
 (o.after?o.after(host):host.appendChild(d));
 if(o.after)o.after(host,d);
 const vt=d.querySelector(".optvars"),res=d.querySelector(".optres"),st=d.querySelector(".optstat"),bRun=d.querySelector(".orun"),bApp=d.querySelector(".oapp"),bUnd=d.querySelector(".ound");
 let src=o.getVars?o.getVars():(o.vars||[]),vars=src.map(v=>({...v})),pending=null,prev=null;
 const refresh=()=>{if(o.getVars){const nv=o.getVars();if(nv!==src){src=nv;vars=nv.map(v=>({...v}))}}};
 const drawVars=()=>{
  refresh();
  if(!vars.length){vt.innerHTML="";return}
  const cur=o.current?o.current():{};
  vt.innerHTML=`<table class="sumt"><tr><th>May change</th><th>Now</th><th>Lowest</th><th>Highest</th></tr>`+vars.map((v,i)=>`<tr><td>${esc(v.label)} <small>${esc(v.unit||"")}</small></td><td class="n">${fx(cur[v.k]??getp(Store.d,v.k),v.dec||0)}</td><td><input type="number" data-i="${i}" data-e="lo" value="${v.lo}" step="${v.step}"></td><td><input type="number" data-i="${i}" data-e="hi" value="${v.hi}" step="${v.step}"></td></tr>`).join("")+`</table><p class="note">Narrow a range (or set both ends equal) to hold that value fixed.</p>`;
  vt.querySelectorAll("input").forEach(el=>el.addEventListener("change",()=>{const v=vars[+el.dataset.i],x=parseFloat(el.value);if(Number.isFinite(x)){v[el.dataset.e]=x;if(v.lo>v.hi){const t=v.lo;v.lo=v.hi;v.hi=t}}drawVars()}));
 };
 const onOpen=()=>{if(o.open)o.open(d.querySelector(".optx"));drawVars()};
 d.addEventListener("toggle",()=>{if(d.open)onOpen()});
 bRun.addEventListener("click",()=>{
  bRun.disabled=true;st.textContent="working…";res.innerHTML="";
  setTimeout(()=>{
   try{
    refresh();const r=o.run(vars,d.querySelector(".optx"));
    pending=r;
    st.className="optstat "+(r.feasible?"ok":"bad");st.textContent=r.feasible?"✓ found a design that meets every limit":"⚠ best compromise (some limits still missed)";
    res.innerHTML=(r.note?`<p class="note">${r.note}</p>`:"")+`<div class="scroll"><table class="sumt"><tr><th>${esc(o.cmp||"Result")}</th><th>Now</th><th>Optimised</th><th>Change</th></tr>`+r.rows.map(([l,a,b,u,dec,good])=>{const dd=b-a,ok=Math.abs(dd)<1e-9?"":(good===undefined?"":((dd>0)===good?"good":"worse"));return `<tr><td>${esc(l)}</td><td class="n">${fx(a,dec||0)} ${esc(u||"")}</td><td class="n"><b>${fx(b,dec||0)} ${esc(u||"")}</b></td><td class="n ${ok}">${Math.abs(dd)<1e-9?"–":(dd>0?"+":"")+fx(dd,dec||0)}</td></tr>`}).join("")+`</table></div>`+(r.fails&&r.fails.length?`<ul class="checks">${r.fails.map(t=>`<li class="warn" style="--c:var(--warn)">${t}</li>`).join("")}</ul>`:"");
    bApp.hidden=!r.apply;
   }catch(e){res.innerHTML=`<p class="note">Could not optimise: ${esc(e.message)}</p>`;st.textContent=""}
   bRun.disabled=false;
  },30);
 });
 bApp.addEventListener("click",()=>{if(!pending||!pending.apply)return;prev=pending.apply();bApp.hidden=true;bUnd.hidden=false;U.toast&&U.toast("Applied. Undo is next to the button.");drawVars()});
 bUnd.addEventListener("click",()=>{if(prev){prev();prev=null}bUnd.hidden=true;drawVars()});
 window.addEventListener("store",()=>{if(d.open)drawVars()});
 drawVars();
}

/* apply a list of [path,value] to the shared design, return an undo function */
function applyStore(pairs){
 const old=pairs.map(([k])=>[k,clone(getp(Store.d,k))]);
 pairs.forEach(([k,v],i)=>Store.set(k,v,i<pairs.length-1));
 document.querySelectorAll(".tin").forEach(el=>{try{U.sync(el)}catch(e){}});
 return ()=>{old.forEach(([k,v],i)=>Store.set(k,v,i<old.length-1));document.querySelectorAll(".tin").forEach(el=>{try{U.sync(el)}catch(e){}})};
}
function trial(vars,x){const D=clone(Store.d);vars.forEach((v,i)=>setp(D,v.k,x[i]));return D}
const out=id=>{const pg=U.$("page-"+id);return pg&&pg.querySelector(".tout")};

/* ---------- Wing & stability: lightest aircraft that still flies ---------- */
panel({host:out("aero"),
 intro:"Finds the wing and tailplane sizes that give the best flight score (lightest aircraft) while keeping static margin between 10% and 20% at full payload (and under 30% empty), top speed above 1.3 × takeoff speed, ground run under 60 m, and the spar within its strength and depth limits. Spar stiffness and motor current are left to the Structures and Propulsion optimisers. The mass estimate charges wing area but not span, so the span range starts at 1.7 m to stop it picking a stubby wing the estimate can't judge. It changes the values on this page only; the tank, mass list and propeller are left as they are.",
 cmp:"Wing and tail",
 vars:[
  {k:"geom.wSpan",label:"Wing span",unit:"mm",step:10,lo:1700,hi:2400},
  {k:"geom.wRoot",label:"Wing root chord",unit:"mm",step:5,lo:150,hi:350},
  {k:"geom.wTip",label:"Wing tip chord",unit:"mm",step:5,lo:100,hi:350},
  {k:"geom.hSpan",label:"Tailplane span",unit:"mm",step:10,lo:300,hi:700},
  {k:"geom.hChord",label:"Tailplane chord",unit:"mm",step:5,lo:100,hi:220},
  {k:"geom.hTE",label:"Tailplane trailing edge position",unit:"mm from nose",step:10,lo:1200,hi:1500}],
 run(vars){
  const keys=["sm","spd","run","bat","str","fit"],R0=All();
  const sc=x=>{const D=trial(vars,x);if(D.geom.wTip>D.geom.wRoot)return BAD;const R=All(D);return R.M.flight-W*vsum(viol(R),keys)};
  const r=search(vars,vars.map(v=>getp(Store.d,v.k)),sc,1800),D=trial(vars,r.x),R1=All(D),v1=viol(R1),v0=viol(R0);
  const m=(R)=>[["Flight score",R.M.flight,2,"",true],["Empty mass",R.M.emptyR,0,"g",false],["Wing area",R.A3.G.S*100,1,"dm²"],["Static margin, full payload",R.A3.SM*100,1,"%"],["Top speed, full payload",R.A3.Vmax,1,"m/s",true],["Takeoff speed",R.A3.Vto,1,"m/s",false],["Ground run",R.A3.sTO,0,"m",false],["Spar safety factor (compression)",R.S.SFc,2,""]];
  const a=m(R0),b=m(R1);
  const rows=vars.map((v,i)=>[v.label,getp(Store.d,v.k),r.x[i],v.unit,v.dec||0]).concat(a.map((q,i)=>[q[0],q[1],b[i][1],q[3],q[2],q[4]]));
  const f=[];if(v1.sm>1e-6)f.push("Static margin is outside 10–20% at full payload, or over 30% empty.");if(v1.spd>1e-6)f.push("Top speed is under 1.3 × takeoff speed. That's mostly a propulsion limit: try the Propulsion optimiser.");if(v1.run>1e-6)f.push("Ground run is over 60 m.");if(v1.str>1e-6||v1.tip>1e-6)f.push("The spar is over-stressed or bends too much; widen it on Structures.");
  return {feasible:vsum(v1,keys)<1e-6,rows,fails:f,note:`Searched ${r.n} designs.`,apply:()=>applyStore(vars.map((v,i)=>[v.k,r.x[i]]))};
 }});

/* ---------- Propulsion: prop that gives the most excess speed within the motor limits ---------- */
panel({host:out("power"),
 intro:"Picks the diameter and pitch with the most spare top speed over takeoff speed (best climb and acceleration) that keeps the full-throttle current under the motor's 33 A continuous rating, the battery big enough for the flight, and the ground run under 60 m.",
 cmp:"Propeller",
 vars:[{k:"prop.dia",label:"Diameter",unit:"in",step:0.5,lo:9,hi:15,dec:1},{k:"prop.pitch",label:"Pitch",unit:"in",step:0.5,lo:4,hi:10,dec:1}],
 run(vars){
  const keys=["spd","run","cur","bat"],R0=All();
  const sc=x=>{const R=All(trial(vars,x)),A=R.A3;return A.Vmax/A.Vto-W*vsum(viol(R),keys)-0.001*R.pr.I};
  const r=search(vars,vars.map(v=>getp(Store.d,v.k)),sc,1200),R1=All(trial(vars,r.x)),v1=viol(R1);
  const m=R=>[["Top speed ÷ takeoff speed",R.A3.Vmax/R.A3.Vto,2,"",true],["Top speed",R.A3.Vmax,1,"m/s",true],["Takeoff speed",R.A3.Vto,1,"m/s",false],["Ground run",R.A3.sTO,0,"m",false],["Full-throttle current",R.pr.I,1,"A",false],["Static thrust",R.pr.T0N/C.g0*1000,0,"g",true],["Battery used in a flight",R.mAh,0,"mAh",false]];
  const a=m(R0),b=m(R1),rows=vars.map((v,i)=>[v.label,getp(Store.d,v.k),r.x[i],v.unit,1]).concat(a.map((q,i)=>[q[0],q[1],b[i][1],q[3],q[2],q[4]]));
  const f=[];if(v1.cur>1e-6)f.push("No prop in this range keeps the current under 33 A with the speed needed. A smaller or lower-pitch prop would help, or accept short bursts at full throttle.");if(v1.spd>1e-6)f.push("Top speed is still under 1.3 × takeoff speed. Reduce weight or wing area on the other pages.");
  return {feasible:vsum(v1,keys)<1e-6,rows,fails:f,note:`Searched ${r.n} props. The mass list keeps the 33 g prop weight, so update it if you change to a very different prop.`,apply:()=>applyStore(vars.map((v,i)=>[v.k,r.x[i]]))};
 }});

/* ---------- Structures: lightest spar that holds ---------- */
(function(){
 const type=()=>Store.d.struct.type;
 const set={tube:[{k:"struct.od",label:"Tube outer diameter",unit:"mm",step:0.5,lo:8,hi:25,dec:1},{k:"struct.wall",label:"Tube wall",unit:"mm",step:0.25,lo:0.75,hi:3,dec:2}],
  rect:[{k:"struct.w",label:"Strip width",unit:"mm",step:0.5,lo:4,hi:30,dec:1},{k:"struct.h",label:"Strip depth",unit:"mm",step:0.5,lo:4,hi:30,dec:1}],
  cap:[{k:"struct.capW",label:"Cap width",unit:"mm",step:0.5,lo:5,hi:30,dec:1},{k:"struct.capT",label:"Cap thickness",unit:"mm",step:0.25,lo:0.5,hi:5,dec:2},{k:"struct.h",label:"Spar depth",unit:"mm",step:0.5,lo:6,hi:30,dec:1}]};
 panel({host:out("struct"),
  intro:"Finds the lightest spar section that survives the ultimate load with a 5% extra margin on stress (compression and tension) and bends no more than 8% of the half-span at the tip at limit load (the same limit the Checks use), and still fits inside the wing (about 12% of the root chord deep). Tubes are kept to diameter ÷ wall of 25 or less, since thinner walls tend to buckle or crush locally before the bending stress here is reached. The section type, number of spars and material stay as you set them on the left.",
  cmp:"Spar",
  getVars:()=>set[type()]||set.tube,
  run(vars){
   const keys=["str","tip","fit"],R0=All();
   const sc=x=>{const D=trial(vars,x),S=D.struct;if(S.type==="tube"&&(S.wall>S.od/2-0.4||S.od/S.wall>25))return BAD;if(S.type==="cap"&&2*S.capT>S.h-1)return BAD;const R=All(D);return -R.S.sparKg*1000-W*vsum(viol(R),keys)};
   const r=search(vars,vars.map(v=>getp(Store.d,v.k)),sc,1200),R1=All(trial(vars,r.x)),v1=viol(R1);
   const m=R=>[["Spar mass",R.S.sparKg*1000,1,"g",false],["Safety factor, compression",R.S.SFc,2,"",true],["Safety factor, tension",R.S.SFt,2,"",true],["Bending stress",R.S.sig,0,"MPa",false],["Tip deflection at limit load",R.S.tip*1000,0,"mm",false]];
   const a=m(R0),b=m(R1),rows=vars.map((v,i)=>[v.label,getp(Store.d,v.k),r.x[i],v.unit,v.dec]).concat(a.map((q,i)=>[q[0],q[1],b[i][1],q[3],q[2],q[4]]));
   const f=[];if(v1.str>1e-6||v1.tip>1e-6)f.push("Nothing in this size range meets the strength and stiffness limits. Raise the upper limits (within the wing depth), add a second spar, or pick a stiffer material.");
   return {feasible:vsum(v1,keys)<1e-6,rows,fails:f,note:`Searched ${r.n} sections. Spar mass here is the spar alone; the wing mass on the Weight page still uses your areal-mass estimate.`,apply:()=>applyStore(vars.map((v,i)=>[v.k,r.x[i]]))};
  }});
})();

/* ---------- Weight: battery position that puts the empty CG on target ---------- */
panel({host:out("weight"),
 intro:"Moves the battery along the fuselage until the empty aircraft balances at your target CG. Only the battery's position changes.",
 cmp:"Balance",
 run(){
  const R0=All(),M0=R0.M,items=clone(Store.d.mass.items),b=items.find(i=>i.id==="battery");
  if(!b)throw new Error("There's no battery item in the mass list.");
  const x=Math.round(M0.batX*10)/10;
  const it2=items.map(i=>i.id==="battery"?{...i,x}:i),D=clone(Store.d);D.mass.items=it2;const R1=All(D),M1=R1.M;
  const rows=[["Battery position",b.x,x,"mm",1],["Empty CG",M0.cg,M1.cg,"mm",1],["CG at full payload",M0.cgFull,M1.cgFull,"mm",1],["Static margin, full payload",R0.A3.SM*100,R1.A3.SM*100,"%",1]];
  const f=[];if(x<20||x>400)f.push(`The battery would need to sit ${fx(x)} mm from the nose, which probably isn't practical. Move heavier items or the wing instead.`);
  return {feasible:Math.abs(M1.cg-Store.d.mass.cgTarget)<1&&x>=20&&x<=400,rows,fails:f,note:"Target CG "+fx(Store.d.mass.cgTarget)+" mm.",apply:()=>applyStore([["mass.items",it2]])};
 }});

/* ---------- Tank: lightest shell for the volume, inside your clearances ---------- */
(function(){
 const host=U.$("reads")&&U.$("reads").parentNode;if(!host||!window.TankOpt)return;
 const T=window.TankOpt;
 const vars=[{k:"r",label:"Half-width a",unit:"mm",step:2,lo:30,hi:200},{k:"k",label:"Depth ÷ a",unit:"",step:0.05,lo:0.3,hi:2.5,dec:2},{k:"f",label:"Rectangular share",unit:"",step:0.05,lo:0,hi:1,dec:2}];
 panel({host,vars,
  intro:"Searches half-width, depth and rectangle-vs-oval share for the lightest dry tank that holds the water volume and stays inside the clearances you give. The wall layup and the payload target stay as set; water is topped up to the payload limit.",
  cmp:"Tank shape",
  current:()=>{const S=T.S;return {r:S.r,k:S.k,f:S.f}},
  open(x){if(!x.innerHTML){const c=T.calc(T.S);x.innerHTML=`<div class="optin"><label>Max depth <input type="number" class="od" value="${Math.round(c.D*1250)}" step="5"> mm</label><label>Max width <input type="number" class="ow" value="${Math.round(2*T.S.r*1.25)}" step="5"> mm</label></div>`}},
  run(vs,x){
   const S0={...T.S},maxD=parseFloat(x.querySelector(".od").value)||999,maxW=parseFloat(x.querySelector(".ow").value)||999;
   const ev=(r,k,f)=>{const s={...S0,r,k,f,lock:true},c=T.calc(s),L=c.L*1000;
    return {c,L,v:Math.max(0,L-S0.Lmax)/S0.Lmax+Math.max(0,c.D*1000-maxD)/maxD+Math.max(0,2*r-maxW)/maxW+Math.max(0,(c.dry*1000-S0.mb))/S0.mb+((S0.xc-L/2<0||S0.xc+L/2>1500)?1:0)}};
   const sc=y=>{const e=ev(...y);return -e.c.dry*1000-W*e.v};
   const r=search(vs,[S0.r,S0.k,S0.f],sc,1500),a=ev(S0.r,S0.k,S0.f),b=ev(...r.x);
   const m=e=>[["Dry tank mass",e.c.dry*1000,0,"g",false],["Water carried",e.c.water,2,"kg",true],["Total payload",e.c.total,2,"kg",true],["Length",e.L,0,"mm",false],["Inside width",2*e.c.a*1000,0,"mm"],["Inside depth",e.c.D*1000,0,"mm"]];
   const ma=m(a),mb=m(b),rows=[["Half-width a",S0.r,r.x[0],"mm",0],["Depth ÷ a",S0.k,r.x[1],"",2],["Rectangular share",S0.f,r.x[2],"",2]].concat(ma.map((q,i)=>[q[0],q[1],mb[i][1],q[3],q[2],q[4]]));
   const f=[];if(b.v>1e-6)f.push("No shape fits all the clearances. Loosen the limits above or the maximum tank length.");
   return {feasible:b.v<1e-6,rows,fails:f,note:`Searched ${r.n} shapes.`,apply:()=>{const o={r:S0.r,k:S0.k,f:S0.f};T.apply({r:r.x[0],k:r.x[1],f:r.x[2]});return()=>T.apply(o)}};
  }});
})();
})();
