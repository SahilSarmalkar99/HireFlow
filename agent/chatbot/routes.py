from fastapi import APIRouter
from chatbot.schemas import ChatRequest, ResetRequest
from chatbot.service import generate_reply, reset_session

router = APIRouter(prefix="/chatbot", tags=["Chatbot"])

@router.post("/chat")
def chat(payload: ChatRequest):
    return {"session_id": payload.session_id, "reply": generate_reply(payload.session_id, payload.message)}

@router.post("/reset")
def reset(payload: ResetRequest):
    reset_session(payload.session_id)
    return {"ok": True, "session_id": payload.session_id, "message": "Conversation reset"}

@router.get("/health")
def chatbot_health():
    return {"ok": True, "service": "hireflow-chatbot-api"}
