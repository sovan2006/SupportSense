import csv
from collections import Counter
from functools import lru_cache

from ..config import DATASET_FILE

FIELDS = ("flags", "instruction", "category", "intent", "response")
BUCKETS = ((0, 5), (6, 10), (11, 15), (16, 20), (21, None))


@lru_cache(maxsize=1)
def dataset():
    with DATASET_FILE.open(encoding="utf-8", newline="") as file:
        rows = []
        for index, row in enumerate(csv.DictReader(file), 1):
            selected = {key: row[key] for key in FIELDS}
            rows.append({"id": index, **selected})
    lengths = Counter(len(row["instruction"].split()) for row in rows)
    return rows, {
        "samples": len(rows),
        "columns": list(FIELDS),
        "intents": dict(sorted(Counter(row["intent"] for row in rows).items())),
        "categories": dict(sorted(Counter(row["category"] for row in rows).items())),
        "text_lengths": {
            f"{low}–{high}" if high is not None else f"{low}+": sum(
                count for length, count in lengths.items()
                if length >= low and (high is None or length <= high)
            )
            for low, high in BUCKETS
        },
    }


def matching_rows(search: str, category: str, intent: str):
    search = search.casefold()
    return [
        row for row in dataset()[0]
        if (not category or row["category"] == category)
        and (not intent or row["intent"] == intent)
        and (not search or search in row["instruction"].casefold() or search in row["response"].casefold())
    ]
