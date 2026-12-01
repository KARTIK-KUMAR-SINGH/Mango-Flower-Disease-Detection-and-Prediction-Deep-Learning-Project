# Experiment Log

All numbers below are copied from the outputs stored in the notebooks. Accuracy values are in %. "Macro F1" is the unweighted mean of the per-class F1-scores.

Two sets of experiments were run, with **different class sets and different data splits**, so numbers from Phase 1 and Phase 2 are not directly comparable.

| | Phase 1 | Phase 2 |
|---|---|---|
| Classes | 7 (4 main + 3 combinations) | 4 (main classes only) |
| Train / validation / test images | 667 (1,400 after balancing in some runs) / 139 / 151 | 498 / 104 / 111 |
| Image size | see notebooks | 224 × 224 |

## Phase 1 — seven classes

Classes: anthracnose · anthracnose & mango malformation · anthracnose & powdery mildew · healthy · mango malformation · mango malformation & powdery mildew · powdery mildew.

| Experiment | Notebook | Setup | Validation acc. | Val. macro F1 | Test acc. | Test macro F1 |
|---|---|---|:---:|:---:|:---:|:---:|
| Initial pipeline, phase 1 | `01_initial_pipeline` | EfficientNetV2B0, frozen backbone, lr 1e-3 | 86.33 | 0.7885 | – | – |
| Initial pipeline, phase 2 | `01_initial_pipeline` | + fine-tuning at lr 1e-5 | 84.89 | 0.7657 | **86.09** | 0.8708 |
| Xception, phase 1 | `01_initial_pipeline` | Xception backbone | 75.54 | 0.7227 | 73.51 | 0.7500 |
| ConvNeXt-Tiny, phase 1 | `01_initial_pipeline` | ConvNeXt-Tiny backbone | 76.98 | 0.6901 | – | – |
| EfficientNetV2M, phase 1 | `01_initial_pipeline` | EfficientNetV2M backbone | 74.10 | 0.6677 | – | – |
| **Experiment A — baseline** | `Experiment_A_Baseline` | EfficientNetV2B0, lr 1e-3, 12 epochs | 83.45 | 0.7876 | **86.09** | 0.8695 |
| **Experiment B — class weights** | `Experiment_B_ClassWeights` | Same as A + `class_weight="balanced"` | 78.42 | 0.7619 | 80.79 | 0.8215 |
| **Experiment C — focal loss** | `Experiment_C_FocalLoss` | Same as A + focal loss (γ = 2, α = 0.25) | 82.73 | 0.7818 | 82.12 | 0.8233 |
| Checkpoint comparison | `Experiment_Model_Comparison` | 10 saved checkpoints ranked by validation macro F1; best = `best_phase2_model` | 84.89 | 0.8004 | 83.44 | 0.8389 |
| EfficientNetB0 (first attempt) | `efficient_netb0` | EfficientNetB0, batch size 16 | – | – | – | – |

*"–" = not recorded in the notebook. The EfficientNetB0 first attempt has no final metrics saved.*

### What Phase 1 showed

- **The plain baseline was hard to beat.** Class weights (−5.3 points test accuracy vs A) and focal loss (−4.0 points) did not help.
- **Larger backbones did not help** on this small dataset (ConvNeXt-Tiny and EfficientNetV2M scored lowest on validation).
- **Some classes were too small to judge.** Two of the three combination classes have only 3–5 validation and 5–6 test images, so their per-class scores jump around easily (e.g. the F1 of *anthracnose & mango malformation*, only 3 validation images, was 0.67 after training the head and 0.57 after fine-tuning).

This led to the decision to simplify the problem to the four main classes.

## Phase 2 — four classes

Classes: anthracnose · powdery mildew · healthy · mango malformation. Test set: 111 images (32 / 27 / 34 / 18).

| Experiment | Notebook | Setup | Test acc. | Test loss | Macro F1 |
|---|---|---|:---:|:---:|:---:|
| EfficientNetB0 baseline | `01_efficientnetb0_baseline` | Frozen backbone (15 epochs) then fine-tuning (10 epochs, lr 1e-5) | 84.68 | 0.4061 | 0.84 |
| DenseNet121 | `02_densenet121` | Head training, then fine-tuning (lr 1e-5) | **90.99** | 0.2987 | 0.9087 |
| **EfficientNetB0 — final** | `mango_4class_efficientnetb0_final` | Augmentation + BatchNorm + Dropout 0.3, callbacks (early stopping, LR reduction, checkpoint), fine-tune last 30 layers at lr 1e-5 | **90.99** | 0.3089 | 0.91 |

### Per-class results of the two best models (test set)

| Class | EfficientNetB0 (final) P / R / F1 | DenseNet121 P / R / F1 |
|---|:---:|:---:|
| Anthracnose | 0.88 / 0.88 / 0.88 | 0.85 / 0.91 / 0.88 |
| Powdery mildew | 0.92 / 0.81 / 0.86 | 0.91 / 0.78 / 0.84 |
| Healthy | 0.92 / 1.00 / 0.96 | 0.94 / 1.00 / 0.97 |
| Mango malformation | 0.94 / 0.94 / 0.94 | 0.94 / 0.94 / 0.94 |

### Why EfficientNetB0 was chosen as the final model

- Same test accuracy as DenseNet121 (90.99 %) and essentially the same macro F1.
- Smaller: 4.06 M parameters, 29 MB on disk vs 36 MB for DenseNet121.
- With only 111 test images, the difference between the two models is not statistically meaningful, so size became the tie-breaker.

## Final model — training recipe

```text
Data         image_dataset_from_directory, 224×224, batch 32, seed 42 (train shuffled)
Augmentation RandomFlip(horizontal), RandomRotation(0.1), RandomZoom(0.1), RandomContrast(0.1)
Backbone     EfficientNetB0, ImageNet weights, include_top=False
Head         GlobalAveragePooling2D → BatchNormalization → Dropout(0.3) → Dense(4, softmax)
Stage 1      backbone frozen, Adam lr=1e-3, up to 600 epochs
Stage 2      last 30 backbone layers unfrozen (BatchNorm frozen), Adam lr=1e-5, up to 600 epochs
Callbacks    ModelCheckpoint(val_loss) · EarlyStopping(val_loss, patience 7, restore best) ·
             ReduceLROnPlateau(factor 0.2, patience 3, min_lr 1e-7)
Loss         sparse_categorical_crossentropy
Result       test accuracy 90.99 %, test loss 0.3089
```

## Reproducing an experiment

1. Prepare the dataset as described in [`DATASET.md`](DATASET.md).
2. Open the notebook and edit the dataset path at the top.
3. Run all cells.

Results will differ slightly between runs because of random initialisation and GPU non-determinism.
