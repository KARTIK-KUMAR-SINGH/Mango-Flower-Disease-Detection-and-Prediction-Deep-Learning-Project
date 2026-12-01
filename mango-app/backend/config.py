"""
All configurable values live here and are read from the .env file.
Nothing in the rest of the code contains a hard-coded path.
"""
import os
from pathlib import Path

from dotenv import load_dotenv

# Folder that contains this file (the "backend" folder). Relative paths in
# .env are resolved from here, so the project works from any location.
BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")


def _resolve(path_str: str) -> Path:
    p = Path(path_str).expanduser()
    return p if p.is_absolute() else (BASE_DIR / p).resolve()


MODEL_PATH: Path = _resolve(os.getenv("MODEL_PATH", "models/mango_4class_new_efficientnet.keras"))

CORS_ORIGINS: list[str] = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip()
]

MAX_UPLOAD_MB: int = int(os.getenv("MAX_UPLOAD_MB", "10"))
MAX_UPLOAD_BYTES: int = MAX_UPLOAD_MB * 1024 * 1024

# IMPORTANT: this order MUST match the CLASS_NAMES list used during training
# (it is the output order of the model's final softmax layer).
CLASS_NAMES: list[str] = [
    "anthracnose",
    "powdery mildew",
    "healthy",
    "mango malformation",
]

IMAGE_SIZE: tuple[int, int] = (224, 224)
