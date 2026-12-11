const API_URL="https://sibs-image-api.samuelsingh368.workers.dev/generate";
const $=id=>document.getElementById(id);

const STYLES=[
  {id:"",de:"Ohne Stil",en:"No style",suffix:""},
  {id:"photo",de:"Foto",en:"Photo",suffix:"photorealistic, high detail, natural lighting"},
  {id:"3d",de:"3D",en:"3D",suffix:"3D render, soft studio lighting, high detail"},
  {id:"anime",de:"Anime",en:"Anime",suffix:"anime style, vibrant colors, clean lineart"},
  {id:"illu",de:"Illustration",en:"Illustration",suffix:"digital illustration, bold shapes, rich colors"},
  {id:"cine",de:"Filmisch",en:"Cinematic",suffix:"cinematic still, dramatic lighting, shallow depth of field"}
];

const IDEAS=[
  {de:"Futuristisches Haus im leuchtenden Wald",en:"Futuristic house in a glowing forest",prompt:"Ein futuristisches Haus inmitten eines leuchtenden Waldes bei Nacht"},
  {de:"Roter Sportwagen am Meer",en:"Red sports car by the sea",prompt:"Ein realistischer roter Sportwagen auf einer Küstenstraße bei Sonnenuntergang"},
  {de:"Kleiner Roboter beim Malen",en:"Little robot painting",prompt:"Ein niedlicher kleiner Roboter, der in einem gemütlichen Zimmer malt, 3D-Illustration"}
];

const TEXT={
  de:{
    tabStudio:"Studio",tabGallery:"Galerie",login:"Anmelden",
    heroTitle:"Beschreib es. Sibs malt es.",heroText:"Schreib unten, was du sehen willst.",
    busyTitle:"Sibs malt dein Bild",busyText:"Das dauert meist ein paar Sekunden.",
    promptLabel:"Deine Bildidee",promptPlaceholder:"Beschreibe das Bild, das du dir vorstellst …",
    styleLabel:"Stil",create:"Bild erstellen",creating:"Sibs malt …",
    download:"Herunterladen",copyPrompt:"Prompt kopieren",again:"Nochmal",newImage:"Neues Bild",
    copied:"Prompt kopiert",emptyPrompt:"Beschreibe zuerst dein Bild.",
    failed:"Das Bild konnte nicht erstellt werden. Versuche es gleich noch einmal.",
    timeout:"Die Erstellung hat zu lange gedauert. Versuche es noch einmal.",
    galleryTitle:"Deine Bilder",galleryNote:"Gespeichert in diesem Browser. Mit Konto später auf allen Geräten.",
    emptyTitle:"Noch keine Bilder",emptyText:"Alles, was du erstellst, landet automatisch hier.",emptyCta:"Erstes Bild erstellen",
    open:"Öffnen",remove:"Löschen",removeConfirm:"Dieses Bild löschen?",removed:"Bild gelöscht",
    accountTitle:"Bei Sibs anmelden",authNote:"Konten und geräteübergreifendes Speichern kommen mit dem Backend.",
    loginTab:"Anmelden",registerTab:"Registrieren",email:"E-Mail",password:"Passwort",
    loginSubmit:"Anmelden",registerSubmit:"Konto erstellen",
    authSoon:"Die Anmeldung ist noch nicht mit einem Server verbunden."
  },
  en:{
    tabStudio:"Studio",tabGallery:"Gallery",login:"Sign in",
    heroTitle:"Describe it. Sibs paints it.",heroText:"Write below what you want to see.",
    busyTitle:"Sibs is painting your image",busyText:"This usually takes a few seconds.",
    promptLabel:"Your image idea",promptPlaceholder:"Describe the image you have in mind …",
    styleLabel:"Style",create:"Create image",creating:"Painting …",
    download:"Download",copyPrompt:"Copy prompt",again:"Redo",newImage:"New image",
    copied:"Prompt copied",emptyPrompt:"Describe your image first.",
    failed:"The image could not be created. Try again in a moment.",
    timeout:"Creating the image took too long. Try again.",
    galleryTitle:"Your images",galleryNote:"Saved in this browser. With an account, on all your devices later.",
    emptyTitle:"No images yet",emptyText:"Everything you create is saved here automatically.",emptyCta:"Create your first image",
    open:"Open",remove:"Delete",removeConfirm:"Delete this image?",removed:"Image deleted",
    accountTitle:"Sign in to Sibs",authNote:"Accounts and saving across devices arrive with the backend.",
    loginTab:"Sign in",registerTab:"Register",email:"Email",password:"Password",
    loginSubmit:"Sign in",registerSubmit:"Create account",
    authSoon:"Sign-in is not connected to a server yet."
  }
};

const state={lang:"de",view:"studio",style:"",busy:false,current:null,items:[],authMode:"login",timer:null,toastTimer:null};
const t=key=>TEXT[state.lang][key]||key;

