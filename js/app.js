// The page: shows the active product and writes every change to localStorage.
import {I18N,TAGS as TAGK,PHD,EX,EXAMPLE} from "./content.js";
import {KEY,uid,newProduct,load,active,removeProduct,merge,progress,link} from "./store.js";

const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let L=(navigator.language||"").startsWith("de")?"de":"tr";try{const s=localStorage.getItem("urunLang");if(s==="de"||s==="tr")L=s}catch(e){}
const t=k=>I18N[L][k]??I18N.tr[k]??k;
const li=()=>L==="de"?1:0;
const PH=()=>PHD.map(p=>({id:p.id,t:p.t[li()],g:p.g[li()],s:p.s.map((x,i)=>({id:p.id+"s"+(i+1),t:x[li()][0],tip:x[li()][1]}))}));
let cur="p1",filt="",openNote=null,editNote=null,syncKey="live",askDel=false;
try{const h=location.hash.slice(1);if(PHD.some(p=>p.id===h))cur=h}catch(e){}
const setSync=k=>{syncKey=k;$("#sync").textContent=t(k)};

function save(){try{localStorage.setItem(KEY,JSON.stringify(data));setSync("live")}catch(e){setSync("noSave")}}
const allSteps=()=>PH().flatMap(p=>[...p.s.map(x=>({...x,ph:p.id,done:!!st.steps[x.id]?.done})),...st.custom.filter(c=>c.ph===p.id).map(c=>({...c,custom:1,done:!!c.done}))]);
const phaseSteps=id=>allSteps().filter(x=>x.ph===id);
const dt=ts=>new Date(ts).toLocaleString(L==="de"?"de-DE":"tr-TR",{dateStyle:"medium",timeStyle:"short"});

