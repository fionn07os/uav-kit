/* Hash routing between tools */
(function(){
const pages=["overview","weight","tank","aero","power","struct","rules","files"];
function show(){
 const id=pages.includes(location.hash.slice(1))?location.hash.slice(1):"overview";
 for(const p of pages)document.getElementById("page-"+p).classList.toggle("on",p===id);
 for(const a of document.querySelectorAll(".nav a"))a.toggleAttribute("aria-current",a.getAttribute("href")==="#"+id),a.getAttribute("href")==="#"+id&&a.setAttribute("aria-current","page");
 document.title=(document.querySelector(`.nav a[href="#${id}"]`)?.textContent||"Overview")+" · UAV Design Kit";
 window.dispatchEvent(new Event("pageshow-"+id));
 window.scrollTo(0,0);
}
window.addEventListener("hashchange",show);
U.$("clipx").addEventListener("click",()=>{U.$("clip").hidden=true});
show();renderPills();
})();
