"""Mango Flower Disease API.

Loads the final 4-class EfficientNetB0 model once at start-up and serves:

    GET  /health   -> service status, class names, input size
    POST /predict  -> multipart image upload, returns the predicted class,
                      its confidence and the confidence for every class

Run from this folder:
    uvicorn main:app --reload --port 8000
"""
import io
import json
import os
from pathlib import Path

import numpy as np
import tensorflow as tf
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageOps

# --------------------------------------------------------------------------
# Configuration (every value can be overridden with an environment variable)
# --------------------------------------------------------------------------
# app/backend/main.py -> parents[2] is the repository root
REPO_ROOT = Path(__file__).resolve().parents[2]
MODEL_DIR = Path(os.getenv("MODEL_DIR", REPO_ROOT / "models" / "final"))
MODEL_PATH = MODEL_DIR / os.getenv("MODEL_FILE", "mango_efficientnetb0_4class.keras")
CLASS_NAMES_PATH = MODEL_DIR / os.getenv("CLASS_NAMES_FILE", "class_names.json")
MAX_BYTES = int(os.getenv("MAX_UPLOAD_MB", "10")) * 1024 * 1024

# The final EfficientNetB0 model contains its own input rescaling, so it must
# receive raw 0-255 pixel values ("none"). Other options are only needed if you
# load a different model that was trained with explicit preprocessing.
PREPROCESS = os.getenv("PREPROCESS", "none").lower()

_APPS = tf.keras.applications
_PREPROCESSORS = {
    "efficientnet": _APPS.efficientnet.preprocess_input,
    "densenet": _APPS.densenet.preprocess_input,
}

# --------------------------------------------------------------------------
# Load model and class names once
# --------------------------------------------------------------------------
model = tf.keras.models.load_model(MODEL_PATH, compile=False)

with open(CLASS_NAMES_PATH, "r", encoding="utf-8") as f:
    _raw = json.load(f)
# Accepts {"0": "name", ...} or ["name", ...]
if isinstance(_raw, dict):
    CLASS_NAMES = [_raw[str(i)] for i in range(len(_raw))]
else:
    CLASS_NAMES = [str(x) for x in _raw]

NUM_CLASSES = int(model.output_shape[-1])
if len(CLASS_NAMES) != NUM_CLASSES:
    raise RuntimeError(
        f"{CLASS_NAMES_PATH.name} lists {len(CLASS_NAMES)} classes but the model "
        f"outputs {NUM_CLASSES}. Fix the class names file."
    )

_, IMG_H, IMG_W, _ = model.input_shape


def preprocess(img: Image.Image) -> np.ndarray:
    """PIL image -> float32 batch of shape (1, H, W, 3)."""
    img = ImageOps.exif_transpose(img).convert("RGB").resize((IMG_W, IMG_H), Image.BILINEAR)
    x = np.asarray(img, dtype=np.float32)[None, ...]
    if PREPROCESS == "none":
        return x
    if PREPROCESS == "rescale":
        return x / 255.0
    return _PREPROCESSORS[PREPROCESS](x)


# --------------------------------------------------------------------------
# API
# --------------------------------------------------------------------------
app = FastAPI(title="Mango Flower Disease API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "model": MODEL_PATH.name,
        "classes": CLASS_NAMES,
        "input_size": [IMG_H, IMG_W],
        "preprocess": PREPROCESS,
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if not (file.content_type or "").startswith("image/"):
        raise HTTPException(400, "Please upload an image file (JPG, PNG or WebP).")
    data = await file.read()
    if len(data) > MAX_BYTES:
        raise HTTPException(413, f"Image is larger than {MAX_BYTES // (1024 * 1024)} MB.")
    try:
        x = preprocess(Image.open(io.BytesIO(data)))
    except Exception:
        raise HTTPException(400, "That file could not be read as an image.")

    probs = model.predict(x, verbose=0)[0].astype(np.float64)
    if not np.isclose(probs.sum(), 1.0, atol=1e-3):  # safety: logits -> softmax
        e = np.exp(probs - probs.max())
        probs = e / e.sum()

    order = np.argsort(probs)[::-1]
    scores = [{"label": CLASS_NAMES[i], "confidence": float(probs[i])} for i in order]
    return {
        "prediction": scores[0]["label"],
        "confidence": scores[0]["confidence"],
        "scores": scores,
    }
