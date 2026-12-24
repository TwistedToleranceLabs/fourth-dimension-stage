
"use strict";
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const nav=$("#menu"),toggle=$(".menu");
toggle.onclick=()=>{nav.showModal();toggle.setAttribute("aria-expanded","true")};
nav.onclose=()=>toggle.setAttribute("aria-expanded","false");
nav.querySelector("nav").onclick=()=>nav.close();
matchMedia("(min-width:901px)").onchange=()=>nav.close();
all("dialog").forEach(d=>d.onclick=e=>{if(e.target!==d)return;const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()});
const slides=all(".slide"),tabs=all(".tabs button"),cover=$(".cover");
if(cover){
 let i=0,start;
 function scene(n,focus=false){
   i=(n+slides.length)%slides.length;
   const t=slides[i].querySelector("template");
   if(t)t.replaceWith(t.content.cloneNode(true));
   slides.forEach((s,j)=>{s.hidden=s.inert=i!==j;tabs[j].setAttribute("aria-pressed",String(i===j))});
   if(focus)tabs[i].focus({preventScroll:true});
 }
 tabs.forEach((b,k)=>b.onclick=()=>scene(k));
 all(".moves button").forEach((b,k)=>b.onclick=()=>scene(i+(k?1:-1)));
 $(".tabs").onkeydown=e=>{if(["ArrowLeft","ArrowRight","Home","End"].includes(e.key)){e.preventDefault();scene(({ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:slides.length-1})[e.key],true)}};
 cover.addEventListener("touchstart",e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 cover.addEventListener("touchend",e=>{if(!start||e.target.closest("button,a"))return;const d=e.changedTouches[0],x=d.clientX-start.clientX;if(Math.abs(x)>55&&Math.abs(x)>1.7*Math.abs(d.clientY-start.clientY))scene(i+(x<0?1:-1));start=null},{passive:true});
}
const clips=[
 ["ensemble","ensemble","Dancers step together under red and blue light, then open their arms across the stage."],
 ["shadow","shadow","From floor level, the dancers’ shadows stretch across the boards as their feet move in unison."],
 ["rehearsal","first-rehearsal","Three dancers in a studio practice a short combination side by side."]
];
const player=$("#film"),video=$("#film video"),choices=all(".choices button");
function watch(k){
 const [file,poster,caption]=clips[k];
 if(!player.open)player.showModal();
 choices.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===k)));
 video.poster=`media/v-${poster}.webp`;
 video.src=`media/${file}.mp4`;
 video.setAttribute("aria-label",choices[k].textContent+" · silent film");
 $("#description").textContent="Silent film. "+caption;
 video.play().catch(()=>{});
}
choices.forEach((b,i)=>b.onclick=()=>watch(i));
all("[data-film]").forEach(b=>b.onclick=()=>watch(Number(b.dataset.film)));
player.onclose=()=>{video.pause();video.removeAttribute("src");video.load()};
all("[data-artist]").forEach(b=>b.onclick=()=>{const d=b.nextElementSibling;d.showModal();d.scrollTop=0});
function openLink(){const el=document.getElementById(location.hash.slice(1)); if(el?.matches("details"))el.open=true;el?.querySelector("button[data-artist]")?.click()}
openLink();addEventListener("hashchange",openLink);
const filters=$(".filters");
if(filters){
 function filter(){
 let n=0;
 all(".day").forEach(d=>{let found=false;d.querySelectorAll("li").forEach(row=>{
 const level=filters.elements.Level.value,day=filters.elements.Day.value;
 row.hidden=!!((day&&day!==d.dataset.day)||(level&&level!==row.dataset.level&&!row.querySelector("b").textContent.toLowerCase().includes("/"+level.toLowerCase())));
 if(!row.hidden){n++;found=true}
 });d.hidden=!found});
 filters.querySelector("[role=status]").textContent=n?`${n} ${n===1?"class":"classes"}`:"No matches. Try a different day or level.";
 }
 filters.onchange=filter;filters.onreset=()=>setTimeout(filter,0);filter()
}
addEventListener("pagehide",()=>all("dialog[open]").forEach(d=>d.close()))

