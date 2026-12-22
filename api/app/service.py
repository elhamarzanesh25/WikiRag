import json
import logging
import sys
from pathlib import Path

# اضافه کردن مسیر اصلی پروژه
ROOT_DIR = Path(__file__).resolve().parents[2]

if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))


from back.database.connection import get_connection
from back.database.profile import get_profile
from back.database.schema import ensure_tables
from back.main import main as rag_main
from back.retrieval.bm25_index import get_knowledge_index
from back.retrieval.embedder import get_model
from back.retrieval.reranker import get_reranker

log = logging.getLogger("rag-api")


def warmup():
    """ساخت جداول و بارگذاری اولیهٔ مدل‌ها و ایندکس BM25."""
    with get_connection() as conn:
        ensure_tables(conn)
    get_model()
    get_reranker()
    get_knowledge_index()


def parse_output(output):
    """خروجی ابزار به‌صورت رشتهٔ JSON برمی‌گردد."""
    try:
        return json.loads(output)
    except (TypeError, ValueError):
        return output


def collect_sources(tool_results: list) -> list:
    """پرنت‌های برگشتی از search_knowledge، بدون تکرار."""
    sources = {}
    for item in tool_results:
        output = item["output"]
        if item["tool"] != "search_knowledge" or not isinstance(output, dict):
            continue
        for source in output.get("results", []):
            sources[(source["document_id"], source["text"])] = source
    return list(sources.values())


def ask(user_id: str, question: str) -> dict:

    result = rag_main(user_id, question)

    tool_results = []
    for item in result.get("tool_results", []):
        output = parse_output(item["output"])
        status = item["status"]
        # ابزارها خطا را داخل خروجی برمی‌گردانند
        if isinstance(output, dict) and output.get("status") in ("error", "not_found"):
            status = output["status"]
        tool_results.append({"tool": item["tool"], "status": status, "output": output})

    # پروفایل بعد از ذخیرهٔ اطلاعات همین پیام
    profile = result.get("user_profile")
    try:
        with get_connection() as conn:
            profile = get_profile(conn, user_id)
    except Exception:
        log.exception("profile reload failed")

    return {
        "standalone_question": result["standalone_question"],
        "answer": result["answer"],
        "sources": collect_sources(tool_results),
        "tool_results": tool_results,
        "user_profile": profile,
    }