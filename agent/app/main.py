import os
import secrets
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from .schemas import AnalyzeRequest
from .graph import build_graph
from chatbot.routes import router as chatbot_router
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()
app = FastAPI(title="LangGraph Groq Recruitment Agent", version="1.1.0")
# The chatbot widget runs in the recruiter's browser on the Vercel frontend.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in os.getenv("CHATBOT_CORS_ORIGINS", "http://localhost:5173").split(",") if origin.strip()],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-Agent-API-Key"],
)
app.include_router(chatbot_router)
workflow = None

@app.on_event("startup")
def startup():
    global workflow
    if not os.getenv("GROQ_API_KEY"):
        raise RuntimeError("GROQ_API_KEY is missing")
    if not os.getenv("AGENT_API_KEY"):
        raise RuntimeError("AGENT_API_KEY is missing")
    workflow = build_graph()

@app.get("/health")
def health():
    return {"ok": True, "service": "langgraph-groq-recruitment-agent"}

@app.post("/analyze")
def analyze(payload: AnalyzeRequest, x_agent_api_key: str = Header(default="")):
    expected = os.getenv("AGENT_API_KEY", "")
    if not expected or not secrets.compare_digest(x_agent_api_key, expected):
        raise HTTPException(status_code=401, detail="Unauthorized agent client")
    try:
        state = {
            "resume_text": payload.resume_text,
            "job_description": payload.job_description,
            "job_title": payload.job_title,
            "required_skills": payload.required_skills,
            "experience_required": payload.experience_required
        }
        output = workflow.invoke(state)
        return output["result"]
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Analysis failed. Please retry with a shorter resume or job description.")


