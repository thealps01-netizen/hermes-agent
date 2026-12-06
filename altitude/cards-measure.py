# Measure agent cards in the cards-NN.png frames from steps/cards-switch.mjs.
# Usage: python cards-measure.py <shots dir> <box top> <card y ranges "a-b,c-d,..."> <names "n1,n2,...">
# Per card, on the painting side (the right third, clear of the text veil): mean brightness (0-255)
# and red excess (mean R minus mean of G and B), for the last frame and the peak red excess of any frame.
import glob
import sys

from PIL import Image

shots, top, ranges, names = sys.argv[1], float(sys.argv[2]), sys.argv[3].split(','), sys.argv[4].split(',')
frames = sorted(glob.glob(f'{shots}/cards-*.png'))
assert frames, 'no frames'


def stats(im, y0, y1):
    w = im.width
    px = [im.getpixel((x, y)) for x in range(int(w * 0.66), w - 12, 2) for y in range(int(y0) + 6, int(y1) - 6, 2)]
    n = len(px)
    r = sum(p[0] for p in px) / n
    g = sum(p[1] for p in px) / n
    b = sum(p[2] for p in px) / n
    return (r + g + b) / 3, r - (g + b) / 2


for rng, name in zip(ranges, names):
    a, b = (float(v) - top for v in rng.split('-'))
    per = [stats(Image.open(f).convert('RGB'), a, b) for f in frames]
    last = per[-1]
    peak = max(p[1] for p in per)
    print(f'{name:12} brightness {last[0]:6.1f}  red-excess last {last[1]:6.1f}  peak {peak:6.1f}')
