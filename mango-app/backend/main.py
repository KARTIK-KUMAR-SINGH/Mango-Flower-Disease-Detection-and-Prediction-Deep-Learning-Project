"""
Mango Flower Disease Detection - FastAPI backend.

Run:  uvicorn main:app --reload --port 8000
Docs: http://localhost:8000/docs
"""
import io
import os
import time
from contextlib import asynccontextmanager

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")  # hide noisy TF logs

import numpy as np
import tensorflow as tf
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError

import config

state: dict = {"model": None}

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/bmp"}


def load_model() -> tf.keras.Model:
    if not config.MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Model file not found at: {config.MODEL_PATH}\n"
            "Fix MODEL_PATH in backend/.env"
        )
    model = tf.keras.models.load_model(config.MODEL_PATH)
    out_units = model.output_shape[-1]
    if out_units != len(config.CLASS_NAMES):
        raise RuntimeError(
            f"Model outputs {out_units} classes but config.CLASS_NAMES has "
            f"{len(config.CLASS_NAMES)}."
        )
    # warm-up so the first real request is fast
    model.predict(np.zeros((1, *config.IMAGE_SIZE, 3), dtype="float32"), verbose=0)
    return model


@asynccontextmanager
async def lifespan(_: FastAPI):
    print(f"Loading model from: {config.MODEL_PATH}")
    state["model"] = load_model()
    print("Model ready.")
    yield
    state["model"] = None


app = FastAPI(title="Mango Flower Disease Detection API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


def decode_image(image_bytes: bytes) -> tf.Tensor:
    """
    Decode with TensorFlow first (the exact same decoder image_dataset_from_directory
    used during training). Pillow is only a fallback for formats TF cannot read (WEBP).
    """
    try:
        return tf.io.decode_image(image_bytes, channels=3, expand_animations=False)
    except tf.errors.InvalidArgumentError:
        pass
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        return tf.convert_to_tensor(np.asarray(img, dtype="uint8"))
    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(status_code=400, detail="The file is not a valid image.")


def preprocess(image_bytes: bytes) -> np.ndarray:
    """
    Reproduces the training pipeline exactly:
      decode -> RGB -> tf.image.resize (bilinear) to 224x224 -> raw 0-255 float pixels
    (EfficientNet has its own Rescaling layer inside the model, so NO /255 here.)
    """
    img = decode_image(image_bytes)
    img = tf.image.resize(img, config.IMAGE_SIZE, method="bilinear")
    return np.expand_dims(img.numpy().astype("float32"), axis=0)  # (1, 224, 224, 3)


@app.get("/health")
def health():
    return {
        "status": "ok" if state["model"] is not None else "loading",
        "model_file": config.MODEL_PATH.name,
        "classes": config.CLASS_NAMES,
    }


@app.post("/predict")
def predict(file: UploadFile = File(...)):
    model = state["model"]
    if model is None:
        raise HTTPException(status_code=503, detail="Model is still loading, try again.")

    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=415,
            detail="Unsupported file type. Upload a JPG, PNG, WEBP or BMP image.",
        )

    data = file.file.read(config.MAX_UPLOAD_BYTES + 1)
    if len(data) > config.MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413, detail=f"Image too large. Max size is {config.MAX_UPLOAD_MB} MB."
        )
    if not data:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")

    batch = preprocess(data)

    start = time.perf_counter()
    probs = model.predict(batch, verbose=0)[0]
    elapsed_ms = round((time.perf_counter() - start) * 1000, 1)

    predictions = [
        {"label": name, "confidence": float(p)}
        for name, p in zip(config.CLASS_NAMES, probs)
    ]
    top = int(np.argmax(probs))

    return {
        "filename": file.filename,
        "predicted_class": config.CLASS_NAMES[top],
        "confidence": float(probs[top]),
        "predictions": predictions,  # same order as CLASS_NAMES
        "inference_ms": elapsed_ms,
    }
