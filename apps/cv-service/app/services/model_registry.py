"""
Loads and caches model instances by "<name>@<version>" key, and reports
which versions this service can actually serve (i.e. has weight files for).

apps/api's ModelVersion table is the source of truth for which versions
*exist* and what lifecycle stage they're in (TRAINING/STAGING/CANARY/
PRODUCTION/...) — this registry only answers "do I have weights for that
version on disk right now", which is why `list_versions()` here is a much
shorter list than what the API's /model-versions endpoint would return.
"""

from dataclasses import dataclass
from pathlib import Path

from ..config import Settings
from ..schemas import ModelStage, ModelVersionInfo
from .defect_detector import DefectDetector
from .pose_classifier import PoseClassifier

DEFECT_DETECTOR_PREFIX = "defect-detector"
POSE_CLASSIFIER_PREFIX = "pose-classifier"


@dataclass(frozen=True)
class ModelKey:
    name: str
    version: str

    def __str__(self) -> str:
        return f"{self.name}@{self.version}"


class ModelRegistry:
    def __init__(self, settings: Settings):
        self._settings = settings
        self._weights_dir = Path(settings.model_weights_dir)
        self._defect_detectors: dict[str, DefectDetector] = {}
        self._pose_classifiers: dict[str, PoseClassifier] = {}

    def _weights_path(self, prefix: str, model_version: str) -> Path:
        safe_version = model_version.replace("/", "_")
        return self._weights_dir / f"{prefix}--{safe_version}.pt"

    def get_defect_detector(self, model_version: str) -> DefectDetector:
        if model_version not in self._defect_detectors:
            path = self._weights_path(DEFECT_DETECTOR_PREFIX, model_version)
            self._defect_detectors[model_version] = DefectDetector(
                weights_path=str(path) if path.exists() else None,
                device=self._settings.torch_device,
            )
        return self._defect_detectors[model_version]

    def get_pose_classifier(self, model_version: str) -> PoseClassifier:
        if model_version not in self._pose_classifiers:
            path = self._weights_path(POSE_CLASSIFIER_PREFIX, model_version)
            self._pose_classifiers[model_version] = PoseClassifier(
                weights_path=str(path) if path.exists() else None,
                device=self._settings.torch_device,
            )
        return self._pose_classifiers[model_version]

    def list_versions(self) -> list[ModelVersionInfo]:
        if not self._weights_dir.exists():
            return []

        versions: list[ModelVersionInfo] = []
        for weights_file in sorted(self._weights_dir.glob("*.pt")):
            prefix, _, version = weights_file.stem.partition("--")
            if not version:
                continue
            name, _, tag = version.partition("@")
            versions.append(
                ModelVersionInfo(
                    name=name or prefix,
                    version=tag or version,
                    stage=ModelStage.PRODUCTION,
                    weights_available=True,
                    artifact_uri=str(weights_file),
                )
            )
        return versions

    def is_loaded(self) -> bool:
        """Used by the health check — true once at least one model has been
        instantiated (lazily, on first request), false on a cold boot."""
        return bool(self._defect_detectors or self._pose_classifiers)
