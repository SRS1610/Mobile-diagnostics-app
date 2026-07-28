import pytest
import respx
from fastapi.testclient import TestClient
from httpx import Response

from app.api import get_model_registry
from app.config import Settings, get_settings
from app.main import app

TEST_API_KEY = "test-api-key"
IMAGE_URL = "https://storage.example.test/captures/front.png"


def _override_settings(tmp_path) -> Settings:
    return Settings(api_key=TEST_API_KEY, model_weights_dir=str(tmp_path), _env_file=None)


@pytest.fixture(autouse=True)
def _reset_overrides():
    yield
    app.dependency_overrides.clear()
    get_model_registry.cache_clear()


@pytest.fixture
def client(tmp_path):
    settings = _override_settings(tmp_path)
    app.dependency_overrides[get_settings] = lambda: settings
    return TestClient(app)


def test_health_check_does_not_require_auth(client: TestClient) -> None:
    response = client.get("/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    # HealthResponse doesn't declare serialization_aliases for these fields
    # (unlike most other schemas here), so they round-trip as snake_case.
    assert body["model_registry_loaded"] is False
    assert body["torch_device"] == "cpu"


def test_protected_endpoint_rejects_missing_api_key(client: TestClient) -> None:
    response = client.post("/v1/image-quality/validate", json={"url": IMAGE_URL})

    assert response.status_code == 401


def test_protected_endpoint_rejects_wrong_api_key(client: TestClient) -> None:
    response = client.post(
        "/v1/image-quality/validate",
        json={"url": IMAGE_URL},
        headers={"X-Api-Key": "wrong-key"},
    )

    assert response.status_code == 401


@respx.mock
def test_image_quality_validate_returns_assessment_for_fetched_image(
    client: TestClient, sharp_image_bytes: bytes
) -> None:
    respx.get(IMAGE_URL).mock(return_value=Response(200, content=sharp_image_bytes))

    response = client.post(
        "/v1/image-quality/validate",
        json={"url": IMAGE_URL},
        headers={"X-Api-Key": TEST_API_KEY},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["isAcceptable"] is True
    assert body["width"] == 640
    assert body["height"] == 640


@respx.mock
def test_image_quality_validate_surfaces_fetch_failure_as_422(client: TestClient) -> None:
    respx.get(IMAGE_URL).mock(return_value=Response(404))

    response = client.post(
        "/v1/image-quality/validate",
        json={"url": IMAGE_URL},
        headers={"X-Api-Key": TEST_API_KEY},
    )

    assert response.status_code == 422


@respx.mock
def test_pose_classify_returns_stub_prediction_without_weights(
    client: TestClient, sharp_image_bytes: bytes
) -> None:
    respx.get(IMAGE_URL).mock(return_value=Response(200, content=sharp_image_bytes))

    response = client.post(
        "/v1/pose/classify",
        json={"url": IMAGE_URL},
        headers={"X-Api-Key": TEST_API_KEY},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["confidence"] == 0.0


@respx.mock
def test_run_inspection_returns_full_confidence_with_no_weights(
    client: TestClient, sharp_image_bytes: bytes
) -> None:
    respx.get(IMAGE_URL).mock(return_value=Response(200, content=sharp_image_bytes))

    response = client.post(
        "/v1/inspections/run",
        json={
            "inspectionId": "insp-1",
            "modelVersion": "v1",
            "images": [{"imageId": "img-1", "url": IMAGE_URL, "pose": "FRONT"}],
        },
        headers={"X-Api-Key": TEST_API_KEY},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["overallConfidence"] == 1.0
    assert body["defects"] == []


def test_list_model_versions_empty_with_no_weights_on_disk(client: TestClient) -> None:
    response = client.get("/v1/model-versions")

    assert response.status_code == 200
    assert response.json() == {"items": []}
