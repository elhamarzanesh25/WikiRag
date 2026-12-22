import threading

from sentence_transformers import CrossEncoder

from ..config import RERANKER_MODEL

_model = None
_lock = threading.Lock()


def get_reranker():
    global _model
    with _lock:
        if _model is None:
            _model = CrossEncoder(RERANKER_MODEL, max_length=512)
    return _model


def rerank(query: str, candidates: list[tuple], top_n: int) -> list:
    """candidates: [(id, text), ...]  -> آیدی top_n مورد با بالاترین امتیاز."""
    if not candidates:
        return []
    scores = get_reranker().predict([(query, text) for _, text in candidates])
    order = sorted(range(len(candidates)), key=lambda i: scores[i], reverse=True)
    return [candidates[i][0] for i in order[:top_n]]
