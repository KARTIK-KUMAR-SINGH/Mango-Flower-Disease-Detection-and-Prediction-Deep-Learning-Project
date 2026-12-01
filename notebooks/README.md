# Notebooks

## ✅ Final model

| Notebook | What it does |
|---|---|
| [`mango_4class_efficientnetb0_final.ipynb`](mango_4class_efficientnetb0_final.ipynb) | Loads the 4-class dataset, trains EfficientNetB0 in two stages, evaluates on the test set (90.99 %), saves the final model |

## 🧪 Experiments

### Phase 1 — seven classes (`experiments/phase1_seven_class/`)

| Notebook | Purpose | Test accuracy |
|---|---|:---:|
| `01_efficientnetb0_first_attempt.ipynb` | First EfficientNetB0 attempt on 7 classes (no final metrics saved) | – |
| `02_initial_pipeline.ipynb` | Main exploration: EfficientNetV2B0, Xception, ConvNeXt-Tiny, EfficientNetV2M, fine-tuning | 86.09 % (EfficientNetV2B0) |
| `03_experiment_A_baseline.ipynb` | Controlled baseline | 86.09 % |
| `04_experiment_B_class_weights.ipynb` | Class-weighted loss | 80.79 % |
| `05_experiment_C_focal_loss.ipynb` | Focal loss | 82.12 % |
| `06_model_comparison.ipynb` | Ranks 10 saved checkpoints on validation macro F1 | 83.44 % (best checkpoint) |

### Phase 2 — four classes (`experiments/phase2_four_class/`)

| Notebook | Purpose | Test accuracy |
|---|---|:---:|
| `01_efficientnetb0_baseline.ipynb` | EfficientNetB0 baseline on the 4 main classes | 84.68 % |
| `02_densenet121.ipynb` | DenseNet121 on the 4 main classes | 90.99 % |

Numbering is a suggested reading order. Details of every run: [`../docs/EXPERIMENTS.md`](../docs/EXPERIMENTS.md).

## Before running

- The **dataset is not in the repository** — see [`../docs/DATASET.md`](../docs/DATASET.md) for the folder layout.
- The notebooks contain **paths from the author's machine** (`/mnt/e/kartik/...`). Change `PROJECT_DIR` in the first cells to your own location.
- Install the dependencies first: `pip install -r ../requirements.txt`.
