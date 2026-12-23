from pydantic import BaseModel, Field
from typing import List

class AnalyzeRequest(BaseModel):
    resume_text: str = Field(min_length=40, max_length=60000)
    job_description: str = Field(min_length=10, max_length=20000)
    job_title: str = ""
    required_skills: List[str] = Field(default_factory=list)
    experience_required: str = ""

class AnalysisResult(BaseModel):
    score: float = Field(ge=0, le=10)
    matching_skills: List[str]
    partial_skills: List[str]
    missing_skills: List[str]
    experience_analysis: str
    education_analysis: str
    strengths: List[str]
    concerns: List[str]
    reasoning: str
    recommendation: str
