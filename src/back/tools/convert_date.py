from typing import Literal

import requests
from langchain_core.tools import tool

from ..config import DATE_API_BASE_URL
from ._date_common import split_date

ENDPOINTS = {
    ("jalali", "gregorian"): "convert-shamsi-to-miladi",
    ("gregorian", "jalali"): "convert-miladi-to-shamsi",
}


@tool
def convert_date(
    date_text: str,
    source_calendar: Literal["jalali", "gregorian"],
    target_calendar: Literal["jalali", "gregorian"],
) -> dict:
    """Convert a complete date between the jalali and gregorian calendars.

    Args:
        date_text: YYYY/MM/DD.
        source_calendar: calendar of date_text.
        target_calendar: calendar to convert to.
    """
    endpoint = ENDPOINTS.get((source_calendar, target_calendar))
    if endpoint is None:
        return {"status": "error", "error": "تقویم مبدأ و مقصد نباید یکسان باشند."}

    try:
        year, month, day = split_date(date_text, source_calendar)
        response = requests.get(
            f"{DATE_API_BASE_URL}/{endpoint}/{year:04d}{month:02d}{day:02d}", timeout=10
        )
        response.raise_for_status()
    except ValueError as e:
        return {"status": "error", "error": str(e)}
    except requests.exceptions.RequestException:
        return {"status": "error", "error": "سرویس تبدیل تاریخ در دسترس نیست."}

    converted = response.text.strip()
    if not converted:
        return {"status": "error", "error": "API پاسخ خالی برگرداند."}
    return {"status": "success", "converted_date": converted}
