# Put the hover-sweep's flagged shots (<prefix>-N.png) on one sheet, each scaled 3x and numbered.
# Usage: python hover-sheet.py <shots dir> <prefix> <out.png>
import glob
import re
import sys

from PIL import Image, ImageDraw

shots, prefix, out = sys.argv[1:4]
files = sorted(glob.glob(f'{shots}/{prefix}-*.png'), key=lambda f: int(re.search(r'-(\d+)\.png$', f).group(1)))
assert files, 'no shots'
ims = [Image.open(f).convert('RGB') for f in files]
ims = [im.resize((im.width * 3, im.height * 3), Image.NEAREST) for im in ims]
pad, label = 12, 22
w = max(im.width for im in ims) + 2 * pad
h = sum(im.height + label + pad for im in ims) + pad
sheet = Image.new('RGB', (w, h), (255, 255, 255))
d = ImageDraw.Draw(sheet)
y = pad
for f, im in zip(files, ims):
    d.text((pad, y), re.search(r'-(\d+)\.png$', f).group(1), fill=(200, 0, 0))
    sheet.paste(im, (pad, y + label))
    y += im.height + label + pad
sheet.save(out)
print(sheet.size, len(ims))
