/* Shared design numbers + helpers used by every tool. */
(function(){
const DEF={
 team:{name:"BeanBag",ref:"PC5-2027-01",drawnBy:"",numberH:100,sheets:6,pages:20},
 geom:{fusLen:1500,rodD:20,propX:-10,
  wSpan:2000,wRoot:250,wTip:250,wQC:500,wY:18,wDih:2,ailC:0.25,ailS:0.40,
  hSpan:500,hChord:150,hTE:1500,elevC:0.35,
  vH:200,vRoot:180,vTip:120,rudC:0.40,tail:"T-tail"},
 aero:{foil:"NACA 2412",clmax:1.45,cd0:0.0095,cm:-0.05,dCD0:0.025,clmaxF:0.9,etaT:0.95,cruiseF:1.5,bank:45,mu:0.08,clGround:0.4,clmin:-0.6},
 prop:{dia:12,pitch:6,V:11.1,R:0.096,Kv:1070,I0:1.3,ct0:0.094,cp0:0.032,toSec:30,flightMin:3,usable:0.8,etaP:0.55,etaM:0.8,jz:1.2},
 mass:{wingAreal:900,tailAreal:600,rodLin:120,cgTarget:500,r2:2.05,
  items:[
   {id:"motor",name:"Motor PO-3541-1070",g:127,x:20,fixed:1},
   {id:"prop",name:"Propeller APC 12×6E",g:33,x:-10,fixed:1},
   {id:"spinner",name:"Spinner / safety nut",g:12,x:-22,fixed:1},
   {id:"mount",name:"Motor mount / firewall",g:20,x:42},
   {id:"esc",name:"ESC 4M-HESC50AV2 (weigh yours)",g:45,x:80,fixed:1},
   {id:"battery",name:"Battery PPL-60C3S-2200",g:170,x:160,fixed:1},
   {id:"isolator",name:"XT60-Wall isolator + tag",g:12,x:240,fixed:1},
   {id:"rx",name:"Receiver",g:10,x:300},
   {id:"wiring",name:"Wiring and connectors",g:35,x:220},
   {id:"servoA",name:"Aileron servos ×2",g:18,x:560},
   {id:"servoT",name:"Tail servos ×2",g:18,x:1380},
   {id:"gearM",name:"Main undercarriage",g:70,x:470},
   {id:"gearT",name:"Tail skid / wheel",g:12,x:1470},
   {id:"tankMount",name:"Tank mount (stays on airframe)",g:20,x:500},
   {id:"wing",name:"Wing structure",auto:"wing"},
   {id:"tail",name:"Tailplane + fin",auto:"tail"},
   {id:"rod",name:"Fuselage rod",auto:"rod"}]},
 struct:{nLim:3,nNeg:-1.5,sf:1.5,mat:"CFRP pultruded tube/strip",type:"tube",od:12,wall:1,w:10,h:12,capW:12,capT:2,nSpar:1,relief:1,Vd:32},
 draw:{sheet:"ga",scale:0,dat:"",sparPct:0.28,sheetNo:1},
 rules:{done:{}},
 tankOut:null
};
const KEY="uavKit1";
const clone=o=>JSON.parse(JSON.stringify(o));
function merge(a,b){for(const k in b){if(b[k]&&typeof b[k]==="object"&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==="object"&&!Array.isArray(a[k]))merge(a[k],b[k]);else a[k]=b[k]}return a}
let d=clone(DEF);
try{const j=JSON.parse(localStorage.getItem(KEY)||"null");if(j)d=merge(d,j);if(d.team&&d.team.name==="Your team")d.team.name="BeanBag"}catch(e){}
let tm=0;
const Store={
 get d(){return d},DEF,
 get(p){return p.split(".").reduce((o,k)=>o==null?o:o[k],d)},
 set(p,v,silent){const ks=p.split(".");let o=d;for(let i=0;i<ks.length-1;i++)o=o[ks[i]]=o[ks[i]]||{};o[ks.at(-1)]=v;Store.save();if(!silent)Store.emit(p)},
 save(){clearTimeout(tm);tm=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}if(window.Cloud&&Cloud.on&&Cloud.user)Cloud.push()},150)},
 emit(p){window.dispatchEvent(new CustomEvent("store",{detail:p}))},
 reset(section){d[section]=clone(DEF[section]);Store.save();Store.emit(section)},
 resetAll(){d=clone(DEF);Store.save();Store.emit("*")}
};
window.Store=Store;

