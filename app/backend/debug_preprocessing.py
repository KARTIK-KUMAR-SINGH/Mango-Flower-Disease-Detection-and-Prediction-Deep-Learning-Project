"""Compare preprocessing modes on one image.

Usage (from this folder):
    python debug_preprocessing.py path/to/flower.jpg

For the final EfficientNetB0 model the correct mode is "none" (raw 0-255 pixels).
If another mode gives a very different answer, check PREPROCESS in main.py.
"""
import sys

from PIL import Image

import main

img = Image.open(sys.argv[1])
for mode in ["none", "rescale", "efficientnet", "densenet"]:
    main.PREPROCESS = mode
    p = main.model.predict(main.preprocess(img), verbose=0)[0]
    print(f"{mode:14s} {main.CLASS_NAMES[p.argmax()]:20s} {p.max():.0%}")