function applyStatic(){
  document.documentElement.lang=L;
  document.title=L==="de"?"Produkt-Roadmap":"Ürün yol haritası";
  document.querySelectorAll("[data-i]").forEach(e=>e.textContent=t(e.dataset.i));
  document.querySelectorAll("[data-ph]").forEach(e=>e.placeholder=t(e.dataset.ph));
  document.querySelectorAll("[data-al]").forEach(e=>e.setAttribute("aria-label",t(e.dataset.al)));
  document.querySelectorAll("[data-lang]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.lang===L));
  $("#sync").textContent=t(syncKey);
}
function renderHead(){
  const a=allSteps(),d=a.filter(x=>x.done).length,m=st.meta;
  $("#pname").textContent=m.name||t("defName");
  $("#ppitch").textContent=m.pitch||t("defPitch");
  $("#plinks").innerHTML=[[m.demo,"openDemo"],[m.repo,"openCode"]].filter(x=>x[0]).map(x=>`<a href="${esc(x[0])}" target="_blank" rel="noopener">${t(x[1])} ↗</a>`).join("");
  $("#sPct").textContent=(a.length?Math.round(d/a.length*100):0)+"%";
  $("#sStep").textContent=d+"/"+a.length;
  let days="?";if(m.date){const n=new Date();n.setHours(0,0,0,0);const [y,mo,da]=m.date.split("-").map(Number);days=Math.round((new Date(y,mo-1,da)-n)/864e5)}
  $("#sDays").textContent=days;
}
function renderRoute(){
  $("#route").innerHTML=PH().map((p,i)=>{const s=phaseSteps(p.id),d=s.filter(x=>x.done).length,pc=s.length?Math.round(d/s.length*100):0;
    return `<button class="st${pc===100?" done":""}" data-p="${p.id}" aria-current="${p.id===cur}" style="--p:${pc}"><span class="ring"><i>${pc===100?"✓":i+1}</i></span><small>${esc(p.t)}</small><em>${d}/${s.length}</em></button>`}).join("");
}
function stepHtml(x){
  const o=x.custom?x:(st.steps[x.id]||{});
  const owner=o.doing&&!x.done?`<span class="chip">${t("doing")}</span>`:"";
  const doneBy=x.done&&o.at?`<span class="chip g">${t("finished")} ${esc(dt(o.at))}</span>`:"";
  const note=o.note&&openNote!==x.id?`<div class="noteTxt">${esc(o.note)}</div>`:"";
  return `<div class="step${x.done?" dn":""}" data-id="${esc(x.id)}" data-c="${x.custom?1:0}">
  <input type="checkbox" aria-label="${esc(x.t)}" ${x.done?"checked":""}>
  <div><div class="t">${esc(x.t)}</div>${x.tip?`<div class="tip">${esc(x.tip)}</div>`:""}${owner}${doneBy}${note}</div>
  <div class="acts">${x.done?"":`<button data-a="doing">${t(o.doing?"stop":"start")}</button>`}<button data-a="note">${t("note")}</button>${x.custom?`<button data-a="del">${t("del")}</button>`:""}</div>
  ${openNote===x.id?`<div class="noteBox"><textarea rows="3" id="nb">${esc(o.note||"")}</textarea><div class="add"><button class="pri" data-a="saveNote">${t("save")}</button><button data-a="cancel">${t("cancel")}</button></div></div>`:""}</div>`;
}
function renderPhase(){
  const ps=PH(),p=ps.find(x=>x.id===cur),s=phaseSteps(cur),i=ps.indexOf(p);
  $("#phase").innerHTML=`<div class="phead"><h2>${i+1}. ${esc(p.t)}</h2><span class="muted">${s.filter(x=>x.done).length} / ${s.length} ${t("stepsOf")}</span></div><p class="goal">${esc(p.g)}</p>
  ${s.map(stepHtml).join("")}
  <form class="add" id="addStep"><input id="newStep" placeholder="${esc(t("addStepPh"))}" style="flex:1 1 220px"><button class="pri" type="submit">${t("add")}</button></form>`;
}
const tagName=k=>I18N[L].tags[k]||k;
const visNotes=()=>st.notes.filter(n=>!filt||n.tag===filt).sort((a,b)=>(b.ts||0)-(a.ts||0));
function renderNotes(){
  const sel=$("#noteTag").value||"karar";
  $("#noteTag").innerHTML=TAGK.map(k=>`<option value="${k}"${k===sel?" selected":""}>${esc(tagName(k))}</option>`).join("");
  $("#filters").innerHTML=[["",t("all")],...TAGK.map(k=>[k,tagName(k)])].map(x=>`<button data-f="${x[0]}" aria-pressed="${filt===x[0]}">${esc(x[1])}</button>`).join("");
  if(editNote&&document.getElementById("en"))return;
  const l=visNotes();
  $("#notes").innerHTML=l.length?l.map(n=>{
    const ed=n.editedAt?`<span>· ${t("edited")} ${esc(dt(n.editedAt))}</span>`:"";
    if(editNote===n.id)return `<div class="entry" data-n="${esc(n.id)}"><div class="row"><select id="enTag">${TAGK.map(k=>`<option value="${k}"${k===n.tag?" selected":""}>${esc(tagName(k))}</option>`).join("")}</select></div><textarea id="en" rows="4" style="margin-top:8px">${esc(n.text)}</textarea><div class="add"><button class="pri" data-ne="save">${t("save")}</button><button data-ne="cancel">${t("cancel")}</button></div></div>`;
    return `<div class="entry" data-n="${esc(n.id)}"><div class="meta"><span class="chip">${esc(tagName(n.tag))}</span><span>${esc(dt(n.ts))}</span>${ed}<button class="x" data-ne="edit">${t("edit")}</button><button class="x" data-ne="del">${t("del")}</button></div><p>${esc(n.text)}</p></div>`}).join(""):`<p class="empty">${esc(t("noNotes"))}</p>`;
}
function card(k,ti,u,d,del){const safe=/^https?:\/\//.test(u)?u:"";return `<div class="ex"><span class="k">${esc(k)}</span><h3>${esc(ti)}</h3><p class="muted" style="margin:0">${esc(d)}</p>${safe?`<a href="${esc(safe)}" target="_blank" rel="noopener">${t("open")}</a>`:""}${del?`<button class="x" style="align-self:flex-start" data-ldel="${esc(del)}">${t("del")}</button>`:""}</div>`}
function renderLinks(){
  $("#exs").innerHTML=EX.map(e=>card(e[0][li()],e[1][li()],e[2],e[3][li()])).join("");
  const l=[...st.links].sort((a,b)=>(b.ts||0)-(a.ts||0));
  $("#links").innerHTML=l.length?l.map(x=>card(t("own"),x.title,x.url,x.note||"",x.id)).join(""):`<p class="empty">${t("noLinks")}</p>`;
}
function fillProj(){const m=st.meta;if(document.activeElement?.closest("#projForm"))return;$("#fName").value=m.name||"";$("#fPitch").value=m.pitch||"";$("#fRoles").value=m.roles||"";$("#fSplit").value=m.split||"";$("#fDate").value=m.date||"";$("#fDemo").value=m.demo||"";$("#fRepo").value=m.repo||"";}
function render(){renderProducts();renderHead();renderRoute();if(openNote===null||!document.getElementById("nb"))renderPhase();renderNotes();renderLinks();fillProj();}

function stepRec(id,c){return {...(c?st.custom.find(x=>x.id===id):st.steps[id])}}
function putStep(id,c,rec){if(c){const i=st.custom.findIndex(x=>x.id===id);if(i>-1)st.custom[i]=rec}else st.steps[id]=rec;save();render()}

/* export */
function exportText(){
  const l=visNotes();if(!l.length)return "";
  const head=`# ${st.meta.name||t("defName")}: ${t("expTitle")}${filt?" ("+tagName(filt)+")":""}\n${dt(Date.now())}\n`;
  return head+l.map(n=>`\n## ${tagName(n.tag)} · ${dt(n.ts)}${n.editedAt?" ("+t("edited")+")":""}\n${n.text}\n`).join("");
}
const msg=(s,extra)=>{const m=$("#expMsg");m.textContent=s;if(extra)m.append(extra)};
function download(name,text,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
$("#bDl").addEventListener("click",()=>{const txt=exportText();if(!txt)return msg(t("noneToExp"));msg("");download(`${L==="de"?"produkttagebuch":"urun-gunlugu"}-${today()}.md`,txt,"text/markdown")});
$("#bCopy").addEventListener("click",async()=>{const txt=exportText();if(!txt)return msg(t("noneToExp"));try{await navigator.clipboard.writeText(txt);msg(t("copyOk"))}catch(e){msg(t("copyNo"))}});
$("#bMail").addEventListener("click",()=>{const to=$("#mTo").value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to))return msg(t("needTo"));const body=exportText();if(!body)return msg(t("noneToExp"));
  // Mail programs cut very long links, so long journals are shortened here; the download has everything.
  const sub=$("#mSub").value.trim()||`${st.meta.name||t("defName")}: ${t("expTitle")}`;msg("");location.href=`mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(sub)}&body=${encodeURIComponent(body.slice(0,1800))}`});

/* products */
function renderProducts(){$("#products").innerHTML=data.products.map(p=>`<span class="prod"><button type="button" data-pid="${esc(p.id)}" aria-pressed="${p.id===data.active}">${esc(p.meta.name||t("defName"))}<small>${progress(p,PHD)}%</small></button>${p.meta.demo?`<a class="demo" href="${esc(p.meta.demo)}" target="_blank" rel="noopener" aria-label="${esc((p.meta.name||t("defName"))+": "+t("openDemo"))}">${t("demo")} ↗</a>`:""}</span>`).join("")+`<button type="button" class="plus" data-new>+ ${t("addProduct")}</button>`}
function resetViews(){openNote=editNote=null;filt="";document.activeElement?.blur();setAskDel(false);$("#projMsg").textContent=$("#bakMsg").textContent="";$("#nb")?.remove();$("#en")?.remove()}
function go(id){data.active=id;st=active(data);cur="p1";resetViews();save();render()}
function setAskDel(v){askDel=v;$("#bDel").textContent=t(v?"delSure":"delProduct");$("#bDelNo").hidden=!v}
function showNew(v){$("#newForm").hidden=!v;if(v)$("#newName").focus();else $("#newName").value=""}
$("#products").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if("new" in b.dataset)return showNew(true);showNew(false);go(b.dataset.pid)});
$("#newForm").addEventListener("submit",e=>{e.preventDefault();const v=$("#newName").value.trim();if(!v)return;const p=newProduct({meta:{name:v}});data.products.push(p);showNew(false);go(p.id)});
$("#newCancel").addEventListener("click",()=>showNew(false));
$("#bDel").addEventListener("click",()=>{if(!askDel)return setAskDel(true);removeProduct(data,st.id);go(data.active);showTab("road")});
$("#bDelNo").addEventListener("click",()=>setAskDel(false));
$("#bExp").addEventListener("click",()=>download(`urun-yol-haritasi-${today()}.json`,JSON.stringify(data,null,2),"application/json"));
$("#bImp").addEventListener("click",()=>$("#impFile").click());
$("#impFile").addEventListener("change",async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{const n=merge(data,JSON.parse(await f.text()));save();render();$("#bakMsg").textContent=t("impOk")+n}catch(x){$("#bakMsg").textContent=t("impNo")}});

