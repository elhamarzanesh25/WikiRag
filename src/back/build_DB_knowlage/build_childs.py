import psycopg
from pgvector.psycopg import register_vector

from ..config import DB_DSN, CHILD_SIZE
from ..retrieval.embedder import embed_passages
from .queries import (
    EXTENSION_VECTOR,
    SELECT_SQL_PARENTS,
    DELETE_SQL_CHILDS,
    INSERT_SQL_CHILDS,
    CREATE_TABLE_CHILDS,
    ALTER_TABLE_CHILDS,
    UNIQUE_INDEX_CHILDS,
)
from ..normalizer import normalize
from .chunker import split_to_chunks


def run():
    with psycopg.connect(DB_DSN, autocommit=True) as conn:
        conn.execute(EXTENSION_VECTOR)

    with psycopg.connect(DB_DSN) as conn:
        register_vector(conn)
        with conn.cursor() as cur:
            cur.execute(CREATE_TABLE_CHILDS)
            cur.execute(ALTER_TABLE_CHILDS)
            cur.execute(UNIQUE_INDEX_CHILDS)

            cur.execute(SELECT_SQL_PARENTS)
            parents = cur.fetchall()  # [(id, text), ...]

            total = 0
            for parent_id, text in parents:
                ntext = normalize(text)
                children = split_to_chunks(ntext, CHILD_SIZE)
                embeddings = embed_passages(children)

                # اجرای دوباره، فرزند تکراری نمی‌سازد
                cur.execute(DELETE_SQL_CHILDS, (parent_id,))

                # id فرزند: {parent_id}_{child_id}، child_id برای هر والد از صفر
                rows = [
                    (f"{parent_id}_{child_id}", child, parent_id, emb)
                    for child_id, (child, emb) in enumerate(zip(children, embeddings))
                ]
                cur.executemany(INSERT_SQL_CHILDS, rows)

                total += len(rows)
                print(f"parent {parent_id}: {len(rows)} childs")

        conn.commit()

    print(f"done: {len(parents)} parents -> {total} childs")
