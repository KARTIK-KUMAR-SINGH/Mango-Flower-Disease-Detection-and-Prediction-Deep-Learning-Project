<div align="center">

# 🥭 Mango Flower Disease Detection

**Deep-learning image classifier that spots anthracnose, powdery mildew and malformation on mango flowers — served through a FastAPI backend and a React web app.**

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-Keras%203-FF6F00?logo=tensorflow&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-API-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18%20%2B%20Vite-61DAFB?logo=react&logoColor=black)
![Accuracy](https://img.shields.io/badge/Test%20accuracy-90.99%25-brightgreen)
![License](https://img.shields.io/badge/License-MIT-blue)

[Overview](#-overview) · [Results](#-results) · [How it works](#-how-it-works) · [Quick start](#-quick-start) · [Project structure](#-project-structure) · [Documentation](#-documentation)

</div>

---

## 📌 Overview

Mango flowering is the most sensitive stage of the crop, and diseases that attack the flower panicles can cause serious yield loss. Spotting them early normally needs an expert's eye.

This project trains a convolutional neural network on photos of mango flowers and wraps it in a simple web app: **upload a photo, get a diagnosis with a confidence score and basic care tips.**

| | |
|---|---|
| **Task** | 4-class image classification |
| **Classes** | Anthracnose · Powdery mildew · Mango malformation · Healthy |
| **Final model** | EfficientNetB0 (ImageNet transfer learning, two-stage fine-tuning) |
| **Test accuracy** | **90.99 %** (101 of 111 test images), macro F1 **0.91** |
| **Serving** | FastAPI (`/predict`) + React/Vite UI |

<!-- 📸 Add a screenshot of the web app as docs/images/app_screenshot.png, then remove these comment markers:
<p align="center"><img src="docs/images/app_screenshot.png" width="800" alt="Web app screenshot"></p>
-->

### Highlights

- 🔬 **Systematic experimentation** — several backbones, loss functions and class-balancing strategies tried on a 7-class version of the problem, then a deliberate scope reduction to the 4 main conditions (see [the experiment story](#-the-experiment-story)).
- 🧠 **Two-stage transfer learning** — train a new classification head on a frozen EfficientNetB0, then fine-tune the last 30 layers at a low learning rate with BatchNorm kept frozen.
- 🌐 **End-to-end** — from raw images to a working web app with drag-and-drop / paste upload, confidence ring, per-class scores and a "not sure" state for low-confidence predictions.
- 📚 **Documented** — plan, architecture, dataset, model card, experiment log and deployment guide in [`docs/`](docs/).

---

## 📊 Results

Evaluated on a held-out test set of **111 images** that was never used for training or model selection.

| Class | Precision | Recall | F1-score | Test images |
|---|:---:|:---:|:---:|:---:|
| Anthracnose | 0.88 | 0.88 | 0.88 | 32 |
| Powdery mildew | 0.92 | 0.81 | 0.86 | 27 |
| Healthy | 0.92 | 1.00 | 0.96 | 34 |
| Mango malformation | 0.94 | 0.94 | 0.94 | 18 |
| **Overall (accuracy / macro avg)** | **0.91** | **0.91** | **0.91** | **111** |

Test loss: `0.3089`

<table>
<tr>
<td width="50%"><img src="docs/images/confusion_matrix_final.png" alt="Confusion matrix of the final model"></td>
<td width="50%">

**Reading the confusion matrix**

- **Healthy** flowers are never mistaken for a disease (34/34).
- **Mango malformation** is almost always identified (17/18).
- The main confusion is **anthracnose ↔ powdery mildew**: 4 powdery-mildew images were predicted as anthracnose and 2 anthracnose images as powdery mildew.

</td>
</tr>
</table>

### Model comparison

![Model comparison](docs/images/model_comparison.png)

> ⚠️ The test set is small (111 images — one image ≈ 0.9 percentage points), so differences of 1–2 points between models are within noise. See [Limitations](#limitations).

---

## 🧭 How it works

### Pipeline

```mermaid
flowchart LR
    A["📷 Mango flower images<br/>4 classes"] --> B["Split<br/>train / validation / test"]
    B --> C["Augmentation<br/>flip · rotation · zoom · contrast"]
    C --> D["Stage 1: train head<br/>EfficientNetB0 frozen"]
    D --> E["Stage 2: fine-tune<br/>last 30 layers, lr = 1e-5"]
    E --> F{"Evaluate on<br/>test set"}
    F -->|"90.99 % accuracy"| G[("Final model<br/>.keras")]
    G --> H["FastAPI<br/>POST /predict"]
    H --> I["React web app"]
```

### Model architecture

```mermaid
flowchart TD
    IN["Input image<br/>224 × 224 × 3"] --> AUG["Data augmentation<br/>(training only)"]
    AUG --> BASE["EfficientNetB0 backbone<br/>ImageNet weights"]
    BASE --> GAP["GlobalAveragePooling2D"]
    GAP --> BN["BatchNormalization"]
    BN --> DO["Dropout 0.3"]
    DO --> OUT["Dense 4 · softmax<br/>anthracnose · powdery mildew · healthy · malformation"]
```

| | Stage 1 – train the head | Stage 2 – fine-tune |
|---|---|---|
| Trainable layers | New head only (7,684 parameters) | Head + last 30 backbone layers (BatchNorm frozen) |
| Optimizer | Adam, lr = `1e-3` | Adam, lr = `1e-5` |
| Loss | Sparse categorical cross-entropy | Sparse categorical cross-entropy |
| Callbacks | `ModelCheckpoint`, `EarlyStopping` (patience 7, restore best), `ReduceLROnPlateau` (×0.2, patience 3) | same |
| Batch size / seed | 32 / 42 | 32 / 42 |

Total parameters: 4,059,815 (≈ 15.5 MB in memory, 29 MB on disk).

### System architecture

```mermaid
flowchart LR
    subgraph Browser
        UI["React + Vite UI<br/>drag & drop · paste · results"]
    end
    subgraph Server["FastAPI backend"]
        V["Validate upload<br/>type · size ≤ 10 MB"] --> P["Preprocess<br/>EXIF fix · RGB · 224×224"]
        P --> M["EfficientNetB0 model<br/>loaded once at start-up"]
        M --> R["JSON response<br/>prediction · confidence · scores"]
    end
    UI -- "POST /predict (image)" --> V
    R -- "JSON" --> UI
    M -. reads .-> F[("models/final/<br/>model + class_names.json")]
```

More detail: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## 🔬 The experiment story

The repository keeps the whole learning process, not just the final model.

```mermaid
flowchart TD
    S["Start: 7-class problem<br/>4 diseases/healthy + 3 co-occurring combinations"] --> P1["Phase 1: EfficientNetV2B0, Xception,<br/>ConvNeXt-Tiny, EfficientNetV2M"]
    P1 --> X["Experiments A / B / C<br/>baseline · class weights · focal loss"]
    X --> R1["Best 7-class result: ≈ 86 % test accuracy"]
    R1 --> I["Insight: two of the combination classes have<br/>only 3–6 images per evaluation split<br/>→ unstable metrics"]
    I --> P2["Phase 2: focus on the 4 main classes"]
    P2 --> B["EfficientNetB0 baseline<br/>84.68 %"]
    P2 --> D["DenseNet121<br/>90.99 %"]
    P2 --> E["EfficientNetB0 + augmentation,<br/>BN, dropout, callbacks, fine-tuning<br/>90.99 %"]
    E --> F["✅ Final model"]
    D --> F
```

Key takeaways:

1. **Class weights and focal loss did not help** on this dataset (80.8 % and 82.1 % vs 86.1 % for the plain baseline).
2. **Bigger is not better here** — EfficientNetV2M and ConvNeXt-Tiny scored lower than EfficientNetV2B0 on the validation set.
3. **Reducing the problem to four clear classes** gave the largest jump in accuracy (≈ 86 % → ≈ 91 %). The two phases use different class sets and test sets, so this is an indication rather than a like-for-like comparison.
4. **EfficientNetB0 matched DenseNet121** (both 90.99 %) with a smaller model file (29 MB vs 36 MB), so it was chosen as the final model.

Full log with every number: [`docs/EXPERIMENTS.md`](docs/EXPERIMENTS.md).

---

## 🚀 Quick start

### 1. Clone and create an environment

```bash
git clone https://github.com/KARTIK-KUMAR-SINGH/Mango-Flower-Disease-Detection-and-Prediction-Deep-Learning-Project.git
cd Mango-Flower-Disease-Detection-and-Prediction-Deep-Learning-Project

python -m venv .venv
# Windows:        .venv\Scripts\activate
# Linux / macOS / WSL:  source .venv/bin/activate
```

### 2. Run the web app (uses the pre-trained final model)

**Terminal 1 — backend**

```bash
cd app/backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Check it is alive: <http://localhost:8000/health> · interactive API docs: <http://localhost:8000/docs>

**Terminal 2 — frontend** (needs Node.js 18+)

```bash
cd app/frontend
npm install
npm run dev
```

Open <http://localhost:5173> and drop in a mango flower photo.

### 3. Or call the API directly

```bash
curl -X POST http://localhost:8000/predict -F "file=@flower.jpg"
```

```json
{
  "prediction": "anthracnose",
  "confidence": 0.93,
  "scores": [
    {"label": "anthracnose",        "confidence": 0.93},
    {"label": "powdery mildew",     "confidence": 0.05},
    {"label": "healthy",            "confidence": 0.01},
    {"label": "mango malformation", "confidence": 0.01}
  ]
}
```
*(values above are illustrative)*

### 4. Re-train the model

```bash
pip install -r requirements.txt
jupyter notebook notebooks/mango_4class_efficientnetb0_final.ipynb
```

The dataset is not stored in this repository. Put it in the folder layout described in [`docs/DATASET.md`](docs/DATASET.md) and set `PROJECT_DIR` in the first cells of the notebook.

---

## 📁 Project structure

```text
.
├── README.md
├── LICENSE
├── requirements.txt              # training / notebook dependencies
├── app/
│   ├── backend/                  # FastAPI inference service
│   │   ├── main.py
│   │   ├── debug_preprocessing.py
│   │   └── requirements.txt
│   └── frontend/                 # React + Vite web app
├── models/
│   ├── final/                    # ✅ model used by the app + class_names.json
│   └── experiments/              # checkpoints from the experiments
├── notebooks/
│   ├── mango_4class_efficientnetb0_final.ipynb   # ✅ final training notebook
│   └── experiments/
│       ├── phase1_seven_class/   # 7-class experiments (A, B, C, comparison …)
│       └── phase2_four_class/    # EfficientNetB0 baseline, DenseNet121
└── docs/                         # plan, architecture, dataset, model card, …
```

---

## 🛠️ Tech stack

| Area | Tools |
|---|---|
| Deep learning | TensorFlow / Keras 3, EfficientNetB0, DenseNet121, Xception, ConvNeXt |
| Data & evaluation | NumPy, pandas, scikit-learn, Matplotlib, Seaborn |
| Backend | FastAPI, Uvicorn, Pillow |
| Frontend | React 18, Vite 5 |
| Training environment | Jupyter, WSL2 with GPU-enabled TensorFlow |

---

<a id="limitations"></a>

## ⚠️ Limitations

- **Small dataset** — 498 training, 104 validation and 111 test images. Results can shift noticeably with a different split.
- **Single train/test split** — no cross-validation yet, so confidence intervals are wide.
- **Powdery mildew is the weakest class** (recall 0.81); it is sometimes confused with anthracnose.
- **Co-occurring diseases are not modelled** — a flower with two diseases is forced into one class.
- **Not a substitute for an expert** — the app gives general guidance only; confirm with an agronomist before treating a crop.

<a id="roadmap"></a>

## 🗺️ Roadmap

- [ ] Grad-CAM heat-maps to show *where* the model looks
- [ ] Cross-validation and more field images
- [ ] Multi-label model so co-occurring diseases can be detected together
- [ ] ROC-AUC / precision-recall curves and confidence calibration
- [ ] Docker setup and CI (lint + API tests)
- [ ] TFLite / ONNX export for mobile use
- [ ] Public deployment

---

## 📚 Documentation

| Document | What's inside |
|---|---|
| [`docs/PROJECT_PLAN.md`](docs/PROJECT_PLAN.md) | Objectives, scope, phases, risks |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System design, API contract, design decisions |
| [`docs/DATASET.md`](docs/DATASET.md) | Classes, splits, folder layout, augmentation |
| [`docs/EXPERIMENTS.md`](docs/EXPERIMENTS.md) | Every experiment with its results |
| [`docs/MODEL_CARD.md`](docs/MODEL_CARD.md) | Intended use, metrics, limitations of the final model |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Running, configuring and troubleshooting the app |

## 📄 License

Released under the [MIT License](LICENSE).

## 👤 Author

**Kartik Kumar Singh** — [@KARTIK-KUMAR-SINGH](https://github.com/KARTIK-KUMAR-SINGH)

If this project helped you, consider giving it a ⭐.