/* events */
function showTab(k){document.querySelectorAll(".tabs button").forEach(x=>x.setAttribute("aria-selected",x.dataset.t===k));document.querySelectorAll(".panel").forEach(p=>p.classList.toggle("on",p.id===k))}
document.querySelector(".lang").addEventListener("click",e=>{const b=e.target.closest("[data-lang]");if(!b)return;L=b.dataset.lang;try{localStorage.setItem("urunLang",L)}catch(x){}applyStatic();setAskDel(false);openNote=null;editNote=null;render()});
$("#route").addEventListener("click",e=>{const b=e.target.closest(".st");if(!b)return;cur=b.dataset.p;openNote=null;try{history.replaceState(null,"","#"+cur)}catch(x){}renderRoute();renderPhase()});
document.querySelector(".tabs").addEventListener("click",e=>{const b=e.target.closest("[data-t]");if(!b)return;showTab(b.dataset.t)});
$("#phase").addEventListener("change",e=>{if(e.target.type!=="checkbox")return;const r=e.target.closest(".step"),c=r.dataset.c==="1",id=r.dataset.id,rec=stepRec(id,c);rec.done=e.target.checked;rec.at=rec.done?Date.now():0;if(rec.done)rec.doing=false;putStep(id,c,rec)});
$("#phase").addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b)return;e.preventDefault();const r=b.closest(".step"),c=r.dataset.c==="1",id=r.dataset.id,a=b.dataset.a,rec=stepRec(id,c);
  if(a==="doing"){rec.doing=!rec.doing;putStep(id,c,rec)}
  else if(a==="note"){openNote=id;renderPhase();document.getElementById("nb")?.focus()}
  else if(a==="cancel"){openNote=null;renderPhase()}
  else if(a==="saveNote"){rec.note=document.getElementById("nb").value.trim();openNote=null;putStep(id,c,rec)}
  else if(a==="del"){st.custom=st.custom.filter(x=>x.id!==id);save();render()}});
