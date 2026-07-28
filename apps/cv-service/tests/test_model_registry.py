from pathlib import Path

from app.config import Settings
from app.schemas import ModelStage
from app.services.model_registry import ModelRegistry


def _settings_for(weights_dir: Path) -> Settings:
    return Settings(model_weights_dir=str(weights_dir), _env_file=None)


def test_list_versions_empty_when_weights_dir_missing(tmp_path: Path) -> None:
    registry = ModelRegistry(_settings_for(tmp_path / "does-not-exist"))

    assert registry.list_versions() == []


def test_list_versions_empty_when_no_weight_files(tmp_path: Path) -> None:
    registry = ModelRegistry(_settings_for(tmp_path))

    assert registry.list_versions() == []


def test_list_versions_parses_prefix_and_version_from_filename(tmp_path: Path) -> None:
    (tmp_path / "defect-detector--v1.pt").write_bytes(b"")
    (tmp_path / "pose-classifier--v2.pt").write_bytes(b"")

    registry = ModelRegistry(_settings_for(tmp_path))
    versions = registry.list_versions()

    assert len(versions) == 2
    names = {version.name for version in versions}
    assert names == {"v1", "v2"}
    assert all(version.stage == ModelStage.PRODUCTION for version in versions)
    assert all(version.weights_available for version in versions)


def test_list_versions_skips_files_without_double_dash_separator(tmp_path: Path) -> None:
    (tmp_path / "not-a-valid-name.pt").write_bytes(b"")

    registry = ModelRegistry(_settings_for(tmp_path))

    assert registry.list_versions() == []


def test_defect_detector_falls_back_to_stub_when_no_weights_on_disk(tmp_path: Path) -> None:
    registry = ModelRegistry(_settings_for(tmp_path))

    detector = registry.get_defect_detector("v1")

    assert detector.model is None


def test_pose_classifier_falls_back_to_stub_when_no_weights_on_disk(tmp_path: Path) -> None:
    registry = ModelRegistry(_settings_for(tmp_path))

    classifier = registry.get_pose_classifier("v1")

    assert classifier.model is None


def test_is_loaded_false_until_a_model_is_requested(tmp_path: Path) -> None:
    registry = ModelRegistry(_settings_for(tmp_path))

    assert registry.is_loaded() is False

    registry.get_pose_classifier("v1")

    assert registry.is_loaded() is True


def test_detectors_and_classifiers_are_cached_per_version(tmp_path: Path) -> None:
    registry = ModelRegistry(_settings_for(tmp_path))

    first = registry.get_defect_detector("v1")
    second = registry.get_defect_detector("v1")

    assert first is second
