from app.services.image_quality import (
    MIN_DIMENSION_PX,
    assess_image_quality,
)


def test_sharp_well_exposed_image_is_acceptable(sharp_image_bytes: bytes) -> None:
    result = assess_image_quality(sharp_image_bytes)

    assert result.is_acceptable is True
    assert result.issues == []
    assert result.width == 640
    assert result.height == 640
    assert 0.0 <= result.quality_score <= 1.0


def test_blurry_image_is_flagged(blurry_image_bytes: bytes) -> None:
    result = assess_image_quality(blurry_image_bytes)

    assert result.is_acceptable is False
    assert "image appears blurry" in result.issues


def test_dark_image_is_flagged(dark_image_bytes: bytes) -> None:
    result = assess_image_quality(dark_image_bytes)

    assert result.is_acceptable is False
    assert "image is too dark" in result.issues


def test_small_image_is_flagged_for_resolution(small_image_bytes: bytes) -> None:
    result = assess_image_quality(small_image_bytes)

    assert result.is_acceptable is False
    assert any(f"below {MIN_DIMENSION_PX}px" in issue for issue in result.issues)


def test_flat_dark_small_image_collects_multiple_issues(dark_image_bytes: bytes) -> None:
    # dark_image_bytes is flat (blurry) and too dark, but large enough to
    # pass the resolution gate — confirms issues accumulate independently.
    result = assess_image_quality(dark_image_bytes)

    assert "image appears blurry" in result.issues
    assert "image is too dark" in result.issues
    assert len(result.issues) == 2
