/* Pure calculations shared by all tools. Units: mm and g in the store, SI inside. */
(function(){
const PI=Math.PI,g0=9.81,rho=1.225;
const C={rho,g0};

/* Approximate section data near Re 200k-300k. Check against XFLR5 or airfoiltools polars for your Re. */
C.FOILS={
 "NACA 2412":{clmax:1.45,cd0:0.0095,cm:-0.05,naca:"2412"},
 "NACA 4412":{clmax:1.55,cd0:0.0105,cm:-0.10,naca:"4412"},
 "NACA 6412":{clmax:1.65,cd0:0.0115,cm:-0.14,naca:"6412"},
 "NACA 0012":{clmax:1.20,cd0:0.0090,cm:0,naca:"0012"},
 "Clark Y":{clmax:1.45,cd0:0.0105,cm:-0.08},
 "SD7062":{clmax:1.45,cd0:0.0110,cm:-0.09},
 "Eppler E423":{clmax:1.85,cd0:0.0140,cm:-0.23},
 "Selig S1223":{clmax:2.10,cd0:0.0180,cm:-0.27}
};
/* Typical values for a first pass; replace with your Granta / supplier data. sigma in MPa, E in GPa, rho in kg/m3 */
C.MATS={
 "CFRP pultruded tube/strip":{st:1200,sc:700,E:120,rho:1550},
 "Bamboo (along grain)":{st:150,sc:55,E:17,rho:700},
 "Spruce":{st:75,sc:38,E:10,rho:450},
 "Balsa, medium 160 kg/m³":{st:14,sc:11,E:3.5,rho:160},
 "Birch plywood":{st:45,sc:35,E:9,rho:680},
 "Glass/epoxy, woven hand lay-up":{st:250,sc:200,E:18,rho:1600},
 "Aluminium 6061-T6":{st:240,sc:240,E:69,rho:2700}
};

/* ---------- geometry + aero ---------- */
C.geom=D=>{
 const G=D.geom,b=G.wSpan/1000,cr=G.wRoot/1000,ct=G.wTip/1000,lam=ct/cr;
 const S=b*(cr+ct)/2,AR=b*b/S,mac=2/3*cr*(1+lam+lam*lam)/(1+lam),ymac=b/6*(1+2*lam)/(1+lam);
 const xLEroot=G.wQC/1000-cr/4,xLEmac=G.wQC/1000-mac/4;          /* straight quarter-chord line */
 const Sh=G.hSpan*G.hChord/1e6,hLE=(G.hTE-G.hChord)/1000,xach=hLE+G.hChord/4000;
 const Sv=G.vH*(G.vRoot+G.vTip)/2/1e6,xacv=G.hTE/1000-(G.vRoot+G.vTip)/2000*0.75;
 const lt=xach-G.wQC/1000,lv=xacv-G.wQC/1000;
 const Vh=Sh*lt/(S*mac),Vv=Sv*lv/(S*b);
 const ARh=(G.hSpan/1000)**2/Sh;
 const Sail=2*(G.ailS*b/2)*((cr+ct)/2)*G.ailC,Selev=Sh*G.elevC,Srud=Sv*G.rudC;
 return {b,cr,ct,lam,S,AR,mac,ymac,xLEroot,xLEmac,Sh,Sv,hLE,xach,lt,lv,Vh,Vv,ARh,Sail,Selev,Srud,len:G.fusLen/1000};
};
const slope=AR=>2*PI*AR/(2+Math.sqrt(AR*AR+4));                    /* per rad, Helmbold */
C.aero=(D,massKg,cgX_mm,prop)=>{
 const A=D.aero,G=C.geom(D),W=massKg*g0;
 const aw=slope(G.AR),at=slope(G.ARh),deda=2*aw/(PI*G.AR);
 const hn=0.25+A.etaT*G.Vh*(at/aw)*(1-deda);                       /* NP as fraction of MAC from MAC LE */
 const xnp=G.xLEmac+hn*G.mac,xcg=cgX_mm/1000,SM=(xnp-xcg)/G.mac;
 const e=Math.min(0.95,Math.max(0.5,1.78*(1-0.045*G.AR**0.68)-0.64)),k=1/(PI*e*G.AR);
 const CD0=A.cd0+0.009*(G.Sh+G.Sv)/G.S+A.dCD0;
 const CLmax=A.clmax*A.clmaxF;
 const Vs=Math.sqrt(2*W/(rho*G.S*CLmax)),Vto=1.2*Vs;
 const drag=V=>{const q=0.5*rho*V*V;return q*G.S*CD0+k*W*W/(q*G.S)};
 const Vmd=Math.sqrt(2*W/(rho*G.S))*Math.pow(k/CD0,0.25),LDmax=1/(2*Math.sqrt(k*CD0));
 const Vmp=Vmd*0.76;
 const T=V=>prop?(prop.TV?prop.TV(V):Math.max(0,prop.T0N*(1-V/prop.Vp))):0;
 let Vmax=NaN,RC=0,VRC=NaN;
 for(let V=Vs;V<80;V+=0.1){const ex=T(V)-drag(V);if(ex*V/W>RC){RC=ex*V/W;VRC=V}if(ex<0&&V>Vmd){Vmax=V;break}}
 const Vc=Math.max(Vs*A.cruiseF,Vmd);
 /* ground run: average acceleration at 0.7 Vto */
 const V7=0.7*Vto,q7=0.5*rho*V7*V7,L7=q7*G.S*A.clGround,D7=q7*G.S*(CD0+k*A.clGround**2);
 const acc=(T(V7)-D7-A.mu*(W-L7))/(massKg),sTO=acc>0?Vto*Vto/(2*acc):Infinity;
 const ph=A.bank*PI/180,n=1/Math.cos(ph),Vturn=Math.max(Vc,Vs*Math.sqrt(n)*1.15),Rturn=Vturn*Vturn/(g0*Math.tan(ph));
 const Pcruise=drag(Vc)*Vc;
 return {G,W,aw,at,deda,hn,xnp,xcg,SM,e,k,CD0,CLmax,Vs,Vto,Vmd,Vmp,LDmax,Vmax,RC,VRC,Vc,sTO,acc,n,Vturn,Rturn,Pcruise,drag,T};
};

/* ---------- propulsion: motor + fixed-pitch prop, calibrated to 4-Max's 3S figures ----------
   Thrust and power coefficients fall with advance ratio J = V/(nD). The curve shape is APC's published data for the
   12x6E (PER3_12x6E, 8000 rpm), normalised to its zero-thrust point J0 = 0.643 = 1.29 x p/D, and scaled to other
   props by their p/D. At each airspeed the motor speed is re-solved, so rpm rises as the prop unloads. */
const PX=[0,.0690,.1379,.2069,.2758,.3448,.4137,.4827,.5516,.6206,.6897,.7585,.8276,.8965,.9655,1];
const PCT=[1,.9658,.9262,.8813,.8299,.7733,.7102,.6406,.5647,.4834,.3989,.3112,.2214,.1316,.0439,0];
const PCP=[1,1.0189,1.0315,1.0410,1.0379,1.0284,1.0032,.9653,.9117,.8423,.7571,.6593,.5489,.4259,.2934,.2240];
const lerp=(xs,ys,x)=>{if(x<=0)return ys[0];if(x>=1)return ys.at(-1)+(x-1)*(ys.at(-1)-ys.at(-2))/(xs.at(-1)-xs.at(-2));let i=1;while(xs[i]<x)i++;const t=(x-xs[i-1])/(xs[i]-xs[i-1]);return ys[i-1]+t*(ys[i]-ys[i-1])};
C.JZ=1.2;   /* default zero-thrust J ÷ (p/D): APC's data gives 1.29, wind-tunnel tests of E props tend to land a little lower */
C.propCurve=x=>({ct:lerp(PX,PCT,x),cp:Math.max(0.05,lerp(PX,PCP,x))});
C.propAt=(P,dia,pitch,Va,thr=1)=>{
 const D=dia*0.0254,pd=pitch/dia,Ct=P.ct0*Math.pow(pd/0.5,0.3),Cp=P.cp0*(pd/0.5),J0=(P.jz||C.JZ)*pd;
 const kr=P.Kv*2*PI/60,V=P.V*thr;let lo=1,hi=V*kr,w=0,f;
 for(let i=0;i<60;i++){w=(lo+hi)/2;const n=w/2/PI;f=C.propCurve(Va/(n*D)/J0);const Pw=Cp*f.cp*rho*n**3*D**5,I=P.I0+Pw/w*kr;if(w>kr*(V-I*P.R))hi=w;else lo=w}
 const n=w/2/PI;f=C.propCurve(Va/(n*D)/J0);
 const Psh=Cp*f.cp*rho*n**3*D**5,I=P.I0+Psh/w*kr,TN=Ct*f.ct*rho*n*n*D**4;
 return {n,rpm:n*60,J:Va/(n*D),J0,I,Psh,TN,Ct:Ct*f.ct,Cp:Cp*f.cp};
};
C.prop=(P,dia,pitch,thr=1)=>{
 const D=dia*0.0254,pd=pitch/dia,Ct=P.ct0*Math.pow(pd/0.5,0.3),Cp=P.cp0*(pd/0.5);
 const s=C.propAt(P,dia,pitch,0,thr),n=s.n,w=2*PI*n,kr=P.Kv*2*PI/60;
 const Psh=s.Psh,I=s.I,T0N=s.TN;
 /* thrust against airspeed, tabulated every 0.5 m/s and interpolated */
 const tab=[];let Vz=NaN;
 for(let v=0;v<=60;v+=0.5){const r=C.propAt(P,dia,pitch,v,thr);tab.push(Math.max(0,r.TN));if(r.TN<=0&&!Number.isFinite(Vz)){Vz=v;break}}
 const TV=v=>{if(v<=0)return tab[0];const i=Math.floor(v/0.5);if(i>=tab.length-1)return 0;const t=v/0.5-i;return tab[i]+t*(tab[i+1]-tab[i])};
 return {rpm:n*60,I,Pin:P.V*I,Psh,T0N,T0g:T0N/g0*1000,Vp:n*pitch*0.0254,Vz,TV,Ct,Cp,w,kr};
};
C.PROPS=[[10,5],[10,7],[11,5.5],[11,7],[12,6],[12,8],[13,6.5],[13,8],[14,7]];
C.MEASURED={"11x5.5":[1535,29],"12x6":[2040,33.5],"13x6.5":[2100,44]};

/* ---------- mass, CG, score ---------- */
C.items=D=>{
 const G=C.geom(D),M=D.mass,Gm=D.geom;
 return M.items.map(it=>{
  if(!it.auto)return {...it};
  if(it.auto==="wing")return {...it,g:G.S*M.wingAreal,x:(G.xLEmac+0.42*G.mac)*1000};
  if(it.auto==="tail"){const mh=G.Sh*M.tailAreal,mv=G.Sv*M.tailAreal;return {...it,g:mh+mv,x:((G.hLE*1000+0.45*Gm.hChord)*mh+(Gm.hTE-0.5*(Gm.vRoot+Gm.vTip)/2)*mv)/Math.max(1e-9,mh+mv)}}
  if(it.auto==="rod")return {...it,g:Gm.fusLen/1000*M.rodLin,x:(40+Gm.fusLen)/2};
  return {...it};
 });
};
const fl100=g=>Math.floor(g/100+1e-9)*100;
C.mass=D=>{
 const its=C.items(D),T=D.tankOut;
 const m=its.reduce((s,i)=>s+(+i.g||0),0),mx=its.reduce((s,i)=>s+(+i.g||0)*(+i.x||0),0);
 const empty=m,emptyR=Math.ceil(empty/10-1e-9)*10,cg=mx/Math.max(1,m);
 const p3=T?T.total*1000:4000,tankX=T?T.xc:500,tankDry=T?T.dry:350;
 const p2=D.mass.r2*1000;
 const cnt2=Math.min(fl100(p2),2000),cnt3=Math.min(fl100(p3),4000);
 const s2=cnt2/emptyR*80,s3=cnt3/emptyR*80,flight=30+s2+s3;
 const cgFull=(mx+p3*tankX)/(m+p3),cgR2=(mx+p2*tankX)/(m+p2);
 const bat=its.find(i=>i.id==="battery");
 const batX=bat?(D.mass.cgTarget*m-(mx-bat.g*bat.x))/bat.g:NaN;
 const dScore10=-(cnt2+cnt3)*80/(emptyR*emptyR)*10;
 return {its,empty,emptyR,cg,p2,p3,cnt2,cnt3,s2,s3,flight,cgFull,cgR2,batX,dScore10,tankX,tankDry,gross:(m+p3)/1000};
};
C.score=(emptyG,p2,p3)=>30+Math.min(fl100(p2),2000)/emptyG*80+Math.min(fl100(p3),4000)/emptyG*80;

/* ---------- structures ---------- */
C.section=S=>{
 const mm=1e-3;let I,c,A;
 if(S.type==="tube"){const o=S.od*mm,i=Math.max(0,S.od-2*S.wall)*mm;I=PI/64*(o**4-i**4);c=o/2;A=PI/4*(o*o-i*i)}
 else if(S.type==="rect"){I=S.w*mm*(S.h*mm)**3/12;c=S.h*mm/2;A=S.w*S.h*mm*mm}
 else {const w=S.capW*mm,t=S.capT*mm,h=S.h*mm;I=2*(w*t**3/12+w*t*(h/2-t/2)**2);c=h/2;A=2*w*t}
 return {I:I*S.nSpar,c,A:A*S.nSpar};
};
C.struct=(D,grossKg,wingKg)=>{
 const G=C.geom(D),S=D.struct,mat=C.MATS[S.mat]||C.MATS["CFRP pultruded tube/strip"];
 const nU=S.nLim*S.sf,half=G.b/2,N=200;
 const L=nU*grossKg*g0,Wr=S.relief?nU*wingKg*g0:0;               /* total lift, wing weight relief */
 const ch=y=>G.cr+(G.ct-G.cr)*(y/half);
 const w=[],ys=[];
 for(let i=0;i<=N;i++){const y=half*i/N,el=4*L/(PI*G.b)*Math.sqrt(Math.max(0,1-(y/half)**2)),tr=L*ch(y)/G.S;
  ys.push(y);w.push((el+tr)/2-Wr*ch(y)/G.S)}
 const V=new Array(N+1).fill(0),M=new Array(N+1).fill(0),dy=half/N;
 for(let i=N-1;i>=0;i--){V[i]=V[i+1]+(w[i]+w[i+1])/2*dy;M[i]=M[i+1]+(V[i]+V[i+1])/2*dy}
 const sec=C.section(S),sig=M[0]*sec.c/sec.I/1e6;
 const SFc=mat.sc/sig,SFt=mat.st/sig;
 /* tip deflection at limit load (= ultimate / sf), constant section */
 const EI=mat.E*1e9*sec.I;let th=0,de=0;
 for(let i=0;i<N;i++){th+=M[i]/S.sf/EI*dy;de+=th*dy}
 const sparKg=sec.A*mat.rho*G.b;
 const nPos=V2=>0.5*rho*V2*V2*G.S*D.aero.clmax*D.aero.clmaxF/(grossKg*g0);
 const Va=Math.sqrt(S.nLim)*Math.sqrt(2*grossKg*g0/(rho*G.S*D.aero.clmax*D.aero.clmaxF));
 return {nU,L,ys,w,V,M,sec,sig,SFc,SFt,mat,tip:de,sparKg,nPos,Va,Mroot:M[0],Vroot:V[0]};
};

/* ---------- NACA 4-digit coordinates (x 0..1, upper TE->LE then lower LE->TE) ---------- */
C.naca=(code,m=60)=>{
 const mm=+code[0]/100,p=+code[1]/10,t=+code.slice(2)/100,up=[],lo=[];
 for(let i=0;i<=m;i++){const x=(1-Math.cos(PI*i/m))/2,yt=5*t*(0.2969*Math.sqrt(x)-0.126*x-0.3516*x*x+0.2843*x**3-0.1015*x**4);
  let yc=0,dyc=0;if(mm>0){if(x<p){yc=mm/p**2*(2*p*x-x*x);dyc=2*mm/p**2*(p-x)}else{yc=mm/(1-p)**2*(1-2*p+2*p*x-x*x);dyc=2*mm/(1-p)**2*(p-x)}}
  const th=Math.atan(dyc);up.push([x-yt*Math.sin(th),yc+yt*Math.cos(th)]);lo.push([x+yt*Math.sin(th),yc-yt*Math.cos(th)])}
 return up.reverse().concat(lo.slice(1));
};
/* Selig .dat text -> points (x 0..1) */
C.parseDat=txt=>{const pts=[];for(const l of String(txt).split(/\r?\n/)){const m=l.trim().split(/\s+/).map(Number);if(m.length>=2&&m.every(Number.isFinite)&&Math.abs(m[0])<=1.01&&Math.abs(m[1])<0.5)pts.push([m[0],m[1]])}return pts.length>10?pts:null};
C.coords=D=>{const f=C.FOILS[D.aero.foil];const dat=C.parseDat(D.draw.dat);if(dat)return {pts:dat,name:"pasted coordinates"};if(f&&f.naca)return {pts:C.naca(f.naca),name:D.aero.foil};return {pts:C.naca("2412"),name:"NACA 2412 (paste coordinates for "+D.aero.foil+")"}};
window.C=C;
})();
