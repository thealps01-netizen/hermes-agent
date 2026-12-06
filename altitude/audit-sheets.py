"""Contact sheets of the Settings audit's shots: groups set-<SHOT>-<page>-<n>.png four to a sheet (2x2,
at half size), page by page, into sheet-<SHOT>-<k>.png, and prints which pages each sheet holds.
Usage: python altitude/audit-sheets.py <SHOT>"""
import pathlib
import re
import sys

from PIL import Image, ImageDraw

SHOTS = pathlib.Path('.altitude-sandbox/shots')


def main():
    tag = sys.argv[1]
    files = sorted(SHOTS.glob(f'set-{tag}-*.png'), key=lambda p: (re.sub(r'-\d+$', '', p.stem), int(p.stem.rsplit('-', 1)[1])))
    for old in SHOTS.glob(f'sheet-{tag}-*.png'):
        old.unlink()
    for k in range(0, len(files), 4):
        group = files[k:k + 4]
        ims = [Image.open(f).convert('RGB') for f in group]
        w, h = ims[0].width // 2, ims[0].height // 2
        sheet = Image.new('RGB', (w * 2 + 8, h * 2 + 8), (255, 0, 255))
        draw = ImageDraw.Draw(sheet)
        for i, (im, f) in enumerate(zip(ims, group)):
            x, y = (i % 2) * (w + 8), (i // 2) * (h + 8)
            sheet.paste(im.resize((w, h)), (x, y))
            draw.rectangle([x, y, x + 300, y + 18], fill=(0, 0, 0))
            draw.text((x + 4, y + 3), f.stem.replace(f'set-{tag}-', ''), fill=(255, 255, 0))
        out = SHOTS / f'sheet-{tag}-{k // 4}.png'
        sheet.save(out)
        print(out.name, ', '.join(f.stem.replace(f'set-{tag}-', '') for f in group))


if __name__ == '__main__':
    main()
