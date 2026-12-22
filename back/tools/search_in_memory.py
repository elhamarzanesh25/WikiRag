from langchain.tools import ToolRuntime, tool
from langchain_core.runnables import RunnableLambda, RunnableParallel

from ..config import BM25_TOP_K, MEMORY_TOP_N, RERANK_CANDIDATES, VECTOR_TOP_K
from ..database.connection import get_connection
from ..database.memory import all_memory, vector_memory
from ..retrieval.bm25_index import BM25Index
from ..retrieval.embedder import embed_query
from ..retrieval.reranker import rerank
from ..retrieval.rrf import rrf
from .context import ChatContext


def vector_search(data: dict) -> list:
    vector = embed_query(data["query"])
    with get_connection() as conn:
        return vector_memory(conn, data["chat_id"], vector, VECTOR_TOP_K)


def bm25_search(data: dict) -> list:
    return BM25Index(data["memories"].items()).search(data["query"], BM25_TOP_K)


parallel_search = RunnableParallel(
    vector=RunnableLambda(vector_search),
    bm25=RunnableLambda(bm25_search),
)


@tool
def search_in_memory(query: str, runtime: ToolRuntime[ChatContext]) -> dict:
    """Search earlier conversations of this chat and return the most relevant one.

    Args:
        query: what to look for, in Persian.
    """
    chat_id = runtime.context.chat_id

    with get_connection() as conn:
        memories = all_memory(conn, chat_id)

    if not memories:
        return {"status": "not_found", "results": []}

    found = parallel_search.invoke(
        {"query": query, "chat_id": chat_id, "memories": memories}
    )
    candidate_ids = rrf(found["vector"], found["bm25"])[:RERANK_CANDIDATES]
    best = rerank(query, [(i, memories[i]) for i in candidate_ids if i in memories], MEMORY_TOP_N)

    return {
        "status": "success" if best else "not_found",
        "results": [memories[i] for i in best],
    }
