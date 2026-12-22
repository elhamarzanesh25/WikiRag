"""ساخت جداول memory و user_profiles (ستون user_id همان آیدی چت است)."""

from ..config import EMBED_DIM

_ready = False


def ensure_tables(conn):
    global _ready
    if _ready:
        return

    conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS user_profiles (
            user_id         TEXT PRIMARY KEY,
            personal_info   JSONB NOT NULL DEFAULT '{}'::jsonb,
            preference_user JSONB NOT NULL DEFAULT '{}'::jsonb
        )
        """
    )
    conn.execute(
        f"""
        CREATE TABLE IF NOT EXISTS memory (
            id        BIGSERIAL PRIMARY KEY,
            user_id   TEXT NOT NULL REFERENCES user_profiles(user_id) ON DELETE CASCADE,
            user_msg  TEXT NOT NULL,
            bot_msg   TEXT NOT NULL,
            embedding vector({int(EMBED_DIM)}) NOT NULL,
            time      TIMESTAMPTZ NOT NULL DEFAULT now()
        )
        """
    )
    conn.execute("CREATE INDEX IF NOT EXISTS memory_user_time_idx ON memory (user_id, time DESC)")
    conn.commit()
    _ready = True
