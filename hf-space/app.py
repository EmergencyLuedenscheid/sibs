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
            TEXT_MODEL, torch_dtype=torch.float16, device_map="cuda"
        )
    return _tokenizer, _text_model

@spaces.GPU(duration=90)
def chat(message, history):
    tokenizer, model = load_text_model()
    messages = []
    for item in (history or [])[-8:]:
        if isinstance(item, dict):
            role, content = item.get("role"), item.get("content")
            if role in ("user", "assistant") and isinstance(content, str):
                messages.append({"role": role, "content": content})
        elif isinstance(item, (list, tuple)) and len(item) == 2:
            if item[0]: messages.append({"role": "user", "content": str(item[0])})
            if item[1]: messages.append({"role": "assistant", "content": str(item[1])})
    messages.append({"role": "user", "content": message})
    prompt = tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
    inputs = tokenizer(prompt, return_tensors="pt").to(model.device)
    with torch.inference_mode():
        output = model.generate(**inputs, max_new_tokens=450, do_sample=True, temperature=0.7, top_p=0.9)
    answer = tokenizer.decode(output[0][inputs["input_ids"].shape[1]:], skip_special_tokens=True)
    return answer.strip() or "Ich konnte gerade keine Antwort erzeugen."

@spaces.GPU(duration=120)
def generate_image(prompt):
    global _image_pipe
    if _image_pipe is None:
        _image_pipe = StableDiffusionPipeline.from_pretrained(
            IMAGE_MODEL, torch_dtype=torch.float16, safety_checker=None
        ).to("cuda")
        _image_pipe.enable_attention_slicing()
    result = _image_pipe(prompt, num_inference_steps=20, guidance_scale=7.0, height=512, width=512)
    return result.images[0]

chat_ui = gr.ChatInterface(
    fn=chat, title="Sibs – eigenes Sprachmodell",
    description="Ein kleines Open-Source-Sprachmodell.",
    chatbot=gr.Chatbot(height=430),
    textbox=gr.Textbox(placeholder="Schreibe Sibs…", lines=2),
    api_name="chat",
)
image_ui = gr.Interface(
    fn=generate_image,
    inputs=gr.Textbox(label="Bildbeschreibung", placeholder="Beschreibe dein Bild…"),
    outputs=gr.Image(label="Generiertes Bild", type="pil"),
    title="Sibs Bildgenerator", api_name="generate_image",
)
demo = gr.TabbedInterface([chat_ui, image_ui], ["Chat", "Bilder"])
if __name__ == "__main__":
    demo.queue().launch()
