# Architecture

## 1. Overview

The project has two parts that share one artefact — the trained model file:

1. **Training side** — Jupyter notebooks that prepare data, train and evaluate models and save a `.keras` file.
2. **Serving side** — a FastAPI service that loads the final model once and a React web app that talks to it.

```mermaid
flowchart LR
    subgraph Training["Training (notebooks/)"]
        D[("Dataset<br/>train / validation / test")] --> N["Final notebook<br/>EfficientNetB0"]
        N --> M[("models/final/<br/>mango_efficientnetb0_4class.keras")]
    end
    subgraph Serving["Serving (app/)"]
        M --> API["FastAPI<br/>app/backend"]
        API <--> UI["React + Vite<br/>app/frontend"]
    end
    U(("User")) --> UI
```

## 2. Model architecture

| Layer | Output shape | Notes |
|---|---|---|
| Input | 224 × 224 × 3 | RGB image, raw 0–255 pixels |
| Data augmentation | 224 × 224 × 3 | `RandomFlip("horizontal")`, `RandomRotation(0.1)`, `RandomZoom(0.1)`, `RandomContrast(0.1)` — active during training only |
| EfficientNetB0 | 7 × 7 × 1280 | ImageNet weights, `include_top=False`; includes its own input rescaling |
| GlobalAveragePooling2D | 1280 | |
| BatchNormalization | 1280 | |
| Dropout | 1280 | rate 0.3 |
| Dense | 4 | softmax |

Total parameters 4,059,815. During stage 1 only the new head trains (7,684 parameters); during stage 2 the last 30 backbone layers are unfrozen (BatchNorm layers stay frozen).

**Output order** (index → class), as used during training:

| Index | Class |
|---|---|
| 0 | anthracnose |
| 1 | powdery mildew |
| 2 | healthy |
| 3 | mango malformation |

This order comes from the `CLASS_NAMES` list in the final notebook and is stored in `models/final/class_names.json`.

## 3. Prediction request flow

```mermaid
sequenceDiagram
    actor User
    participant UI as React UI
    participant API as FastAPI
    participant Model as EfficientNetB0 model

    User->>UI: Drop / paste / choose a photo
    UI->>API: POST /predict (multipart image)
    API->>API: Check content type and size (≤ 10 MB)
    API->>API: Fix EXIF rotation, convert to RGB, resize to 224×224
    API->>Model: predict(batch of 1)
    Model-->>API: 4 class probabilities
    API-->>UI: JSON (prediction, confidence, scores)
    UI-->>User: Confidence ring, per-class bars, care tips
    Note over UI: Below 60 % confidence the UI shows "not sure" instead of a diagnosis
```

## 4. API contract

### `GET /health`

```json
{
  "status": "ok",
  "model": "mango_efficientnetb0_4class.keras",
  "classes": ["anthracnose", "powdery mildew", "healthy", "mango malformation"],
  "input_size": [224, 224],
  "preprocess": "none"
}
```

### `POST /predict`

Request: `multipart/form-data` with one field `file` (JPG, PNG or WebP, ≤ 10 MB).

Response `200`:

```json
{
  "prediction": "anthracnose",
  "confidence": 0.93,
  "scores": [
    {"label": "anthracnose", "confidence": 0.93},
    {"label": "powdery mildew", "confidence": 0.05},
    {"label": "healthy", "confidence": 0.01},
    {"label": "mango malformation", "confidence": 0.01}
  ]
}
```

`scores` is sorted from most to least likely. Illustrative values.

| Status | Meaning |
|---|---|
| `400` | Not an image, or the file cannot be decoded |
| `413` | File larger than the limit (default 10 MB) |

Interactive documentation is generated automatically at `/docs`.

## 5. Design decisions

| Decision | Reason |
|---|---|
| **Transfer learning** from ImageNet | The dataset is small; pretrained features give a strong start. |
| **Two-stage training** (head, then fine-tune) | Prevents large early gradients from destroying pretrained weights. |
| **BatchNorm frozen during fine-tuning** | Standard practice with small batches and small datasets; keeps the statistics stable. |
| **Four classes instead of seven** | Two of the three combination classes had only 3–6 images per evaluation split. |
| **EfficientNetB0 over DenseNet121** | Same test accuracy (90.99 %), smaller model (29 MB vs 36 MB). |
| **Model loaded once at start-up** | Loading a model per request would be far too slow. |
| **Class names in a separate JSON file** | Keeps labels next to the model and lets the API verify the class count at start-up. |
| **Raw 0–255 pixels sent to the model** | `EfficientNetB0` includes its own rescaling layer; scaling twice would hurt accuracy. |
| **Vite dev proxy (`/api` → `:8000`)** | Avoids CORS problems during local development. |

## 6. Repository layers

| Folder | Responsibility |
|---|---|
| `notebooks/` | Research: data loading, training, evaluation |
| `models/` | Artefacts produced by the notebooks |
| `app/backend` | Inference only — no training code |
| `app/frontend` | Presentation only — knows the API contract, nothing about the model |
| `docs/` | Explanations and results |
