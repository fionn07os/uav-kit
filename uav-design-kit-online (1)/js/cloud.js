/* Login gate, shared design sync, and the Files page (Supabase). Inert when js/config.js is empty. */
(function(){
const CFG=window.CLOUD_CONFIG||{};try{if(CFG.url)CFG.url=new URL(CFG.url.trim()).origin}catch(e){}CFG.key=(CFG.key||"").trim();const ON=!!(CFG.url&&CFG.key),$=id=>document.getElementById(id);
const Cloud={on:ON,sb:null,user:null,lastPush:0,remoteAt:null};
window.Cloud=Cloud;
const gate=$("gate");
if(!ON){if(gate)gate.hidden=true;document.documentElement.classList.add("local");return}
document.documentElement.classList.add("cloud");
if(gate)gate.hidden=false;

function load(src){return new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>no(new Error("Could not load "+src));document.head.appendChild(s)})}
const msg=t=>{const m=$("gmsg");if(m)m.textContent=t||""};

async function start(){
 try{
  if(!window.supabase)await load("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2");
  Cloud.sb=window.supabase.createClient(CFG.url,CFG.key);
 }catch(e){msg("Could not reach the login service. Check your internet connection.");return}
 const {data}=await Cloud.sb.auth.getSession();
 if(data&&data.session)await signedIn(data.session.user);
}
async function signedIn(user){
 Cloud.user=user;
 const {data,error}=await Cloud.sb.from("designs").select("data,updated_at,updated_by").eq("id",CFG.designId).maybeSingle();
 if(error){msg("Signed in, but the shared design could not be read: "+error.message);return}
 if(data&&data.data){
  Cloud.remoteAt=data.updated_at;
  const mine=localStorage.getItem("uavKit1"),theirs=JSON.stringify(data.data);
  if(mine!==theirs){localStorage.setItem("uavKit1",theirs);Cloud.remoteAt=data.updated_at;sessionStorage.setItem("cloudSeen",data.updated_at);if(!sessionStorage.getItem("cloudReloaded")){sessionStorage.setItem("cloudReloaded","1");location.reload();return}}
 }else if(window.Store){await push()}  // first ever sign-in: upload this browser's design as the shared one
 sessionStorage.removeItem("cloudReloaded");
 if(gate)gate.hidden=true;
 const w=$("who");if(w){w.hidden=false;w.querySelector("span").textContent=user.email;}
 status(data&&data.updated_by?`Last saved by ${data.updated_by}`:"Shared design ready");
 setInterval(check,20000);window.addEventListener("focus",check);
 window.dispatchEvent(new CustomEvent("cloud-ready"));
}
function status(t){const s=$("cstat");if(s)s.textContent=t}
async function push(){
 if(!Cloud.sb||!Cloud.user||!window.Store)return;
 const row={id:CFG.designId,data:Store.d,updated_at:new Date().toISOString(),updated_by:Cloud.user.email};
 Cloud.lastPush=Date.now();
 const {error}=await Cloud.sb.from("designs").upsert(row);
 if(error){status("Not saved to the team: "+error.message);return}
 Cloud.remoteAt=row.updated_at;status("Saved to the team "+new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"}));
}
Cloud.push=(()=>{let t;return()=>{clearTimeout(t);t=setTimeout(push,1200)}})();
async function check(){
 if(!Cloud.sb||!Cloud.user)return;
 const {data}=await Cloud.sb.from("designs").select("updated_at,updated_by").eq("id",CFG.designId).maybeSingle();
 if(data&&Cloud.remoteAt&&data.updated_at>Cloud.remoteAt&&data.updated_by!==Cloud.user.email){
  const b=$("cbanner");if(b){b.hidden=false;b.querySelector("span").textContent=data.updated_by+" saved a newer design."}
 }
}
Cloud.reload=()=>{sessionStorage.removeItem("cloudReloaded");localStorage.removeItem("uavKit1");location.reload()};
Cloud.signOut=async()=>{await Cloud.sb.auth.signOut();sessionStorage.clear();location.reload()};

const form=$("gform");
if(form)form.addEventListener("submit",async e=>{
 e.preventDefault();msg("Signing in…");
 if(!Cloud.sb){msg("Login service not loaded yet. Try again in a moment.");return}
 const {data,error}=await Cloud.sb.auth.signInWithPassword({email:$("gmail").value.trim(),password:$("gpass").value});
 if(error){msg(error.message==="Invalid login credentials"?"Wrong email or password. Accounts are created by the team admin.":error.message);return}
 msg("");await signedIn(data.user);
});
const fg=$("gforgot");
if(fg)fg.addEventListener("click",async e=>{e.preventDefault();const m=$("gmail").value.trim();if(!m){msg("Type your email above first.");return}
 if(!Cloud.sb)return;const {error}=await Cloud.sb.auth.resetPasswordForEmail(m,{redirectTo:location.origin+location.pathname});msg(error?error.message:"If that email has an account, a reset link is on its way.")});

/* ---- Files page ---- */
const FP=$("page-files");
async function listFiles(path){
 const {data,error}=await Cloud.sb.storage.from(CFG.bucket).list(path,{limit:500,sortBy:{column:"name",order:"asc"}});
 return {data:data||[],error};
}
let cwd="";
async function render(){
 if(!FP)return;
 if(!Cloud.user){FP.innerHTML=`<div class="phead"><h1>Files</h1></div><div class="card" style="margin:0 max(2vw,16px)"><p class="note">Sign in to see the team's files.</p></div>`;return}
 FP.innerHTML=`<div class="phead"><h1>Team files</h1><p class="sub">Reports, CAD, photos and anything else the team shares. Everyone signed in can see, add and delete these.</p></div>
 <div class="card" style="margin:0 max(2vw,16px) 20px"><div class="hdr"><h2 id="fpath"></h2><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="b" id="fup">Upload files</button><button class="b" id="fnew">New folder</button></div></div><input type="file" id="finp" multiple hidden><p class="note" id="fmsg" role="status"></p><div class="scroll"><table id="ftab"></table></div></div>`;
 $("fpath").textContent="/"+cwd;
 const {data,error}=await listFiles(cwd);
 const t=$("ftab");
 if(error){$("fmsg").textContent="Could not list files: "+error.message;return}
 const rows=data.filter(f=>f.name!==".keep").map(f=>({f,dir:!f.id}));
 rows.sort((a,b)=>b.dir-a.dir||a.f.name.localeCompare(b.f.name));
 t.innerHTML=`<tr><th>Name</th><th>Size</th><th>Added</th><th></th></tr>`+(cwd?`<tr><td colspan="4"><a href="#" data-up="1">↑ Up one folder</a></td></tr>`:"")+(rows.length?rows.map(({f,dir})=>`<tr><td>${dir?`<a href="#" data-dir="${U.esc(f.name)}">📁 ${U.esc(f.name)}</a>`:U.esc(f.name)}</td><td class="n">${dir?"":sz(f.metadata&&f.metadata.size)}</td><td>${dir?"":(f.created_at||"").slice(0,10)}</td><td class="n">${dir?"":`<button class="b" data-dl="${U.esc(f.name)}" style="min-height:30px">Download</button> <button class="b" data-rm="${U.esc(f.name)}" style="min-height:30px">Delete</button>`}</td></tr>`).join(""):`<tr><td colspan="4" class="note">Nothing here yet.</td></tr>`);
}
const sz=n=>!n?"":n>1e6?(n/1e6).toFixed(1)+" MB":Math.max(1,Math.round(n/1e3))+" kB";
if(FP)FP.addEventListener("click",async e=>{
 const t=e.target.closest("[data-dir],[data-up],[data-dl],[data-rm],#fup,#fnew");if(!t)return;e.preventDefault();
 const m=$("fmsg"),p=n=>(cwd?cwd+"/":"")+n;
 if(t.dataset.dir){cwd=p(t.dataset.dir);render()}
 else if(t.dataset.up){cwd=cwd.split("/").slice(0,-1).join("/");render()}
 else if(t.dataset.dl){const {data,error}=await Cloud.sb.storage.from(CFG.bucket).createSignedUrl(p(t.dataset.dl),60,{download:true});if(error)m.textContent=error.message;else location.href=data.signedUrl}
 else if(t.dataset.rm){if(!confirm("Delete "+t.dataset.rm+" for everyone?"))return;const {error}=await Cloud.sb.storage.from(CFG.bucket).remove([p(t.dataset.rm)]);if(error)m.textContent=error.message;else render()}
 else if(t.id==="fup")$("finp").click();
 else if(t.id==="fnew"){const n=prompt("Folder name");if(!n)return;const clean=n.replace(/[^\w .-]/g,"").trim();if(!clean)return;const {error}=await Cloud.sb.storage.from(CFG.bucket).upload(p(clean)+"/.keep",new Blob([""]));if(error)m.textContent=error.message;else render()}
});
if(FP)FP.addEventListener("change",async e=>{
 if(e.target.id!=="finp")return;const m=$("fmsg");let n=0;
 for(const f of e.target.files){m.textContent=`Uploading ${f.name}…`;const safe=f.name.replace(/[^\w .()-]/g,"_");const {error}=await Cloud.sb.storage.from(CFG.bucket).upload((cwd?cwd+"/":"")+safe,f,{upsert:false});if(error){m.textContent=`${f.name}: ${error.message}`;return}n++}
 render();
});
window.addEventListener("pageshow-files",render);
window.addEventListener("cloud-ready",render);

start();
})();
