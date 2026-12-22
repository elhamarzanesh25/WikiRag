"""داده‌هایی که سیستم به ابزارها می‌دهد و LLM آن‌ها را نمی‌بیند."""

from dataclasses import dataclass


@dataclass
class ChatContext:
    chat_id: str
    question: str  # پیام خام فعلی کاربر
