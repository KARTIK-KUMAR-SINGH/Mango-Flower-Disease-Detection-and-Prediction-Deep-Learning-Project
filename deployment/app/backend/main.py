import io
import json
import os
from pathlib import Path

import numpy as np
import tensorflow as tf
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image

# ---------- Config ----------
# deployment/app/backend/main.py -> parents[2] = deployment/
BASE_DIR = Path(__file__).resolve().parents[2]
MODEL_DIR = Path(os.getenv("MODEL_DIR", BASE_DIR / "models_4class"))
MODEL_PATH = MODEL_DIR / "best_densenet121.keras"
CLASSES_PATH = MODEL_DIR / "densenet121_class_names.json"

# "densenet" -> tf densenet preprocess_input, "rescale" -> divide by 255
# Use whichever you used during training!
PREPROCESS = os.getenv("PREPROCESS", "densenet")

# ---------- Load model & classes ----------
model = tf.keras.models.load_model(MODEL_PATH, compile=False)

with open(CLASSES_PATH, "r") as f:
    raw = json.load(f)
# supports ["a","b",...] or {"0":"a","1":"b"} or {"a":0,"b":1}
if isinstance(raw, list):
    CLASS_NAMES = raw
elif all(str(k).isdigit() for k in raw.keys()):
    CLASS_NAMES = [raw[str(i)] for i in range(len(raw))]
else:
    CLASS_NAMES = [k for k, _ in sorted(raw.items(), key=lambda kv: kv[1])]

INPUT_H, INPUT_W = model.input_shape[1:3]
INPUT_H, INPUT_W = INPUT_H or 224, INPUT_W or 224


def preprocess(img: Image.Image) -> np.ndarray:
    img = img.convert("RGB").resize((INPUT_W, INPUT_H))
    arr = np.array(img, dtype=np.float32)
    if PREPROCESS == "densenet":
        arr = tf.keras.applications.densenet.preprocess_input(arr)
    else:
        arr = arr / 255.0
    return np.expand_dims(arr, axis=0)


# ---------- App ----------
app = FastAPI(title="Mango Disease Classifier")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "classes": CLASS_NAMES, "input_size": [INPUT_H, INPUT_W]}


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload an image file.")
    try:
        img = Image.open(io.BytesIO(await file.read()))
    except Exception:
        raise HTTPException(status_code=400, detail="Could not read the image.")

    probs = model.predict(preprocess(img), verbose=0)[0]
    top = int(np.argmax(probs))
    return {
        "prediction": CLASS_NAMES[top],
        "confidence": float(probs[top]),
        "probabilities": {CLASS_NAMES[i]: float(p) for i, p in enumerate(probs)},
    }