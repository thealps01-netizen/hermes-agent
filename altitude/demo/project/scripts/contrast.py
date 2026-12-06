"""Contrast of every text role against its surface (WCAG 2), for one or more palette files."""
import json
import sys


def luminance(hex_colour):
    channels = [int(hex_colour.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]


def ratio(a, b):
    high, low = sorted((luminance(a), luminance(b)), reverse=True)
    return (high + 0.05) / (low + 0.05)


for path in sys.argv[1:]:
    palette = json.load(open(path, encoding="utf-8"))
    rows = [(role, ratio(pair["text"], pair["surface"])) for role, pair in palette["roles"].items()]
    lowest = min(rows, key=lambda row: row[1])
    print(f"{palette['name']}: {len(rows)} roles, lowest {lowest[1]:.1f}:1 ({lowest[0]})")
    for role, value in rows:
        print(f"  {role:<14} {value:5.1f}:1 {'ok' if value >= 4.5 else 'LOW'}")
