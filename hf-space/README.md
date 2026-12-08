# Sibs — free browser-based image AI

Sibs is designed to use its **own model**, trained from random initialization. The website is static; inference runs in each visitor's browser through ONNX Runtime Web (WebAssembly). No hosted AI API or paid inference server is required.

## Free hosting
- Host the website on GitHub Pages.
- A Hugging Face Space is not required for this architecture.
- Do not select paid Gradio or Docker hosting.
- The model is loaded from `models/sibs-image.onnx`.

## Current state
The browser frontend and model export path are being prepared. Generation remains unavailable until a model has been trained and exported to `models/sibs-image.onnx`. The current 64×64 diffusion network is an experimental prototype, not a production-quality generator.

Community image submissions are intentionally inactive. A static website cannot securely collect and centrally store shared training data by itself. Contributions will be enabled only after a free, persistent and moderated storage/backend design exists.

## Train and export
Prepare reviewed captioned data:
- `dataset/images/example.jpg`
- `dataset/metadata.jsonl`, one JSON object per line, e.g. `{"file_name":"images/example.jpg","text":"a small red car"}`

Install the Python dependencies, train, then export:
```bash
python train.py --data_dir dataset --output sibs_image_model.pt --steps 10000
python export_onnx.py --checkpoint sibs_image_model.pt --output models/sibs-image.onnx
```

The export script requires PyTorch and ONNX. Test the exported model in a browser before release.

## Limits
- A useful text-to-image model trained from scratch requires a large, diverse, legally usable image-caption dataset and substantial compute.
- The small prototype may initially generate poor or meaningless results.
- Browser inference uses each visitor's CPU and may be slow.
- Only use images you have permission to train on; review contributions for privacy, copyright and safety.
