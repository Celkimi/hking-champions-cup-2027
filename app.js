const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const STORAGE_KEY="hking_cc_2027_roster_v1";
let players=JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]");
const groups=["A","B","C","D","E","F","G","H"];
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(players));render();}
function initials(name){return name.trim().split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase()||"HK";}
function render(){
  $("#playerCount").textContent=`${players.length}/32`;$("#rosterCount").textContent=`${players.length} / 32`;
  $("#matchCount").textContent="0";$("#goalCount").textContent="0";
  const grid=$("#playerGrid");
  if(!players.length){grid.innerHTML='<div class="empty panel">لا يوجد لاعبون بعد. أضف أول مشارك للبدء.</div>';}
  else grid.innerHTML=players.map((p,i)=>`<article class="player-card panel"><div class="avatar" style="--h:${(i*47)%360}">${escapeHtml(p.avatar)}</div><div><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.team||"لا يوجد فريق")} · ${p.group?`المجموعة ${p.group}`:"لم تحدد المجموعة"}</small></div></article>`).join("");
  $("#groupGrid").innerHTML=groups.map(g=>{const list=players.filter(p=>p.group===g);return `<article class="group-card panel"><h3>المجموعة ${g}</h3>${list.length?list.map(p=>`<p>◈ ${escapeHtml(p.name)}</p>`).join(""):'<p>لم يتم تعيين لاعبين بعد</p>'}<small class="muted">${list.length}/4 لاعبين</small></article>`}).join("");
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function switchTab(id){$$(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===id));$$(".view").forEach(v=>v.classList.toggle("active",v.id===id));window.scrollTo({top:0,behavior:"smooth"});}
$$(".tab").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.tab)));
$$("[data-go]").forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.go)));
const dialog=$("#playerDialog");
$("#addPlayerBtn").addEventListener("click",()=>{if(players.length>=32){alert("اكتمل العدد: 32 لاعباً.");return;}$("#playerForm").reset();$("#avatarPreview").textContent="HK";dialog.showModal();});
$("#closeDialog").addEventListener("click",()=>dialog.close());
$("#playerName").addEventListener("input",e=>$("#avatarPreview").textContent=initials(e.target.value));
$("#playerForm").addEventListener("submit",e=>{e.preventDefault();const name=$("#playerName").value.trim(),group=$("#playerGroup").value,team=$("#playerTeam").value.trim();if(!name)return;if(players.length>=32){alert("اكتمل العدد.");return;}if(group&&players.filter(p=>p.group===group).length>=4){alert("هذه المجموعة ممتلئة. الحد الأقصى 4 لاعبين.");return;}players.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name,team,group,avatar:initials(name),goals:0});save();dialog.close();});
$("#scorerRows").innerHTML='<tr><td colspan="3" class="muted">سيظهر ترتيب الهدافين بعد ربط نظام المباريات وتسجيل مسجلي الأهداف.</td></tr>';
render();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));