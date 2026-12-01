# Dataset

> **TODO (author):** add the source of the images here — who collected them, where and when, whether they come from a public dataset (link + licence) or from your own field photos, and the camera/phone used. A reader cannot judge the results without this.

## Classes

### Final task (4 classes)

| Index | Class | Test images |
|---|---|:---:|
| 0 | anthracnose | 32 |
| 1 | powdery mildew | 27 |
| 2 | healthy | 34 |
| 3 | mango malformation | 18 |

The index order above is the order used when the final model was trained (`CLASS_NAMES` in the final notebook).

### Exploration task (7 classes)

The Phase 1 experiments additionally used three *co-occurrence* classes — images showing two diseases at once:

- anthracnose & mango malformation
- anthracnose & powdery mildew
- mango malformation & powdery mildew

## Splits

| Task | Train | Validation | Test |
|---|:---:|:---:|:---:|
| 4 classes (final) | 498 | 104 | 111 |
| 7 classes (Phase 1) | 667 (1,400 after balancing in some runs) | 139 | 151 |

Per-class counts of the training and validation sets are not recorded in the notebooks; add them here if you have them.

## Folder layout expected by the notebooks

The dataset is **not** stored in this repository (it is listed in `.gitignore`). To re-train, create:

```text
mango_dataset/
├── train/
│   ├── anthracnose/
│   ├── powdery mildew/
│   ├── healthy/
│   └── mango malformation/
├── validation/
│   └── (same four folders)
└── test/
    └── (same four folders)
```

Folder names must match the class names exactly (including the space in `powdery mildew` and `mango malformation`). Then set `PROJECT_DIR` in the notebook, for example:

```python
PROJECT_DIR = Path("D:/mango/Mango flower disease detection DL project")   # change this
DATASET_DIR = PROJECT_DIR / "mango_dataset"
```

The original notebooks point to a WSL path (`/mnt/e/...`) on the author's machine.

## Data handling

- **Loading:** `keras.utils.image_dataset_from_directory`, resized to 224 × 224, batch size 32, shuffle only for training (seed 42).
- **Augmentation (training only, inside the model):** horizontal flip, rotation ±10 %, zoom ±10 %, contrast ±10 %.
- **Phase 1 balancing:** in the initial pipeline and Experiment A the training set was expanded offline to 200 images per class (1,400 total).
- **Splits are separate folders** (4-class: 104 validation / 111 test; 7-class: 139 / 151). *Before publishing results, double-check that augmented copies of the same original photo cannot end up in more than one split — that would inflate the scores.*

## Known issues

- Small size — see [Limitations](../README.md#limitations).
- Combination classes are rare (3–6 images in the evaluation splits for two of them).
- All photos may share similar conditions; performance on a different camera, orchard or season is unknown.
