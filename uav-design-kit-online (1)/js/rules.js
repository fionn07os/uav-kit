/* Rules checklist, automatic checks and key dates (2027 Payload Challenge 5 rulebook) */
(function(){
const {$,fx,esc}=U,pg=$("page-rules");
const DATES=[["2027-04-01","Notice of intent to enter (W 12)"],["2027-05-10","Drawings + report due: 30 days before flying (W 6.21, W 13)"],["2027-06-08","Practice day (G 7.2)"],["2027-06-09","Competition, 9–10 June"]];
const LIST=[
 ["Power system and safety",[
  ["motor","Motor is the 4-Max PO-3541-1070, unmodified; ESC is the 4M-HESC50AV2","W 3.3, 3.6"],
  ["prop","Fixed-pitch propeller (a gearbox is allowed)","W 3.7, 3.8"],
  ["iso","XT60-Wall isolator fitted, reachable from behind the prop arc, 100 mm or more from it, pulled out at least 25° away from the arc","G 2.5–2.8"],
  ["tag","Tag or pennant on the isolator plug","G 2.9"],
  ["spin","Spinner or rounded safety nut on the motor","G 2.11"],
  ["xt60","XT60 connector to suit the organisers' battery (negative to the pointed end)","W 3.10"],
  ["fs","Failsafe cuts the throttle on signal loss, tested","G 3.3"],
  ["rx","2.4 GHz, UK-compliant radio; any gyro can be overridden by the pilot","W 5.1, 5.4"]]],
 ["Aircraft",[
  ["fixed","Fixed wing, no rotating lifting surfaces","G 2.1"],
  ["new","Airframe built new this year; anything reused from earlier designs is identified in the report","W 1.8"],
  ["num","Team number on the upper wing, 100 mm or taller, contrasting colour","G 2.12"],
  ["opid","Space for the UK Operator ID sticker","G 2.13"],
  ["gear","Takes off from a stationary start on the runway and lands on its wheels","W 9.4, 9.14"],
  ["nojet","Nothing is dropped in flight: lands with all its parts","W 9.19"]]],
 ["Payload container",[
  ["mass400","Empty container 400 g or less","W 4.5"],
  ["rem2","Two people can remove it in under 2 minutes with basic hand tools (practise this)","W 4.2"],
  ["damp","Secured and baffled so the CG doesn't shift in flight","W 4.3"],
  ["nosurf","No moving control surfaces or servos on the container","W 4.4"],
  ["r2","Round 2 load set slightly over 2.0 kg so it doesn't round down","W 10.3"]]],
 ["Drawings and report",[
  ["views","Fully dimensioned front, side and plan views plus wing sections","W 6.4"],
  ["scale","Every sheet to scale with the scale shown; all sheets the same size, A3 to A0","W 6.5, 6.7"],
  ["areas","Plan view lists all aerodynamic surface areas","W 6.6"],
  ["mat","Materials and sizes shown; detail views of structure and control-surface travel","W 6.8, 6.9"],
  ["title","Team name and reference number in every title box","W 6.10"],
  ["pdf","Drawings as PDF, 10 sheets at most","W 6.11, 6.13"],
  ["rep","Report: 25 A4 pages at most, Arial 12, team name in header or footer, performance calcs and testing included","W 6.15–6.19"],
  ["ack","Submitted 30 days before the competition and acknowledgement received","W 6.21, 6.22"]]],
 ["Presentation and scrutineering",[
  ["pres","5-minute talk, no visual aids (samples and replica parts are allowed), several members speaking","W 8.2–8.4"],
  ["plane","The whole aircraft at the presentation (10-point penalty otherwise)","W 8.5, 8.6"],
  ["scrut","Bring to scrutineering: transmitter, prop (not fitted), isolator plug (not fitted), payload containers (not fitted)","W 7.4"]]]
];
pg.innerHTML=`
<div class="phead"><h1>Rules and key dates</h1><p class="sub">From the 2027 University and Schools Payload Challenge 5 (weight) rulebook. Read the full rulebook too; this is a working checklist, not a replacement.</p></div>
<div class="tool">
 <div class="box tin" id="ru-in"></div>
 <div class="tout">
  <div class="kpis" id="ru-k"></div>
  <div class="card"><h2>Timeline</h2><div class="timeline"><svg id="ru-tl" role="img" aria-label="Timeline to the competition"></svg></div></div>
  <div class="card"><h2>Automatic checks from your design</h2><ul class="checks" id="ru-auto"></ul></div>
  <div class="card"><div class="hdr"><h2 id="ru-ct">Checklist</h2><button type="button" class="b" id="ru-xl">Copy for Excel</button></div><div class="progrow"><div class="prog big" role="progressbar" aria-label="Checklist progress"><i id="ru-pb" style="width:0"></i></div><b id="ru-pt">0%</b></div><div id="ru-list"></div></div>
 </div>
</div>`;
U.fields($("ru-in"),[
 ["h","Numbers the checks use"],
 {k:"team.numberH",label:"Team number height on wing",unit:"mm",step:5},
 {k:"team.sheets",label:"Drawing sheets",unit:"",step:1,min:1},
 {k:"team.pages",label:"Report pages",unit:"excluding cover",step:1,min:1},
 ["p","Isolator distance comes from the isolator and prop positions in the Weight tool. Tank mass and payload come from the Tank tool."],
 ["h","Scoring (W 10)"],
 ["p","Drawings 50 + report 50 + presentation 30 + normalised flight score 100. Flight score = 30 for qualifying + (payload ÷ empty weight × 80) for round 2 (up to 2.0 kg) and round 3 (up to 4.0 kg). Penalties: 2 points per day late, 10 if the aircraft is missing from the presentation, 15 per round flown with a replacement aircraft."]
]);
const ALL=LIST.flatMap(g=>g[1]);
function render(){
 if(!pg.classList.contains("on"))return;
 const R=All(),done=Store.d.rules.done||{},n=ALL.filter(i=>done[i[0]]).length;
 const today=new Date();today.setHours(0,0,0,0);
 const days=d=>Math.ceil((new Date(d+"T00:00:00")-today)/864e5);
 const auto=Checks(R),bad=auto.filter(c=>c[0]==="bad").length;
 $("ru-k").innerHTML=[["Notice of intent",days(DATES[0][0]),"days","1 April 2027"],["Drawings + report due",days(DATES[1][0]),"days","10 May 2027","hot"],["Competition",days(DATES[3][0]),"days","9–10 June 2027"],["Checklist",`${n}/${ALL.length}`,"",`${bad} automatic check${bad===1?"":"s"} failing`,""]]
  .map(([k,v,u,s,c])=>`<div class="kpi ${c||""}"><div class="k">${k}</div><div class="v">${v}<small>${u}</small></div>${k==="Checklist"?`<div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${ALL.length}" aria-valuenow="${n}"><i style="width:${(100*n/ALL.length).toFixed(1)}%"></i></div>`:""}<div class="s">${s}</div></div>`).join("");
 const nav={tank:"Tank",weight:"Weight",aero:"Wing",power:"Propulsion",struct:"Structures",rules:"Rules"};
 $("ru-auto").innerHTML=auto.length?U.checksHTML(auto.map(([l,t,p])=>[l,`${esc(t)} <a href="#${p}">${nav[p]||""}</a>`])):U.checksHTML([["ok","Nothing failing in the numbers the tools can check."]]);
 $("ru-list").innerHTML=LIST.map(([h,items])=>`<h2 style="font-size:15px;margin:12px 0 2px">${h}</h2><ul class="rl">${items.map(([id,t,ref])=>`<li class="${done[id]?"done":""}"><input type="checkbox" id="ru-${id}" data-id="${id}" ${done[id]?"checked":""}><label for="ru-${id}"><span class="t">${esc(t)}</span></label><span class="ref">${ref}</span></li>`).join("")}</ul>`).join("");
 $("ru-ct").textContent=`Checklist: ${n} of ${ALL.length} done`;
 $("ru-pb").style.width=(100*n/ALL.length).toFixed(1)+"%";$("ru-pt").textContent=Math.round(100*n/ALL.length)+"%";
 /* timeline */
 const sv=$("ru-tl"),W=sv.clientWidth,H=sv.clientHeight;
 if(W){const t0=new Date(today.getTime()-14*864e5),t1=new Date("2027-06-30"),X=t=>24+(t-t0)/(t1-t0)*(W-48),y=H/2;
  let g=`<line x1="${X(t0)}" x2="${X(t1)}" y1="${y}" y2="${y}" stroke="var(--line)" stroke-width="6" stroke-linecap="round"/><line x1="${X(t0)}" x2="${X(today)}" y1="${y}" y2="${y}" stroke="var(--acc)" stroke-width="6" stroke-linecap="round"/>`;
  for(let m=new Date(t0.getFullYear(),t0.getMonth()+1,1);m<t1;m=new Date(m.getFullYear(),m.getMonth()+1,1))g+=`<line x1="${X(m)}" x2="${X(m)}" y1="${y+6}" y2="${y+12}" stroke="var(--mute)"/>${W>560?`<text class="m" x="${X(m)+3}" y="${y+24}">${m.toLocaleString("en-GB",{month:"short"})}</text>`:""}`;
  const DY=[-18,44,-38,62];[0,1,3,2].map(i=>[DATES[i],i]).forEach(([[d,l],i])=>{const x=X(new Date(d+"T00:00:00"));g+=`<circle cx="${x}" cy="${y}" r="${i===3?8:i===2?5:7}" fill="${i===3?"var(--acc)":"var(--panel)"}" stroke="var(--ink)" stroke-width="2"/><line x1="${x}" x2="${x}" y1="${y+(DY[i]<0?-8:8)}" y2="${y+DY[i]+(DY[i]<0?4:-12)}" stroke="var(--mute)"/><text x="${Math.min(Math.max(x,70),W-70)}" y="${y+DY[i]}" text-anchor="middle">${W<560?d.slice(5):esc(l.split(" (")[0].split(":")[0])}</text>`});
  g+=`<circle cx="${X(today)}" cy="${y}" r="6" fill="var(--acc)" stroke="var(--panel)" stroke-width="2"/><text x="${X(today)}" y="${y-18}" text-anchor="${X(today)<80?"start":"middle"}" style="fill:var(--acc);font-weight:600">today</text>`;
  sv.innerHTML=g}
}
$("ru-list").addEventListener("change",e=>{const c=e.target.closest("[data-id]");if(!c)return;const d={...(Store.d.rules.done||{})};d[c.dataset.id]=c.checked?1:0;Store.set("rules.done",d)});
$("ru-xl").addEventListener("click",()=>{const d=Store.d.rules.done||{};U.copyRows([["Section","Item","Rule","Done"],...LIST.flatMap(([h,it])=>it.map(([id,t,r])=>[h,t,r,d[id]?"TRUE":"FALSE"])),[],["Key dates"],...DATES.map(([d,l])=>[d,l])],"Checklist")});
window.addEventListener("store",render);window.addEventListener("pageshow-rules",render);
new ResizeObserver(render).observe($("ru-tl"));
})();
