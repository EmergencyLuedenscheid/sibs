import torch
import gradio as gr
import spaces
from transformers import AutoTokenizer, AutoModelForCausalLM
from diffusers import StableDiffusionPipeline

TEXT_MODEL = "Qwen/Qwen2.5-0.5B-Instruct"
IMAGE_MODEL = "runwayml/stable-diffusion-v1-5"

_tokenizer = None
_text_model = None
_image_pipe = None


def load_text_model():
    global _tokenizer, _text_model
    if _text_model is None:
        _tokenizer = AutoTokenizer.from_pretrained(TEXT_MODEL)
        _text_model = AutoModelForCausalLM.from_pretrained(
            TEXT_MODEL,
            torch_dtype=torch.float16,
            device_map="cuda",
        )
    return _tokenizer, _text_model


@spaces.GPU(duration=90)
def chat(message, history):
    tokenizer, model = load_text_model()
    conversation = []
    for item in (history or [])[-16:]:
        if isinstance(item, dict):
            role = item.get("role")
            content = item.get("content")
            if role in ("user", "assistant") and isinstance(content, str):
                conversation.append({"role": role, "content": content})
    conversation.append({"role": "user", "content": message})

    prompt = tokenizer.apply_chat_template(
        conversation,
        tokenize=False,
        add_generation_prompt=True,
    )
    inputs = tokenizer(prompt, return_tensors="pt").to(model.device)
    with torch.inference_mode():
        output = model.generate(
            **inputs,
            max_new_tokens=450,
            do_sample=True,
            temperature=0.7,
            top_p=0.9,
        )
    answer = tokenizer.decode(
        output[0][inputs["input_ids"].shape[1]:],
        skip_special_tokens=True,
    )
    return answer.strip() or "Ich konnte gerade keine Antwort erzeugen."


@spaces.GPU(duration=120)
def generate_image(prompt):
    global _image_pipe
    if _image_pipe is None:
        _image_pipe = StableDiffusionPipeline.from_pretrained(
            IMAGE_MODEL,
            torch_dtype=torch.float16,
            safety_checker=None,
        ).to("cuda")
        _image_pipe.enable_attention_slicing()

    result = _image_pipe(
        prompt,
        num_inference_steps=20,
        guidance_scale=7.0,
        height=512,
        width=512,
    )
    return result.images[0]


with gr.Blocks(title="Sibs AI") as demo:
    gr.Markdown("# Sibs – eigene KI-Modelle")
    gr.Markdown("Open-Source-Sprachmodell und eigener Bildgenerator.")
    with gr.Tab("Chat"):
        message = gr.Textbox(label="Nachricht", placeholder="Schreibe Sibs…")
        history = gr.JSON(value=[], visible=False)
        answer = gr.Textbox(label="Antwort", lines=8)
        chat_button = gr.Button("Senden")
        chat_button.click(
            fn=chat,
            inputs=[message, history],
            outputs=answer,
            api_name="chat",
        )
    with gr.Tab("Bilder"):
        image_prompt = gr.Textbox(label="Bildbeschreibung")
        generated_image = gr.Image(label="Generiertes Bild", type="pil")
        image_button = gr.Button("Bild erstellen")
        image_button.click(
            fn=generate_image,
            inputs=image_prompt,
            outputs=generated_image,
            api_name="generate_image",
        )

if __name__ == "__main__":
    demo.queue().launch()
