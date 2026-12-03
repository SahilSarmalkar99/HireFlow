import hmac
import os
from fastapi import APIRouter, Header, HTTPException
from chatbot.schemas import ChatRequest, ResetRequest
from chatbot.service import generate_reply, reset_session

router = APIRouter(prefix="/chatbot", tags=["Chatbot"])


def verify_agent_key(value: str) -> None:
    expected = os.getenv("AGENT_API_KEY", "")
    if not expected or not hmac.compare_digest(value or "", expected):
        raise HTTPException(status_code=401, detail="Unauthorized agent client")


@router.post("/chat")
def chat(payload: ChatRequest, x_agent_api_key: str = Header(default="")):
    verify_agent_key(x_agent_api_key)
    try:
        return {"session_id": payload.session_id, "reply": generate_reply(payload.session_id, payload.message)}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception:
        raise HTTPException(status_code=502, detail="The assistant could not complete this request. Please try again.")


@router.post("/reset")
def reset(payload: ResetRequest, x_agent_api_key: str = Header(default="")):
    verify_agent_key(x_agent_api_key)
    reset_session(payload.session_id)
    return {"ok": True, "session_id": payload.session_id, "message": "Conversation reset"}


@router.get("/health")
def chatbot_health():
    return {"ok": True, "service": "hireflow-chatbot-api"}
