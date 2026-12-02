from typing import TypedDict , List , Annotated
from operator import add

class ChatbotState(TypedDict):
    messages: Annotated[List[dict] , add]