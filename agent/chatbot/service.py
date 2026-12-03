"""Chat service with session validation, scope checks and bounded graph execution."""
from langchain_core.messages import HumanMessage
from chatbot.chatgraph import chatbot
from chatbot.guardrails import guardrail_response

MAX_SESSION_LENGTH = 120


def generate_reply(session_id: str, message: str) -> str:
    if not isinstance(session_id, str) or not session_id.strip() or len(session_id) > MAX_SESSION_LENGTH:
        raise ValueError("Invalid chat session.")
    if not isinstance(message, str) or not message.strip() or len(message) > 6000:
        raise ValueError("Message must contain 1–6000 characters.")
    guarded = guardrail_response(message)
    if guarded:
        return guarded

    config = {"configurable": {"thread_id": session_id}, "recursion_limit": 8}
    result = chatbot.invoke({"messages": [HumanMessage(content=message.strip())]}, config=config)
    content = result["messages"][-1].content
    if isinstance(content, str):
        return content[:12000]
    return str(content)[:12000]


def reset_session(session_id: str) -> None:
    # MemorySaver stores per-thread checkpoints in memory; clear only this thread.
    storage = getattr(chatbot.checkpointer, "storage", None)
    if isinstance(storage, dict):
        for checkpoint_key in list(storage):
            if isinstance(checkpoint_key, tuple) and checkpoint_key and checkpoint_key[0] == session_id:
                storage.pop(checkpoint_key, None)
