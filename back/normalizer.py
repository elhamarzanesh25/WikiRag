"""توابع نرمال‌سازی متن."""

import re

from hazm import Normalizer, word_tokenize

_hazm = Normalizer()
_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")


def normalize(text: str) -> str:
    """نرمال‌سازی hazm (همان که هنگام ساخت دیتابیس اعمال می‌شود)."""
    return _hazm.normalize(text)


def normalize_digits(text: str) -> str:
    """تبدیل اعداد فارسی و عربی به انگلیسی."""
    return text.translate(_DIGITS)


def normalize_for_compare(text: str) -> str:
    """برای مقایسهٔ پاسخ‌ها در تست: بدون فاصله و نیم‌فاصله."""
    return normalize(text).replace(" ", "").replace("\u200c", "").strip().lower()


def tokenize(text: str) -> list[str]:
    """توکن‌سازی برای BM25 (علائم نگارشی حذف می‌شوند)."""
    text = normalize_digits(normalize(text)).replace("\u200c", " ").lower()
    return [t for t in word_tokenize(text) if re.search(r"\w", t)]
