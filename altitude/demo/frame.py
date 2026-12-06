"""Make the two stills the demo video's frame is built from (altitude/demo/record.sh):
  mask.png      the window's shape at 1600x900, Windows 11's 8px rounded corners, anti-aliased
  backdrop.png  1920x1080 dark violet backdrop with the window's soft shadow already on it
Usage: python altitude/demo/frame.py <output folder>
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

FRAME = (1920, 1080)
WINDOW = (1600, 900)
TOP = 40  # room below the window for the captions (altitude/demo/captions.mjs)
RADIUS = 8
SCALE = 4  # draw large, then shrink: smooth corner edges

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)


def rounded(size, radius, fill=255):
    big = Image.new("L", (size[0] * SCALE, size[1] * SCALE), 0)
    ImageDraw.Draw(big).rounded_rectangle((0, 0, big.width - 1, big.height - 1), radius * SCALE, fill=fill)
    return big.resize(size, Image.LANCZOS)


mask = rounded(WINDOW, RADIUS)
mask.save(out / "mask.png")

# The backdrop: a diagonal from deep violet to near-black navy.
top, bottom = (27, 21, 64), (7, 10, 26)
backdrop = Image.new("RGB", FRAME)
pixels = backdrop.load()
for y in range(FRAME[1]):
    for x in range(0, FRAME[0]):
        t = (x / FRAME[0] + y / FRAME[1]) / 2
        pixels[x, y] = tuple(round(a + (b - a) * t) for a, b in zip(top, bottom))

# The shadow: the window's shape, blurred, a little below it.
left, upper = (FRAME[0] - WINDOW[0]) // 2, TOP
shadow = Image.new("L", FRAME, 0)
shadow.paste(rounded(WINDOW, RADIUS, fill=150), (left, upper + 18))
shadow = shadow.filter(ImageFilter.GaussianBlur(26))
backdrop.paste(Image.new("RGB", FRAME, (0, 0, 0)), (0, 0), shadow)
backdrop.save(out / "backdrop.png")

# Self-check: the corners are clear and the middle is solid.
assert mask.getpixel((0, 0)) < 40 and mask.getpixel((WINDOW[0] // 2, WINDOW[1] // 2)) == 255
print(f"frame: {out / 'mask.png'}, {out / 'backdrop.png'} (window at {left},{upper})")
