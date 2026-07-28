from app.schemas import DefectSeverity, DefectType
from app.services.defect_detector import RawDetection
from app.services.grading import compute_overall_confidence


def _detection(confidence: float, box: tuple[float, float, float, float]) -> RawDetection:
    return RawDetection(
        defect_type=DefectType.SCRATCH,
        confidence=confidence,
        severity=DefectSeverity.MINOR,
        bounding_box=box,
    )


def test_no_detections_is_fully_confident() -> None:
    assert compute_overall_confidence([]) == 1.0


def test_single_detection_confidence_passes_through() -> None:
    detection = _detection(0.8, (0.1, 0.1, 0.2, 0.2))
    assert compute_overall_confidence([detection]) == 0.8


def test_larger_detection_dominates_weighted_average() -> None:
    small_low_confidence = _detection(0.2, (0.0, 0.0, 0.05, 0.05))
    large_high_confidence = _detection(0.9, (0.0, 0.0, 0.5, 0.5))

    overall = compute_overall_confidence([small_low_confidence, large_high_confidence])

    # The large, confident detection should pull the average much closer to
    # 0.9 than a naive unweighted mean (0.55) would.
    assert overall > 0.7


def test_equal_area_detections_average_evenly() -> None:
    first = _detection(0.6, (0.0, 0.0, 0.1, 0.1))
    second = _detection(0.8, (0.5, 0.5, 0.1, 0.1))

    assert compute_overall_confidence([first, second]) == 0.7


def test_zero_area_detection_uses_area_floor_not_zero_division() -> None:
    zero_area = _detection(0.5, (0.0, 0.0, 0.0, 0.0))

    assert compute_overall_confidence([zero_area]) == 0.5
