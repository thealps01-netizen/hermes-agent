"""Split a folder of screenshots into even shards; writes shards/shard-N.txt."""
import argparse
import pathlib

parser = argparse.ArgumentParser()
parser.add_argument("folder")
parser.add_argument("--shards", type=int, default=4)
args = parser.parse_args()
shots = sorted(p.name for p in pathlib.Path(args.folder).iterdir() if p.suffix == ".png")
out = pathlib.Path("shards")
out.mkdir(exist_ok=True)
size = -(-len(shots) // args.shards)
for index in range(args.shards):
    part = shots[index * size:(index + 1) * size]
    (out / f"shard-{index + 1}.txt").write_text("\n".join(part) + "\n")
    print(f"shard-{index + 1}: {len(part)} screenshots ({part[0]} .. {part[-1]})")
