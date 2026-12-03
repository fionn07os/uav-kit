/* One place that runs every calculation, so all pages agree. */
(function(){
const {fx}=U;
window.All=Dx=>{
 const D=Dx||Store.d,M=C.mass(D),pr=C.prop(D.prop,D.prop.dia,D.prop.pitch);
 const A3=C.aero(D,M.gross,M.cgFull,pr);                         /* round 3, full payload */
 const A0=C.aero(D,M.empty/1000,M.cg,pr);                         /* qualification, empty */
 const wingKg=(M.its.find(i=>i.auto==="wing")||{g:0}).g/1000;
 const S=C.struct(D,M.gross,wingKg);
 const T=D.tankOut;
 const P=D.prop,Icr=A3.Pcruise/(P.etaP*P.etaM)/P.V;
 const mAh=(pr.I*P.toSec+Icr*Math.max(0,P.flightMin*60-P.toSec))/3.6;
 const iso=M.its.find(i=>i.id==="isolator"),propI=M.its.find(i=>i.id==="prop");
 const isoDist=iso&&propI?iso.x-propI.x:NaN;
 return {D,M,pr,A3,A0,S,T,Icr,mAh,isoDist,wingKg};
};
/* every rule/design check in one list: [level, text, page] */
window.Checks=R=>{
 const {D,M,pr,A3,S,T,mAh,isoDist}=R,L=[];
 if(T){if(T.dry>T.mb+0.5)L.push(["bad",`Empty tank ${fx(T.dry)} g is over the ${fx(T.mb)} g limit (W 4.5).`,"tank"]);
  const c=Math.floor(T.total*10+1e-9)/10;if(c<T.PL-1e-9)L.push(["bad",`Round 3 payload ${fx(T.total,2)} kg rounds down to ${fx(c,1)} kg (W 4.8).`,"tank"])}
 else L.push(["warn","Open the Tank tool once so the tank numbers reach the other tools.","tank"]);
 if(Math.floor(M.p2/100+1e-9)*100<2000)L.push(["warn",`Round 2 payload ${fx(M.p2/1000,2)} kg rounds down below 2.0 kg (W 10.3).`,"weight"]);
 if(Math.abs(M.cg-D.mass.cgTarget)>10)L.push(["warn",`Empty CG is ${fx(M.cg)} mm, ${fx(M.cg-D.mass.cgTarget)} mm from the ${fx(D.mass.cgTarget)} mm target. Battery at ${fx(M.batX)} mm would fix it.`,"weight"]);
 if(T&&Math.abs(T.xc-D.mass.cgTarget)>5)L.push(["warn",`Tank centre (${fx(T.xc)} mm) isn't on the CG target (${fx(D.mass.cgTarget)} mm), so the CG moves as payload changes.`,"tank"]);
 if(A3.SM<0.05)L.push(["bad",`Static margin ${fx(A3.SM*100)}% at full payload: too small or unstable. Aim for 5–20%.`,"aero"]);
 else if(A3.SM>0.30)L.push(["warn",`Static margin ${fx(A3.SM*100)}% is very large: heavy on the elevator, hard to rotate on takeoff.`,"aero"]);
 if(R.A0.SM>0.30&&!(A3.SM>0.30))L.push(["warn",`Static margin empty (qualifying flight) is ${fx(R.A0.SM*100)}%: very nose-heavy, so the elevator may struggle to rotate and flare. Aim for under 30%.`,"aero"]);
 if(!(A3.Vmax>1.3*A3.Vto))L.push(["bad",`At full payload, top speed (${fx(A3.Vmax,1)} m/s) is less than 1.3 × takeoff speed (${fx(A3.Vto,1)} m/s). Little excess thrust to climb.`,"power"]);
 if(!(A3.sTO<60))L.push(["warn",`Predicted ground run at full payload is ${Number.isFinite(A3.sTO)?fx(A3.sTO)+" m":"too long"}. Check against the runway to pylon one.`,"aero"]);
 if(pr.I>38)L.push(["bad",`Full-throttle current ${fx(pr.I,1)} A is over the motor's 38 A (10 s) rating.`,"power"]);
 else if(pr.I>33)L.push(["warn",`Full-throttle current ${fx(pr.I,1)} A is over the motor's 33 A continuous rating. Keep full throttle short.`,"power"]);
 if(mAh>2200*D.prop.usable)L.push(["bad",`Flight uses about ${fx(mAh)} mAh of the ${fx(2200*D.prop.usable)} mAh usable.`,"power"]);
 {const st=D.struct,dp=st.type==="tube"?st.od:st.h,av=D.geom.wRoot*0.12;if(dp>av)L.push(["bad",`Spar is ${fx(dp,1)} mm deep but the wing is only about ${fx(av,1)} mm thick at the root.`,"struct"])}
 if(S.SFc<1)L.push(["bad",`Wing spar fails at ultimate load (stress ${fx(S.sig)} MPa, allowable ${fx(S.mat.sc)} MPa).`,"struct"]);
 if(Number.isFinite(isoDist)&&isoDist<100)L.push(["bad",`Isolator is ${fx(isoDist)} mm behind the prop: it must be 100 mm or more from the prop arc (G 2.7).`,"rules"]);
 if(D.team.numberH<100)L.push(["bad",`Team number is ${fx(D.team.numberH)} mm high: minimum 100 mm on the upper wing (G 2.12).`,"rules"]);
 if(D.team.sheets>10)L.push(["bad",`${D.team.sheets} drawing sheets: only the first 10 are scored (W 6.13).`,"rules"]);
 if(D.team.pages>25)L.push(["bad",`${D.team.pages}-page report: the maximum is 25 pages (W 6.19).`,"rules"]);
 return L;
};
const pill=(ok,t)=>`<span class="pill ${ok?"ok":"bad"}">${t}</span>`;
window.addEventListener("store",()=>renderPills());
function renderPills(){
 const R=All(),bad=Checks(R).filter(c=>c[0]==="bad").length;
 U.$("gpills").innerHTML=`<span class="pill">Empty ${fx(R.M.emptyR)} g</span><span class="pill">Flight score ${fx(R.M.flight)}</span>`+(bad?`<a class="pill bad" href="#rules" style="text-decoration:none">${bad} failing</a>`:pill(true,"All checks pass"));
 U.$("brandTeam").textContent=`${R.D.team.name} · BMFA Payload Challenge 5 (weight) · 9–10 June 2027`;
}
window.renderPills=renderPills;
})();
