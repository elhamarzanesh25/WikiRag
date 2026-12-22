"""ایندکس BM25 در حافظه."""

import threading

from rank_bm25 import BM25Okapi

from ..database.connection import get_connection
from ..database.knowledge import all_children
from ..normalizer import tokenize


class BM25Index:
    def __init__(self, items):
        """items: [(id, text), ...]"""
        items = [(i, tokenize(t)) for i, t in items]
        items = [(i, tokens) for i, tokens in items if tokens]
        self.ids = [i for i, _ in items]
        self.token_sets = [set(tokens) for _, tokens in items]
        self.bm25 = BM25Okapi([tokens for _, tokens in items]) if items else None

    def search(self, query, limit) -> list:
        tokens = tokenize(query)
        if self.bm25 is None or not tokens:
            return []
        scores = self.bm25.get_scores(tokens)
        wanted = set(tokens)
        # فقط متن‌هایی که حداقل یک کلمهٔ مشترک دارند
        hits = [i for i in range(len(self.ids)) if wanted & self.token_sets[i]]
        hits.sort(key=lambda i: scores[i], reverse=True)
        return [self.ids[i] for i in hits[:limit]]


_knowledge_index = None
_lock = threading.Lock()


def get_knowledge_index() -> BM25Index:
    """ایندکس child ها یک بار در هر پروسه ساخته می‌شود.
    بعد از بازسازی دیتابیس، برنامه را دوباره اجرا کن."""
    global _knowledge_index
    with _lock:
        if _knowledge_index is None:
            with get_connection() as conn:
                _knowledge_index = BM25Index(all_children(conn))
    return _knowledge_index
