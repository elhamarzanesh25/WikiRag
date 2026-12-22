from langchain_core.runnables import RunnableLambda, RunnableParallel
from langchain_core.tools import tool

from ..config import ( BM25_TOP_K, KNOWLEDGE_TOP_N, RERANK_CANDIDATES, VECTOR_TOP_K)
from ..database.connection import get_connection
from ..database.knowledge import children_by_ids, parents_by_ids, vector_children
from ..normalizer import normalize
from ..retrieval.bm25_index import get_knowledge_index
from ..retrieval.embedder import embed_query
from ..retrieval.reranker import rerank
from ..retrieval.rrf import rrf


def vector_search(query: str) -> list:
    vector = embed_query(query)
    with get_connection() as conn:
        return vector_children(conn, vector, VECTOR_TOP_K)


def bm25_search(query: str) -> list:
    return get_knowledge_index().search(query, BM25_TOP_K)


# دو سرچ به‌صورت موازی اجرا می‌شوند
parallel_search = RunnableParallel(
    vector=RunnableLambda(vector_search),
    bm25=RunnableLambda(bm25_search)
)


@tool
def search_knowledge(query: str) -> dict:
    """Search the knowledge base for facts.

    Args:
        query: the self-contained question, in Persian.
    """
    query = normalize(query)

    found = parallel_search.invoke(query)
    candidate_ids = rrf(found["vector"], found["bm25"])[:RERANK_CANDIDATES]
    if not candidate_ids:
        return {"status": "not_found", "results": []}

    with get_connection() as conn:
        children = children_by_ids(conn, candidate_ids)
        candidates = [(i, children[i][1]) for i in candidate_ids if i in children]
        best = rerank(query, candidates, KNOWLEDGE_TOP_N)

        # پرنت‌ها به ترتیب امتیاز و بدون تکرار
        parent_ids = list(dict.fromkeys(children[i][0] for i in best))
        parents = parents_by_ids(conn, parent_ids)

    results = [
        {"document_id": parents[p][1], "text": parents[p][0]}
        for p in parent_ids
        if p in parents
    ]
    return {"status": "success" if results else "not_found", "results": results}
