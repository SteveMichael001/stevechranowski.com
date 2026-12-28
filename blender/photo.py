"""Turns the finished photo into the website's picture: paper becomes white, and the edges fade out.

  python3 blender/photo.py photo.png
"""
import os
import sys

import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../src/components/deposit-ticker/counter.webp")


def fade(value):
    value = np.clip(value, 0, 1)
    return value**2 * (3 - 2 * value)


photo = np.asarray(Image.open(sys.argv[1]).convert("L").resize((1600, 1067), Image.LANCZOS), "f4") / 255
paper = np.percentile(photo[:150], 40)
photo = np.clip(photo / (paper * 0.955), 0, 1)

height, width = photo.shape
y, x = np.mgrid[0:height, 0:width]
x, y = x / width, y / height
low = np.where(x < 0.75, 0.155, 0.155 + 0.25 * (x - 0.75))
photo = 1 - (1 - photo) * fade(x / 0.08) * fade((1 - x) / 0.15) * fade(y / 0.16) * fade((1 - y) / low)

Image.fromarray((photo * 255 + 0.5).astype("uint8")).save(OUT, quality=72, method=6)
