"""استخراج اطلاعات و ترجیحات کاربر از پیام (خروجی ساختاریافته)."""

from typing import Literal, Optional

from pydantic import BaseModel



class PersonalInfo(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[Literal["male", "female"]] = None
    job: Optional[str] = None
    city: Optional[str] = None
    country: Optional[str] = None
    education: Optional[str] = None
    other: Optional[list[str]] = None


class Preferences(BaseModel):
    answer_length: Optional[Literal["short", "medium", "long"]] = None
    tone: Optional[Literal["formal", "casual"]] = None
    language: Optional[str] = None
    format: Optional[Literal["paragraph", "bullet_points"]] = None
    explanation_level: Optional[Literal["simple", "technical"]] = None
    interests: Optional[list[str]] = None
    goals: Optional[list[str]] = None
    other: Optional[list[str]] = None




