# Contrast of thin text measured from screen pixels alone: for every sample of the given roles in a
# contrast capture (<shot>.png + .json from steps/contrast.mjs), the ground is the median pixel of
# the sample's box and the text is the 2nd percentile (dark text) or 98th (light text) pixel. Use it
# where the computed colour misleads: a colour space the main script does not parse (oklch), or a thin
# face whose strokes read lighter than its colour. Usage: python pixel-contrast.py <shot.png> <role>...
# The box is cut at 420px, so a line's faded end is not counted. Exits 1 under 4.5:1.
import json
import sys

from PIL import Image


def lum(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = c[:3]
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def main(path, roles):
    items = json.load(open(path[:-4] + '.json', encoding='utf-8'))
    im = Image.open(path).convert('RGB')
    worst = None
    for it in items:
        if it['role'] not in roles:
            continue
        x, y, w, h = int(it['x']), int(it['y']), int(min(it['w'], 420)), int(it['h'])
        px = sorted((im.getpixel((i, j)) for i in range(x, x + w) for j in range(y, y + h)), key=lum)
        if not px:
            continue
        ground = px[len(px) // 2]
        ink = px[int(len(px) * 0.02)] if lum(ground) > 0.5 else px[int(len(px) * 0.98)]
        hi, lo = sorted([lum(ink), lum(ground)], reverse=True)
        r = (hi + 0.05) / (lo + 0.05)
        worst = r if worst is None else min(worst, r)
        print(f"{'ok  ' if r >= 4.5 else 'FAIL'} {r:5.2f}  {it['role']:<14} {it.get('text', '')[:28]}")
    return 0 if worst is None or worst >= 4.5 else 1


assert main.__name__ == 'main' and abs(lum((255, 255, 255)) - 1) < 1e-9  # self-check: white is luminance 1
if __name__ == '__main__':
    sys.exit(main(sys.argv[1], set(sys.argv[2:])))
