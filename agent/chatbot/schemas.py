from pydantic import BaseModel, Field

class ChatRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=120)
    recruiter_id: str = Field(min_length=1, max_length=120)
    message: str = Field(min_length=1, max_length=6000)

class ResetRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=120)
