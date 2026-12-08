import hashlib
import math

import torch
from torch import nn
from PIL import Image


VOCAB_SIZE = 8192
IMAGE_SIZE = 64


def tokenize_prompt(text):
    words = (text or "").lower().split()
    ids = []
    for word in words[:32]:
        digest = hashlib.sha256(word.encode("utf-8")).digest()
        ids.append(int.from_bytes(digest[:4], "little") % (VOCAB_SIZE - 1) + 1)
    return ids or [0]


class TimeEmbedding(nn.Module):
    def __init__(self, dim):
        super().__init__()
        self.dim = dim
        self.net = nn.Sequential(nn.Linear(dim, dim * 4), nn.SiLU(), nn.Linear(dim * 4, dim))

    def forward(self, t):
        half = self.dim // 2
        scale = math.log(10000) / max(half - 1, 1)
        frequencies = torch.exp(torch.arange(half, device=t.device) * -scale)
        angles = t.float().unsqueeze(1) * frequencies.unsqueeze(0)
        emb = torch.cat([torch.sin(angles), torch.cos(angles)], dim=1)
        if emb.shape[1] < self.dim:
            emb = torch.nn.functional.pad(emb, (0, self.dim - emb.shape[1]))
        return self.net(emb)


class ResBlock(nn.Module):
    def __init__(self, channels, emb_dim):
        super().__init__()
        groups = min(8, channels)
        self.norm1 = nn.GroupNorm(groups, channels)
        self.conv1 = nn.Conv2d(channels, channels, 3, padding=1)
        self.norm2 = nn.GroupNorm(groups, channels)
        self.conv2 = nn.Conv2d(channels, channels, 3, padding=1)
        self.condition = nn.Linear(emb_dim, channels * 2)

    def forward(self, x, emb):
        scale, shift = self.condition(emb).chunk(2, dim=1)
        h = self.conv1(torch.nn.functional.silu(self.norm1(x)))
        h = self.norm2(h) * (1 + scale[:, :, None, None]) + shift[:, :, None, None]
        h = self.conv2(torch.nn.functional.silu(h))
        return x + h * 0.5


class SibsImageDiffusion(nn.Module):
    """Small text-conditioned noise predictor; all weights start randomly initialized."""
    def __init__(self, base=64, emb_dim=256):
        super().__init__()
        self.text_embedding = nn.Embedding(VOCAB_SIZE, 128, padding_idx=0)
        self.text_projection = nn.Sequential(nn.Linear(128, emb_dim), nn.SiLU(), nn.Linear(emb_dim, emb_dim))
        self.time_embedding = TimeEmbedding(emb_dim)
        self.input = nn.Conv2d(3, base, 3, padding=1)
        self.block1 = ResBlock(base, emb_dim)
        self.down1 = nn.Conv2d(base, base * 2, 4, stride=2, padding=1)
        self.block2 = ResBlock(base * 2, emb_dim)
        self.down2 = nn.Conv2d(base * 2, base * 4, 4, stride=2, padding=1)
        self.middle = ResBlock(base * 4, emb_dim)
        self.up2 = nn.ConvTranspose2d(base * 4, base * 2, 4, stride=2, padding=1)
        self.block3 = ResBlock(base * 2, emb_dim)
        self.up1 = nn.ConvTranspose2d(base * 2, base, 4, stride=2, padding=1)
        self.block4 = ResBlock(base, emb_dim)
        self.output = nn.Sequential(nn.GroupNorm(8, base), nn.SiLU(), nn.Conv2d(base, 3, 3, padding=1))

    def forward(self, x, timesteps, token_ids):
        text = self.text_embedding(token_ids)
        mask = (token_ids != 0).float().unsqueeze(-1)
        pooled = (text * mask).sum(1) / mask.sum(1).clamp(min=1)
        emb = self.text_projection(pooled) + self.time_embedding(timesteps)
        h = self.block1(self.input(x), emb)
        h = self.block2(self.down1(h), emb)
        h = self.middle(self.down2(h), emb)
        h = self.block3(self.up2(h), emb)
        h = self.block4(self.up1(h), emb)
        return self.output(h)


def prompt_tensor(prompt, device):
    ids = tokenize_prompt(prompt)
    return torch.tensor([ids], dtype=torch.long, device=device)


@torch.no_grad()
def sample_image(model, prompt, device="cpu", steps=40):
    model.eval()
    device = torch.device(device)
    model = model.to(device)
    x = torch.randn(1, 3, IMAGE_SIZE, IMAGE_SIZE, device=device)
    tokens = prompt_tensor(prompt, device)
    total = 1000
    betas = torch.linspace(0.0001, 0.02, total, device=device)
    alphas = 1.0 - betas
    alpha_bars = torch.cumprod(alphas, dim=0)
    times = torch.linspace(total - 1, 0, steps, device=device).long()
    for index, time in enumerate(times):
        t = torch.full((1,), int(time.item()), device=device, dtype=torch.long)
        alpha_bar = alpha_bars[t].view(1, 1, 1, 1)
        predicted_noise = model(x, t, tokens)
        x0 = (x - torch.sqrt(1 - alpha_bar) * predicted_noise) / torch.sqrt(alpha_bar)
        if index == len(times) - 1:
            x = x0
        else:
            next_t = times[index + 1]
            next_alpha = alpha_bars[next_t].view(1, 1, 1, 1)
            x = torch.sqrt(next_alpha) * x0 + torch.sqrt(1 - next_alpha) * predicted_noise
    pixels = ((x.clamp(-1, 1) + 1) * 127.5).byte()[0].permute(1, 2, 0).cpu().numpy()
    return Image.fromarray(pixels, mode="RGB")
