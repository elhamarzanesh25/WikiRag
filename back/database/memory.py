from .profile import ensure_user


def get_5lastquestion(conn, chat_id, k=5) -> list[str]:
    """k سؤال آخر همین چت، از قدیمی به جدید."""
    rows = conn.execute(
        "SELECT user_msg FROM memory WHERE user_id = %s ORDER BY time DESC, id DESC LIMIT %s",
        (chat_id, k),
    ).fetchall()
    return [r[0] for r in reversed(rows)]


def save_message(conn, chat_id, user_msg, bot_msg, embedding):
    ensure_user(conn, chat_id)
    conn.execute(
        "INSERT INTO memory (user_id, user_msg, bot_msg, embedding) VALUES (%s, %s, %s, %s)",
        (chat_id, user_msg, bot_msg, embedding),
    )
    conn.commit()


def vector_memory(conn, chat_id, query_vector, limit) -> list[int]:
    rows = conn.execute(
        "SELECT id FROM memory WHERE user_id = %s ORDER BY embedding <=> %s LIMIT %s",
        (chat_id, query_vector, limit),
    ).fetchall()
    return [r[0] for r in rows]


def all_memory(conn, chat_id) -> dict[int, str]:
    """{id: "سؤال\\nجواب"} برای BM25 و reranker."""
    rows = conn.execute(
        "SELECT id, user_msg, bot_msg FROM memory WHERE user_id = %s", (chat_id,)
    ).fetchall()
    return {r[0]: f"{r[1]}\n{r[2]}" for r in rows}