/* ---- helpers ---- */
const U={};
U.$=id=>document.getElementById(id);
U.fx=(x,dp=0)=>Number.isFinite(x)?x.toLocaleString("en-GB",{minimumFractionDigits:dp,maximumFractionDigits:dp}):"–";
U.esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
U.nice=v=>{if(!(v>0))return 1;const p=10**Math.floor(Math.log10(v)),m=v/p;return (m<=1?1:m<=2?2:m<=5?5:10)*p};
U.toast=m=>{const t=U.$("toast");if(!t)return;t.textContent=m;t.hidden=false;clearTimeout(U._tt);U._tt=setTimeout(()=>t.hidden=true,5000)};

/* fields: spec items are ["h","Heading"] or {k,label,unit,step,min,max,range:[a,b],opts:[[v,label]],type,hint} */
U.fields=(el,spec,onAfter)=>{
 el.innerHTML=spec.map(f=>{
  if(Array.isArray(f))return f[0]==="h"?`<h3>${f[1]}</h3>`:`<p class="note" style="margin:4px 0 8px">${f[1]}</p>`;
  const id="f-"+f.k.replace(/\./g,"-"),lab=`<label for="${id}">${f.label}${f.unit?` <span>${f.unit}</span>`:""}</label>`;
  if(f.opts)return `<div class="ctl">${lab}<select id="${id}" data-k="${f.k}" style="grid-column:1/-1">${f.opts.map(o=>`<option value="${U.esc(o[0])}">${U.esc(o[1])}</option>`).join("")}</select></div>`;
  if(f.type==="text")return `<div class="ctl">${lab}<input type="text" id="${id}" data-k="${f.k}" style="grid-column:1/-1"></div>`;
  if(f.type==="check")return `<label class="chk"><input type="checkbox" id="${id}" data-k="${f.k}"> ${f.label}</label>`;
  const num=`<input type="number" id="${id}" data-k="${f.k}" step="${f.step??1}"${f.min!=null?` min="${f.min}"`:""}${f.max!=null?` max="${f.max}"`:""}>`;
  if(f.range)return `<div class="ctl">${lab}<input type="range" data-r="${f.k}" min="${f.range[0]}" max="${f.range[1]}" step="${f.step??1}" aria-label="${U.esc(f.label)} slider">${num}</div>`;
  return `<div class="ctl n">${lab}${num}</div>`;
 }).join("");
 U.sync(el);
 el.addEventListener("input",e=>{
  const t=e.target,k=t.dataset.k||t.dataset.r;if(!k)return;
  let v;
  if(t.type==="checkbox")v=t.checked?1:0;
  else if(t.type==="number"||t.type==="range"){v=parseFloat(t.value);if(!Number.isFinite(v))return}
  else v=t.value;
  Store.set(k,v);
  if(t.dataset.r){const n=el.querySelector(`[data-k="${k}"]`);if(n)n.value=v}
  else{const r=el.querySelector(`[data-r="${k}"]`);if(r)r.value=v}
  if(onAfter)onAfter(k,v);
 });
 el.addEventListener("change",()=>U.sync(el));
};
U.sync=el=>{
 for(const n of el.querySelectorAll("[data-k],[data-r]")){
  if(n===document.activeElement)continue;
  const v=Store.get(n.dataset.k||n.dataset.r);
  if(n.type==="checkbox")n.checked=!!v;else if(v!=null)n.value=v;
 }
};

