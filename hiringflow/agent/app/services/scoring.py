import re
from typing import Any

def normalize(value: str) -> str:
    return re.sub(r"[^a-z0-9+#.]", " ", value.lower()).strip()

def score_resume(resume_text: str, job: Any) -> dict:
    text = normalize(resume_text)
    required = list(dict.fromkeys(s.strip() for s in job.required_skills if s.strip()))
    preferred = list(dict.fromkeys(s.strip() for s in job.preferred_skills if s.strip()))
    matched_required = [s for s in required if normalize(s) in text]
    missing_required = [s for s in required if s not in matched_required]
    matched_preferred = [s for s in preferred if normalize(s) in text]

    # Explainable weighted heuristic. This is a suitability score, NOT a calibrated
    # probability of success or an automated hiring decision.
    required_ratio = len(matched_required) / max(len(required), 1)
    preferred_ratio = len(matched_preferred) / max(len(preferred), 1)
    exp_match = 1.0
    exp_note = "Experience requirement not specified."
    years_match = re.search(r"(\d+(?:\.\d+)?)\s*\+?\s*years?", text)
    if years_match:
        resume_years = float(years_match.group(1))
        if resume_years < job.min_experience:
            exp_match = max(0.0, resume_years / max(job.min_experience, 1))
            exp_note = f"Resume mentions approximately {resume_years:g} years; job minimum is {job.min_experience:g}."
        elif resume_years > job.max_experience:
            exp_match = 0.85
            exp_note = f"Resume mentions approximately {resume_years:g} years; review against the stated range."
        else:
            exp_note = f"Resume mentions approximately {resume_years:g} years, within the stated range."
    elif job.min_experience > 0:
        exp_match = 0.5
        exp_note = "Could not reliably identify years of experience; manual verification required."

    description_terms = [t for t in set(normalize(job.title + " " + job.description).split()) if len(t) > 3]
    matched_terms = sum(1 for term in description_terms if term in text)
    context_ratio = matched_terms / max(len(description_terms), 1)

    breakdown = {
        "required_skills": round(required_ratio * 5, 2),
        "preferred_skills": round(preferred_ratio * 1, 2),
        "experience": round(exp_match * 2, 2),
        "job_context": round(context_ratio * 2, 2)
    }
    score = round(min(10, sum(breakdown.values())), 1)
    if not required:
        # Avoid falsely rewarding missing job criteria.
        breakdown["required_skills"] = 2.5
        score = round(min(10, sum(breakdown.values())), 1)

    summary = (
        f"Matched {len(matched_required)} of {len(required)} required skills and "
        f"{len(matched_preferred)} of {len(preferred)} preferred skills. "
        "This heuristic is a review aid; verify claims and assess candidates consistently."
    )
    return {
        "suitability_score": score,
        "summary": summary,
        "matched_skills": matched_required + matched_preferred,
        "missing_skills": missing_required,
        "experience_assessment": exp_note,
        "scoring_breakdown": breakdown
    }
