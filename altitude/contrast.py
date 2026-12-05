"""Contrast report for an altitude/steps/contrast.mjs capture.

Usage: .venv/Scripts/python.exe altitude/contrast.py <capture.png>
Reads <capture>.json (glyph boxes + computed colours). The ground is the median colour of a
2px strip just above the glyphs (never the glyph pixels); the text colour's alpha is flattened over
that ground. Prints every sample and exits 1 if any falls under WCAG AA 4.5:1.
"""
import json
import statistics
import sys

from PIL import Image


def lum(rgb):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (ch(c) for c in rgb[:3])
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    hi, lo = sorted((lum(a), lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def main(path):
    img = Image.open(path).convert('RGB')
    scale = img.width / 1480 if img.width > 1480 * 1.5 else 1.0
    items = json.load(open(path[:-4] + '.json', encoding='utf-8'))
    worst, fails = 99.0, 0
    for it in items:
        x0, y = int(it['x'] * scale), int((it['y'] - 3) * scale)
        strip = [img.getpixel((x, yy)) for x in range(x0, int((it['x'] + it['w']) * scale)) for yy in (y, y + 1)
                 if 0 <= x < img.width and 0 <= yy < img.height]
        if not strip:
            continue
        ground = tuple(statistics.median(p[i] for p in strip) for i in range(3))
        a = it['fg'][3] * it.get('opacity', 1)
        fg = tuple(it['fg'][i] * a + ground[i] * (1 - a) for i in range(3))
        r = ratio(fg, ground)
        worst = min(worst, r)
        fails += r < 4.5
        print(f"{'FAIL' if r < 4.5 else 'ok  '} {r:5.2f}  {it['role']:<20} {it['text']}")
    print(f'worst {worst:.2f}, {fails} under 4.5')
    return 1 if fails else 0


assert abs(ratio((0, 0, 0), (255, 255, 255)) - 21) < 0.01, 'contrast self-check'
if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))