$("#phase").addEventListener("submit",e=>{e.preventDefault();const v=$("#newStep").value.trim();if(!v)return;const id=uid(),rec={ph:cur,t:v,done:false,ts:Date.now()};st.custom.push({id,...rec});save();render()});
$("#noteForm").addEventListener("submit",e=>{e.preventDefault();const v=$("#noteIn").value.trim();if(!v)return;const id=uid(),rec={text:v,tag:$("#noteTag").value,ts:Date.now()};st.notes.push({id,...rec});save();$("#noteIn").value="";render()});
$("#filters").addEventListener("click",e=>{const b=e.target.closest("[data-f]");if(!b)return;filt=b.dataset.f;editNote=null;renderNotes()});
$("#notes").addEventListener("click",e=>{const b=e.target.closest("[data-ne]");if(!b)return;const id=b.closest("[data-n]").dataset.n,a=b.dataset.ne;
  if(a==="del"){st.notes=st.notes.filter(n=>n.id!==id);save();renderNotes()}
  else if(a==="edit"){editNote=id;renderNotes();document.getElementById("en")?.focus()}
  else if(a==="cancel"){editNote=null;renderNotes()}
  else if(a==="save"){const v=document.getElementById("en").value.trim();if(!v)return;const i=st.notes.findIndex(n=>n.id===id);if(i<0)return;const rec={...st.notes[i],text:v,tag:document.getElementById("enTag").value,editedAt:Date.now()};st.notes[i]=rec;editNote=null;save();renderNotes()}});
$("#linkForm").addEventListener("submit",e=>{e.preventDefault();let u=$("#lU").value.trim();if(!/^https?:\/\//.test(u))u="https://"+u;const id=uid(),rec={title:$("#lT").value.trim(),url:u,note:$("#lN").value.trim(),ts:Date.now()};st.links.push({id,...rec});save();e.target.reset();renderLinks()});
$("#links").addEventListener("click",e=>{const b=e.target.closest("[data-ldel]");if(!b)return;st.links=st.links.filter(l=>l.id!==b.dataset.ldel);save();renderLinks()});
$("#projForm").addEventListener("submit",e=>{e.preventDefault();st.meta={name:$("#fName").value.trim(),pitch:$("#fPitch").value.trim(),roles:$("#fRoles").value.trim(),split:$("#fSplit").value.trim(),date:$("#fDate").value,demo:link($("#fDemo").value),repo:link($("#fRepo").value)};save();$("#projMsg").textContent=t("saved");document.activeElement?.blur();render()});

/* start */
let raw=null;try{raw=localStorage.getItem(KEY)}catch(e){}
let data=load(raw,()=>newProduct(EXAMPLE(L))),st=active(data);
// Data that cannot be read is kept aside instead of being overwritten.
if(data.broken){try{localStorage.setItem(KEY+".broken",raw)}catch(e){}delete data.broken}
save();applyStatic();setAskDel(false);render();
// A second tab changed something: show it here too, unless a note is being edited.
addEventListener("storage",e=>{if(e.key!==KEY||!e.newValue)return;const keep=data.active;data=load(e.newValue,()=>newProduct());if(data.products.some(p=>p.id===keep))data.active=keep;st=active(data);render()});
