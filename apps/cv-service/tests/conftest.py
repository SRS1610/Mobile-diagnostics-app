from io import BytesIO

import numpy as np
import pytest
from PIL import Image


def _png_bytes(array: np.ndarray) -> bytes:
    buffer = BytesIO()
    Image.fromarray(array, mode="L").save(buffer, format="PNG")
    return buffer.getvalue()


@pytest.fixture
def sharp_image_bytes() -> bytes:
    """A large, high-contrast checkerboard: sharp edges, mid-range
    brightness, well above the minimum dimension — should pass every
    image-quality gate."""
    size = 640
    tile = 16
    xs, ys = np.meshgrid(np.arange(size), np.arange(size))
    checkerboard = (((xs // tile) + (ys // tile)) % 2) * 255
    return _png_bytes(checkerboard.astype(np.uint8))


@pytest.fixture
def blurry_image_bytes() -> bytes:
    """A large but perfectly flat mid-gray image: no edge content at all,
    so its Laplacian variance is ~0 — should fail the blur check."""
    size = 640
    flat = np.full((size, size), 128, dtype=np.uint8)
    return _png_bytes(flat)


@pytest.fixture
def dark_image_bytes() -> bytes:
    size = 640
    flat = np.full((size, size), 10, dtype=np.uint8)
    return _png_bytes(flat)


@pytest.fixture
def small_image_bytes() -> bytes:
    """Below MIN_DIMENSION_PX on both edges."""
    size = 64
    tile = 4
    xs, ys = np.meshgrid(np.arange(size), np.arange(size))
    checkerboard = (((xs // tile) + (ys // tile)) % 2) * 255
    return _png_bytes(checkerboard.astype(np.uint8))
