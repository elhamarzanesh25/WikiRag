import json

import psycopg
from pgvector.psycopg import register_vector

from ..config import DB_DSN, PARENT_SIZE, DATA_PATH
from ..retrieval.embedder import embed_passages
from .queries import (
    EXTENSION_VECTOR,
    CREATE_TABLE_PARENTS,
    ALTER_TABLE_PARENTS,
    UNIQUE_INDEX_PARENTS,
    INSERT_SQL_PARENTS,
)
from ..normalizer import normalize
from .chunker import split_to_chunks


def run():
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        root = json.load(f)["data"]

    # extension باید قبل از register_vector ساخته شود
    with psycopg.connect(DB_DSN, autocommit=True) as conn:
        conn.execute(EXTENSION_VECTOR)

    with psycopg.connect(DB_DSN) as conn:
        register_vector(conn)
        with conn.cursor() as cur:
            cur.execute(CREATE_TABLE_PARENTS)
            cur.execute(ALTER_TABLE_PARENTS)
            cur.execute(UNIQUE_INDEX_PARENTS)

            for doc_id, data in enumerate(root):
                article = normalize(
                    "\n".join(p["context"] for p in data["paragraphs"])
                )
                doc_title = data.get("title", "")

                parents = split_to_chunks(article, PARENT_SIZE)
                embeddings = embed_passages(parents)

                
                rows = [
                    (f"{doc_id}_{parent_id}", parent_id, text, doc_title, doc_id, emb)
                    for parent_id, (text, emb) in enumerate(zip(parents, embeddings))
                ]
                cur.executemany(INSERT_SQL_PARENTS, rows)

                print(f"doc {doc_id}: {len(rows)} parents")

        conn.commit()
