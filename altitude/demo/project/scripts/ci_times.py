"""Average step times of the last CI runs of one job, slowest first."""
import argparse
import csv
from collections import defaultdict

parser = argparse.ArgumentParser()
parser.add_argument("--job", required=True)
parser.add_argument("--last", type=int, default=5)
args = parser.parse_args()
rows = [row for row in csv.DictReader(open("ci/runs.csv", encoding="utf-8")) if row["job"] == args.job]
runs = sorted({row["run"] for row in rows})[-args.last:]
totals = defaultdict(list)
for row in rows:
    if row["run"] in runs:
        totals[row["step"]].append(float(row["minutes"]))
print(f"{args.job}: last {len(runs)} runs, limit 15 min")
for step, values in sorted(totals.items(), key=lambda item: -sum(item[1]) / len(item[1])):
    print(f"  {step:<22} {sum(values) / len(values):5.1f} min")
