"""Contrast of the trace thought preview: the card colour from the pixels altitude/steps/thought-contrast.mjs
saved (.altitude-sandbox/shots/thought-bg.png), the text colour from its log line, composited over the card.
Usage: python altitude/thought-contrast.py "color(srgb r g b / a)" """
import re
import sys

from PIL import Image


def lum(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (ch(v) for v in c)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


nums = [float(x) for x in re.findall(r"[\d.]+", sys.argv[1])]
rgb = [v * 255 for v in nums[:3]] if sys.argv[1].startswith("color(") else nums[:3]
alpha = nums[3] if len(nums) > 3 else 1.0
img = Image.open(".altitude-sandbox/shots/thought-bg.png").convert("RGB")
px = [img.getpixel((x, y)) for x in range(img.width) for y in range(img.height)]
card = [sum(p[i] for p in px) / len(px) for i in range(3)]
text = [rgb[i] * alpha + card[i] * (1 - alpha) for i in range(3)]
hi, lo = sorted([lum(text), lum(card)], reverse=True)
print(f"thought preview {(hi + 0.05) / (lo + 0.05):.2f}:1 (card {[int(v) for v in card]})")
