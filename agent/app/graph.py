import json
from typing import TypedDict, Any
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, SystemMessage
from langgraph.graph import StateGraph, END
from app.schemas import AnalysisResult

class RecruitmentState(TypedDict, total=False):
    resume_text: str
    job_description: str
    job_title: str
    required_skills: list[str]
    experience_required: str
    jd_requirements: dict[str, Any]
    resume_profile: dict[str, Any]
    match_analysis: dict[str, Any]
    result: dict[str, Any]
    error: str

def build_graph():
    import os
    llm = ChatGroq(
        model=os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile"),
        temperature=0.1,
        api_key=os.environ["GROQ_API_KEY"]
    )
    structured = llm.with_structured_output(AnalysisResult)

    def extract_jd_node(state: RecruitmentState):
        prompt = f'''Extract job requirements into JSON with keys: must_have_skills (array), nice_to_have_skills (array), minimum_experience (string), education (string), responsibilities (array), seniority (string). Do not infer requirements not present.
Job title: {state.get("job_title","")}
Experience: {state.get("experience_required","")}
Required skills supplied by recruiter: {state.get("required_skills",[])}
Job description:
{state["job_description"]}'''
        msg = llm.invoke([SystemMessage(content="You are a careful job-description analyst. Return concise valid JSON only."), HumanMessage(content=prompt)])
        content = msg.content if isinstance(msg.content, str) else str(msg.content)
        try:
            parsed = json.loads(content[content.find("{"):content.rfind("}")+1])
        except Exception:
            parsed = {"must_have_skills": state.get("required_skills", []), "nice_to_have_skills": [], "minimum_experience": state.get("experience_required", ""), "education": "", "responsibilities": [], "seniority": ""}
        return {"jd_requirements": parsed}

    def analyze_resume_node(state: RecruitmentState):
        prompt = f'''Analyze this resume. Return JSON keys: skills (array), years_experience (string), roles (array), education (array), projects (array), evidence (array). Use only facts supported by resume. Do not guess protected characteristics.
RESUME:
{state["resume_text"][:45000]}'''
        msg = llm.invoke([SystemMessage(content="You are a factual resume parser. Never infer age, gender, religion, caste, ethnicity, disability, or other protected traits."), HumanMessage(content=prompt)])
        content = msg.content if isinstance(msg.content, str) else str(msg.content)
        try:
            parsed = json.loads(content[content.find("{"):content.rfind("}")+1])
        except Exception:
            parsed = {"skills": [], "years_experience": "Not clearly stated", "roles": [], "education": [], "projects": [], "evidence": []}
        return {"resume_profile": parsed}

    def match_node(state: RecruitmentState):
        prompt = f'''Compare resume profile with job requirements. Return structured fields:
score (0-10), matching_skills, partial_skills, missing_skills, experience_analysis, education_analysis, strengths, concerns, reasoning, recommendation.
Use job-related evidence only. Do not penalize or reward protected characteristics, names, photos, age, gender, religion, caste, ethnicity, disability, nationality, marital status or other protected traits. Do not assume missing information is proof of lack of ability. Explain uncertainty. Score is advisory only, not an automatic hiring decision.
JOB REQUIREMENTS:
{json.dumps(state.get("jd_requirements",{}), ensure_ascii=False)}
RESUME PROFILE:
{json.dumps(state.get("resume_profile",{}), ensure_ascii=False)}
JOB DESCRIPTION:
{state["job_description"]}'''
        result = structured.invoke([
            SystemMessage(content="You are a fair, evidence-based recruitment decision-support assistant. Never make a final hiring decision."),
            HumanMessage(content=prompt)
        ])
        return {"match_analysis": result.model_dump()}

    def validate_node(state: RecruitmentState):
        data = state.get("match_analysis", {})
        score = max(0.0, min(10.0, float(data.get("score", 0))))
        data["score"] = round(score, 1)
        data["recommendation"] = "Recruiter review recommended" if score > 8 else "Review against role requirements"
        return {"result": data}

    graph = StateGraph(RecruitmentState)
    graph.add_node("extract_jd", extract_jd_node)
    graph.add_node("analyze_resume", analyze_resume_node)
    graph.add_node("match_candidate", match_node)
    graph.add_node("validate_output", validate_node)
    graph.set_entry_point("extract_jd")
    graph.add_edge("extract_jd", "analyze_resume")
    graph.add_edge("analyze_resume", "match_candidate")
    graph.add_edge("match_candidate", "validate_output")
    graph.add_edge("validate_output", END)
    return graph.compile()
