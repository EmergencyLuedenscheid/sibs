import { Client } from "https://cdn.jsdelivr.net/npm/@gradio/client/+esm";

const translations = {
 de:{
  workspace:"IMAGE WORKSPACE",imageAI:"Bilder-KI",notConnected:"Bildmodell noch nicht verbunden",imageGenerator:"Bildgenerator",workspaceTitle:"Sibs Bilderstudio",
  headline:"Was möchtest du erschaffen?",subheadline:"Beschreibe dein Bild. Sibs erstellt daraus ein Bild.",promptLabel:"Deine Bildbeschreibung",promptPlaceholder:"Beschreibe das Bild, das Sibs erstellen soll…",
  resolution:"Erste Modellversion: 64 × 64 Pixel",generate:"Bild generieren",resultTitle:"Dein Ergebnis",trainingTitle:"Sibs beim Lernen helfen",
  trainingInfo:"Du kannst freiwillig ein Bild mit Beschreibung als Trainingsbeispiel einreichen. Es wird nicht ungefragt verwendet.",
  trainingPromptLabel:"Was zeigt das Bild?",trainingPlaceholder:"Kurze Bildbeschreibung…",chooseImage:"Bild auswählen",
  consent:"Ich willige ein, dass dieses Bild und die Beschreibung als Trainingsdaten für Sibs gespeichert und verwendet werden.",
  contribute:"Freiwillig zum Training beitragen",storageNote:"Hinweis: Im kostenlosen Hosting können eingereichte Daten bei einem Neustart verloren gehen. Dauerhaftes Community-Training wird erst nach Einrichtung eines persistenten Datenspeichers aktiviert.",
  disclaimer:"Sibs ist eine experimentelle Bilder-KI. Das Modell muss zunächst trainiert werden.",
  missing:"Das Bildmodell ist noch nicht verbunden. Die Space-ID fehlt in config.js.",connecting:"Sibs erstellt dein Bild…",
  connectionError:"Verbindung fehlgeschlagen. Prüfe, ob das Sibs-Modell online ist.",modelNotReady:"Das eigene Sibs-Modell wurde noch nicht trainiert. Es kann noch keine Bilder erzeugen.",
  imageError:"Das Bild konnte nicht erstellt werden. Prüfe das Backend.",empty:"Bitte beschreibe zuerst dein Bild.",
  consentRequired:"Bitte bestätige zuerst deine freiwillige Einwilligung.",fileRequired:"Bitte wähle ein Bild aus.",
  contributionSent:"Danke! Dein Bild wurde als Trainingsbeitrag eingereicht.",contributionError:"Der Trainingsbeitrag konnte nicht gespeichert werden.",
  uploadBusy:"Beitrag wird übermittelt…",ready:"Bildmodell verbunden"
 },
 en:{
  workspace:"IMAGE WORKSPACE",imageAI:"Image AI",notConnected:"Image model not connected",imageGenerator:"Image generator",workspaceTitle:"Sibs Image Studio",
  headline:"What would you like to create?",subheadline:"Describe your image. Sibs will create it.",promptLabel:"Your image prompt",promptPlaceholder:"Describe the image you want Sibs to create…",
  resolution:"First model version: 64 × 64 pixels",generate:"Generate image",resultTitle:"Your result",trainingTitle:"Help Sibs learn",
  trainingInfo:"You can voluntarily submit an image and caption as a training example. Nothing is used without your consent.",
  trainingPromptLabel:"What is shown in the image?",trainingPlaceholder:"Short image description…",chooseImage:"Choose image",
  consent:"I agree that this image and its caption may be stored and used as training data for Sibs.",
  contribute:"Voluntarily contribute to training",storageNote:"Note: On free hosting, submitted data may be lost when the Space restarts. Persistent community training will only be enabled after persistent storage is configured.",
  disclaimer:"Sibs is an experimental image AI. The model must be trained first.",
  missing:"The image model is not connected yet. The Space ID is missing in config.js.",connecting:"Sibs is creating your image…",
  connectionError:"Connection failed. Check whether the Sibs model is online.",modelNotReady:"The custom Sibs model has not been trained yet. It cannot generate images yet.",
  imageError:"The image could not be created. Check the backend.",empty:"Please describe your image first.",
  consentRequired:"Please confirm your voluntary consent first.",fileRequired:"Please choose an image first.",
  contributionSent:"Thank you! Your image was submitted as a training contribution.",contributionError:"The training contribution could not be saved.",
  uploadBusy:"Submitting contribution…",ready:"Image model connected"
 }
};

let language="de", clientPromise=null;
const $=id=>document.getElementById(id);
function t(key){return translations[language][key]||key}
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),3000)}
function applyLanguage(){
 document.documentElement.lang=language;
 document.querySelectorAll("[data-i18n]").forEach(el=>el.textContent=t(el.dataset.i18n));
 document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>el.placeholder=t(el.dataset.i18nPlaceholder));
 $("languageToggle").textContent=language.toUpperCase();
}
async function getClient(){
 const space=(window.SIBS_CONFIG?.HF_SPACE_ID||"").trim();
 if(!space)throw new Error("NO_SPACE");
 if(!clientPromise)clientPromise=Client.connect(space);
 return clientPromise;
}
$("languageToggle").addEventListener("click",()=>{language=language==="de"?"en":"de";applyLanguage()});
$("generateButton").addEventListener("click",async()=>{
 const prompt=$("prompt").value.trim();
 if(!prompt){toast(t("empty"));return}
 const button=$("generateButton");
 button.disabled=true;button.textContent=t("connecting");
 $("resultSection").hidden=false;$("result").replaceChildren();
 $("result").textContent=t("connecting");$("resultCaption").textContent="";
 try{
  const client=await getClient();
  const response=await client.predict("/generate_image",[prompt]);
  const output=response.data?.[0];
  const url=typeof output==="string"?output:output?.url;
  if(!url)throw new Error("NO_IMAGE");
  const image=document.createElement("img");image.src=url;image.alt="Sibs generiertes Bild";image.className="generated-image";
  $("result").replaceChildren(image);
  $("resultCaption").textContent=language==="de"?"Hier ist dein Bild!":"Here is your image!";
 }catch(error){
  clientPromise=null;
  $("result").textContent=error.message==="NO_SPACE"?t("missing"):error.message==="MODEL_NOT_READY"?t("modelNotReady"):error.message==="NO_IMAGE"?t("imageError"):t("connectionError");
 }finally{button.disabled=false;button.innerHTML='<span>✦</span><span>'+t("generate")+'</span>'}
});
$("contributeButton").addEventListener("click",async()=>{
 const file=$("trainingImage").files?.[0],caption=$("trainingPrompt").value.trim();
 if(!file){toast(t("fileRequired"));return}
 if(!$("trainingConsent").checked){toast(t("consentRequired"));return}
 if(!caption){toast(t("empty"));return}
 const button=$("contributeButton");button.disabled=true;button.textContent=t("uploadBusy");
 try{
  const client=await getClient();
  await client.predict("/contribute_image",[file,caption,true]);
  toast(t("contributionSent"));$("trainingImage").value="";$("trainingPrompt").value="";$("trainingConsent").checked=false;
 }catch(error){clientPromise=null;toast(t("contributionError"))}
 finally{button.disabled=false;button.textContent=t("contribute")}
});
applyLanguage();