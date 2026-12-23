from typing import TypedDict, Any

class RecruitmentState(TypedDict, total=False):
    resume_text: str
    job_description: str
    job_requirements: dict[str, Any]
    candidate_evaluation: dict[str, Any]
    errors: list[str]
    workflow: list[str]
    final_result: dict[str, Any]
