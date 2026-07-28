"""
Cosmetic defect detection — the core computer-vision step: given one
capture-set image, localize and classify visible defects (cracks,
scratches, dents, chips, paint wear, housing damage, etc).

Intended production architecture: a Faster R-CNN detector (ResNet-50 FPN
backbone) fine-tuned on labeled defect crops, one output class per
DefectType. No trained weights ship with this build — `DefectDetector`
loads them from disk if present (see ModelRegistry) and otherwise returns
an empty detection list. An empty-but-honest result is the correct
behavior for an unweighted model; a confident-looking fabricated detection
would silently corrupt every downstream grading decision.
"""

from dataclasses import dataclass
from pathlib import Path

import torch
from PIL import Image
from torch import nn
from torchvision.models.detection import fasterrcnn_resnet50_fpn
from torchvision.transforms import functional as tv_functional

from ..schemas import DefectSeverity, DefectType

DEFECT_CLASSES: list[str] = [defect.value for defect in DefectType]
# Index 0 is reserved for "background" per torchvision's detection API convention.
NUM_CLASSES = len(DEFECT_CLASSES) + 1

DETECTION_SCORE_THRESHOLD = 0.5

# Bounding-box area (as a fraction of the full image) above which a defect
# is treated as more severe — a scratch covering half the housing is worse
# than an identically-classified scratch covering 2% of it, independent of
# the detector's raw class confidence.
SEVERITY_AREA_THRESHOLDS = [
    (0.20, DefectSeverity.CRITICAL),
    (0.08, DefectSeverity.SEVERE),
    (0.02, DefectSeverity.MODERATE),
]


@dataclass
class RawDetection:
    defect_type: DefectType
    confidence: float
    severity: DefectSeverity
    bounding_box: tuple[float, float, float, float]  # normalized x, y, w, h


def _severity_from_area(area_fraction: float) -> DefectSeverity:
    for threshold, severity in SEVERITY_AREA_THRESHOLDS:
        if area_fraction >= threshold:
            return severity
    return DefectSeverity.MINOR


class DefectDetector:
    def __init__(self, weights_path: str | None, device: str = "cpu"):
        self.device = device
        self.model: nn.Module | None = None

        if weights_path and Path(weights_path).exists():
            self.model = fasterrcnn_resnet50_fpn(weights=None, num_classes=NUM_CLASSES)
            state_dict = torch.load(weights_path, map_location=device)
            self.model.load_state_dict(state_dict)
            self.model.to(device)
            self.model.eval()

    def detect(self, image: Image.Image) -> list[RawDetection]:
        if self.model is None:
            return []

        width, height = image.size
        tensor = tv_functional.to_tensor(image.convert("RGB")).to(self.device)

        with torch.no_grad():
            [prediction] = self.model([tensor])

        detections: list[RawDetection] = []
        for box, label, score in zip(
            prediction["boxes"].tolist(),
            prediction["labels"].tolist(),
            prediction["scores"].tolist(),
        ):
            if score < DETECTION_SCORE_THRESHOLD:
                continue

            # label 0 is background; classes are 1-indexed against DEFECT_CLASSES.
            class_index = label - 1
            if class_index < 0 or class_index >= len(DEFECT_CLASSES):
                continue

            x1, y1, x2, y2 = box
            norm_box = (
                x1 / width,
                y1 / height,
                (x2 - x1) / width,
                (y2 - y1) / height,
            )
            area_fraction = norm_box[2] * norm_box[3]

            detections.append(
                RawDetection(
                    defect_type=DefectType(DEFECT_CLASSES[class_index]),
                    confidence=float(score),
                    severity=_severity_from_area(area_fraction),
                    bounding_box=norm_box,
                )
            )

        return detections