/* chart: draws into an <svg> at its real pixel size */
U.chart=(svg,o)=>{
 const W=svg.clientWidth,H=svg.clientHeight;if(!W)return null;
 const narrow=W<520,ml=narrow?46:58,mr=o.y2?(narrow?46:58):18,mt=22,mb=40;
 const xr=o.x,yr=o.y,X=v=>ml+(v-xr.min)/(xr.max-xr.min)*(W-ml-mr),Y=v=>mt+(1-(v-yr.min)/(yr.max-yr.min))*(H-mt-mb);
 const Y2=o.y2?v=>mt+(1-(v-o.y2.min)/(o.y2.max-o.y2.min))*(H-mt-mb):Y;
 const ticks=(r,n)=>{const st=U.nice((r.max-r.min)/n),a=[];for(let v=Math.ceil(r.min/st-1e-9)*st;v<=r.max+1e-9;v+=st)a.push(+v.toFixed(10));return a};
 let g=`<defs><clipPath id="${svg.id}-cp"><rect x="${ml}" y="${mt-2}" width="${W-ml-mr}" height="${H-mt-mb+4}"/></clipPath></defs>`;
 for(const b of o.bands||[])g+=`<rect x="${X(Math.max(b.x0,xr.min))}" y="${mt}" width="${Math.max(0,X(Math.min(b.x1,xr.max))-X(Math.max(b.x0,xr.min)))}" height="${H-mt-mb}" fill="${b.col||"color-mix(in srgb,var(--bad) 12%,transparent)"}"/>`;
 for(const v of ticks(yr,narrow?4:5))g+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-dasharray="1 5" stroke-linecap="round" opacity=".9"/><text class="m" x="${ml-6}" y="${Y(v)+4}" text-anchor="end">${U.fx(v,Math.abs(v)<10&&v%1?1:0)}</text>`;
 if(o.y2)for(const v of ticks(o.y2,narrow?4:5))g+=`<text class="m" x="${W-mr+6}" y="${Y2(v)+4}">${U.fx(v,Math.abs(v)<10&&v%1?1:0)}</text>`;
 const xt=ticks(xr,narrow?4:7);for(const v of xt)g+=`<text class="m" x="${X(v)}" y="${H-mb+18}" text-anchor="middle">${U.fx(v,Math.abs(v)<10&&v%1?1:0)}</text>`;
 g+=`<text class="m" x="${(ml+W-mr)/2}" y="${H-6}" text-anchor="middle">${o.x.label||""}</text>`;
 g+=`<text class="m" x="${ml}" y="${mt-8}">${o.y.label||""}</text>`;
 if(o.y2)g+=`<text class="m" x="${W-mr+4}" y="${mt-8}" text-anchor="end">${o.y2.label||""}</text>`;
 g+=`<g clip-path="url(#${svg.id}-cp)">`;
 if(yr.min<0&&yr.max>0)g+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--mute)"/>`;
 for(const h of o.hlines||[])g+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(h.y)}" y2="${Y(h.y)}" stroke="${h.col||"var(--ink)"}" stroke-dasharray="${h.dash||"5 4"}"/>`;
 for(const v of o.vlines||[])g+=`<line x1="${X(v.x)}" x2="${X(v.x)}" y1="${mt}" y2="${H-mb}" stroke="${v.col||"var(--ink)"}" stroke-dasharray="${v.dash||"5 4"}"/>`;
 for(const s of o.series){
  const yf=s.axis==="y2"?Y2:Y,pts=s.pts.filter(p=>Number.isFinite(p[1])).map(p=>`${X(p[0]).toFixed(1)},${yf(p[1]).toFixed(1)}`).join(" ");
  if(s.fill)g+=`<polygon points="${X(s.pts[0][0])},${yf(Math.max(yr.min,0))} ${pts} ${X(s.pts.at(-1)[0])},${yf(Math.max(yr.min,0))}" fill="${s.fill}"/>`;
  g+=`<polyline fill="none" stroke="${s.col}" stroke-width="${s.w||2.6}" stroke-linecap="round" ${s.dash?`stroke-dasharray="${s.dash}"`:""} stroke-linejoin="round" points="${pts}"/>`;
 }
 g+=`</g>`;
 for(const h of o.hlines||[])if(h.label)g+=`<text x="${W-mr-4}" y="${Y(h.y)-6}" text-anchor="end" style="fill:${h.col||"var(--ink)"}">${h.label}</text>`;
 for(const v of o.vlines||[])if(v.label)g+=`<text x="${X(v.x)+4}" y="${mt+12+(v.dy||0)}" style="fill:${v.col||"var(--ink)"}">${v.label}</text>`;
 for(const s of o.series)if(s.label&&s.pts.length){const yf=s.axis==="y2"?Y2:Y,p=s.pts[Math.floor(s.pts.length*(s.lpos??0.85))];if(p&&Number.isFinite(p[1]))g+=`<text x="${X(p[0])}" y="${yf(p[1])+(s.lb?18:-8)}" text-anchor="middle" style="fill:${s.col}">${s.label}</text>`}
 for(const m of o.marks||[]){if(!(m.x>=xr.min&&m.x<=xr.max))continue;const yf=m.axis==="y2"?Y2:Y;const x=X(m.x),y=yf(Math.min(Math.max(m.y,yr.min),yr.max));
  g+=m.ring?`<circle cx="${x}" cy="${y}" r="6" fill="var(--panel)" stroke="var(--ink)" stroke-width="2"/>`:`<circle cx="${x}" cy="${y}" r="6.5" fill="${m.col||"var(--acc)"}" stroke="var(--panel)" stroke-width="2"/>`;
  if(m.label){const right=m.left?false:x<W-140;g+=`<text x="${x+(right?10:-10)}" y="${y+(m.below?20:-10)}" text-anchor="${right?"start":"end"}">${m.label}</text>`}}
 svg.innerHTML=g;return {X,Y,Y2};
};

