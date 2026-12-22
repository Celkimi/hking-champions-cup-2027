import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, signInWithEmailAndPassword, sendPasswordResetEmail,
  signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, collection, getDocs, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const GROUPS = "ABCDEFGH".split("");
const STAGES = ["دور الـ16", "ربع النهائي", "نصف النهائي", "مباراة المركز الثالث", "النهائي"];
const DEFAULT_ID = "season-2027-s2";
let auth, db, user = null, adminUid = "";
let current = { id: DEFAULT_ID, name: "كأس الأبطال 2027", season: "الموسم الثاني", year: 2027, players: [], matches: [] };
let archiveCache = [];

const status = t => { const el = $("#statusText"); if (el) el.textContent = t; };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const isAdmin = () => !!user && !!adminUid && user.uid === adminUid;
const activeRef = () => doc(db, "tournaments", current.id);
const uid = () => crypto.randomUUID();

// أفاتار كرتوني مولّد محلياً؛ لا يحتاج إلى خدمة خارجية أو رفع صور.
function avatarData(seed) {
  const value = String(seed || "hking-player");
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const n = (max, offset = 0) => (Math.abs(hash + offset * 2654435761) >>> 0) % max;
  const skins = ["#f3c49b", "#d99a70", "#b87550", "#8d563d", "#f0d0ad"];
  const hairs = ["#171923", "#38251e", "#6b422b", "#d2a34e", "#252b3c", "#a94f35"];
  const shirts = ["#087eae", "#1646a0", "#12a6a6", "#713fc0", "#d34c68", "#e08b28"];
  const skin = skins[n(skins.length, 1)];
  const hair = hairs[n(hairs.length, 2)];
  const shirt = shirts[n(shirts.length, 3)];
  const hairStyle = n(4, 4);
  const hairShape = [
    '<path d="M30 49 Q28 12 64 12 Q101 12 98 52 L89 43 Q85 27 65 28 Q44 27 39 47Z"/>',
    '<path d="M29 52 Q24 15 63 13 Q105 12 99 55 Q89 37 77 35 Q55 45 39 36Z"/>',
    '<path d="M31 48 Q30 14 64 12 Q94 13 98 45 L91 39 Q82 24 67 27 Q48 26 38 43Z"/>',
    '<path d="M30 49 Q27 16 63 12 Q101 11 99 49 L91 38 Q77 32 66 25 Q49 36 38 43Z"/>'
  ][hairStyle];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#123d68"/><stop offset="1" stop-color="#071426"/></linearGradient>
    <linearGradient id="shirt" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${shirt}"/><stop offset="1" stop-color="#10243e"/></linearGradient>
    <radialGradient id="face" cx=".35" cy=".25" r=".8"><stop stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#6b3020" stop-opacity=".12"/></radialGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8df1ff"/><stop offset="1" stop-color="#197bbd"/></linearGradient>
  </defs>
  <circle cx="64" cy="64" r="62" fill="url(#bg)"/>
  <circle cx="64" cy="64" r="59" fill="none" stroke="url(#rim)" stroke-width="2.5"/>
  <path d="M13 128 Q18 91 48 88 L80 88 Q110 92 115 128Z" fill="url(#shirt)"/>
  <path d="M49 85 L64 104 L79 85" fill="${skin}"/>
  <path d="M53 91 L64 106 L75 91 L70 88 L58 88Z" fill="#eafaff" opacity=".9"/>
  <rect x="47" y="73" width="34" height="27" rx="13" fill="${skin}"/>
  <ellipse cx="64" cy="55" rx="31" ry="36" fill="${skin}"/>
  <ellipse cx="64" cy="55" rx="31" ry="36" fill="url(#face)"/>
  <path d="${hairShape}" fill="${hair}"/>
  <path d="M43 57 Q49 52 56 56" fill="none" stroke="#34231e" stroke-width="3" stroke-linecap="round"/>
  <path d="M72 56 Q80 52 86 57" fill="none" stroke="#34231e" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="51" cy="62" rx="3.2" ry="4" fill="#172538"/>
  <ellipse cx="78" cy="62" rx="3.2" ry="4" fill="#172538"/>
  <circle cx="52" cy="61" r="1" fill="#fff"/><circle cx="79" cy="61" r="1" fill="#fff"/>
  <path d="M64 63 L61 73 Q64 76 68 73" fill="none" stroke="#9b5e48" stroke-width="2" stroke-linecap="round"/>
  <path d="M54 81 Q64 88 75 80" fill="none" stroke="#7d3e39" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M35 48 Q29 55 34 66" fill="none" stroke="${hair}" stroke-width="7" stroke-linecap="round"/>
  <path d="M93 48 Q99 55 94 66" fill="none" stroke="${hair}" stroke-width="7" stroke-linecap="round"/>
  <path d="M20 112 Q64 97 108 112" fill="none" stroke="#8df1ff" stroke-opacity=".25" stroke-width="2"/>
  <circle cx="100" cy="25" r="4" fill="#8df1ff" opacity=".85"/>
</svg>`;
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

function showAdmin() {
  $$(".admin-only").forEach(x => x.classList.toggle("hidden", !isAdmin()));
  const open = $("#adminOpen"); if (open) open.textContent = isAdmin() ? "لوحة المشرف ✓" : "دخول المشرف";
  const logout = $("#logout"); if (logout) logout.classList.toggle("hidden", !user);
}
async function saveTournament() {
  if (!isAdmin()) throw new Error("غير مصرح: دخول المشرف مطلوب.");
  await setDoc(activeRef(), { ...current, updatedAt: serverTimestamp() }, { merge: true });
}
async function loadTournament() {
  const snap = await getDoc(activeRef());
  if (snap.exists()) current = { ...current, ...snap.data(), id: current.id, players: snap.data().players || [], matches: snap.data().matches || [] };
  else if (isAdmin()) await setDoc(activeRef(), { ...current, createdAt: serverTimestamp() });
  render();
}
function playerName(id) { return current.players.find(p => p.id === id)?.name || "لم يحدد"; }
function scoredMatches() {
  return current.matches.filter(m => m.homeGoals !== "" && m.awayGoals !== "" &&
    Number.isFinite(Number(m.homeGoals)) && Number.isFinite(Number(m.awayGoals)));
}
function standings(group) {
  const rows = current.players.filter(p => p.group === group).map(p => ({ ...p, played:0, w:0, d:0, l:0, gf:0, ga:0, pts:0 }));
  const map = new Map(rows.map(p => [p.id, p]));
  current.matches.filter(m => m.stage === "المجموعات" && m.group === group && m.homeGoals !== "" && m.awayGoals !== "")
    .forEach(m => {
      const a = map.get(m.home), b = map.get(m.away); if (!a || !b) return;
      const h = Number(m.homeGoals), v = Number(m.awayGoals);
      a.played++; b.played++; a.gf += h; a.ga += v; b.gf += v; b.ga += h;
      if (h > v) { a.w++; b.l++; a.pts += 3; }
      else if (h < v) { b.w++; a.l++; b.pts += 3; }
      else { a.d++; b.d++; a.pts++; b.pts++; }
    });
  return rows.sort((a,b) => b.pts-a.pts || (b.gf-b.ga)-(a.gf-a.ga) || b.gf-a.gf || a.name.localeCompare(b.name,"ar"));
}
function goalsByPlayer() {
  const totals = new Map(current.players.map(p => [p.id, 0]));
  scoredMatches().forEach(m => {
    if (totals.has(m.home)) totals.set(m.home, totals.get(m.home) + Number(m.homeGoals));
    if (totals.has(m.away)) totals.set(m.away, totals.get(m.away) + Number(m.awayGoals));
  });
  return totals;
}
function tableScorers(rows) {
  return `<table class="data-table"><thead><tr><th>#</th><th>اللاعب</th><th>الأهداف</th></tr></thead><tbody>${
    rows.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.name)}</td><td>${x.goals||0}</td></tr>`).join("") ||
    '<tr><td colspan="3">لا توجد بيانات هدافين.</td></tr>'}</tbody></table>`;
}
function matchHTML(m) {
  return `<article class="match-row panel"><div class="team">${esc(playerName(m.home))}<div class="match-meta">${esc(m.stage)} ${m.group ? "· المجموعة "+esc(m.group) : ""}</div></div>
  <div class="score">${m.homeGoals!=="" && m.awayGoals!=="" ? esc(m.homeGoals)+" : "+esc(m.awayGoals) : "VS"}</div>
  <div class="team">${esc(playerName(m.away))}<div class="match-meta">${m.date ? esc(new Date(m.date).toLocaleString("ar")) : "موعد غير محدد"}</div></div>
  <div class="match-actions">${isAdmin()?`<button class="tiny" data-edit-match="${esc(m.id)}">تعديل</button><button class="tiny" data-delete-match="${esc(m.id)}">حذف</button>`:""}</div></article>`;
}
function renderBracket() {
  const target = $("#bracketBoard"); if (!target) return;
  target.innerHTML = STAGES.map(stage => {
    const ms = current.matches.filter(m => m.stage === stage);
    return `<div class="round"><h3>${stage}</h3>${ms.length ? ms.map(m =>
      `<article class="bracket-match"><b>${esc(playerName(m.home))}</b><p>${m.homeGoals!==""?esc(m.homeGoals):"—"} <span>:</span> ${m.awayGoals!==""?esc(m.awayGoals):"—"}</p><b>${esc(playerName(m.away))}</b>
      ${isAdmin()?`<p><button class="tiny" data-edit-match="${esc(m.id)}">تعديل النتيجة</button></p>`:""}</article>`).join("") :
      '<article class="bracket-match"><p class="muted">لم تُحدد المواجهات بعد</p></article>'}</div>`;
  }).join("");
  const gen = $("#generateBracket"); if (gen) gen.classList.toggle("hidden", !isAdmin());
  $$("[data-edit-match]").forEach(b => b.onclick = () => editMatch(b.dataset.editMatch));
}
function render() {
  const p = current.players || [], m = current.matches || [], goals = goalsByPlayer();
  const put = (id, value) => { const el = $(id); if (el) el.textContent = value; };
  put("#heroTitle", current.name || "كأس الأبطال 2027");
  put("#playerCount", p.length + "/32"); put("#rosterCount", p.length + " / 32");
  put("#matchCount", m.length); put("#goalCount", scoredMatches().reduce((n,x)=>n+Number(x.homeGoals)+Number(x.awayGoals),0));
  put("#seasonLabel", (current.season || "الموسم") + " · " + current.year);

  const players = $("#playerGrid");
  if (players) players.innerHTML = p.length ? p.map(x => `<article class="player-card panel"><div class="avatar avatar-3d" style="overflow:hidden;flex:none"><img src="${avatarData(x.avatarSeed || x.id || x.name)}" alt="أفاتار ${esc(x.name)}" loading="lazy" style="display:block;width:100%;height:100%;object-fit:cover;border-radius:50%"></div><div><b>${esc(x.name)}</b><small>${esc(x.team||"")} · ${x.group?"المجموعة "+esc(x.group):"غير محددة"}</small></div>${isAdmin()?`<button class="tiny" data-delete-player="${esc(x.id)}">حذف</button>`:""}</article>`).join("") : '<div class="panel pad">لا يوجد لاعبون مسجلون.</div>';
  ["#matchHome","#matchAway"].forEach(id => { const el=$(id); if(el) el.innerHTML=p.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join(""); });
  const matchList=$("#matchList");
  if(matchList) matchList.innerHTML=m.length ? m.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||"")).map(matchHTML).join("") : '<div class="panel pad">لا توجد مباريات حتى الآن.</div>';
  const groupGrid=$("#groupGrid");
  if(groupGrid) groupGrid.innerHTML=GROUPS.map(g=>{const rows=standings(g);return `<article class="group-card panel"><h3>المجموعة ${g}</h3><table><thead><tr><th>اللاعب</th><th>لعب</th><th>فارق</th><th>نقاط</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(x.name)}</td><td>${x.played}</td><td>${x.gf-x.ga}</td><td><b>${x.pts}</b></td></tr>`).join("")||'<tr><td colspan="4">بانتظار اللاعبين</td></tr>'}</tbody></table></article>`}).join("");
  const scorers=p.map(x=>({...x,goals:goals.get(x.id)||0})).sort((a,b)=>b.goals-a.goals).slice(0,10);
  const scorerList=$("#scorerList"); if(scorerList) scorerList.innerHTML=tableScorers(scorers);
  const top=$("#topScorers"); if(top) top.innerHTML=scorers.slice(0,5).map((x,i)=>`<div class="stack-item"><span>${i+1}. ${esc(x.name)}</span><b>${x.goals} هدف</b></div>`).join("") || '<p class="muted">لا توجد أهداف مسجلة بعد.</p>';
  const recent=$("#recentMatches"); if(recent) recent.innerHTML=m.slice(-5).reverse().map(x=>`<div class="stack-item"><span>${esc(playerName(x.home))} — ${esc(playerName(x.away))}</span><b>${x.homeGoals!==""&&x.awayGoals!==""?esc(x.homeGoals)+" : "+esc(x.awayGoals):"لم تلعب"}</b></div>`).join("") || '<p class="muted">لا توجد مباريات.</p>';
  renderBracket(); showAdmin();
  $$("[data-delete-player]").forEach(b=>b.onclick=()=>deletePlayer(b.dataset.deletePlayer));
  $$("[data-edit-match]").forEach(b=>b.onclick=()=>editMatch(b.dataset.editMatch));
  $$("[data-delete-match]").forEach(b=>b.onclick=()=>deleteMatch(b.dataset.deleteMatch));
}
function go(id) {
  $$(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===id));
  $$(".view").forEach(v=>v.classList.toggle("active",v.id===id));
}
$$(".tab").forEach(b=>b.onclick=()=>go(b.dataset.tab));
$$("[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go));

$("#adminOpen")?.addEventListener("click",()=>$("#authDialog")?.showModal());
$("#closeAuth")?.addEventListener("click",()=>$("#authDialog")?.close());
$("#closePlayer")?.addEventListener("click",()=>$("#playerDialog")?.close());
$("#closeMatch")?.addEventListener("click",()=>$("#matchDialog")?.close());
$("#authForm")?.addEventListener("submit",async e=>{
  e.preventDefault(); const msg=$("#authMessage"); if(msg) msg.textContent="جارٍ تسجيل الدخول...";
  try { await signInWithEmailAndPassword(auth,$("#email").value.trim(),$("#password").value); $("#authDialog")?.close(); if(msg) msg.textContent="تم تسجيل الدخول."; }
  catch(err){ if(msg) msg.textContent="تعذر الدخول: "+err.message; }
});
$("#resetPassword")?.addEventListener("click",async()=>{
  try { await sendPasswordResetEmail(auth,$("#email").value.trim()); $("#authMessage").textContent="إذا كان البريد مسجلاً، ستصلك رسالة استعادة كلمة المرور."; }
  catch { $("#authMessage").textContent="أدخل البريد الإلكتروني الصحيح أولاً."; }
});
$("#logout")?.addEventListener("click",()=>signOut(auth));
$("#addPlayer")?.addEventListener("click",()=>{if(isAdmin())$("#playerDialog")?.showModal();});
$("#playerForm")?.addEventListener("submit",async e=>{
  e.preventDefault(); if(!isAdmin())return;
  if(current.players.length>=32)return alert("اكتمل عدد اللاعبين (32).");
  const name=$("#playerName").value.trim(), group=$("#playerGroup").value;
  if(!name)return;
  if(group && current.players.filter(x=>x.group===group).length>=4)return alert("المجموعة ممتلئة (4 لاعبين).");
  const playerId=uid();
  current.players.push({id:playerId,name,team:$("#playerTeam")?.value.trim()||"",group,goals:0,avatarSeed:playerId});
  try{await saveTournament();render();$("#playerDialog")?.close();e.target.reset();}catch(err){alert(err.message);}
});
async function deletePlayer(id){
  if(!isAdmin()||!confirm("حذف اللاعب؟"))return;
  current.players=current.players.filter(x=>x.id!==id);
  current.matches=current.matches.filter(m=>m.home!==id&&m.away!==id);
  await saveTournament();render();
}
$("#addMatch")?.addEventListener("click",()=>{
  if(!isAdmin())return;if(current.players.length<2)return alert("أضف لاعبين اثنين على الأقل.");
  $("#matchForm")?.reset();$("#matchId").value="";$("#matchDialogTitle").textContent="إضافة مباراة";
  $("#homeGoals").value="";$("#awayGoals").value="";$("#matchDialog")?.showModal();
});
function editMatch(id){
  if(!isAdmin())return;const m=current.matches.find(x=>x.id===id);if(!m)return;
  $("#matchId").value=id;$("#matchDialogTitle").textContent="تعديل المباراة";
  $("#matchStage").value=m.stage;$("#matchGroup").value=m.group||"";
  $("#matchHome").value=m.home;$("#matchAway").value=m.away;
  $("#homeGoals").value=m.homeGoals;$("#awayGoals").value=m.awayGoals;
  $("#matchDate").value=m.date||"";$("#matchDialog")?.showModal();
}
$("#matchForm")?.addEventListener("submit",async e=>{
  e.preventDefault();if(!isAdmin())return;
  const id=$("#matchId").value||uid(),home=$("#matchHome").value,away=$("#matchAway").value;
  if(!home||!away||home===away)return alert("اختر لاعبين مختلفين.");
  const hg=$("#homeGoals").value,ag=$("#awayGoals").value;
  const obj={id,stage:$("#matchStage").value,group:$("#matchGroup").value,home,away,homeGoals:hg===""?"":Number(hg),awayGoals:ag===""?"":Number(ag),date:$("#matchDate").value};
  const i=current.matches.findIndex(x=>x.id===id);if(i>=0)current.matches[i]=obj;else current.matches.push(obj);
  try{await saveTournament();render();$("#matchDialog")?.close();}catch(err){alert(err.message);}
});
async function deleteMatch(id){if(!isAdmin()||!confirm("حذف المباراة؟"))return;current.matches=current.matches.filter(x=>x.id!==id);await saveTournament();render();}

$("#generateBracket")?.addEventListener("click",async()=>{
  if(!isAdmin())return;
  const existing=current.matches.filter(m=>m.stage==="دور الـ16");
  if(existing.length&&!confirm("توجد مباريات دور الـ16 بالفعل. هل تريد استبدالها؟"))return;
  const qualified=GROUPS.map(g=>standings(g).slice(0,2));
  if(qualified.some(pair=>pair.length<2))return alert("يجب تسجيل لاعبين اثنين على الأقل في كل مجموعة قبل توليد الشجرة.");
  const pairs=[["A",0,"B",1],["B",0,"A",1],["C",0,"D",1],["D",0,"C",1],["E",0,"F",1],["F",0,"E",1],["G",0,"H",1],["H",0,"G",1]];
  current.matches=current.matches.filter(m=>m.stage!=="دور الـ16");
  pairs.forEach(([g1,i1,g2,i2])=>current.matches.push({id:uid(),stage:"دور الـ16",group:"",home:qualified[GROUPS.indexOf(g1)][i1].id,away:qualified[GROUPS.indexOf(g2)][i2].id,homeGoals:"",awayGoals:"",date:""}));
  try{await saveTournament();render();alert("تم إنشاء مواجهات دور الـ16. أدخل النتائج ثم أضف بقية الأدوار يدوياً.");}
  catch(err){alert("تعذر حفظ الشجرة: "+err.message);}
});

$("#newSeason")?.addEventListener("click",async()=>{
  if(!isAdmin())return;
  const name=prompt("اسم البطولة الجديدة؟","كأس الأبطال 2028");if(!name)return;
  const season=prompt("اسم الموسم؟","الموسم الثالث")||"موسم جديد";
  const year=Number(prompt("السنة؟",String(new Date().getFullYear()+1)))||new Date().getFullYear()+1;
  if(!confirm("سيتم حفظ البطولة الحالية في الأرشيف وإنشاء موسم جديد فارغ. هل تتابع؟"))return;
  const previous={...current,players:[...current.players],matches:[...current.matches]};
  const newId="season-"+year+"-"+Date.now();
  try{
    await setDoc(doc(db,"archives","archive-"+current.id+"-"+Date.now()),{...previous,archivedAt:serverTimestamp()});
    const next={id:newId,name,season,year,players:[],matches:[],createdAt:serverTimestamp()};
    await setDoc(doc(db,"tournaments",newId),next);
    await setDoc(doc(db,"settings","main"),{activeTournamentId:newId,adminUid},{merge:true});
    current=next;await loadArchives();render();alert("تم أرشفة البطولة السابقة وإنشاء الموسم الجديد.");
  }catch(err){alert("تعذر إنشاء الموسم: "+err.message+" — لم يتم تبديل الموسم النشط إلا بعد حفظ الجديد.");}
});
async function loadArchives(){
  const snap=await getDocs(collection(db,"archives"));archiveCache=snap.docs.map(d=>({id:d.id,...d.data()}));
  const count=$("#seasonCount");if(count)count.textContent=String(archiveCache.length+1);
  const list=$("#archiveList");if(!list)return;
  list.innerHTML=`<article class="archive-card panel"><b>${esc(current.name)} — ${esc(current.season)} ${esc(current.year)}</b><span>البطولة الحالية</span></article>`+
    archiveCache.map(x=>`<article class="archive-card panel"><b>${esc(x.name)} — ${esc(x.season||"")} ${esc(x.year||"")}</b><span>محفوظة في الأرشيف</span></article>`).join("");
}
function exportCanvas(title,lines,file){
  const c=document.createElement("canvas");c.width=1400;c.height=Math.max(900,280+lines.length*68);
  const x=c.getContext("2d"),W=c.width,H=c.height;
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,"#06152d");g.addColorStop(.55,"#0b3159");g.addColorStop(1,"#030b19");
  x.fillStyle=g;x.fillRect(0,0,W,H);x.textAlign="center";x.fillStyle="#72e6ff";x.font="bold 36px Arial";x.fillText("HKING · CHAMPIONS CUP",W/2,90);
  x.fillStyle="#fff";x.font="bold 58px Arial";x.fillText(title,W/2,175);
  let y=260;x.font="bold 29px Arial";
  for(const line of lines){x.fillStyle="#0c2a4b";x.fillRect(100,y-39,W-200,55);x.fillStyle="#effaff";x.textAlign="right";x.fillText(line,W-135,y,W-300);y+=68;}
  x.textAlign="center";x.fillStyle="#72e6ff";x.font="24px Arial";x.fillText("HKing · "+current.year,W/2,H-45);
  const a=document.createElement("a");a.download=file;a.href=c.toDataURL("image/png");a.click();
}
$$("[data-export]").forEach(b=>b.onclick=()=>{
  const type=b.dataset.export;let lines=[];
  if(type==="groups")lines=GROUPS.flatMap(g=>["المجموعة "+g,...standings(g).map((p,i)=>`${i+1}. ${p.name} | ${p.pts} نقطة | فارق ${p.gf-p.ga}`)]);
  else if(type==="scorers"){const goals=goalsByPlayer();lines=current.players.map(p=>({...p,goals:goals.get(p.id)||0})).sort((a,b)=>b.goals-a.goals).map((p,i)=>`${i+1}. ${p.name} — ${p.goals} هدف`);}
  else if(type==="bracket")lines=STAGES.flatMap(s=>[s,...current.matches.filter(m=>m.stage===s).map(m=>`${playerName(m.home)} ${m.homeGoals===""?"—":m.homeGoals} : ${m.awayGoals===""?"—":m.awayGoals} ${playerName(m.away)}`)]);
  else if(type==="players")lines=current.players.map((p,i)=>`${i+1}. ${p.name} — المجموعة ${p.group||"—"}`);
  else lines=current.matches.map(m=>`${m.stage}: ${playerName(m.home)} ${m.homeGoals===""?"—":m.homeGoals} : ${m.awayGoals===""?"—":m.awayGoals} ${playerName(m.away)}`);
  const names={groups:"ترتيب المجموعات",scorers:"ترتيب الهدافين",bracket:"شجرة البطولة",players:"قائمة اللاعبين",schedule:"جدول المباريات"};
  exportCanvas(names[type]||"البطولة",lines,`hking-${type}.png`);
});

function certificateChampionData(){
  const final=current.matches.find(m=>m.stage==="النهائي"&&m.homeGoals!==""&&m.awayGoals!=="");
  const third=current.matches.find(m=>m.stage==="مباراة المركز الثالث"&&m.homeGoals!==""&&m.awayGoals!=="");
  const winner=final?(Number(final.homeGoals)>Number(final.awayGoals)?final.home:Number(final.homeGoals)<Number(final.awayGoals)?final.away:null):null;
  const runner=final?(winner===final.home?final.away:winner===final.away?final.home:null):null;
  const bronze=third?(Number(third.homeGoals)>Number(third.awayGoals)?third.home:Number(third.homeGoals)<Number(third.awayGoals)?third.away:null):null;
  return {winner,runner,bronze};
}
$("#makeCertificate")?.addEventListener("click",()=>{
  const name=$("#certName")?.value.trim();if(!name)return alert("اكتب اسم صاحب الشهادة.");
  const type=$("#certType")?.value;
  const types={participation:"شهادة مشاركة",winner:"شهادة المركز الأول — بطل البطولة",runner:"شهادة المركز الثاني",third:"شهادة المركز الثالث",topscorer:"جائزة هداف البطولة"};
  if(["winner","runner","third"].includes(type)){
    const places=certificateChampionData(),expected=places[{winner:"winner",runner:"runner",third:"bronze"}[type]];
    if(!expected)return alert("لا يمكن إصدار شهادة المركز قبل تسجيل نتيجة المباراة النهائية ومباراة المركز الثالث.");
    if(playerName(expected)!==name)return alert("اسم اللاعب لا يطابق صاحب هذا المركز وفق النتائج المسجلة.");
  }
  if(type==="topscorer"){
    const goals=goalsByPlayer(),top=Math.max(0,...goals.values()),p=current.players.find(x=>x.name===name);
    if(!p||goals.get(p.id)!==top||top===0)return alert("هذا الاسم ليس متصدراً لترتيب الهدافين حالياً.");
  }
  const signer=$("#certSigner")?.value||"إدارة البطولة",kind=types[type]||"شهادة تقدير";
  const c=document.createElement("canvas");c.width=1600;c.height=1100;const x=c.getContext("2d");
  x.fillStyle="#f5eedc";x.fillRect(0,0,1600,1100);x.strokeStyle="#b68a45";x.lineWidth=18;x.strokeRect(35,35,1530,1030);x.lineWidth=3;x.strokeRect(58,58,1484,984);
  x.textAlign="center";x.fillStyle="#9b7135";x.font="bold 42px Arial";x.fillText("HKING · CHAMPIONS CUP",800,180);
  x.fillStyle="#17334e";x.font="bold 76px Arial";x.fillText(kind,800,360);
  x.fillStyle="#526273";x.font="36px Arial";x.fillText("تُمنح هذه الشهادة إلى",800,485);
  x.fillStyle="#9b7135";x.font="bold 76px Arial";x.fillText(name,800,620);
  x.fillStyle="#526273";x.font="32px Arial";x.fillText("تقديراً لمشاركته وتميزه في منافسات كأس الأبطال",800,730);
  x.fillStyle="#17334e";x.font="30px Arial";x.fillText(signer,800,900);
  x.fillStyle="#9b7135";x.font="bold 34px Arial";x.fillText(String(current.year),800,980);
  const a=document.createElement("a");a.download=`certificate-${name.replace(/\s+/g,"-")}.png`;a.href=c.toDataURL("image/png");a.click();
});

if(!firebaseConfig?.apiKey || String(firebaseConfig.apiKey).includes("PASTE_")){
  status("أكمل إعداد Firebase في firebase-config.js");
}else{
  const app=initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);
  onAuthStateChanged(auth,async u=>{
    user=u;
    try{
      const settings=await getDoc(doc(db,"settings","main"));
      adminUid=settings.exists()?settings.data().adminUid||"":"";
      const active=settings.exists()?settings.data().activeTournamentId:null;
      if(active)current.id=active;
      showAdmin();await loadTournament();await loadArchives();status("متصل بـ Firebase");
      if(!adminUid)status("اتصال Firebase ناجح — أضف adminUid في settings/main.");
    }catch(err){status("تعذر تحميل البيانات: "+err.message);}
  });
}
