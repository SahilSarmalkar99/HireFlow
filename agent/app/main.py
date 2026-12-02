import os
import secrets

from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from workers import asgi

# Cloudflare exposes these modules without the "app." prefix.
from schemas import AnalyzeRequest
from graph import build_graph

load_dotenv()

app = FastAPI(
    title="LangGraph Groq Recruitment Agent",
    version="1.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv("CHATBOT_CORS_ORIGINS", "*").split(",")
        if origin.strip()
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-Agent-Api-Key"],
)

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
    return {
        "ok": True,
        "service": "langgraph-groq-recruitment-agent"
    }


@app.post("/analyze")
def analyze(
    payload: AnalyzeRequest,
    x_agent_api_key: str = Header(default="")
):
    expected = os.getenv("AGENT_API_KEY", "")

    if not expected or not secrets.compare_digest(
        x_agent_api_key, expected
    ):
        raise HTTPException(
            status_code=401,
            detail="Unauthorized agent client"
        )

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
        raise HTTPException(
            status_code=502,
            detail=f"Analysis failed: {str(exc)[:300]}"
        )


Default = asgi.entrypoint(app)