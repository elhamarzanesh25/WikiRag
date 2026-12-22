from ..config import EMBED_DIM

EXTENSION_VECTOR = "CREATE EXTENSION IF NOT EXISTS vector;"
# ---------- Schema: parents ----------
CREATE_TABLE_PARENTS = """
CREATE TABLE IF NOT EXISTS parents (
    id        TEXT PRIMARY KEY,   -- doc_id_parent_id
    parent_id INTEGER,            -- شماره پرنت داخل مقاله (از صفر)
    text      TEXT,
    doc_title TEXT,
    doc_id    INTEGER             -- شماره مقاله (از صفر)
);
"""

# اگر جدول از قبل با ساختار ناقص وجود داشت، ستون‌های کم را اضافه می‌کند
ALTER_TABLE_PARENTS = f"""
ALTER TABLE parents
    ADD COLUMN IF NOT EXISTS parent_id INTEGER,
    ADD COLUMN IF NOT EXISTS text      TEXT,
    ADD COLUMN IF NOT EXISTS doc_title TEXT,
    ADD COLUMN IF NOT EXISTS doc_id    INTEGER,
    ADD COLUMN IF NOT EXISTS embedding vector({EMBED_DIM});
"""

# تضمین یکتا بودن id حتی اگر جدول قبلاً بدون PRIMARY KEY ساخته شده باشد
UNIQUE_INDEX_PARENTS = """
CREATE UNIQUE INDEX IF NOT EXISTS parents_id_uidx ON parents (id);
"""

# ---------- Schema: childs ----------
CREATE_TABLE_CHILDS = """
CREATE TABLE IF NOT EXISTS childs (
    id        TEXT PRIMARY KEY,   -- doc_id_parent_id_child_id
    text      TEXT,
    parent_id TEXT REFERENCES parents(id) ON DELETE CASCADE
);
"""

ALTER_TABLE_CHILDS = f"""
ALTER TABLE childs
    ADD COLUMN IF NOT EXISTS text      TEXT,
    ADD COLUMN IF NOT EXISTS parent_id TEXT,
    ADD COLUMN IF NOT EXISTS embedding vector({EMBED_DIM});
"""

UNIQUE_INDEX_CHILDS = """
CREATE UNIQUE INDEX IF NOT EXISTS childs_id_uidx ON childs (id);
"""

# ---------- Queries ----------
INSERT_SQL_PARENTS = """
INSERT INTO parents (id, parent_id, text, doc_title, doc_id , embedding)
VALUES (%s, %s, %s, %s, %s , %s)
ON CONFLICT (id) DO UPDATE
SET text = EXCLUDED.text,
    doc_title = EXCLUDED.doc_title,
    parent_id = EXCLUDED.parent_id,
    doc_id = EXCLUDED.doc_id,
    embedding = EXCLUDED.embedding;
"""

SELECT_SQL_PARENTS = "SELECT id, text FROM parents ORDER BY doc_id, parent_id;"

INSERT_SQL_CHILDS = """
INSERT INTO childs (id, text, parent_id ,embedding)
VALUES (%s, %s, %s , %s)
ON CONFLICT (id) DO UPDATE
SET text = EXCLUDED.text,
    parent_id = EXCLUDED.parent_id;
"""

DELETE_SQL_CHILDS = "DELETE FROM childs WHERE parent_id = %s;"