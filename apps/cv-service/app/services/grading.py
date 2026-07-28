"""
IMPORTANT — this module does NOT decide a cosmetic grade. That decision is
deterministic, auditable, and lives in apps/api
(src/modules/grading/grading.rules.ts) per this platform's core
architectural rule: AI assists cosmetic grading, it never becomes the
grade by itself.

This module only aggregates raw per-defect detector confidences into one
overall_confidence figure for the inspection, which apps/api uses (via its
org-configured threshold) to decide whether a human must review the
result. Aggregation logic is deliberately simple and documented, not
hidden inside the detector.
"""

from .defect_detector import RawDetection


def compute_overall_confidence(detections: list[RawDetection]) -> float:
    """
    A clean capture with no defects detected is a confident result in its
    own right — there's nothing uncertain about "no defects found" beyond
    the per-image quality gate already applied upstream.
    """
    if not detections:
        return 1.0

    # Weight each detection's confidence by its bounding-box area so a
    # small, low-confidence artifact doesn't drag down the overall score
    # as much as a large, confidently-detected defect would.
    weighted_sum = 0.0
    total_weight = 0.0
    for detection in detections:
        _, _, w, h = detection.bounding_box
        weight = max(w * h, 0.01)
        weighted_sum += detection.confidence * weight
        total_weight += weight

    return round(weighted_sum / total_weight, 3) if total_weight > 0 else 1.0
