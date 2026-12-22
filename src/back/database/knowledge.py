def vector_children(conn, query_vector, limit) -> list[str]:
    """آیدی نزدیک‌ترین child ها."""
    conn.execute("SET hnsw.ef_search = 100")
    rows = conn.execute(
        "SELECT id FROM childs ORDER BY embedding <=> %s LIMIT %s",
        (query_vector, limit),
    ).fetchall()
    return [r[0] for r in rows]


def all_children(conn) -> list[tuple]:
    return conn.execute("SELECT id, text FROM childs ORDER BY id").fetchall()


def children_by_ids(conn, ids) -> dict:
    """{child_id: (parent_id, text)}"""
    rows = conn.execute(
        "SELECT id, parent_id, text FROM childs WHERE id = ANY(%s)", (list(ids),)
    ).fetchall()
    return {r[0]: (r[1], r[2]) for r in rows}


def parents_by_ids(conn, ids) -> dict:
    """{parent_id: (text, doc_id)}"""
    rows = conn.execute(
        "SELECT id, text, doc_id FROM parents WHERE id = ANY(%s)", (list(ids),)
    ).fetchall()
    return {r[0]: (r[1], r[2]) for r in rows}
