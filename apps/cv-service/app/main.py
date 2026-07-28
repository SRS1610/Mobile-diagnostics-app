import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api import router
from .config import get_settings

settings = get_settings()
logging.basicConfig(level=settings.log_level.upper())

app = FastAPI(
    title="Diagnostics CV Service",
    description=(
        "Cosmetic inspection inference service — image quality validation, "
        "pose classification, and defect detection for the mobile "
        "diagnostics platform. Called exclusively by apps/api; never "
        "exposed directly to apps/mobile or apps/admin."
    ),
    version="0.1.0",
)

# apps/api is the only expected caller, but CORS is left permissive here
# since this service sits behind the same private network boundary as the
# rest of the backend, not behind a public browser-facing origin.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
