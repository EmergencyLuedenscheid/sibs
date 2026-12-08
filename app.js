import { Client } from "https://cdn.jsdelivr.net/npm/@gradio/client/+esm";
const translations = {
 de:{newChat:"Neuer Chat",workspace:"WORKSPACE",chat:"Chat",images:"Bilder",notConnected:"KI-Backend noch nicht verbunden",founder:"Mitgründer",workspaceTitle:"Dein Workspace",private:"Privater Bereich",headline:"Was möchtest du erschaffen?",subheadline:"Schreib Sibs, was du brauchst. Wir bauen hier deine eigene KI-Plattform auf.",suggest1:"Etwas verständlich erklären",suggest2:"Eine Idee entwickeln",suggest3:"Code schreiben",backendNote:"Die Webseite ist bereit. Verbinde jetzt das eigene Modell über die Konfiguration.",placeholder:"Schreibe eine Nachricht an Sibs…",chatModeLabel:"Chat-Modus",disclaimer:"Sibs nutzt eigene Open-Source-Modelle. Die kostenlose GPU-Nutzung ist begrenzt.",imagePlaceholder:"Beschreibe das Bild, das Sibs erstellen soll…",imageModeLabel:"Bild-Modus",backendMissing:"Das KI-Backend ist noch nicht konfiguriert. Trage deine Hugging Face Space-ID in config.js ein.",imageMissing:"Die Bildgenerierung ist noch nicht konfiguriert. Trage deine Hugging Face Space-ID in config.js ein.",empty:"Schreibe zuerst eine Nachricht.",newChatToast:"Neuer Chat gestartet.",attach:"Dateianhänge kommen später dazu.",connecting:"Verbinde mit Sibs-Modell…",connectionError:"Verbindung fehlgeschlagen. Prüfe, ob dein Hugging Face Space läuft.",imageError:"Das Bild konnte nicht erstellt werden. Prüfe den Space und das GPU-Kontingent."},
 en:{newChat:"New chat",workspace:"WORKSPACE",chat:"Chat",images:"Images",notConnected:"AI backend not connected yet",founder:"Co-founder",workspaceTitle:"Your workspace",private:"Private area",headline:"What would you like to create?",subheadline:"Tell Sibs what you need. We are building your own AI platform here.",suggest1:"Explain something clearly",suggest2:"Develop an idea",suggest3:"Write code",backendNote:"The website is ready. Connect the custom model using the configuration.",placeholder:"Write a message to Sibs…",chatModeLabel:"Chat mode",disclaimer:"Sibs uses its own open-source models. Free GPU usage is limited.",imagePlaceholder:"Describe the image you want Sibs to create…",imageModeLabel:"Image mode",backendMissing:"The AI backend is not configured. Add your Hugging Face Space ID to config.js.",imageMissing:"Image generation is not configured. Add your Hugging Face Space ID to config.js.",empty:"Write a message first.",newChatToast:"New chat started.",attach:"File attachments will be added later.",connecting:"Connecting to Sibs model…",connectionError:"Connection failed. Check whether your Hugging Face Space is running.",imageError:"The image could not be generated. Check the Space and GPU quota."}
};
let language="de",mode="chat",clientPromise=null,chatHistory=[];
const $=id=>document.getElementById(id),messages=$("messages"),welcome=$("welcome"),promptBox=$("prompt");
function t(k){return translations[language][k]||k}
function toast(m){const e=$("toast");e.textContent=m;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),2600)}
function applyLanguage(){document.documentElement.lang=language;document.querySelectorAll("[data-i18n]").forEach(e=>e.textContent=t(e.dataset.i18n));document.querySelectorAll("[data-i18n-placeholder]").forEach(e=>e.placeholder=t(e.dataset.i18nPlaceholder));$("languageToggle").textContent=language.toUpperCase();updateMode()}
function updateMode(){$("chatMode").classList.toggle("active",mode==="chat");$("imageMode").classList.toggle("active",mode==="image");$("modeIndicator").textContent=(mode==="chat"?"◉ ":"▧ ")+t(mode==="chat"?"chatModeLabel":"imageModeLabel");promptBox.placeholder=t(mode==="chat"?"placeholder":"imagePlaceholder")}
function addMessage(text,who){const row=document.createElement("div");row.className="message "+who;const avatar=document.createElement("div");avatar.className="message-avatar";avatar.textContent="S";const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=text;row.append(avatar,bubble);messages.append(row);row.scrollIntoView({behavior:"smooth",block:"nearest"});return bubble}
function addImageMessage(url){const row=document.createElement("div");row.className="message assistant";const avatar=document.createElement("div");avatar.className="message-avatar";avatar.textContent="S";const bubble=document.createElement("div");bubble.className="bubble";const img=document.createElement("img");img.src=url;img.alt="Von Sibs generiertes Bild";img.className="generated-image";img.loading="lazy";bubble.append(img);row.append(avatar,bubble);messages.append(row);row.scrollIntoView({behavior:"smooth",block:"nearest"})}
function resetChat(){messages.replaceChildren();welcome.hidden=false;promptBox.value="";chatHistory=[];clientPromise=null;promptBox.focus();toast(t("newChatToast"))}
async function getClient(){const space=(window.SIBS_CONFIG?.HF_SPACE_ID||"").trim();if(!space)throw new Error("NO_SPACE");if(!clientPromise)clientPromise=Client.connect(space);return clientPromise}
$("newChat").addEventListener("click",resetChat);
$("chatMode").addEventListener("click",()=>{mode="chat";updateMode()});
$("imageMode").addEventListener("click",()=>{mode="image";updateMode()});
$("languageToggle").addEventListener("click",()=>{language=language==="de"?"en":"de";applyLanguage()});
$("menuToggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("attachButton").addEventListener("click",()=>toast(t("attach")));
document.querySelectorAll(".suggestion").forEach(b=>b.addEventListener("click",()=>{promptBox.value=b.dataset.prompt;promptBox.focus()}));
promptBox.addEventListener("input",()=>{promptBox.style.height="auto";promptBox.style.height=Math.min(promptBox.scrollHeight,160)+"px"});
$("composer").addEventListener("submit",async ev=>{
 ev.preventDefault();const value=promptBox.value.trim();if(!value){toast(t("empty"));return}
 welcome.hidden=true;addMessage(value,"user");promptBox.value="";promptBox.style.height="auto";$("sendButton").disabled=true;
 const waiting=addMessage(t("connecting"),"assistant");
 try{
  const client=await getClient();
  if(mode==="chat"){const result=await client.predict("/chat",[value,chatHistory]);const answer=String(result.data?.[0]??"");waiting.textContent=answer;chatHistory.push({role:"user",content:value},{role:"assistant",content:answer});chatHistory=chatHistory.slice(-16)}
  else{const result=await client.predict("/generate_image",[value]);const out=result.data?.[0];waiting.remove();const url=typeof out==="string"?out:out?.url;if(!url)throw new Error("NO_IMAGE");addImageMessage(url)}
 }catch(err){waiting.textContent=err.message==="NO_SPACE"?t("backendMissing"):(mode==="chat"?t("connectionError"):t("imageError"));clientPromise=null}
 finally{$("sendButton").disabled=false;promptBox.focus()}
});
applyLanguage();
