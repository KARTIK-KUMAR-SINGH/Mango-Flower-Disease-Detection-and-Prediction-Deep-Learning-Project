# Model Card — Mango Flower Disease Classifier

## Model details

| | |
|---|---|
| **Name** | `mango_efficientnetb0_4class.keras` |
| **Author** | Kartik Kumar Singh |
| **Type** | Image classifier (single label, 4 classes) |
| **Architecture** | EfficientNetB0 (ImageNet pre-trained) + GlobalAveragePooling → BatchNorm → Dropout(0.3) → Dense(4, softmax) |
| **Parameters** | 4,059,815 (29 MB on disk) |
| **Input** | RGB image resized to 224 × 224, raw 0–255 pixel values |
| **Output** | Probabilities for: anthracnose, powdery mildew, healthy, mango malformation (in this order) |
| **Framework** | TensorFlow / Keras 3 (`.keras` format) |
| **Training notebook** | `notebooks/mango_4class_efficientnetb0_final.ipynb` |

## Intended use

- **Intended:** educational / research demonstration; a first-pass screening aid that suggests which of four conditions a mango flower photo most resembles.
- **Users:** students, researchers, and curious growers.
- **Not intended:** replacing a plant-pathologist's diagnosis, deciding pesticide use without confirmation, or use on other crops, plant parts (leaves, fruit) or diseases not in the training set.

## Training data

498 training and 104 validation images of mango flowers in four classes. See [`DATASET.md`](DATASET.md). Augmentation: horizontal flip, rotation, zoom and contrast jitter.

## Training procedure

Two-stage transfer learning: (1) train the new head with the backbone frozen at lr 1e-3; (2) fine-tune the last 30 backbone layers at lr 1e-5 with BatchNorm frozen. Early stopping on validation loss (patience 7), learning-rate reduction on plateau, best-checkpoint saving. Details in [`EXPERIMENTS.md`](EXPERIMENTS.md).

## Evaluation (test set, 111 images)

| Metric | Value |
|---|---|
| Accuracy | **90.99 %** (101 / 111) |
| Macro precision / recall / F1 | 0.91 / 0.91 / 0.91 |
| Test loss | 0.3089 |

| Class | Precision | Recall | F1 | Support |
|---|:---:|:---:|:---:|:---:|
| Anthracnose | 0.88 | 0.88 | 0.88 | 32 |
| Powdery mildew | 0.92 | 0.81 | 0.86 | 27 |
| Healthy | 0.92 | 1.00 | 0.96 | 34 |
| Mango malformation | 0.94 | 0.94 | 0.94 | 18 |

Confusion matrix: [`images/confusion_matrix_final.png`](images/confusion_matrix_final.png).

## Limitations and risks

- **Small evaluation set.** One test image is worth ≈ 0.9 percentage points; the true accuracy could be several points higher or lower.
- **Weakest class: powdery mildew** (recall 0.81) — most often confused with anthracnose (4 of 27 images).
- **Closed-set classifier.** It always answers with one of the four classes, even for a photo of something else (a leaf, a fruit, a non-mango flower). The UI treats confidence below 60 % as "not sure", but a confident wrong answer is still possible.
- **Single-label.** Flowers with two diseases at once cannot be represented.
- **Distribution shift.** Different cameras, lighting, backgrounds, orchards or seasons than the training images may reduce accuracy. This has not been tested.
- **Probabilities are not calibrated.** A "93 %" output does not mean a 93 % chance of being correct.

## Ethical considerations

A wrong disease call can lead to unnecessary or missing treatment. The application therefore shows general guidance only and should always be paired with advice from a local agriculture expert.

## How to use

```python
import numpy as np, tensorflow as tf
from PIL import Image

model = tf.keras.models.load_model("models/final/mango_efficientnetb0_4class.keras", compile=False)
classes = ["anthracnose", "powdery mildew", "healthy", "mango malformation"]   # = models/final/class_names.json

img = Image.open("flower.jpg").convert("RGB").resize((224, 224))
x = np.asarray(img, dtype="float32")[None]            # raw 0-255, no extra scaling
probs = model.predict(x)[0]
print(classes[probs.argmax()], float(probs.max()))
```
