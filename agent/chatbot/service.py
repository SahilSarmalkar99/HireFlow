"""Recruiter-scoped chat service with bounded graph execution and HITL action retrieval."""
from datetime import datetime, timezone
from langchain_core.messages import HumanMessage
from bson import ObjectId

from chatbot.chatgraph import chatbot
from chatbot.guardrails import guardrail_response
from chatbot.tool.recruiter_tools import _db, _owner_id

MAX_SESSION_LENGTH = 120


def generate_reply(session_id: str, message: str, recruiter_id: str) -> dict:
    if not isinstance(session_id, str) or not session_id.strip() or len(session_id) > MAX_SESSION_LENGTH:
        raise ValueError("Invalid chat session.")
    if not isinstance(recruiter_id, str) or _owner_id(recruiter_id) is None:
        raise ValueError("Invalid recruiter context.")
    if not isinstance(message, str) or not message.strip() or len(message) > 6000:
        raise ValueError("Message must contain 1–6000 characters.")
    guarded = guardrail_response(message)
    if guarded:
        return {"reply": guarded, "pending_action": None}

    started_at = datetime.now(timezone.utc)
    config = {"configurable": {"thread_id": session_id}, "recursion_limit": 10}
    result = chatbot.invoke(
        {"messages": [HumanMessage(content=message.strip())],
         "recruiter_id": recruiter_id, "session_id": session_id},
        config=config,
    )
    content = result["messages"][-1].content
    reply = content if isinstance(content, str) else str(content)
    pending_action = None
    if _db is not None:
        action = _db.pending_actions.find_one(
            {"recruiterId": _owner_id(recruiter_id), "sessionId": session_id,
             "status": "pending", "createdAt": {"$gte": started_at}},
            sort=[("createdAt", -1)],
        )
        if action:
            pending_action = {
                "id": str(action["_id"]),
                "actionType": action.get("actionType"),
                "candidateName": action.get("candidateName"),
                "recipient": action.get("candidateEmail"),
                "subject": action.get("subject"),
                "body": action.get("body"),
                "status": action.get("status"),
            }
    return {"reply": reply[:12000], "pending_action": pending_action}


def reset_session(session_id: str) -> None:
    storage = getattr(chatbot.checkpointer, "storage", None)
    if isinstance(storage, dict):
        for checkpoint_key in list(storage):
            if isinstance(checkpoint_key, tuple) and checkpoint_key and checkpoint_key[0] == session_id:
                storage.pop(checkpoint_key, None)
