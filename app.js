const API_URL = "https://sibs-image-api.samuelsingh368.workers.dev/generate";

const words = {
  de: {
    empty: "Bitte beschreibe zuerst dein Bild.",
    loading: "Sibs erstellt dein Bild …",
    failed: "Das Bild konnte nicht erstellt werden. Bitte versuche es erneut.",
    done: "Hier ist dein Bild!",
    generate: "Bild generieren",
    ready: "Sibs-Bildgenerator verbunden",
    waiting: "Bereit für deine Bildbeschreibung"
  },
  en: {
    empty: "Please describe your image first.",
    loading: "Sibs is creating your image …",
    failed: "The image could not be created. Please try again.",
    done: "Hier ist dein Bild!",
    generate: "Generate image",
    ready: "Sibs image generator connected",
    waiting: "Ready for your image prompt"
  }
};

let lang = "de";
const $ = id => document.getElementById(id);
const t = key => words[lang][key] || key;

function toast(message) {
  const element = $("toast");
  element.textContent = message;
  element.classList.add("show");
  setTimeout(() => element.classList.remove("show"), 3500);
}

function applyLanguage() {
  document.documentElement.lang = lang;
  $("languageToggle").textContent = lang.toUpperCase();
  $("generateButton").querySelector("span:last-child").textContent = t("generate");
  $("connectionText").textContent = t("ready");
}

function showImage(dataUrl) {
  const image = document.createElement("img");
  image.src = dataUrl;
  image.alt = "Von Sibs generiertes Bild";
  image.className = "generated-image";
  $("result").replaceChildren(image);
}

$("languageToggle").addEventListener("click", () => {
  lang = lang === "de" ? "en" : "de";
  applyLanguage();
});

$("generateButton").addEventListener("click", async () => {
  const prompt = $("prompt").value.trim();
  if (!prompt) {
    toast(t("empty"));
    return;
  }

  const button = $("generateButton");
  button.disabled = true;
  button.querySelector("span:last-child").textContent = t("loading");
  $("resultSection").hidden = false;
  $("result").textContent = t("loading");
  $("resultCaption").textContent = "";

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt })
    });

    const data = await response.json();
    if (!response.ok || !data.image) {
      throw new Error(data.error || "Generation failed");
    }

    showImage(data.image);
    $("resultCaption").textContent = t("done");
  } catch (error) {
    $("result").textContent = t("failed");
    toast(error.message || t("failed"));
  } finally {
    button.disabled = false;
    button.querySelector("span:last-child").textContent = t("generate");
  }
});

applyLanguage();
