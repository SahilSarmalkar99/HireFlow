"""Replace generate_reply() with your LangChain/LangGraph chatbot implementation."""

from collections import defaultdict
from threading import Lock
from chatbot.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               chatgraph import chatbot
from langchain_core.messages import HumanMessage

_sessions: dict[str, list[dict[str, str]]] = defaultdict(list)
_lock = Lock()



def generate_reply(session_id: str, message: str) -> str:

    config = {
        "configurable": {
            "thread_id": session_id
        },
         "recursion_limit" : 15
    }

    result = chatbot.invoke(
        {
            "messages": [HumanMessage(content=message)]
        },
        config=config
    )

    return result["messages"][-1].content
def reset_session(session_id: str) -> None:
    with _lock:
        _sessions.pop(session_id, None)
