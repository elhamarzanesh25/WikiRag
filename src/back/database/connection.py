import psycopg
from pgvector.psycopg import register_vector

from ..config import DB_DSN


def get_connection() -> psycopg.Connection:
    """اتصال جدید. هر thread اتصال خودش را می‌گیرد (برای اجرای موازی امن است)."""
    conn = psycopg.connect(DB_DSN)
    register_vector(conn)
    return conn
