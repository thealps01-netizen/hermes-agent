# Stray light at rounded card corners: for each agent card box in <cards.json> (from
# steps/agent-corners.mjs), sample the screenshot in each rounded corner and report how far the pixels on
# the corner's curve stand above both the card inside it and the ground outside it. A thin edge that only
# the corners show reads as a bright arc there; a plain corner scores 0 or below. Usage: python corner-arcs.py <shot.png>
import json
import math
import sys

from PIL import Image


def lum(c):
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def corner_score(im, cx, cy, sx, sy, r=12):
    """How far the brightest pixel on the corner's curve (distance r-1.5..r+0.5 from the arc centre)
    stands above both its sides: the card 2.5-4.5px inside the curve and the ground 1.5-3.5px outside it.
    A plain edge fades from one side to the other and scores 0 or below; a thin light edge scores above.
    cx, cy: the arc centre; sx, sy: the corner's direction (+1/-1)."""
    arc, inner, outer = [], [], []
    for dx in range(0, r + 5):
        for dy in range(0, r + 5):
            x, y = cx + sx * dx, cy + sy * dy
            dist = math.hypot(dx, dy)
            if dx > r or dy > r:
                continue  # beyond the corner square: the straight edges and the next rows
            px = lum(im.getpixel((x, y)))
            if r - 1.5 <= dist <= r + 0.5:
                arc.append(px)
            elif r - 4.5 <= dist <= r - 2.5:
                inner.append(px)
            elif r + 1.5 <= dist <= r + 3.5:
                outer.append(px)
    median = lambda v: sorted(v)[len(v) // 2]
    return max(arc) - max(median(inner), median(outer))


def main(shot):
    im = Image.open(shot).convert('RGB')
    cards = json.load(open(shot[:-4] + '.json', encoding='utf-8'))
    worst = 0.0
    for c in cards:
        x0, y0, x1, y1, r = c['left'], c['top'], c['right'] - 1, c['bottom'] - 1, c['radius']
        scores = [
            corner_score(im, x0 + r, y0 + r, -1, -1, r),
            corner_score(im, x1 - r, y0 + r, 1, -1, r),
            corner_score(im, x0 + r, y1 - r, -1, 1, r),
            corner_score(im, x1 - r, y1 - r, 1, 1, r),
        ]
        worst = max(worst, max(scores))
        print(f"{c['name']:<11} corners TL TR BL BR: " + ' '.join(f'{s:5.1f}' for s in scores))
    print(f'brightest arc above both sides: {worst:.1f} (luminance, 0-255)')


assert abs(lum((255, 255, 255)) - 255) < 1e-9  # self-check: white is 255
if __name__ == '__main__':
    main(sys.argv[1])
