import threading

import numpy as np
from sentence_transformers import SentenceTransformer

from ..config import EMBED_MODEL

_model = None
_lock = threading.Lock()


def get_model():
    global _model
    with _lock:
        if _model is None:
            _model = SentenceTransformer(EMBED_MODEL)
            _model.max_seq_length = 512
    return _model


def _encode(texts, prefix, batch_size=32):
    return get_model().encode(
        [f"{prefix}{t}" for t in texts],
        batch_size=batch_size,
        normalize_embeddings=True,
        show_progress_bar=False,
    )


def embed_passages(texts):
    """برای متن‌هایی که در دیتابیس ذخیره می‌شوند."""
    return _encode(texts, "passage: ")


def embed_query(text):
    """یک سؤال -> یک بردار float32."""
    return np.asarray(_encode([text], "query: "), dtype=np.float32)[0]
