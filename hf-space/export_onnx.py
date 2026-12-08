import argparse
from pathlib import Path
import torch

from image_model import SibsImageDiffusion


class ExportWrapper(torch.nn.Module):
    def __init__(self, model):
        super().__init__()
        self.model = model

    def forward(self, noisy_image, timesteps, token_ids):
        return self.model(noisy_image, timesteps, token_ids)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", required=True)
    parser.add_argument("--output", default="models/sibs-image.onnx")
    args = parser.parse_args()

    checkpoint = torch.load(args.checkpoint, map_location="cpu", weights_only=False)
    model = SibsImageDiffusion().cpu().eval()
    model.load_state_dict(checkpoint["model"])
    wrapper = ExportWrapper(model).eval()

    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    dummy_image = torch.randn(1, 3, 64, 64)
    dummy_time = torch.zeros(1, dtype=torch.long)
    dummy_tokens = torch.zeros(1, 32, dtype=torch.long)

    torch.onnx.export(
        wrapper,
        (dummy_image, dummy_time, dummy_tokens),
        str(output),
        input_names=["noisy_image", "timesteps", "token_ids"],
        output_names=["predicted_noise"],
        dynamic_axes={
            "noisy_image": {0: "batch"},
            "timesteps": {0: "batch"},
            "token_ids": {0: "batch"},
            "predicted_noise": {0: "batch"},
        },
        opset_version=17,
        dynamo=False,
    )
    print(f"ONNX model exported to: {output}")


if __name__ == "__main__":
    main()
