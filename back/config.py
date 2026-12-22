import os

from dotenv import load_dotenv

load_dotenv()

DB_DSN = os.getenv("DB_DSN")

DATA_PATH = "persianQuAd/test.json"  # فایل خام مقاله‌ها (ساختار {"data": [...]})

PARENT_SIZE = 500  # اندازه هر پرنت (کاراکتر)
CHILD_SIZE = 100

# ---------- Embedding / Reranker ----------
EMBED_MODEL = "intfloat/multilingual-e5-small"
EMBED_DIM = 384  # small=384, base=768, large=1024
RERANKER_MODEL = "Horizon-Labs/multilingual-reranker-small"

# ---------- LLM ----------
LLM_API_KEY = os.getenv("LLM_API_KEY")
LLM_MODEL = "gpt-4o-mini"
LLM_BASE_URL = "https://api.gapgpt.ir/v1"
LLM_TEMPERATURE = 0
LLM_TIMEOUT = 60
LLM_MAX_RETRIES = 2

# سقف گام‌های agent (هر دور «مدل -> ابزار» دو گام است)
AGENT_RECURSION_LIMIT = 16

# ---------- Search ----------
HISTORY_K = 5           # چند سؤال آخر همین چت
VECTOR_TOP_K = 10       # خروجی vector_search
BM25_TOP_K = 10         # خروجی bm25_search
RRF_K = 60              # ثابت فرمول RRF
RRF_MAX_RESULTS = 20    # سقف خروجی ادغام
RERANK_CANDIDATES = 10  # چند مورد اول RRF به reranker داده شود
KNOWLEDGE_TOP_N = 5     # چند child برتر (بعد پرنتشان برمی‌گردد)
MEMORY_TOP_N = 1        # چند خاطرهٔ برتر

# ---------- Date API ----------
DATE_API_BASE_URL = "https://api.persian-calendar.ir/api/v1/calendar"

# ---------- Telegram ----------
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
TELEGRAM_TIMEOUT = 10
TELEGRAM_MAX_LEN = 4096
