"""
Pydantic contracts for the CV service API. These mirror the TypeScript
interfaces in apps/api/src/modules/ai-predictions/interfaces/ai-prediction.interface.ts
byte-for-byte in shape (field names, enum values) — the two sides are
independently declared (Python vs TS have no shared schema generation here)
but must be kept in lockstep manually when either changes.
"""

from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class ImagePose(str, Enum):
    FRONT = "FRONT"
    BACK = "BACK"
    TOP_EDGE = "TOP_EDGE"
    BOTTOM_EDGE = "BOTTOM_EDGE"
    LEFT_EDGE = "LEFT_EDGE"
    RIGHT_EDGE = "RIGHT_EDGE"
    SCREEN_CLOSEUP = "SCREEN_CLOSEUP"
    CAMERA_MODULE_CLOSEUP = "CAMERA_MODULE_CLOSEUP"
    PORTS_CLOSEUP = "PORTS_CLOSEUP"


class DefectType(str, Enum):
    CRACK = "CRACK"
    SCRATCH = "SCRATCH"
    DENT = "DENT"
    CHIP = "CHIP"
    PAINT_WEAR = "PAINT_WEAR"
    DISCOLORATION = "DISCOLORATION"
    HOUSING_DAMAGE = "HOUSING_DAMAGE"
    SCREEN_BURN_IN = "SCREEN_BURN_IN"
    DEAD_PIXEL = "DEAD_PIXEL"
    CORROSION = "CORROSION"
    OTHER = "OTHER"


class DefectSeverity(str, Enum):
    MINOR = "MINOR"
    MODERATE = "MODERATE"
    SEVERE = "SEVERE"
    CRITICAL = "CRITICAL"


class ModelStage(str, Enum):
    TRAINING = "TRAINING"
    STAGING = "STAGING"
    CANARY = "CANARY"
    PRODUCTION = "PRODUCTION"
    DEPRECATED = "DEPRECATED"
    ARCHIVED = "ARCHIVED"


class ApiModel(BaseModel):
    """Shared base for every request/response schema below: accepts both the
    snake_case Python field name and its camelCase alias on input (so
    field(alias=...) round-trips cleanly), and disables pydantic's default
    "model_" protected-namespace check — several field names here
    (model_version, model_registry_loaded, ...) legitimately start with
    "model" because they're *about* ML models, not pydantic models."""

    model_config = ConfigDict(populate_by_name=True, protected_namespaces=())


class HealthResponse(ApiModel):
    status: str = "ok"
    model_registry_loaded: bool
    torch_device: str


class InferenceImageInput(ApiModel):
    image_id: str = Field(alias="imageId")
    url: str
    pose: str


class CosmeticInspectionRunRequest(ApiModel):
    inspection_id: str = Field(alias="inspectionId")
    model_version: str = Field(alias="modelVersion")
    images: list[InferenceImageInput]


class DefectDetectionResult(ApiModel):
    image_id: str = Field(alias="imageId", serialization_alias="imageId")
    defect_type: DefectType = Field(alias="defectType", serialization_alias="defectType")
    severity: DefectSeverity
    confidence: float = Field(ge=0.0, le=1.0)
    bounding_box: tuple[float, float, float, float] = Field(
        alias="boundingBox", serialization_alias="boundingBox"
    )


class CosmeticInspectionRunResponse(ApiModel):
    overall_confidence: float = Field(
        ge=0.0, le=1.0, alias="overallConfidence", serialization_alias="overallConfidence"
    )
    defects: list[DefectDetectionResult]


class ImageQualityRequest(ApiModel):
    url: str


class ImageQualityResponse(ApiModel):
    quality_score: float = Field(ge=0.0, le=1.0, serialization_alias="qualityScore")
    is_acceptable: bool = Field(serialization_alias="isAcceptable")
    issues: list[str]
    width: int
    height: int


class PoseClassifyRequest(ApiModel):
    url: str


class PoseClassifyResponse(ApiModel):
    predicted_pose: ImagePose = Field(serialization_alias="predictedPose")
    confidence: float = Field(ge=0.0, le=1.0)


class ModelVersionInfo(ApiModel):
    name: str
    version: str
    stage: ModelStage
    weights_available: bool = Field(serialization_alias="weightsAvailable")
    artifact_uri: Optional[str] = Field(default=None, serialization_alias="artifactUri")


class ModelVersionListResponse(ApiModel):
    items: list[ModelVersionInfo]
