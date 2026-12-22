"""ساخت agent و چسباندن ابزارها به LLM.

LLM فقط «درخواست» اجرای ابزار می‌دهد (tool call)؛ خود ابزار را کد (LangChain) اجرا
می‌کند و نتیجه را به مدل برمی‌گرداند تا پاسخ را از روی آن بسازد.
"""

from functools import lru_cache

from langchain.agents import create_agent
from langchain.agents.structured_output import ToolStrategy
from pydantic import BaseModel, Field

from .llm import get_llm
from .prompts import AGENT_SYSTEM_PROMPT
from .tools import ALL_TOOLS
from .tools.context import ChatContext

from .profile_extractor import PersonalInfo , Preferences


class AgentAnswer(BaseModel):
    """Final result. Call it alone, only after all needed tool results are available."""

    standalone_question: str = Field(
        description="The self-contained question, in the user's language."
    )
    answer: str = Field(description="The final answer shown to the user.")
    personal_info: PersonalInfo = Field(
        default_factory=PersonalInfo,
        description="New facts about the user, from the current message only.",
    )
    preference_user: Preferences = Field(
        default_factory=Preferences,
        description="New lasting preferences, from the current message only.",
    )

@lru_cache(maxsize=1)
def get_agent():
    return create_agent(
        model=get_llm(),
        tools=ALL_TOOLS,
        system_prompt=AGENT_SYSTEM_PROMPT,
        context_schema=ChatContext,
        response_format=ToolStrategy(AgentAnswer),
    )
