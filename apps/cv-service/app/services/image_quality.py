"""
Deterministic (non-ML) image-quality gate. Runs before pose classification
or defect detection so a blurry, under/over-exposed, or too-small capture
gets flagged for recapture instead of silently producing a low-confidence
— and therefore misleading — cosmetic-grading result downstream.
"""

from dataclasses import dataclass
from io import BytesIO

import numpy as np
from PIL import Image

MIN_DIMENSION_PX = 480
BLUR_VARIANCE_THRESHOLD = 80.0
DARK_MEAN_THRESHOLD = 40.0
BRIGHT_MEAN_THRESHOLD = 230.0


@dataclass
class ImageQualityResult:
    quality_score: float
    is_acceptable: bool
    issues: list[str]
    width: int
    height: int


def _laplacian_variance(gray: np.ndarray) -> float:
    """Classic blur-detection heuristic: variance of the Laplacian (a
    discrete edge-detection kernel). Sharp images have high-frequency edge
    content and thus high variance; blurry images are smooth and score low.
    """
    kernel = np.array([[0, 1, 0], [1, -4, 1], [0, 1, 0]], dtype=np.float32)
    padded = np.pad(gray, 1, mode="edge")
    laplacian = (
        kernel[0, 1] * padded[:-2, 1:-1]
        + kernel[1, 0] * padded[1:-1, :-2]
        + kernel[1, 1] * padded[1:-1, 1:-1]
        + kernel[1, 2] * padded[1:-1, 2:]
        + kernel[2, 1] * padded[2:, 1:-1]
    )
    return float(laplacian.var())


def assess_image_quality(image_bytes: bytes) -> ImageQualityResult:
    image = Image.open(BytesIO(image_bytes)).convert("L")
    width, height = image.size
    gray = np.asarray(image, dtype=np.float32)

    issues: list[str] = []

    if min(width, height) < MIN_DIMENSION_PX:
        issues.append(f"resolution below {MIN_DIMENSION_PX}px on the shorter edge")

    blur_variance = _laplacian_variance(gray)
    if blur_variance < BLUR_VARIANCE_THRESHOLD:
        issues.append("image appears blurry")

    mean_brightness = float(gray.mean())
    if mean_brightness < DARK_MEAN_THRESHOLD:
        issues.append("image is too dark")
    elif mean_brightness > BRIGHT_MEAN_THRESHOLD:
        issues.append("image is overexposed")

    # Blend the two continuous signals into one score; resolution is a
    # hard gate already captured as an issue rather than scored continuously.
    sharpness_score = min(blur_variance / (BLUR_VARIANCE_THRESHOLD * 2), 1.0)
    exposure_score = 1.0 - min(
        abs(mean_brightness - 128) / 128,
        1.0,
    )
    quality_score = round((sharpness_score * 0.6) + (exposure_score * 0.4), 3)

    return ImageQualityResult(
        quality_score=quality_score,
        is_acceptable=len(issues) == 0,
        issues=issues,
        width=width,
        height=height,
    )
