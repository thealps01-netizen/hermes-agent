"""Left line check: in a top-left screenshot (1 image px = 1 CSS px), the leftmost pixel of the band's
Back arrow and the rail card's left edge. Usage: python altitude/left-line.py <shot.png> [band_h=36]

The arrow: in the band (rows 4..band_h-4), the first column from the left whose pixels differ from the
band's own colour at that row by more than a threshold. The card: at a row 120px below the band, the
first column whose colour departs from the window's colour at x=1 (the card's border or fill)."""
import sys

from PIL import Image


def dist(a, b):
    return max(abs(x - y) for x, y in zip(a[:3], b[:3]))


def main():
    img = Image.open(sys.argv[1]).convert('RGB')
    band_h = int(sys.argv[2]) if len(sys.argv) > 2 else 36
    px = img.load()
    arrow = None
    for x in range(1, 120):
        for y in range(4, band_h - 4):
            if dist(px[x, y], px[1, y]) > 40:
                arrow = x
                break
        if arrow is not None:
            break
    y = band_h + 120
    card = next((x for x in range(1, 60) if dist(px[x, y], px[1, y]) > 6), None)
    print(f'arrow starts at x={arrow}, card edge at x={card}, off by {None if arrow is None or card is None else arrow - card}px')


if __name__ == '__main__':
    main()
