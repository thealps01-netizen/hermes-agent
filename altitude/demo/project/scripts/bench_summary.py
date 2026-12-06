"""Summarise a vector database benchmark: recall at 10M documents, memory, filtering."""
import csv
import sys

rows = list(csv.DictReader(open(sys.argv[1], encoding="utf-8")))
print(f"{'index':<22}{'recall@10':>10}{'memory GB':>11}{'filters':>9}")
for row in sorted(rows, key=lambda r: -float(r["recall"])):
    print(f"{row['index']:<22}{row['recall']:>10}{row['memory_gb']:>11}{row['filters']:>9}")
