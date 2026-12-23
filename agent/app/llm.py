from langchain_groq import ChatGroq
from app.config import settings

def get_llm():
    if not settings.groq_api_key:
        raise RuntimeError("GROQ_API_KEY is not configured in .env")
    return ChatGroq(
        api_key=settings.groq_api_key,
        model=settings.groq_model,
        temperature=0.1,
        max_retries=2,
    )
