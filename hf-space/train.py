import argparse
import json
from pathlib import Path

import torch
from PIL import Image
from torch.utils.data import Dataset, DataLoader
from torchvision import transforms

from image_model import IMAGE_SIZE, SibsImageDiffusion, tokenize_prompt


class CaptionedImages(Dataset):
    def __init__(self, root):
        self.root = Path(root)
        metadata = self.root / "metadata.jsonl"
        if not metadata.exists():
            raise FileNotFoundError(f"Missing {metadata}")
        self.records = [json.loads(line) for line in metadata.read_text(encoding="utf-8").splitlines() if line.strip()]
        self.transform = transforms.Compose([
            transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
            transforms.RandomHorizontalFlip(),
            transforms.ToTensor(),
            transforms.Normalize([0.5] * 3, [0.5] * 3),
        ])

    def __len__(self):
        return len(self.records)

    def __getitem__(self, index):
        record = self.records[index]
        image = Image.open(self.root / record["file_name"]).convert("RGB")
        image = self.transform(image)
        ids = tokenize_prompt(record["text"])
        ids = ids[:32] + [0] * (32 - len(ids[:32]))
        return image, torch.tensor(ids, dtype=torch.long)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data_dir", required=True)
    parser.add_argument("--output", default="sibs_image_model.pt")
    parser.add_argument("--steps", type=int, default=10000, help="Additional training steps")
    parser.add_argument("--batch_size", type=int, default=16)
    parser.add_argument("--lr", type=float, default=1e-4)
    parser.add_argument("--resume", action="store_true", help="Continue from the checkpoint at --output")
    args = parser.parse_args()

    torch.manual_seed(42)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    dataset = CaptionedImages(args.data_dir)
    if len(dataset) < 2:
        raise RuntimeError("At least two reviewed image-caption pairs are required.")
    loader = DataLoader(dataset, batch_size=args.batch_size, shuffle=True, drop_last=False, num_workers=0)

    output = Path(args.output)
    model = SibsImageDiffusion().to(device)
    start_step = 0
    if args.resume:
        if not output.exists():
            raise FileNotFoundError(f"Cannot resume: checkpoint not found: {output}")
        checkpoint = torch.load(output, map_location=device, weights_only=False)
        model.load_state_dict(checkpoint["model"])
        start_step = int(checkpoint.get("steps", 0))
        print(f"Resumed checkpoint at step {start_step}")

    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr)
    betas = torch.linspace(0.0001, 0.02, 1000, device=device)
    alphas = 1.0 - betas
    alpha_bars = torch.cumprod(alphas, dim=0)

    model.train()
    completed = 0
    while completed < args.steps:
        for images, tokens in loader:
            images, tokens = images.to(device), tokens.to(device)
            t = torch.randint(0, 1000, (images.shape[0],), device=device)
            noise = torch.randn_like(images)
            a = alpha_bars[t].view(-1, 1, 1, 1)
            noisy = torch.sqrt(a) * images + torch.sqrt(1 - a) * noise
            predicted = model(noisy, t, tokens)
            loss = torch.nn.functional.mse_loss(predicted, noise)
            optimizer.zero_grad(set_to_none=True)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            completed += 1
            if completed % 100 == 0:
                print(f"step={start_step + completed} loss={loss.item():.5f}")
            if completed >= args.steps:
                break

    output.parent.mkdir(parents=True, exist_ok=True)
    torch.save({"model": model.cpu().state_dict(), "steps": start_step + completed}, output)
    print(f"Saved model: {output} (total steps: {start_step + completed})")


if __name__ == "__main__":
    main()
