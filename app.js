const translations = {
  de: {newChat:"Neuer Chat",workspace:"WORKSPACE",chat:"Chat",images:"Bilder",notConnected:"KI-Backend noch nicht verbunden",founder:"Mitgründer",workspaceTitle:"Dein Workspace",private:"Privater Bereich",headline:"Was möchtest du erschaffen?",subheadline:"Schreib Sibs, was du brauchst. Wir bauen hier deine eigene KI-Plattform auf.",suggest1:"Etwas verständlich erklären",suggest2:"Eine Idee entwickeln",suggest3:"Code schreiben",backendNote:"Die Oberfläche steht. Das eigene KI-Modell wird als Nächstes angebunden.",placeholder:"Schreibe eine Nachricht an Sibs…",chatModeLabel:"Chat-Modus",disclaimer:"Sibs befindet sich im Aufbau. Antworten werden erst möglich, wenn das eigene Modell verbunden ist.",imagePlaceholder:"Beschreibe das Bild, das Sibs erstellen soll…",imageModeLabel:"Bild-Modus",backendMissing:"Das eigene KI-Modell ist noch nicht angebunden. Die Oberfläche funktioniert bereits – als Nächstes richten wir die Modell-Umgebung ein.",imageMissing:"Die Bildgenerierung ist noch nicht angebunden. Dafür richten wir anschließend eine eigene Bildmodell-Umgebung ein.",empty:"Schreibe zuerst eine Nachricht.",newChatToast:"Neuer Chat gestartet.",attach:"Dateianhänge kommen später dazu."},
  en: {newChat:"New chat",workspace:"WORKSPACE",chat:"Chat",images:"Images",notConnected:"AI backend not connected yet",founder:"Co-founder",workspaceTitle:"Your workspace",private:"Private area",headline:"What would you like to create?",subheadline:"Tell Sibs what you need. We are building your own AI platform here.",suggest1:"Explain something clearly",suggest2:"Develop an idea",suggest3:"Write code",backendNote:"The interface is ready. The custom AI model will be connected next.",placeholder:"Write a message to Sibs…",chatModeLabel:"Chat mode",disclaimer:"Sibs is under construction. Responses will be available once the custom model is connected.",imagePlaceholder:"Describe the image you want Sibs to create…",imageModeLabel:"Image mode",backendMissing:"The custom AI model is not connected yet. The interface already works – next we will set up the model environment.",imageMissing:"Image generation is not connected yet. We will set up a dedicated image-model environment next.",empty:"Write a message first.",newChatToast:"New chat started.",attach:"File attachments will be added later."}
};
let language = "de";
let mode = "chat";
const $ = id => document.getElementById(id);
const messages = $("messages");
const welcome = $("welcome");
const promptBox = $("prompt");
function t(key){return translations[language][key] || key;}
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400);}
function applyLanguage(){
  document.documentElement.lang=language;
  document.querySelectorAll("[data-i18n]").forEach(el=>{const key=el.dataset.i18n;el.textContent=t(key);});
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>el.placeholder=t(el.dataset.i18nPlaceholder));
  $("languageToggle").textContent=language.toUpperCase();
  updateMode();
}
function updateMode(){
  $("chatMode").classList.toggle("active",mode==="chat");
  $("imageMode").classList.toggle("active",mode==="image");
  $("modeIndicator").innerHTML=(mode==="chat"?"◉ ":"▧ ")+t(mode==="chat"?"chatModeLabel":"imageModeLabel");
  promptBox.placeholder=t(mode==="chat"?"placeholder":"imagePlaceholder");
}
function addMessage(text,who){
  const row=document.createElement("div");row.className="message "+who;
  const avatar=document.createElement("div");avatar.className="message-avatar";avatar.textContent=who==="user"?"S":"S";
  const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=text;
  row.append(avatar,bubble);messages.append(row);row.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function resetChat(){messages.replaceChildren();welcome.hidden=false;promptBox.value="";promptBox.focus();toast(t("newChatToast"));}
$("newChat").addEventListener("click",resetChat);
$("chatMode").addEventListener("click",()=>{mode="chat";updateMode();});
$("imageMode").addEventListener("click",()=>{mode="image";updateMode();});
$("languageToggle").addEventListener("click",()=>{language=language==="de"?"en":"de";applyLanguage();});
$("menuToggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("attachButton").addEventListener("click",()=>toast(t("attach")));
document.querySelectorAll(".suggestion").forEach(button=>button.addEventListener("click",()=>{promptBox.value=button.dataset.prompt;promptBox.focus();}));
promptBox.addEventListener("input",()=>{promptBox.style.height="auto";promptBox.style.height=Math.min(promptBox.scrollHeight,160)+"px";});
$("composer").addEventListener("submit",event=>{
  event.preventDefault();
  const value=promptBox.value.trim();if(!value){toast(t("empty"));return;}
  welcome.hidden=true;addMessage(value,"user");promptBox.value="";promptBox.style.height="auto";
  addMessage(mode==="chat"?t("backendMissing"):t("imageMissing"),"assistant");
});
applyLanguage();