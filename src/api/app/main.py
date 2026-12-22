# اجرا (از پوشهٔ بالاتر از back):  uvicorn back.api.app:app --reload
import logging
import os

from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from . import service
from .schemas import ChatRequest, ChatResponse


log = logging.getLogger("rag-api")


@asynccontextmanager
async def lifespan(app: FastAPI):

    try:
        service.warmup()
        log.info("Models and BM25 index loaded successfully")

    except Exception:
        log.exception("Warmup failed")

    yield


app = FastAPI(
    title="RAG API",
    version="7.0.0",
    lifespan=lifespan
)


# CORS configuration
_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "*").split(",")
    if origin.strip()
]


app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():

    return {
        "status": "ok"
    }


@app.post("/api/chat", response_model=ChatResponse)
def chat(req: ChatRequest):

    try:

        result = service.ask(
            user_id=req.user_id,
            question=req.question
        )

        return ChatResponse(**result)

    except Exception:

        log.exception("RAG processing failed")

        raise HTTPException(
            status_code=502,
            detail="خطا در پردازش پیام. لطفاً دوباره تلاش کنید."
        )