"""استخراج و اعتبارسنجی تاریخ؛ مشترک بین convert_date و years_between."""

import re
from datetime import date

from ..normalizer import normalize_digits

_FULL = re.compile(r"(\d{4})(?:(\d{2})(\d{2})|[-/.](\d{1,2})[-/.](\d{1,2}))")
_PARTIAL = re.compile(r"(\d{4})(?:[-/.](\d{1,2}))?")


def split_date(text, calendar, allow_partial=False):
    """-> (سال، ماه، روز). با allow_partial، «YYYY» و «YYYY/MM» هم پذیرفته است."""
    text = normalize_digits(str(text).strip())

    if match := _FULL.fullmatch(text):
        year = int(match.group(1))
        month = int(match.group(2) or match.group(4))
        day = int(match.group(3) or match.group(5))
    elif allow_partial and (match := _PARTIAL.fullmatch(text)):
        year, month, day = int(match.group(1)), int(match.group(2) or 1), 1
    else:
        raise ValueError("فرمت تاریخ نامعتبر است.")

    if calendar == "gregorian":
        date(year, month, day)  # در صورت نامعتبر بودن ValueError
    elif calendar in ("jalali", "hijri"):
        max_day = 31 if calendar == "jalali" and month <= 6 else 30
        if not (1 <= month <= 12 and 1 <= day <= max_day):
            raise ValueError("تاریخ واردشده معتبر نیست.")
    else:
        raise ValueError(f"تقویم نامعتبر است: {calendar}")

    return year, month, day
