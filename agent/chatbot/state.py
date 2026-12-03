from typing import TypedDict, List, Annotated
from operator import add

class ChatbotState(TypedDict, total=False):
    messages: Annotated[List[dict], add]
    recruiter_id: str
    session_id: str
