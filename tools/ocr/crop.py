#!/usr/bin/env python3
"""Crop a normalized region from a page image for close inspection.
Usage: crop.py <src.jpg> <out.jpg> <x0> <y0> <x1> <y1> [scale]
Coordinates are 0-1 fractions of width/height.
"""
import sys
from pathlib import Path
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
x0, y0, x1, y1 = map(float, sys.argv[3:7])
scale = float(sys.argv[7]) if len(sys.argv) > 7 else 2.0
img = Image.open(src)
w, h = img.size
box = (int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h))
crop = img.crop(box)
if scale != 1.0:
    crop = crop.resize((int(crop.width * scale), int(crop.height * scale)), Image.LANCZOS)
crop.save(out, quality=92)
print(out, crop.size)