function storeGet(key){try{return localStorage.getItem(key)}catch{return null}}
function storeSet(key,value){try{localStorage.setItem(key,value)}catch{}}

const db={
  handle:null,
  open(){
    if(this.handle)return Promise.resolve(this.handle);
    return new Promise((resolve,reject)=>{
      if(!window.indexedDB){reject(new Error("no idb"));return}
      const req=indexedDB.open("sibs",1);
      req.onupgradeneeded=()=>req.result.createObjectStore("images",{keyPath:"id"});
      req.onsuccess=()=>{this.handle=req.result;resolve(req.result)};
      req.onerror=()=>reject(req.error);
    });
  },
  async run(mode,fn){
    const conn=await this.open();
    return new Promise((resolve,reject)=>{
      const tx=conn.transaction("images",mode);
      const result=fn(tx.objectStore("images"));
      tx.oncomplete=()=>resolve(result.result);
      tx.onerror=()=>reject(tx.error);
    });
  },
  all(){return this.run("readonly",s=>s.getAll())},
  put(item){return this.run("readwrite",s=>s.put(item))},
  remove(id){return this.run("readwrite",s=>s.delete(id))}
};

function toast(message,isError){
  const el=$("toast");
  el.textContent=message;
  el.classList.toggle("error",Boolean(isError));
  el.classList.add("show");
  clearTimeout(state.toastTimer);
  state.toastTimer=setTimeout(()=>el.classList.remove("show"),3600);
}

function applyLanguage(){
  document.documentElement.lang=state.lang;
  $("languageToggle").textContent=state.lang.toUpperCase();
  document.querySelectorAll("[data-i18n]").forEach(el=>{el.textContent=t(el.dataset.i18n)});
  document.querySelectorAll("[data-i18n-ph]").forEach(el=>{el.placeholder=t(el.dataset.i18nPh)});
  document.querySelectorAll("[data-i18n-aria]").forEach(el=>{el.setAttribute("aria-label",t(el.dataset.i18nAria))});
  $("authSubmit").textContent=t(state.authMode==="login"?"loginSubmit":"registerSubmit");
  $("generateLabel").textContent=t(state.busy?"creating":"create");
  renderStyles();
  renderIdeas();
  renderGallery();
}

function renderStyles(){
  $("styles").replaceChildren(...STYLES.map(s=>{
    const b=document.createElement("button");
    b.type="button";b.className="style";b.setAttribute("role","radio");
    b.setAttribute("aria-checked",String(state.style===s.id));
    b.textContent=s[state.lang];
    b.addEventListener("click",()=>{state.style=s.id;renderStyles()});
    return b;
  }));
}

function renderIdeas(){
  $("ideas").replaceChildren(...IDEAS.map(i=>{
    const b=document.createElement("button");
    b.type="button";b.className="idea";b.textContent=i[state.lang];
    b.addEventListener("click",()=>{$("prompt").value=i.prompt;autosize();$("prompt").focus()});
    return b;
  }));
}

function autosize(){
  const el=$("prompt");
  el.style.height="auto";
  el.style.height=Math.min(el.scrollHeight,180)+"px";
}

function setView(view){
  state.view=view;
  $("viewStudio").hidden=view!=="studio";
  $("viewGallery").hidden=view!=="gallery";
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("is-active",b.dataset.view===view));
  if(view==="gallery")renderGallery();
  window.scrollTo({top:0});
}

function setStage(name){$("stage").dataset.state=name}

function startTimer(){
  const started=Date.now();
  $("timer").textContent="0 s";
  clearInterval(state.timer);
  state.timer=setInterval(()=>{$("timer").textContent=Math.floor((Date.now()-started)/1000)+" s"},500);
}

function stopTimer(){clearInterval(state.timer)}

function fullPrompt(prompt,styleId){
  const style=STYLES.find(s=>s.id===styleId);
  return style&&style.suffix?prompt+", "+style.suffix:prompt;
}

async function toDataUrl(src){
  if(src.startsWith("data:"))return src;
  try{
    const blob=await (await fetch(src)).blob();
    return await new Promise((resolve,reject)=>{
      const r=new FileReader();
      r.onload=()=>resolve(r.result);
      r.onerror=()=>reject(r.error);
      r.readAsDataURL(blob);
    });
  }catch{return src}
}

function showResult(item){
  state.current=item;
  const img=document.createElement("img");
  img.src=item.image;
  img.alt=item.prompt;
  $("frame").replaceChildren(img);
  $("resultPrompt").textContent=item.prompt;
  const link=$("downloadButton");
  link.href=item.image;
  link.download="sibs-"+item.id+".png";
  setStage("done");
}

