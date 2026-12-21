import csv
from rag import CORPUS, rank


def test_curated_examples():
    with CORPUS.open() as f:
        rows = list(csv.DictReader(f, delimiter="\t"))
    assert len(set(row["body"] for row in rows)) == 30
    assert sum(row["language"] == "tanglish" for row in rows) == 21
    assert all(all(row.values()) for row in rows)


def test_filters_precede_ranking():
    rows = [dict(body=str(i), embedding=[i], language="tanglish", category="Comedy") for i in range(6)]
    rows[0]["language"] = "english"
    rows[1]["category"] = "Other"
    assert [r["body"] for r in rank(rows[::-1], [0], "tanglish", "Comedy")] == ["2", "3", "4"]
    assert rank(rows, [0], "tamil", "Comedy") == []
