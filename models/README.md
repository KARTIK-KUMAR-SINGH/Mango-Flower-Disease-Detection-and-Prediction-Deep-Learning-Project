# Models

## `final/` — used by the web app

| File | Description |
|---|---|
| `mango_efficientnetb0_4class.keras` | Final EfficientNetB0 4-class model (test accuracy 90.99 %) |
| `class_names.json` | Class index → name, **in the order used during training** |

> ⚠️ Always use the `class_names.json` that sits next to the model. The files in `experiments/` were trained with a different (alphabetical) class order.

## `experiments/` — checkpoints from the learning process

Kept for reference and reproducibility. They are **not** used by the app.

| File | Backbone | Notes |
|---|---|---|
| `best_model.keras` | EfficientNetB0 | Best-validation-loss checkpoint written by the final notebook |
| `mango_4class_efficientnet.keras`, `best_4class_model.keras`, `mango_disease_4class_efficientnet.keras` | EfficientNetB0 | Earlier 4-class EfficientNetB0 runs |
| `best_densenet121.keras`, `densenet121_extended_best.keras`, `mango_disease_4class_densenet121.keras` | DenseNet121 | 4-class DenseNet121 runs (the DenseNet121 notebook reports 90.99 % test accuracy) |
| `class_names_alphabetical.json` | – | Class names in alphabetical order, used with the DenseNet121 / earlier 4-class runs |
| `seven_class/mango_disease_model.keras`, `seven_class/mango_disease_metadata.pkl` | – | 7-class model (256 × 256 input) that the first version of the web app used |

*File-to-notebook mapping is inferred from the file names; update this table if you know better.*

## Note on repository size

The model files are 26–36 MB each. GitHub warns above 50 MB and blocks above 100 MB per file. If you add larger models, use [Git LFS](https://git-lfs.com) or attach them to a GitHub Release.
