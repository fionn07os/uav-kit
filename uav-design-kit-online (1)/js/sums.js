/* Worked sums: every calculation on the Weight, Wing, Propulsion and Structures pages, step by step.
   Each row shows the formula, your numbers in it, and the result. Where possible the result is
   recomputed here from the formula alone and compared with the value the tool uses (the Check column). */
(function(){
const {fx,esc}=U,PI=Math.PI,g0=C.g0,rho=C.rho;
const sb=s=>String(s).replace(/_([A-Za-z0-9,]+)/g,"<sub>$1</sub>");
const f=(v,d=0)=>Number.isFinite(v)?fx(v,d):"–";

/* row: [quantity, formula, numbers, result, mine, tool, {tol,abs}]   |   "Heading" */
function table(rows){
 let ok=0,bad=0,txt=[["Quantity","Formula","Numbers","Result","Check"]];
 const body=rows.map(r=>{
  if(typeof r==="string"){txt.push([r]);return `<tr class="sh"><th colspan="5">${esc(r)}</th></tr>`}
  const [q,fm,nums,res,mine,tool,o]=r;let chk="",ct="";
  if(Number.isFinite(mine)&&Number.isFinite(tool)){
   const tol=(o&&o.tol)??0.002,abs=(o&&o.abs)??1e-9,d=Math.abs(mine-tool);
   if(d<=Math.max(abs,tol*Math.abs(tool))){ok++;chk=`<span class="ck ok" title="Recomputed from the formula; matches the tool">✓</span>`;ct="matches"}
   else{bad++;chk=`<span class="ck bad" title="The formula gives a different value from the tool">⚠ ${f(mine,3)} vs ${f(tool,3)}</span>`;ct=`differs: ${f(mine,3)} vs tool ${f(tool,3)}`}
  }else if(Number.isFinite(mine)===false&&tool===undefined){chk="";ct=""}
  txt.push([q,fm,nums,res,ct]);
  return `<tr><td>${sb(q)}</td><td><code>${sb(fm)}</code></td><td><code>${sb(nums)}</code></td><td class="n">${res}</td><td class="c">${chk}</td></tr>`;
 }).join("");
 return {html:`<tr><th>Quantity</th><th>Formula</th><th>Numbers</th><th>Result</th><th>Check</th></tr>`+body,ok,bad,txt};
}

/* ---------------- Weight ---------------- */
function weight(R){
 const {D,M}=R,its=M.its,G=C.geom(D),Mm=D.mass;
 const m=its.reduce((s,i)=>s+(+i.g||0),0),mx=its.reduce((s,i)=>s+(+i.g||0)*(+i.x||0),0);
 const fl=g=>Math.floor(g/100+1e-9)*100,p2=M.p2,p3=M.p3,tx=M.tankX;
 const bat=its.find(i=>i.id==="battery"),wing=its.find(i=>i.auto==="wing"),tail=its.find(i=>i.auto==="tail"),rod=its.find(i=>i.auto==="rod");
 const emptyR=Math.ceil(m/10-1e-9)*10,c2=Math.min(fl(p2),2000),c3=Math.min(fl(p3),4000),s2=c2/emptyR*80,s3=c3/emptyR*80;
 const rows=["Estimated structure masses",
  ["Wing structure","S × areal mass",`${f(G.S,3)} m² × ${f(Mm.wingAreal)} g/m²`,`${f(G.S*Mm.wingAreal,1)} g`,G.S*Mm.wingAreal,wing&&wing.g],
  ["Tail and fin","(S_h + S_v) × areal mass",`(${f(G.Sh,3)} + ${f(G.Sv,3)}) m² × ${f(Mm.tailAreal)} g/m²`,`${f((G.Sh+G.Sv)*Mm.tailAreal,1)} g`,(G.Sh+G.Sv)*Mm.tailAreal,tail&&tail.g],
  ["Fuselage rod","length × linear mass",`${f(D.geom.fusLen/1000,3)} m × ${f(Mm.rodLin)} g/m`,`${f(D.geom.fusLen/1000*Mm.rodLin,1)} g`,D.geom.fusLen/1000*Mm.rodLin,rod&&rod.g],
  "Empty aircraft",
  ["Empty mass","m = Σ mᵢ",`${its.length} items`,`${f(m,1)} g`,m,M.empty],
  ["Mass used for scoring","round up to the next 10 g",`⌈${f(m,1)} / 10⌉ × 10`,`${f(emptyR)} g`,emptyR,M.emptyR],
  ["Empty CG","x = Σ mᵢxᵢ / Σ mᵢ",`${f(mx)} g·mm / ${f(m,1)} g`,`${f(mx/m,1)} mm`,mx/m,M.cg],
  "Payload and score",
  ["Round 2 payload counted","⌊p / 100⌋ × 100, at most 2000 g",`p = ${f(p2)} g`,`${f(c2)} g`,c2,M.cnt2],
  ["Round 3 payload counted","⌊p / 100⌋ × 100, at most 4000 g",`p = ${f(p3)} g`,`${f(c3)} g`,c3,M.cnt3],
  ["Round 2 score","payload ÷ empty mass × 80",`${f(c2)} / ${f(emptyR)} × 80`,f(s2,2),s2,M.s2],
  ["Round 3 score","payload ÷ empty mass × 80",`${f(c3)} / ${f(emptyR)} × 80`,f(s3,2),s3,M.s3],
  ["Flight score","30 + s₂ + s₃",`30 + ${f(s2,2)} + ${f(s3,2)}`,f(30+s2+s3,2),30+s2+s3,M.flight],
  ["Each 10 g saved","Δ = (c₂ + c₃) × 80 × 10 / m²",`(${f(c2)} + ${f(c3)}) × 80 × 10 / ${f(emptyR)}²`,`+${f((c2+c3)*80*10/(emptyR*emptyR),2)} pts`,-(c2+c3)*80*10/(emptyR*emptyR),M.dScore10],
  "Balance",
  ["CG at full payload","(Σ mx + p·x_tank) / (m + p)",`(${f(mx)} + ${f(p3)} × ${f(tx)}) / (${f(m,1)} + ${f(p3)})`,`${f((mx+p3*tx)/(m+p3),1)} mm`,(mx+p3*tx)/(m+p3),M.cgFull],
  ["CG at round 2 payload","(Σ mx + p·x_tank) / (m + p)",`(${f(mx)} + ${f(p2)} × ${f(tx)}) / (${f(m,1)} + ${f(p2)})`,`${f((mx+p2*tx)/(m+p2),1)} mm`,(mx+p2*tx)/(m+p2),M.cgR2]];
 if(bat)rows.push(["Battery position for the CG target","x_b = (x_t·m − (Σmx − m_b·x_b₀)) / m_b",`(${f(Mm.cgTarget)} × ${f(m,1)} − (${f(mx)} − ${f(bat.g)} × ${f(bat.x)})) / ${f(bat.g)}`,`${f((Mm.cgTarget*m-(mx-bat.g*bat.x))/bat.g,1)} mm`,(Mm.cgTarget*m-(mx-bat.g*bat.x))/bat.g,M.batX]);
 return rows;
}

/* ---------------- Wing and stability ---------------- */
function aero(R){
 const {D,M,A3:A}=R,G=A.G,P=D.aero,W=A.W,m=W/g0,Vp=R.pr;
 const hs=(AR)=>2*PI*AR/(2+Math.sqrt(AR*AR+4)),aw=hs(G.AR),at=hs(G.ARh),deda=2*aw/(PI*G.AR);
 const hn=0.25+P.etaT*G.Vh*(at/aw)*(1-deda),xnp=G.xLEmac+hn*G.mac,SM=(xnp-A.xcg)/G.mac;
 const e=Math.min(0.95,Math.max(0.5,1.78*(1-0.045*Math.pow(G.AR,0.68))-0.64)),k=1/(PI*e*G.AR);
 const CD0=P.cd0+0.009*(G.Sh+G.Sv)/G.S+P.dCD0,CLm=P.clmax*P.clmaxF;
 const Vs=Math.sqrt(2*W/(rho*G.S*CLm)),Vto=1.2*Vs;
 const Vmd=Math.sqrt(2*W/(rho*G.S))*Math.pow(k/CD0,0.25),LD=1/(2*Math.sqrt(k*CD0));
 const rows=["Geometry",
  ["Wing area","S = b (c_r + c_t) / 2",`${f(G.b,3)} × (${f(G.cr,3)} + ${f(G.ct,3)}) / 2 m`,`${f(G.S,4)} m²`,G.b*(G.cr+G.ct)/2,G.S],
  ["Aspect ratio","AR = b² / S",`${f(G.b,3)}² / ${f(G.S,4)}`,f(G.b*G.b/G.S,2),G.b*G.b/G.S,G.AR],
  ["Mean aerodynamic chord","MAC = ⅔ c_r (1 + λ + λ²) / (1 + λ)",`λ = ${f(G.lam,3)}, c_r = ${f(G.cr,3)} m`,`${f(G.mac*1000,1)} mm`,2/3*G.cr*(1+G.lam+G.lam*G.lam)/(1+G.lam)*1000,G.mac*1000],
  ["Weight","W = m g",`${f(m,3)} kg × ${g0}`,`${f(W,2)} N`,m*g0,W],
  ["Wing loading","W / S",`${f(W,2)} N / ${f(G.S,4)} m²`,`${f(W/G.S,1)} N/m² (${f(W/G.S/g0,2)} kg/m²)`,W/G.S,R.M.gross/G.S*g0],
  ["Tail volume","V_h = S_h l_t / (S · MAC)",`${f(G.Sh,4)} × ${f(G.lt,3)} / (${f(G.S,4)} × ${f(G.mac,3)})`,f(G.Sh*G.lt/(G.S*G.mac),3),G.Sh*G.lt/(G.S*G.mac),G.Vh],
  "Stability",
  ["Wing lift slope (Helmbold)","a = 2π AR / (2 + √(AR² + 4))",`AR = ${f(G.AR,2)}`,`${f(aw,3)} /rad`,aw,A.aw],
  ["Tail lift slope","same, with the tail's AR",`AR_h = ${f(G.ARh,2)}`,`${f(at,3)} /rad`,at,A.at],
  ["Downwash gradient","dε/dα = 2 a_w / (π AR)",`2 × ${f(aw,3)} / (π × ${f(G.AR,2)})`,f(deda,3),deda,A.deda],
  ["Neutral point (fraction of MAC)","h_n = 0.25 + η_T V_h (a_t/a_w)(1 − dε/dα)",`0.25 + ${f(P.etaT,2)} × ${f(G.Vh,3)} × (${f(at,3)}/${f(aw,3)}) × (1 − ${f(deda,3)})`,f(hn,3),hn,A.hn],
  ["Neutral point position","x_np = x_LE,MAC + h_n · MAC",`${f(G.xLEmac*1000,1)} + ${f(hn,3)} × ${f(G.mac*1000,1)} mm`,`${f(xnp*1000,1)} mm`,xnp*1000,A.xnp*1000],
  ["Static margin","SM = (x_np − x_cg) / MAC",`(${f(xnp*1000,1)} − ${f(A.xcg*1000,1)}) / ${f(G.mac*1000,1)}`,`${f(SM*100,1)} %`,SM,A.SM],
  "Drag",
  ["Oswald efficiency","e = 1.78 (1 − 0.045 AR^0.68) − 0.64, limited to 0.5–0.95",`AR = ${f(G.AR,2)}`,f(e,3),e,A.e],
  ["Induced drag factor","k = 1 / (π e AR)",`1 / (π × ${f(e,3)} × ${f(G.AR,2)})`,f(k,4),k,A.k],
  ["Zero-lift drag","C_D0 = c_d0 + 0.009 (S_h + S_v)/S + ΔC_D0",`${f(P.cd0,4)} + 0.009 × ${f(G.Sh+G.Sv,4)}/${f(G.S,4)} + ${f(P.dCD0,4)}`,f(CD0,4),CD0,A.CD0],
  ["Best lift-to-drag","(L/D)max = 1 / (2 √(k C_D0))",`1 / (2 √(${f(k,4)} × ${f(CD0,4)}))`,f(LD,1),LD,A.LDmax],
  "Speeds at the current weight",
  ["Wing C_Lmax","section C_Lmax × factor",`${f(P.clmax,2)} × ${f(P.clmaxF,2)}`,f(CLm,3),CLm,A.CLmax],
  ["Stall speed","V_s = √(2W / (ρ S C_Lmax))",`√(2 × ${f(W,2)} / (${rho} × ${f(G.S,4)} × ${f(CLm,3)}))`,`${f(Vs,2)} m/s`,Vs,A.Vs],
  ["Takeoff speed","V_to = 1.2 V_s",`1.2 × ${f(Vs,2)}`,`${f(Vto,2)} m/s`,Vto,A.Vto],
  ["Best-glide speed","V_md = √(2W/(ρS)) (k/C_D0)^¼",`√(2 × ${f(W,2)} / (${rho} × ${f(G.S,4)})) × (${f(k,4)}/${f(CD0,4)})^¼`,`${f(Vmd,2)} m/s`,Vmd,A.Vmd]];
 /* top speed: thrust equals drag */
 if(Number.isFinite(A.Vmax)){const V=A.Vmax,q=0.5*rho*V*V,Dg=q*G.S*CD0+k*W*W/(q*G.S),T=A.T(V);
  rows.push(["Top speed","T(V) (motor re-solved at each speed, see Propulsion) equals D(V) = ½ρV² S C_D0 + k W² / (½ρV² S)",`V = ${f(V,2)} m/s: T = ${f(T,2)} N, D = ${f(Dg,2)} N`,`${f(V,2)} m/s`,T-Dg,0,{abs:0.3}])}
 else rows.push(["Top speed","thrust equals drag","no crossing found below 80 m/s","–"]);
 /* ground run */
 const V7=0.7*Vto,q7=0.5*rho*V7*V7,L7=q7*G.S*P.clGround,D7=q7*G.S*(CD0+k*P.clGround*P.clGround),T7=A.T(V7),acc=(T7-D7-P.mu*(W-L7))/m;
 rows.push("Takeoff",
  ["Acceleration at 0.7 V_to","a = (T − D − μ(W − L)) / m",`(${f(T7,2)} − ${f(D7,2)} − ${f(P.mu,3)} × (${f(W,2)} − ${f(L7,2)})) / ${f(m,3)}`,`${f(acc,3)} m/s²`,acc,A.acc],
  ["Ground run","s = V_to² / (2a)",`${f(Vto,2)}² / (2 × ${f(acc,3)})`,acc>0?`${f(Vto*Vto/(2*acc),1)} m`:"too long",acc>0?Vto*Vto/(2*acc):NaN,A.sTO]);
 /* climb */
 if(Number.isFinite(A.VRC)){const V=A.VRC,q=0.5*rho*V*V,Dg=q*G.S*CD0+k*W*W/(q*G.S),T=A.T(V);
  rows.push(["Best rate of climb","RC = (T − D) V / W, maximised over V",`V = ${f(V,1)} m/s: (${f(T,2)} − ${f(Dg,2)}) × ${f(V,1)} / ${f(W,2)}`,`${f((T-Dg)*V/W,2)} m/s`,(T-Dg)*V/W,A.RC])}
 const ph=P.bank*PI/180;
 rows.push(["Turn radius","R = V² / (g tan φ)",`${f(A.Vturn,2)}² / (${g0} × tan ${f(P.bank)}°)`,`${f(A.Vturn*A.Vturn/(g0*Math.tan(ph)),1)} m`,A.Vturn*A.Vturn/(g0*Math.tan(ph)),A.Rturn]);
 return rows;
}

/* ---------------- Propulsion ---------------- */
function power(R){
 const {D,pr,A3:A,Icr,mAh}=R,P=D.prop,Dm=P.dia*0.0254,pd=P.pitch/P.dia,kr=P.Kv*2*PI/60,n=pr.rpm/60,w=2*PI*n;
 const wT=2*PI*n;
 /* independent routes: diameter and p/D recovered from the tool's thrust and Ct; speed re-solved by bisection */
 const Ct=P.ct0*Math.pow(pd/0.5,0.3),Cp=P.cp0*(pd/0.5),Psh=Cp*rho*n**3*Dm**5,I=P.I0+Psh/w*kr,T=Ct*rho*n*n*Dm**4;
 const Dimp=Math.pow(pr.T0N/(pr.Ct*rho*n*n),0.25),pdimp=0.5*Math.pow(pr.Ct/P.ct0,1/0.3);
 let nSolve=NaN;{const gf=x=>{const ww=2*PI*x,Ps=Cp*rho*x**3*Dm**5,Ii=P.I0+Ps/ww*kr;return ww-kr*(P.V-Ii*P.R)};let lo=1,hi=P.Kv*P.V/60;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(gf(m)<0)lo=m;else hi=m}nSolve=(lo+hi)/2}
 return ["Propeller coefficients",
  ["Diameter in metres","D = dia × 0.0254   (inches to metres: 1 in = 0.0254 m)",`${f(P.dia,1)} in × 0.0254 m/in`,`${f(Dm,4)} m`,Dm,Dimp,{tol:0.003}],
  ["Pitch ÷ diameter","p/D = pitch / dia   (both in inches, so the units cancel)",`${f(P.pitch,1)} in / ${f(P.dia,1)} in`,f(pd,3),pd,pdimp,{tol:0.003}],
  ["Thrust coefficient","C_t = C_t0 (p/D ÷ 0.5)^0.3",`${f(P.ct0,4)} × (${f(pd,3)} / 0.5)^0.3`,f(Ct,4),Ct,pr.Ct],
  ["Power coefficient","C_p = C_p0 (p/D ÷ 0.5)",`${f(P.cp0,4)} × (${f(pd,3)} / 0.5)`,f(Cp,4),Cp,pr.Cp],
  "Motor and prop at full throttle",
  ["Motor speed constant","k_r = K_v × 2π / 60 (rad/s per volt)",`${f(P.Kv)} × 2π / 60`,f(kr,2),kr,wT/(P.V-pr.I*P.R),{tol:0.005}],
  ["Shaft speed (solved)","n = rpm / 60, found where ω = k_r (V − I R) and I = I₀ + P k_r/ω",`${f(pr.rpm)} rpm / 60`,`${f(n,2)} rev/s`,nSolve,n,{tol:0.003}],
  ["Shaft power","P = C_p ρ n³ D⁵",`${f(Cp,4)} × ${rho} × ${f(n,2)}³ × ${f(Dm,4)}⁵`,`${f(Psh,1)} W`,Psh,pr.Psh],
  ["Current","I = I₀ + P k_r / ω",`${f(P.I0,2)} + ${f(Psh,1)} × ${f(kr,2)} / ${f(w,1)}`,`${f(I,2)} A`,I,pr.I],
  ["Motor balance (should agree)","ω = k_r (V − I R)",`${f(kr,2)} × (${f(P.V,1)} − ${f(pr.I,2)} × ${f(P.R,3)})`,`${f(kr*(P.V-pr.I*P.R),1)} rad/s`,kr*(P.V-pr.I*P.R),w,{tol:0.005}],
  ["Electrical power in","P_in = V I",`${f(P.V,1)} × ${f(pr.I,2)}`,`${f(P.V*pr.I,0)} W`,P.V*pr.I,pr.Pin],
  ["Static thrust","T = C_t ρ n² D⁴",`${f(Ct,4)} × ${rho} × ${f(n,2)}² × ${f(Dm,4)}⁴`,`${f(T,2)} N = ${f(T/g0*1000)} g`,T,pr.T0N],
  ["Pitch speed","V_p = n × pitch × 0.0254",`${f(n,2)} × ${f(P.pitch,1)} × 0.0254`,`${f(n*P.pitch*0.0254,2)} m/s`,n*P.pitch*0.0254,pr.Vp],
  ...(()=>{const V=Math.round(A.Vto*2)/2,J0=(P.jz||C.JZ)*pd;let lo=1,hi=P.Kv*P.V/60,nn=0,fc;
   for(let i=0;i<100;i++){nn=(lo+hi)/2;fc=C.propCurve(V/(nn*Dm)/J0);const ww=2*PI*nn,Ps=Cp*fc.cp*rho*nn**3*Dm**5,Ii=P.I0+Ps/ww*kr;if(ww-kr*(P.V-Ii*P.R)>0)hi=nn;else lo=nn}
   fc=C.propCurve(V/(nn*Dm)/J0);const J=V/(nn*Dm),TT=Ct*fc.ct*rho*nn*nn*Dm**4;
   return [`Thrust at takeoff speed (${f(V,1)} m/s)`,
   ["Zero-thrust advance ratio","J₀ = jz × p/D",`${f(P.jz||C.JZ,2)} × ${f(pd,3)}`,f(J0,3)],
   ["Shaft speed at this airspeed (solved)","motor balance as above, with C_t, C_p read off the curve at J/J₀",`V = ${f(V,1)} m/s`,`${f(nn*60)} rpm`],
   ["Advance ratio","J = V / (n D)",`${f(V,1)} / (${f(nn,2)} × ${f(Dm,4)})`,`${f(J,3)} (J/J₀ = ${f(J/J0,2)})`],
   ["Thrust","T = C_t·f_t(J/J₀) ρ n² D⁴",`${f(Ct,4)} × ${f(fc.ct,3)} × ${rho} × ${f(nn,2)}² × ${f(Dm,4)}⁴`,`${f(TT,2)} N`,TT,pr.TV(V),{tol:0.01}],
   ["Zero-thrust speed","where T(V) reaches 0","from the thrust table",`${f(pr.Vz,1)} m/s`]]})(),
  "Battery",
  ["Cruise current","I_cr = P_cruise / (η_p η_m) / V",`${f(A.Pcruise,1)} W / (${f(P.etaP,2)} × ${f(P.etaM,2)}) / ${f(P.V,1)} V`,`${f(A.Pcruise/(P.etaP*P.etaM)/P.V,2)} A`,A.Pcruise/(P.etaP*P.etaM)/P.V,Icr],
  ["Charge used in one flight","(I t_to + I_cr (t_flight − t_to)) / 3.6",`(${f(pr.I,2)} × ${f(P.toSec)} + ${f(Icr,2)} × ${f(Math.max(0,P.flightMin*60-P.toSec))}) / 3.6`,`${f((pr.I*P.toSec+Icr*Math.max(0,P.flightMin*60-P.toSec))/3.6)} mAh`,(pr.I*P.toSec+Icr*Math.max(0,P.flightMin*60-P.toSec))/3.6,mAh]];
}

/* ---------------- Structures ---------------- */
function struct(R){
 const {D,M,S,A3:A,wingKg}=R,SS=D.struct,G=C.geom(D),mat=S.mat,h=G.b/2,m=M.gross;
 const nU=SS.nLim*SS.sf,L=nU*m*g0,Wr=SS.relief?nU*wingKg*g0:0,mm=1e-3;
 const k2=h*h*(G.cr/6+G.ct/3);                                /* ∫ y·c(y) dy over the half wing */
 const Mroot=0.5*(L*G.b/(3*PI)+L*k2/G.S)-Wr*k2/G.S;
 let I,c,Ar,form,nums;
 if(SS.type==="tube"){const o=SS.od*mm,i=Math.max(0,SS.od-2*SS.wall)*mm;I=PI/64*(o**4-i**4);c=o/2;Ar=PI/4*(o*o-i*i);form="I = π/64 (D⁴ − d⁴), c = D/2";nums=`D = ${f(SS.od,1)} mm, d = ${f(Math.max(0,SS.od-2*SS.wall),1)} mm`}
 else if(SS.type==="rect"){I=SS.w*mm*(SS.h*mm)**3/12;c=SS.h*mm/2;Ar=SS.w*SS.h*mm*mm;form="I = w h³ / 12, c = h / 2";nums=`w = ${f(SS.w,1)}, h = ${f(SS.h,1)} mm`}
 else{const w=SS.capW*mm,t=SS.capT*mm,hh=SS.h*mm;I=2*(w*t**3/12+w*t*(hh/2-t/2)**2);c=hh/2;Ar=2*w*t;form="I = 2 (w t³/12 + w t (h/2 − t/2)²), c = h / 2";nums=`cap ${f(SS.capW,1)} × ${f(SS.capT,1)} mm, depth ${f(SS.h,1)} mm`}
 I*=SS.nSpar;Ar*=SS.nSpar;
 const sig=Mroot*c/I/1e6,EI=mat.E*1e9*I,Mlim=Mroot/SS.sf,dRough=Mlim*h*h/(4*EI);
 const WrImp=(0.5*(L*G.b/(3*PI)+L*k2/G.S)-S.Mroot)*G.S/k2;   /* relief the tool must have used, backed out of its own root moment */
 const sc=C.struct;                                              /* only to read the tool's own numbers */
 return ["Loads",
  ["Ultimate load factor","n_u = n_limit × safety factor",`${f(SS.nLim,2)} × ${f(SS.sf,2)}`,f(nU,2),nU,S.nU],
  ["Total wing lift","L = n_u m g",`${f(nU,2)} × ${f(m,3)} kg × ${g0}`,`${f(L,1)} N`,L,S.L],
  ["Wing weight relief","W_r = n_u m_wing g (if relief is on)",`${f(nU,2)} × ${f(wingKg,3)} kg × ${g0}`,SS.relief?`${f(Wr,1)} N`:"off",Wr,WrImp,{abs:0.05,tol:0.005}],
  ["Root shear (one wing)","V = (L − W_r) / 2",`(${f(L,1)} − ${f(Wr,1)}) / 2`,`${f((L-Wr)/2,1)} N`,(L-Wr)/2,S.Vroot],
  ["Root bending moment","M = ½ [ L b/(3π) + L h²(c_r/6 + c_t/3)/S ] − W_r h²(c_r/6 + c_t/3)/S",`h = ${f(h,3)} m, L = ${f(L,1)} N, S = ${f(G.S,4)} m²`,`${f(Mroot,1)} N·m`,Mroot,S.Mroot,{tol:0.005}],
  "Spar",
  ["Second moment of area",form,nums+`, ${SS.nSpar} spar${SS.nSpar>1?"s":""}`,`${f(I*1e12)} mm⁴`,I,S.sec.I],
  ["Bending stress","σ = M c / I",`${f(Mroot,1)} × ${f(c*1000,2)}e-3 / ${f(I*1e12)}e-12`,`${f(sig,1)} MPa`,sig,S.sig],
  ["Safety factor, compression","σ_allow / σ",`${f(mat.sc)} MPa / ${f(sig,1)} MPa`,f(mat.sc/sig,2),mat.sc/sig,S.SFc],
  ["Safety factor, tension","σ_allow / σ",`${f(mat.st)} MPa / ${f(sig,1)} MPa`,f(mat.st/sig,2),mat.st/sig,S.SFt],
  ["Tip deflection at limit load","δ = ∬ M / (EI) dy dy (numerical); rough check M₀h²/(4EI)",`EI = ${f(mat.E)} GPa × ${f(I*1e12)} mm⁴ = ${f(EI,1)} N·m², M₀ = ${f(Mlim,1)} N·m`,`${f(S.tip*1000)} mm  (rough ${f(dRough*1000)} mm)`,dRough,S.tip,{tol:0.35}],
  ["Spar mass","A ρ b",`${f(Ar*1e6,1)} mm² × ${f(mat.rho)} kg/m³ × ${f(G.b,3)} m`,`${f(Ar*mat.rho*G.b*1000,1)} g`,Ar*mat.rho*G.b*1000,S.sparKg*1000],
  "Speeds",
  ["Manoeuvre speed","V_a = √n_limit × V_s",`√${f(SS.nLim,2)} × √(2W / (ρ S C_Lmax))`,`${f(Math.sqrt(SS.nLim)*Math.sqrt(2*m*g0/(rho*G.S*D.aero.clmax*D.aero.clmaxF)),2)} m/s`,Math.sqrt(SS.nLim)*Math.sqrt(2*m*g0/(rho*G.S*D.aero.clmax*D.aero.clmaxF)),S.Va]];
}

/* ---------------- panel ---------------- */
function mount(id,build,intro){
 const pg=U.$("page-"+id);if(!pg)return;const out=pg.querySelector(".tout");if(!out)return;
 const d=document.createElement("details");d.className="card sums";
 d.innerHTML=`<summary><h2>Worked sums</h2><span class="sumstat"></span></summary><p class="note">${intro}</p><div class="scroll"><table class="sumt"></table></div><div style="margin-top:8px"><button type="button" class="b">Copy for Excel</button></div>`;
 out.appendChild(d);
 let txt=[];
 const render=()=>{
  if(!pg.classList.contains("on"))return;
  const st=d.querySelector(".sumstat");
  try{const t=table(build(All()));d.querySelector("table").innerHTML=t.html;txt=t.txt;
   st.className="sumstat "+(t.bad?"bad":"ok");
   st.textContent=t.bad?`⚠ ${t.bad} of ${t.ok+t.bad} checks differ`:`✓ ${t.ok} checks match the tool`}
  catch(e){d.querySelector("table").innerHTML=`<tr><td>Could not work the sums out: ${esc(e.message)}</td></tr>`;st.textContent=""}
 };
 d.addEventListener("toggle",render);
 d.querySelector("button").addEventListener("click",()=>U.copyRows(txt,"Worked sums"));
 window.addEventListener("store",render);window.addEventListener("pageshow-"+id,render);window.addEventListener("resize",()=>{});
}
mount("weight",weight,"Every number on this page, worked by hand from your mass list. The Check column recomputes each result from its formula and compares it with the tool.");
mount("aero",aero,"Full-payload (round 3) case. Each step uses your numbers; the Check column recomputes the result from the formula and compares it with the tool. Top speed is shown as thrust minus drag at that speed, which should be about zero.");
mount("power",power,"Full-throttle point of the motor and fixed-pitch propeller. Constants come from the Model constants panel.");
mount("struct",struct,"Limit and ultimate load on the main spar at full payload. Root bending moment is checked against a closed-form Schrenk integral; tip deflection against a rough hand formula, so allow about 35% there.");
})();
