---
title: Sibs Image AI
emoji: 🎨
colorFrom: purple
colorTo: blue
sdk: gradio
sdk_version: 5.49.1
app_file: app.py
pinned: false
gpu: zero
---

# Sibs Image AI

Sibs is an experimental text-to-image project. It does not use a pretrained image generator. The image diffusion network is initialized with random weights and must be trained before generation is available.

## Backend files

Upload these files to the root of the Hugging Face Space:
- `app.py`
- `image_model.py`
- `requirements.txt`

## Model training

The initial model is intentionally small and generates 64×64 images. It is not a production-quality image model. Training from scratch requires a captioned image dataset and GPU compute.

Prepare an approved dataset in `dataset/` with:
- `images/<filename>.jpg` (or PNG/WebP)
- `metadata.jsonl`, one JSON object per line: `{"file_name":"images/example.jpg","text":"a small red car" }`

Install the requirements and run:
```bash
python train.py --data_dir dataset --output hf-space/sibs_image_model.pt --steps 10000
```

Upload the resulting `sibs_image_model.pt` to the Space or mount persistent storage and set `SIBS_MODEL_PATH`.

## Community contributions and privacy

The website offers an explicit, unchecked consent box. Only images submitted after consent is checked are stored as training contributions. Contributions are stored under `/data/sibs/contributions` when persistent storage is mounted. Without persistent storage, files may be lost when the Space restarts. Contributions must be reviewed and filtered before they are added to the training dataset; the app does not automatically train on unreviewed uploads.

## Limitations

- A small model trained from random initialization will initially produce poor results.
- Training a useful general-purpose image model from scratch takes a large, diverse, legally usable image-caption dataset and substantial GPU time.
- Free GPU hosting is limited and is not sufficient for unlimited generation or full-scale training.
- Do not upload images you do not have permission to use.
