import re

import requests
from langchain.tools import ToolRuntime, tool

from ..config import TELEGRAM_BOT_TOKEN, TELEGRAM_MAX_LEN, TELEGRAM_TIMEOUT
from ..normalizer import normalize_digits
from .context import ChatContext

_NUMERIC_ID = re.compile(r"-?\d+")
_USERNAME = re.compile(r"@[A-Za-z0-9_]{5,32}")


def split_text(text, limit=TELEGRAM_MAX_LEN):
    """متن بلند را سر خط یا فاصله می‌شکند."""
    parts = []
    text = text.strip()
    while len(text) > limit:
        cut = text.rfind("\n", 0, limit)
        if cut < limit // 2:
            cut = text.rfind(" ", 0, limit)
        if cut < limit // 2:
            cut = limit
        parts.append(text[:cut].strip())
        text = text[cut:].strip()
    return parts + [text] if text else parts


def valid_chat_id(chat_id: str, user_message: str) -> bool:
    """آیدی باید معتبر باشد و دقیقاً در پیام کاربر آمده باشد
    (تا متن داخل اسناد نتواند مقصد را تعیین کند)."""
    if not (_NUMERIC_ID.fullmatch(chat_id) or _USERNAME.fullmatch(chat_id)):
        return False
    message = normalize_digits(user_message)
    return re.search(rf"(?<![\w@-]){re.escape(chat_id)}(?![A-Za-z0-9_])", message) is not None


@tool
def send_telegram_msg(
    text: str, telegram_chat_id: str, runtime: ToolRuntime[ChatContext]
) -> dict:
    """Send a Telegram message.

    Args:
        text: the message to send.
        telegram_chat_id: numeric id or @username written in the current user message.
    """
    if not TELEGRAM_BOT_TOKEN:
        return {"status": "error", "error": "TELEGRAM_BOT_TOKEN تنظیم نشده است."}

    target = normalize_digits(telegram_chat_id.strip())
    if not valid_chat_id(target, runtime.context.question):
        return {"status": "error", "error": "آیدی تلگرام در پیام کاربر نیست یا معتبر نیست."}
    if not text.strip():
        return {"status": "error", "error": "متن پیام خالی است."}

    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
    sent = 0

    for part in split_text(text):
        # متن exception شامل URL و توکن است؛ هرگز آن را برنمی‌گردانیم
        try:
            response = requests.post(
                url, json={"chat_id": target, "text": part}, timeout=TELEGRAM_TIMEOUT
            )
            ok = response.ok and response.json().get("ok")
        except (requests.exceptions.RequestException, ValueError):
            ok = False

        if not ok:
            return {"status": "error", "error": "ارسال ناموفق بود.", "messages_sent": sent}
        sent += 1

    return {"status": "success", "messages_sent": sent}
