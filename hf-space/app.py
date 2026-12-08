from pathlib import Path
import json
import os
import uuid

import gradio as gr
import spaces

DATA_DIR = Path(os.environ.get("SIBS_DATA_DIR", "/data/sibs"))
CONTRIBUTIONS_DIR = DATA_DIR / "contributions"
CONTRIBUTION_IMAGES_DIR = CONTRIBUTIONS_DIR / "images"
MODEL_PATH = Path(os.environ.get("SIBS_MODEL_PATH", str(DATA_DIR / "sibs_image_model.pt")))
CONTRIBUTION_IMAGES_DIR.mkdir(parents=True, exist_ok=True)

# The generator is intentionally initialized from random weights.
# It will not generate meaningful images until trained with train.py.
_model = None


def load_model():
    global _model
    if not MODEL_PATH.exists():
        raise RuntimeError("MODEL_NOT_READY")
    if _model is None:
        import torch
        from image_model import SibsImageDiffusion
        device = "cuda" if torch.cuda.is_available() else "cpu"
        checkpoint = torch.load(MODEL_PATH, map_location=device, weights_only=True)
        model = SibsImageDiffusion()
        model.load_state_dict(checkpoint["model"])
        model.eval().to(device)
        _model = (model, device)
    return _model


@spaces.GPU(duration=120)
def generate_image(prompt):
    if not prompt or not prompt.strip():
        raise gr.Error("Bitte beschreibe zuerst dein Bild.")
    try:
        from image_model import sample_image
        model, device = load_model()
        return sample_image(model, prompt.strip(), device=device)
    except RuntimeError as exc:
        if str(exc) == "MODEL_NOT_READY":
            raise gr.Error("MODEL_NOT_READY")
        raise gr.Error(str(exc))
    except Exception as exc:
        raise gr.Error(f"Bildgenerierung fehlgeschlagen: {exc}")


def contribute_image(image, caption, consent):
    if not consent:
        raise gr.Error("Einwilligung fehlt.")
    if image is None or not caption or not caption.strip():
        raise gr.Error("Bild und Beschreibung sind erforderlich.")
    # Only explicit opt-in contributions are written to the Space data directory.
    filename = f"{uuid.uuid4().hex}.png"
    image.convert("RGB").save(CONTRIBUTION_IMAGES_DIR / filename, format="PNG")
    record = {
        "file_name": f"images/{filename}",
        "text": caption.strip()[:700],
        "consent": True,
    }
    with (CONTRIBUTIONS_DIR / "metadata.jsonl").open("a", encoding="utf-8") as file:
        file.write(json.dumps(record, ensure_ascii=False) + "\n")
    return "Beitrag eingegangen."


with gr.Blocks(title="Sibs Image AI") as demo:
    gr.Markdown("# Sibs – Image AI")
    gr.Markdown("Ein experimentelles Bildmodell, dessen Gewichte von Grund auf trainiert werden.")
    with gr.Tab("Bild generieren"):
        prompt = gr.Textbox(label="Bildbeschreibung", lines=3, max_lines=5)
        generate_button = gr.Button("Bild generieren", variant="primary")
        output = gr.Image(label="Hier ist dein Bild", type="pil")
        generate_button.click(
            fn=generate_image,
            inputs=prompt,
            outputs=output,
            api_name="generate_image",
        )
    with gr.Tab("Community-Training"):
        training_image = gr.Image(label="Trainingsbild", type="pil")
        caption = gr.Textbox(label="Bildbeschreibung", lines=2)
        consent = gr.Checkbox(
            label="Ich willige ein, dass dieses Bild und die Beschreibung als Trainingsdaten für Sibs gespeichert und verwendet werden.",
            value=False,
        )
        contribute_button = gr.Button("Freiwillig beitragen")
        contribution_status = gr.Textbox(label="Status", interactive=False)
        contribute_button.click(
            fn=contribute_image,
            inputs=[training_image, caption, consent],
            outputs=contribution_status,
            api_name="contribute_image",
        )

if __name__ == "__main__":
    demo.queue().launch()
