# Project Plan

## 1. Problem statement

Diseases that attack mango flowers — such as anthracnose, powdery mildew and malformation — reduce fruit set and yield, and they are hard to tell apart without experience. The goal of this project is to build a model that classifies a photo of a mango flower into a disease class (or *healthy*) and to make it usable through a simple web app.

## 2. Objectives

| # | Objective | Status |
|---|---|---|
| O1 | Build and evaluate a deep-learning image classifier for mango flower diseases | ✅ Done |
| O2 | Compare several architectures, losses and class-balancing strategies instead of trusting a single run | ✅ Done |
| O3 | Pick a final model using a held-out test set and per-class metrics (not accuracy alone) | ✅ Done |
| O4 | Serve the final model through an API and a web UI | ✅ Done (runs locally) |
| O5 | Document the work so that it can be reproduced and extended | ✅ This repository |

## 3. Scope

**In scope**

- Four classes: anthracnose, powdery mildew, mango malformation, healthy
- Single-label classification of one image
- Transfer learning with ImageNet-pretrained backbones
- Local deployment (FastAPI + React)

**Out of scope (for now)**

- Detecting several diseases in one image (multi-label)
- Localising the diseased region in the image
- Mobile app, cloud hosting, user accounts
- Disease severity estimation

## 4. Phases

| Phase | Goal | Main work | Outcome |
|---|---|---|---|
| **0 – Setup** | Get data and an environment that works | Organise images into `train / validation / test`; set up TensorFlow with GPU under WSL2 | Reproducible data pipeline |
| **1 – Seven-class exploration** | Learn what works | EfficientNetV2B0 two-stage training; Xception, ConvNeXt-Tiny, EfficientNetV2M; Experiments A (baseline), B (class weights), C (focal loss); comparison of 10 saved checkpoints | Best ≈ 86 % test accuracy; two of the three combination classes too small to evaluate reliably |
| **2 – Four-class focus** | Improve reliability by simplifying the task | EfficientNetB0 baseline, DenseNet121, tuned EfficientNetB0 | **90.99 % test accuracy**, final model selected |
| **3 – Deployment** | Make the model usable | FastAPI `/predict` service; React UI with confidence display and care tips | Working local web app |
| **4 – Documentation & cleanup** | Make the project understandable | Repository reorganisation, README, docs, model card | This repository layout |

See [`EXPERIMENTS.md`](EXPERIMENTS.md) for the numbers behind Phases 1 and 2.

## 5. Methodology

```mermaid
flowchart LR
    A["Define task"] --> B["Prepare data<br/>split + augment"]
    B --> C["Train baseline"]
    C --> D["Experiment<br/>architectures · losses · balancing"]
    D --> E["Evaluate<br/>accuracy · precision · recall · F1 · confusion matrix"]
    E -->|"not good enough"| D
    E -->|"good"| F["Select final model"]
    F --> G["Deploy<br/>API + web UI"]
    G --> H["Document"]
```

**Evaluation criteria**

- Test accuracy on a held-out set
- Per-class precision, recall and F1-score (accuracy alone hides weak classes)
- Confusion matrix to see *which* classes get mixed up
- Model size (smaller is easier to deploy)

## 6. Deliverables

- Trained final model (`models/final/`)
- Final training notebook (`notebooks/mango_4class_efficientnetb0_final.ipynb`)
- Experiment notebooks and checkpoints (`notebooks/experiments/`, `models/experiments/`)
- Web application (`app/`)
- Documentation (`docs/`, `README.md`)

## 7. Risks and how they were handled

| Risk | Impact | Mitigation / status |
|---|---|---|
| Small dataset | Unstable metrics, over-fitting | Data augmentation, frozen backbone first, early stopping, dropout. Cross-validation is still open (see roadmap). |
| Class imbalance | Weak minority classes | Tried class weights (Exp. B) and focal loss (Exp. C); neither beat the baseline, so they were not kept. |
| Tiny combination classes in the 7-class set | Metrics based on 3–6 images are unreliable | Scope reduced to the four main classes. |
| Class-order mismatch between training and serving | Silent wrong labels in the app | The final model has its own `models/final/class_names.json` in the **training order**; the API refuses to start if the number of classes does not match the model. |
| TensorFlow/Keras version mismatch | Model fails to load | Use the same major version for training and serving; see [`DEPLOYMENT.md`](DEPLOYMENT.md). |
| Over-trusting the prediction | Wrong treatment decision | UI shows a "not sure" state below 60 % confidence and reminds users to confirm with an expert. |

## 8. Future work

1. Grad-CAM explanations
2. Cross-validation and a larger, more varied dataset (different cameras, lighting, orchards)
3. Multi-label formulation for co-occurring diseases
4. ROC-AUC / PR curves and probability calibration
5. Docker + CI, then public deployment
6. TFLite / ONNX export for on-device use