/* clipboard for Excel */
U.copyRows=async(rows,label)=>{
 const tsv=rows.map(r=>r.map(v=>v==null?"":String(v)).join("\t")).join("\r\n");
 const html=`<table>${rows.map(r=>`<tr>${r.map(v=>`<td>${U.esc(v??"")}</td>`).join("")}</tr>`).join("")}</table>`;
 try{
  if(window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write)await navigator.clipboard.write([new ClipboardItem({"text/plain":new Blob([tsv],{type:"text/plain"}),"text/html":new Blob([html],{type:"text/html"})})]);
  else await navigator.clipboard.writeText(tsv);
  U.toast(`${label} copied. Click a cell in Excel and paste (Ctrl+V).`);
 }catch(e){
  try{await navigator.clipboard.writeText(tsv);U.toast(`${label} copied. Click a cell in Excel and paste (Ctrl+V).`)}
  catch(e2){U.$("cliptxt").value=tsv;U.$("clip").hidden=false;U.$("cliptxt").focus();U.$("cliptxt").select()}
 }
};
/* downloads: the hosted page's downloads capability, else a normal link */
U.DL=null;
try{if(window.claude&&window.claude.use)window.claude.use("downloads").then(x=>{U.DL=x},()=>{})}catch(e){}
U.save=async(name,data,mime)=>{
 const blob=data instanceof Blob?data:new Blob([data],{type:mime||"application/octet-stream"});
 if(U.DL){try{await U.DL.save({filename:name,data:blob});U.toast("Saved "+name+".")}catch(e){U.toast(e&&e.code==="declined"?"Download cancelled.":"Saving isn't available in this view.")}return}
 if(window.claude){U.toast("Saving isn't available in this view. Open the downloaded site in a browser instead.");return}
 const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);U.toast("Downloaded "+name+".");
};
U.checksHTML=list=>{const col={bad:"var(--bad)",warn:"var(--warn)",ok:"var(--ok)"};return list.map(([k,t])=>`<li class="${k}" style="--c:${col[k]}">${t}</li>`).join("")};
window.U=U;
})();
