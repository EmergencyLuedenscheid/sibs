const API_URL="https://sibs-image-api.samuelsingh368.workers.dev/generate";
const $=id=>document.getElementById(id);
let lang="de";
const words={de:{empty:"Bitte beschreibe zuerst dein Bild.",loading:"Sibs erstellt dein Bild …",loadingInfo:"Deine Idee wird gerade zum Bild.",failed:"Das Bild konnte nicht erstellt werden. Bitte versuche es erneut.",done:"Hier ist dein Bild!",generate:"Bild erstellen"},en:{empty:"Please describe your image first.",loading:"Sibs is creating your image …",loadingInfo:"Your idea is becoming an image.",failed:"The image could not be created. Please try again.",done:"Hier ist dein Bild!",generate:"Create image"}};
const t=k=>words[lang][k]||k;
function toast(message){const e=$("toast");e.textContent=message;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),3500)}
function applyLanguage(){document.documentElement.lang=lang;$("languageToggle").textContent=lang.toUpperCase();$("generateButton").querySelector("span:last-child").textContent=t("generate")}
function showImage(url){const img=document.createElement("img");img.src=url;img.alt="Von Sibs generiertes Bild";img.className="generated-image";$("result").replaceChildren(img);$("downloadButton").href=url;$("downloadButton").hidden=false}
async function generate(){const prompt=$("prompt").value.trim();if(!prompt){toast(t("empty"));return}const button=$("generateButton");button.disabled=true;button.querySelector("span:last-child").textContent=t("loading");$("loadingPanel").hidden=false;$("loadingTitle").textContent=t("loading");$("loadingText").textContent=t("loadingInfo");$("resultSection").hidden=true;$("downloadButton").hidden=true;try{const response=await fetch(API_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt})});const data=await response.json();if(!response.ok||!data.image)throw new Error(data.error||"Generation failed");$("resultSection").hidden=false;showImage(data.image);$("resultCaption").textContent=t("done")}catch(error){toast(error.message||t("failed"))}finally{$("loadingPanel").hidden=true;button.disabled=false;button.querySelector("span:last-child").textContent=t("generate")}}
$("generateButton").addEventListener("click",generate);
$("prompt").addEventListener("keydown",event=>{if((event.ctrlKey||event.metaKey)&&event.key==="Enter")generate()});
$("languageToggle").addEventListener("click",()=>{lang=lang==="de"?"en":"de";applyLanguage()});
$("newImageButton").addEventListener("click",()=>{$("prompt").value="";$("resultSection").hidden=true;$("loadingPanel").hidden=true;$("prompt").focus()});
document.querySelectorAll(".suggestion").forEach(button=>button.addEventListener("click",()=>{$("prompt").value=button.dataset.prompt;$("prompt").focus()}));
applyLanguage();