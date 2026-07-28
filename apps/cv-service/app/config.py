from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Environment-driven configuration. Mirrors apps/api's `cvService.*`
    config keys (see apps/api/src/config/configuration.ts) so both sides
    agree on the same API key without a shared secrets file."""

    # protected_namespaces=() — pydantic reserves the "model_" prefix for
    # its own config by default, which collides with our very-relevant
    # `model_weights_dir` field name.
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", protected_namespaces=())

    api_key: str = "change-me-cv-service-key"
    host: str = "0.0.0.0"
    port: int = 8000
    log_level: str = "info"

    # Directory holding downloaded/promoted model weight files, keyed by
    # "<name>@<version>.pt". See services/model_registry.py.
    model_weights_dir: str = "./weights"

    # Device string passed to torch — "cpu", "cuda", or "mps".
    torch_device: str = "cpu"

    # Minimum acceptable image-quality score (0-1) before an inspection
    # proceeds; images below this should be re-captured rather than graded.
    min_image_quality_score: float = 0.5


@lru_cache
def get_settings() -> Settings:
    return Settings()
