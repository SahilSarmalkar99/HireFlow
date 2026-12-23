import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    groq_api_key = os.getenv("GROQ_API_KEY", "")
    groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
    cors_origins = os.getenv("AGENT_CORS_ORIGINS", "https://hireflow-tau-five.vercel.app,http://localhost:5173,http://localhost:3000")
    max_resume_bytes = int(os.getenv("MAX_RESUME_BYTES", "8388608"))
    max_resume_chars = int(os.getenv("MAX_RESUME_CHARS", "30000"))

settings = Settings()
