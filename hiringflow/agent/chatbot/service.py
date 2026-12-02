"""Replace generate_reply() with your LangChain/LangGraph chatbot implementation."""

from collections import defaultdict
from threading import Lock

_sessions: dict[str, list[dict[str, str]]] = defaultdict(list)
_lock = Lock()


def generate_reply(session_id: str, message: str) -> str:
    """Starter response. Plug your chatbot graph/LLM into this function."""
    with _lock:
        history = _sessions[session_id]
        history.append({"role": "user", "content": message})
        # TODO: call your chatbot graph with history and return its assistant message.
        reply = (
            "The HireFlow chatbot API is working. Add your chatbot logic in "
            "agent/chatbot/service.py inside generate_reply()."
        )
        history.append({"role": "assistant", "content": reply})
        return reply


def reset_session(session_id: str) -> None:
    with _lock:
        _sessions.pop(session_id, None)
