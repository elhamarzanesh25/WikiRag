"""
جریان کلی پاسخ به یک پیام:

1) دریافت سؤال و آیدی چت
2) استخراج اطلاعات کاربر از پیام و ذخیره در پروفایل
3) get_profile + get_5lastquestion
4) دادن همه به agent:
      ساخت سؤال مستقل -> درخواست ابزارها -> اجرای ابزارها توسط کد -> پاسخ
5) ذخیره سؤال و جواب در memory

اجرا (از پوشهٔ بالاتر):  python -m back.main <chat_id>
"""

import json
import logging

from langchain_core.messages import ToolMessage
from langgraph.errors import GraphRecursionError

from .agent import get_agent
from .config import AGENT_RECURSION_LIMIT, HISTORY_K
from .database.connection import get_connection
from .database.memory import get_5lastquestion, save_message
from .database.profile import get_profile, upsert_profile
from .database.schema import ensure_tables
from .retrieval.embedder import embed_query
from .tools.context import ChatContext

logger = logging.getLogger(__name__)

def build_agent_input(question: str, previous: list[str], profile: dict) -> str:
    return (
        f"User profile:\n{json.dumps(profile, ensure_ascii=False)}\n\n"
        f"Previous questions (oldest first):\n{json.dumps(previous, ensure_ascii=False)}\n\n"
        f"Current message:\n{question}"
    )

def save_profile(chat_id: str, final) -> None:
    """خطای ذخیرهٔ پروفایل نباید جلوی پاسخ دادن را بگیرد."""
    def filled(model):
        return {k: v for k, v in model.model_dump().items() if v not in (None, "", [])}

    try:
        personal_info = filled(final.personal_info)
        preferences = filled(final.preference_user)
        if personal_info or preferences:
            with get_connection() as conn:
                upsert_profile(conn, chat_id, personal_info, preferences)
    except Exception:
        logger.exception("profile update failed")

def main(chat_id: str, question: str) -> dict:
    question = question.strip()
    if not question:
        raise ValueError("سؤال خالی است.")

    with get_connection() as conn:
        ensure_tables(conn)

    with get_connection() as conn:
        profile = get_profile(conn, chat_id)
        previous = get_5lastquestion(conn, chat_id, HISTORY_K)

    standalone, answer, messages = question, "نمی‌دانم", []

    try:
        state = get_agent().invoke(
            {"messages": [("human", build_agent_input(question, previous, profile))]},
            context=ChatContext(chat_id=chat_id, question=question),
            config={"recursion_limit": AGENT_RECURSION_LIMIT},
        )
        messages = state["messages"]
        final = state.get("structured_response")
        if final:
            standalone, answer = final.standalone_question, final.answer
            save_profile(chat_id , final)
        else:
            answer = messages[-1].text or answer
    except GraphRecursionError:
        logger.warning("agent reached the step limit")

    # فقط نتیجهٔ ابزارهای واقعی (نه AgentAnswer)
    tool_results = [
        {"tool": m.name, "status": m.status, "output": m.content}
        for m in messages
        if isinstance(m, ToolMessage) and m.name != "AgentAnswer"
    ]

    with get_connection() as conn:
        save_message(conn, chat_id, standalone, answer, embed_query(standalone))

    return {
        "standalone_question": standalone,
        "answer": answer,
        "tool_results": tool_results,
        "user_profile": profile,
    }

