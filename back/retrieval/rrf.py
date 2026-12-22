"""Reciprocal Rank Fusion."""

from ..config import RRF_K, RRF_MAX_RESULTS


def rrf(*rankings, k=RRF_K, limit=RRF_MAX_RESULTS) -> list:
    """هر ranking لیست آیدی‌ها به ترتیب رتبه است.
    امتیاز هر آیدی = مجموع 1 / (k + rank)."""
    scores = {}
    for ranking in rankings:
        for rank, item_id in enumerate(ranking, start=1):
            scores[item_id] = scores.get(item_id, 0.0) + 1.0 / (k + rank)
    return sorted(scores, key=scores.get, reverse=True)[:limit]