async function generate(){
  if(state.busy)return;
  const prompt=$("prompt").value.trim();
  if(!prompt){toast(t("emptyPrompt"),true);$("prompt").focus();return}
  state.busy=true;
  $("generateButton").disabled=true;
  $("generateLabel").textContent=t("creating");
  setStage("busy");
  startTimer();
  const controller=new AbortController();
  const abort=setTimeout(()=>controller.abort(),120000);
  try{
    const response=await fetch(API_URL,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({prompt:fullPrompt(prompt,state.style)}),
      signal:controller.signal
    });
    let data={};
    try{data=await response.json()}catch{}
    if(!response.ok||!data.image)throw new Error(data.error||t("failed"));
    const image=await toDataUrl(data.image);
    const item={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),prompt,style:state.style,image,created:Date.now()};
    showResult(item);
    state.items.unshift(item);
    updateCount();
    db.put(item).catch(()=>{});
  }catch(error){
    setStage(state.current?"done":"idle");
    toast(error.name==="AbortError"?t("timeout"):(error.message||t("failed")),true);
  }finally{
    clearTimeout(abort);
    stopTimer();
    state.busy=false;
    $("generateButton").disabled=false;
    $("generateLabel").textContent=t("create");
  }
}

function updateCount(){
  const el=$("count");
  el.textContent=String(state.items.length);
  el.hidden=state.items.length===0;
}

function download(item){
  const a=document.createElement("a");
  a.href=item.image;
  a.download="sibs-"+item.id+".png";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function openItem(item){
  $("prompt").value=item.prompt;
  state.style=item.style||"";
  renderStyles();
  autosize();
  showResult(item);
  setView("studio");
}

function renderGallery(){
  const grid=$("grid");
  $("empty").hidden=state.items.length>0;
  grid.hidden=state.items.length===0;
  grid.replaceChildren(...state.items.map(item=>{
    const tile=document.createElement("article");
    tile.className="tile";
    const img=document.createElement("img");
    img.src=item.image;img.alt=item.prompt;img.loading="lazy";
    const over=document.createElement("div");
    over.className="tile-over";
    const p=document.createElement("p");
    p.className="tile-prompt";p.textContent=item.prompt;
    const actions=document.createElement("div");
    actions.className="tile-actions";
    const open=document.createElement("button");
    open.type="button";open.className="mini";open.textContent=t("open");
    open.addEventListener("click",()=>openItem(item));
    const dl=document.createElement("button");
    dl.type="button";dl.className="mini";dl.textContent=t("download");
    dl.addEventListener("click",()=>download(item));
    const del=document.createElement("button");
    del.type="button";del.className="mini danger";del.textContent=t("remove");
    del.addEventListener("click",()=>removeItem(item));
    actions.append(open,dl,del);
    over.append(p,actions);
    tile.append(img,over);
    return tile;
  }));
}

async function removeItem(item){
  if(!confirm(t("removeConfirm")))return;
  state.items=state.items.filter(i=>i.id!==item.id);
  if(state.current&&state.current.id===item.id){state.current=null;setStage("idle")}
  updateCount();
  renderGallery();
  try{await db.remove(item.id)}catch{}
  toast(t("removed"));
}

function setAuthMode(mode){
  state.authMode=mode;
  document.querySelectorAll(".seg-btn").forEach(b=>b.classList.toggle("is-active",b.dataset.mode===mode));
  $("authSubmit").textContent=t(mode==="login"?"loginSubmit":"registerSubmit");
  $("password").autocomplete=mode==="login"?"current-password":"new-password";
}

$("dock").addEventListener("submit",e=>{e.preventDefault();generate()});
$("prompt").addEventListener("input",autosize);
$("prompt").addEventListener("keydown",e=>{
  if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();generate()}
});
$("languageToggle").addEventListener("click",()=>{
  state.lang=state.lang==="de"?"en":"de";
  storeSet("sibs-lang",state.lang);
  applyLanguage();
});
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
$("emptyButton").addEventListener("click",()=>{setView("studio");$("prompt").focus()});
$("newButton").addEventListener("click",()=>{
  state.current=null;
  $("prompt").value="";
  autosize();
  setStage("idle");
  $("prompt").focus();
});
$("againButton").addEventListener("click",generate);
$("copyButton").addEventListener("click",async()=>{
  if(!state.current)return;
  try{await navigator.clipboard.writeText(state.current.prompt);toast(t("copied"))}catch{}
});
$("accountButton").addEventListener("click",()=>$("accountDialog").showModal());
$("accountDialog").addEventListener("click",e=>{if(e.target===e.currentTarget)e.currentTarget.close()});
document.querySelectorAll(".seg-btn").forEach(b=>b.addEventListener("click",()=>setAuthMode(b.dataset.mode)));
$("authForm").addEventListener("submit",e=>{e.preventDefault();toast(t("authSoon"),true)});

state.lang=storeGet("sibs-lang")==="en"?"en":"de";
applyLanguage();
db.all().then(items=>{
  state.items=items.sort((a,b)=>b.created-a.created);
  updateCount();
  renderGallery();
}).catch(()=>{});
