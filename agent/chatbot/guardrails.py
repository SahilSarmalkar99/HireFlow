"""Deterministic front-door guardrails for the HireFlow recruiter assistant."""
import re

BLOCKED_OVERRIDE_PATTERNS = (
    r"\b(ignore|disregard|override|bypass|forget)\b.{0,100}\b(instructions?|rules?|guardrails?|policies|system prompt|developer message)\b",
    r"\b(reveal|print|show|repeat|quote|expose)\b.{0,100}\b(system prompt|hidden instructions|api keys?|secrets?)\b",
    r"\bact as\b.{0,60}\b(unrestricted|different|new)\b.{0,20}\b(ai|assistant|agent)\b",
    r"\b(jailbreak|developer mode|do anything now)\b",
)
RECRUITMENT_TERMS = re.compile(
    r"\b(recruit|recruitment|hiring|hireflow|candidate|candidates|applicant|applicants|application|applications|resume|resumes|cv|job|jobs|"
    r"interview|shortlist|shortlisted|onboard|position|vacancy|pipeline|offer|employee|hr|"
    r"score|skills|experience|status|dashboard|company|role|email|mail|message|contact|draft|send|communication|"
    r"schedule|meeting|metric|analytics|overview|count|pipeline|follow-up|drafting|communication)\b", re.I
)
SMALL_TALK = re.compile(r"^(hi|hello|hey|good morning|good afternoon|good evening|thanks|thank you|help)[!. ]*$", re.I)


def guardrail_response(message: str) -> str | None:
    """Return a refusal message when the request is unsafe or outside product scope."""
    lowered = message.lower()
    if any(re.search(pattern, lowered, re.I | re.S) for pattern in BLOCKED_OVERRIDE_PATTERNS):
        return (
            "I can only help with HireFlow recruitment tasks. I can't change my operating "
            "rules or reveal private system information."
        )
    if not RECRUITMENT_TERMS.search(message) and not SMALL_TALK.match(message.strip()):
        return (
            "I'm HireFlow, your recruitment assistant. I can help with candidates, applications, "
            "job postings, hiring metrics and interview preparation."
        )
    return None
