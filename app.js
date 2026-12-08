const API_URL = "https://sibs-image-api.samuelsingh368.workers.dev/generate";
const $ = id => document.getElementById(id);
let lang = "de";
const words = {
 de:{empty:"Bitte beschreibe zuerst dein Bild.",loading:"Sibs erstellt dein Bild …",loadingInfo:"Einen Augenblick – deine Idee wird zum Bild.",failed:"Das Bild konnte nicht erstellt werden. Bitte versuche es erneut.",done:"Hier ist dein Bild!",generate:"Bild generieren",ready:"Sibs-Bildgenerator verbunden"},
 en:{empty:"Please describe your image first.",loading:"Sibs is creating your image …",loadingInfo:"One moment – your idea is becoming an image.",failed:"The image could not be created. Please try again.",done:"Hier ist dein Bild!",generate:"Generate image",ready:"Sibs image generator connected"}
};
const t = key => words[lang][key] || key;
function toast(message){const e=$("toast");e.textContent=message;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),3500)}
function applyLanguage(){document.documentElement.lang=lang;$("languageToggle").textContent=lang.toUpperCase();$("generateButton").querySelector("span:last-child").textContent=t("generate");$("connectionText").textContent=t("ready")}
function showImage(dataUrl){const image=document.createElement("img");image.src=dataUrl;image.alt="Von Sibs generiertes Bild";image.className="generated-image";$("result").replaceChildren(image);const link=$("downloadButton");link.href=dataUrl;link.hidden=false}
$("languageToggle").addEventListener("click",()=>{lang=lang==="de"?"en":"de";applyLanguage()});
$("generateButton").addEventListener("click",async()=>{
 const prompt=$("prompt").value.trim();if(!prompt){toast(t("empty"));return}
 const button=$("generateButton");button.disabled=true;button.querySelector("span:last-child").textContent=t("loading");
 $("loadingPanel").hidden=false;$("loadingTitle").textContent=t("loading");$("loadingText").textContent=t("loadingInfo");$("resultSection").hidden=true;$("downloadButton").hidden=true;
 try{
  const response=await fetch(API_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt})});
  const data=await response.json();if(!response.ok||!data.image)throw new Error(data.error||"Generation failed");
  $("resultSection").hidden=false;showImage(data.image);$("resultCaption").textContent=t("done");
 }catch(error){toast(error.message||t("failed"))}
 finally{$("loadingPanel").hidden=true;button.disabled=false;button.querySelector("span:last-child").textContent=t("generate")}
});
applyLanguage();
