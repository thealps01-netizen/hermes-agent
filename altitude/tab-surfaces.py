"""Read altitude/steps/tab-surfaces.mjs output (a JSON line of base64 2x2 PNG samples) from stdin and print
each surface's colour and the open and closed tabs' contrast against the strip.
Usage: node altitude/probe.mjs 9333 altitude/steps/tab-surfaces.mjs | python altitude/tab-surfaces.py"""
import base64
import io
import json
import sys

from PIL import Image


def lum(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (ch(v) for v in c)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    hi, lo = sorted([lum(a), lum(b)], reverse=True)
    return (hi + 0.05) / (lo + 0.05)


line = next(l for l in sys.stdin.read().splitlines() if l.startswith("{"))
colours = {k: Image.open(io.BytesIO(base64.b64decode(v))).convert("RGB").getpixel((0, 0)) for k, v in json.loads(line).items()}
strip = colours["strip"]
for k, c in colours.items():
    extra = "" if k == "strip" else f"  vs strip {ratio(c, strip):.2f}:1"
    print(f"{k:7} {c}{extra}")
