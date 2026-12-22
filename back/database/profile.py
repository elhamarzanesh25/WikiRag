from psycopg.types.json import Jsonb


def ensure_user(conn, chat_id):
    conn.execute(
        "INSERT INTO user_profiles (user_id) VALUES (%s) ON CONFLICT (user_id) DO NOTHING",
        (chat_id,),
    )


def get_profile(conn, chat_id) -> dict:
    row = conn.execute(
        "SELECT personal_info, preference_user FROM user_profiles WHERE user_id = %s",
        (chat_id,),
    ).fetchone()
    if row is None:
        return {"personal_info": {}, "preference_user": {}}
    return {"personal_info": row[0] or {}, "preference_user": row[1] or {}}


def upsert_profile(conn, chat_id, personal_info: dict, preference_user: dict):
    """مقادیر جدید روی قبلی‌ها نوشته می‌شوند؛ بقیه دست‌نخورده می‌مانند."""
    ensure_user(conn, chat_id)
    conn.execute(
        """
        UPDATE user_profiles
        SET personal_info = personal_info || %s,
            preference_user = preference_user || %s
        WHERE user_id = %s
        """,
        (Jsonb(personal_info), Jsonb(preference_user), chat_id),
    )
    conn.commit()
