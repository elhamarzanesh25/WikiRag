from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field, field_validator


class ChatRequest(BaseModel):
    user_id: str = Field(..., min_length=1)  # آیدی چت
    question: str = Field(..., min_length=1, max_length=1000)

    @field_validator("user_id", "question")
    @classmethod
    def not_blank(cls, v: str) -> str:
        v = v.strip()

        if not v:
            raise ValueError("فیلد نباید خالی باشد.")

        return v


class KnowledgeSource(BaseModel):
    document_id: int
    text: str  # متن Parent


class ToolResult(BaseModel):
    tool: str
    status: str
    output: Any = None


class ChatResponse(BaseModel):

    # سؤال مستقل‌شده
    standalone_question: str

    # پاسخ نهایی
    answer: str

    # Parent های بازیابی‌شده (حداکثر ۵ تا در هر سرچ)
    sources: List[KnowledgeSource] = Field(default_factory=list)

    # ابزارهای اجراشده و نتیجه‌شان
    tool_results: List[ToolResult] = Field(default_factory=list)

    # پروفایل کاربر
    user_profile: Optional[Dict[str, Any]] = None