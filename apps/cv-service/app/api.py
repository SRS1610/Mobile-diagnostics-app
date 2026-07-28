from functools import lru_cache
from io import BytesIO

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException, status
from PIL import Image

from .config import Settings, get_settings
from .schemas import (
    CosmeticInspectionRunRequest,
    CosmeticInspectionRunResponse,
    DefectDetectionResult,
    HealthResponse,
    ImageQualityRequest,
    ImageQualityResponse,
    ModelVersionListResponse,
    PoseClassifyRequest,
    PoseClassifyResponse,
)
from .services.grading import compute_overall_confidence
from .services.image_quality import assess_image_quality
from .services.model_registry import ModelRegistry

router = APIRouter()


@lru_cache
def get_model_registry() -> ModelRegistry:
    return ModelRegistry(get_settings())


async def require_api_key(
    x_api_key: str = Header(default=""),
    settings: Settings = Depends(get_settings),
) -> None:
    if x_api_key != settings.api_key:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid API key")


async def _fetch_image_bytes(url: str) -> bytes:
    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.get(url)
    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Could not fetch image from {url} (status {response.status_code})",
        )
    return response.content


async def _fetch_image(url: str) -> Image.Image:
    return Image.open(BytesIO(await _fetch_image_bytes(url)))


@router.get("/health", response_model=HealthResponse)
async def health(
    settings: Settings = Depends(get_settings),
    registry: ModelRegistry = Depends(get_model_registry),
) -> HealthResponse:
    return HealthResponse(
        status="ok",
        model_registry_loaded=registry.is_loaded(),
        torch_device=settings.torch_device,
    )


@router.post(
    "/v1/image-quality/validate",
    response_model=ImageQualityResponse,
    dependencies=[Depends(require_api_key)],
)
async def validate_image_quality(payload: ImageQualityRequest) -> ImageQualityResponse:
    image_bytes = await _fetch_image_bytes(payload.url)
    result = assess_image_quality(image_bytes)
    return ImageQualityResponse(
        quality_score=result.quality_score,
        is_acceptable=result.is_acceptable,
        issues=result.issues,
        width=result.width,
        height=result.height,
    )


@router.post(
    "/v1/pose/classify",
    response_model=PoseClassifyResponse,
    dependencies=[Depends(require_api_key)],
)
async def classify_pose(
    payload: PoseClassifyRequest,
    registry: ModelRegistry = Depends(get_model_registry),
) -> PoseClassifyResponse:
    image = await _fetch_image(payload.url)
    classifier = registry.get_pose_classifier("default")
    predicted_pose, confidence = classifier.predict(image)
    return PoseClassifyResponse(predicted_pose=predicted_pose, confidence=confidence)


@router.post(
    "/v1/inspections/run",
    response_model=CosmeticInspectionRunResponse,
    dependencies=[Depends(require_api_key)],
)
async def run_inspection(
    payload: CosmeticInspectionRunRequest,
    registry: ModelRegistry = Depends(get_model_registry),
) -> CosmeticInspectionRunResponse:
    detector = registry.get_defect_detector(payload.model_version)

    all_detections = []
    results: list[DefectDetectionResult] = []

    for image_input in payload.images:
        image = await _fetch_image(image_input.url)
        detections = detector.detect(image)
        all_detections.extend(detections)

        for detection in detections:
            results.append(
                DefectDetectionResult(
                    image_id=image_input.image_id,
                    defect_type=detection.defect_type,
                    severity=detection.severity,
                    confidence=detection.confidence,
                    bounding_box=detection.bounding_box,
                )
            )

    overall_confidence = compute_overall_confidence(all_detections)

    return CosmeticInspectionRunResponse(
        overall_confidence=overall_confidence,
        defects=results,
    )


@router.get("/v1/model-versions", response_model=ModelVersionListResponse)
async def list_model_versions(
    registry: ModelRegistry = Depends(get_model_registry),
) -> ModelVersionListResponse:
    return ModelVersionListResponse(items=registry.list_versions())
