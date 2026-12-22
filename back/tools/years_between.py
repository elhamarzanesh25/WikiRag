import calendar as cal
from typing import Literal

from langchain_core.tools import tool

from ._date_common import split_date


@tool
def years_between(
    start_date: str,
    end_date: str,
    calendar: Literal["jalali", "gregorian", "hijri"],
) -> dict:
    """Number of complete years between two dates of the SAME calendar.

    Args:
        start_date: YYYY/MM/DD, or only YYYY.
        end_date: YYYY/MM/DD, or only YYYY.
        calendar: calendar of both dates.
    """
    try:
        start = split_date(start_date, calendar, allow_partial=True)
        end = split_date(end_date, calendar, allow_partial=True)
    except ValueError as e:
        return {"status": "error", "error": str(e)}

    sign = 1
    if end < start:
        start, end, sign = end, start, -1

    (sy, sm, sd), (ey, em, ed) = start, end
    anniversary = (sm, sd)
    if calendar == "gregorian" and anniversary == (2, 29):
        anniversary = (2, cal.monthrange(ey, 2)[1])

    years = ey - sy - ((em, ed) < anniversary)
    return {"status": "success", "years": sign * years}
