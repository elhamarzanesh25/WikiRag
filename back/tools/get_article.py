import json
from functools import lru_cache

from langchain_core.tools import tool

from ..config import DATA_PATH


@lru_cache(maxsize=1)
def load_articles():
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)["data"]


@tool
def get_article(article_id: int) -> dict:
    """Get a full article (title and paragraphs).

    Args:
        article_id: ZERO-based index, equal to document_id in search results.
    """
    articles = load_articles()
    if not 0 <= article_id < len(articles):
        return {"status": "not_found", "article_id": article_id}

    article = articles[article_id]
    return {
        "status": "success",
        "article_id": article_id,
        "title": article["title"],
        # سؤال و جواب‌ها (qas) عمداً حذف شده‌اند
        "paragraphs": [p.get("context", "") for p in article.get("paragraphs", [])],
    }
