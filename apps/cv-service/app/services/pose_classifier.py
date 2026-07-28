"""
Pose classification — confirms a captured image actually shows the pose the
guided-capture flow asked for (e.g. rejects a "FRONT" pose that's actually
the back of the device) before it's accepted into a capture set.

Intended production architecture: a ResNet-18 backbone fine-tuned as a
9-way classifier over ImagePose. No trained weights ship with this build —
`PoseClassifier` loads them from disk if present (see ModelRegistry) and
otherwise returns a low-confidence stub prediction rather than fabricating
a confident-looking guess from an untrained network.
"""

from pathlib import Path

import torch
from PIL import Image
from torch import nn
from torchvision import models, transforms

from ..schemas import ImagePose

POSE_CLASSES: list[str] = [pose.value for pose in ImagePose]

_PREPROCESS = transforms.Compose(
    [
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ]
)


class PoseClassifier:
    def __init__(self, weights_path: str | None, device: str = "cpu"):
        self.device = device
        self.model: nn.Module | None = None

        if weights_path and Path(weights_path).exists():
            self.model = self._build_model()
            state_dict = torch.load(weights_path, map_location=device)
            self.model.load_state_dict(state_dict)
            self.model.eval()

    @staticmethod
    def _build_model() -> nn.Module:
        model = models.resnet18(weights=None)
        model.fc = nn.Linear(model.fc.in_features, len(POSE_CLASSES))
        return model

    def predict(self, image: Image.Image) -> tuple[str, float]:
        if self.model is None:
            return POSE_CLASSES[0], 0.0

        tensor = _PREPROCESS(image.convert("RGB")).unsqueeze(0).to(self.device)
        with torch.no_grad():
            logits = self.model(tensor)
            probabilities = torch.softmax(logits, dim=1)[0]
            predicted_index = int(torch.argmax(probabilities).item())

        return POSE_CLASSES[predicted_index], float(probabilities[predicted_index].item())
