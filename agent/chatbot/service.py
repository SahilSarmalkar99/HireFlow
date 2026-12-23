"""Recruiter-scoped chat service with bounded graph execution and HITL action retrieval."""
from datetime import datetime, timezone
import re
from langchain_core.messages import HumanMessage
from bson import ObjectId

from chatbot.chatgraph import chatbot
from chatbot.guardrails import guardrail_response
from chatbot.tool.recruiter_tools import (
    _db, _owner_id, _recent_applications_data, _candidate_detail_data,
    query_recruitment_data,
)

MAX_SESSION_LENGTH = 120



def _normalized_intent_words(message: str) -> set[str]:
    """Normalize common recruiter typos so simple requests still reach the right workflow."""
    from difflib import get_close_matches
    words = re.findall(r"[a-zA-Z]+", message.lower())
    vocabulary = {
        "applicant", "applicants", "application", "applications",
        "candidate", "candidates", "recent", "latest", "list", "show",
        "detail", "details", "profile", "all", "email", "job", "jobs",
        "pending", "action", "actions", "user", "users", "recruiter", "recruiters",
        "record", "records", "database", "collection", "candidate", "candidates",
    }
    normalized = set(words)
    for word in words:
        match = get_close_matches(word, vocabulary, n=1, cutoff=0.70)
        if match:
            normalized.add(match[0])
    return normalized


def _format_recent_applications(data: dict) -> str:
    if not data.get("success"):
        return data.get("message", "I couldn't retrieve applications right now.")
    rows = data.get("applications", [])
    if not rows:
        return "There are no applications available for your recruiter account yet."
    lines = [f"## Recent applications ({data.get('count', len(rows))})", "",
             "| Candidate | Position | Status | AI score | Applied |",
             "|---|---|---|---:|---|"]
    for row in rows:
        name = str(row.get("candidateName") or "Unknown").replace("|", "\\|")
        job = str(row.get("jobTitle") or "—").replace("|", "\\|")
        status = str(row.get("status") or "—").replace("|", "\\|")
        score = row.get("score")
        applied = row.get("createdAt")
        if hasattr(applied, "strftime"):
            applied = applied.strftime("%d %b %Y")
        elif applied:
            applied = str(applied)[:10]
        else:
            applied = "—"
        lines.append(f"| {name} | {job} | {status} | {score if score is not None else '—'} | {applied} |")
    lines += ["", "I retrieved these records from your live recruiter-scoped applications."]
    return "\n".join(lines)


def _format_candidate_details(data: dict) -> str:
    if not data.get("success"):
        return data.get("message", "I couldn't retrieve candidate details right now.")
    candidate = data.get("candidate")
    if not candidate:
        return data.get("message", "No matching candidate was found.")
    def value(key, default="Not available"):
        result = candidate.get(key)
        return str(result) if result not in (None, "") else default
    created = candidate.get("createdAt")
    if hasattr(created, "strftime"):
        created = created.strftime("%d %b %Y, %I:%M %p")
    interview = candidate.get("interviewAt")
    if hasattr(interview, "strftime"):
        interview = interview.strftime("%d %b %Y, %I:%M %p")
    lines = [
        f"## Candidate details: {value('candidateName')}",
        f"- **Email:** {value('candidateEmail')}",
        f"- **Phone:** {value('phone')}",
        f"- **Applied for:** {value('jobTitle')}",
        f"- **Company:** {value('company')}",
        f"- **Application status:** {value('status')}",
        f"- **Experience:** {value('experienceYears', 'Not specified')} years",
        f"- **AI score:** {value('score')}",
        f"- **Cover note:** {value('coverNote')}",
        f"- **Applied on:** {created or 'Not available'}",
        f"- **Interview:** {interview or 'Not scheduled'}",
        f"- **Recruiter notes:** {value('recruiterNotes')}",
    ]
    analysis = candidate.get("analysis")
    if isinstance(analysis, dict) and analysis:
        lines += ["", "**Assessment**"]
        for key, label in (("summary", "Summary"), ("experienceAssessment", "Experience"),
                           ("matchedSkills", "Matched skills"), ("missingSkills", "Missing skills")):
            if analysis.get(key):
                lines.append(f"- **{label}:** {analysis[key]}")
    lines += ["", "This is the latest matching application in your recruiter workspace."]
    return "\n".join(lines)

def generate_reply(session_id: str, message: str, recruiter_id: str) -> dict:
    if not isinstance(session_id, str) or not session_id.strip() or len(session_id) > MAX_SESSION_LENGTH:
        raise ValueError("Invalid chat session.")
    if not isinstance(recruiter_id, str) or _owner_id(recruiter_id) is None:
        raise ValueError("Invalid recruiter context.")
    if not isinstance(message, str) or not message.strip() or len(message) > 6000:
        raise ValueError("Message must contain 1–6000 characters.")
    guarded = guardrail_response(message)
    if guarded:
        return {"reply": guarded, "pending_action": None}

    # Deterministic routing for frequent read intents: do not depend on the LLM
    # deciding whether to call a tool for simple list/latest/detail requests.
    words = _normalized_intent_words(message)
    has_candidate_context = bool(words & {"candidate", "candidates", "applicant", "applicants", "application", "applications"})
    has_application_context = bool(words & {"applicant", "applicants", "application", "applications"})
    asks_for_details = bool(words & {"detail", "details", "profile"}) or (("recent" in words or "latest" in words) and "candidate" in words and "candidates" not in words and "list" not in words)
    asks_for_list = bool(words & {"list", "all", "show", "display"}) and has_application_context
    if has_candidate_context and asks_for_details and not has_application_context:
        data = _candidate_detail_data(recruiter_id)
        return {"reply": _format_candidate_details(data), "pending_action": None}
    if asks_for_list or (has_application_context and "recent" in words and "detail" not in words and "details" not in words):
        data = _recent_applications_data(recruiter_id, 10)
        return {"reply": _format_recent_applications(data), "pending_action": None}

    # Directly route straightforward collection-list requests. Complex filtered
    # questions continue through LangGraph, where the model selects the same tool.
    collection = None
    if "pending" in words and ({"action", "actions", "email"} & words):
        collection = "pending_actions"
    elif "user" in words or "users" in words:
        collection = "users"
    elif "recruiter" in words or "recruiters" in words:
        collection = "recruiters"
    elif "job" in words or "jobs" in words:
        collection = "jobs"
    elif "application" in words or "applications" in words or "applicant" in words or "applicants" in words:
        collection = "applications"
    elif "candidate" in words or "candidates" in words:
        collection = "candidates"
    if collection and bool(words & {"list", "show", "display", "all", "recent", "latest", "get", "view"}):
        raw = query_recruitment_data.func(collection=collection, limit=10, recruiter_id=recruiter_id)
        try:
            payload = json.loads(raw)
        except Exception:
            payload = {"success": False, "message": "The database returned an unreadable response."}
        if not payload.get("success"):
            reply = payload.get("message", "Unable to retrieve this data.")
        else:
            records = payload.get("records", [])
            reply = f"## {collection.replace('_', ' ').title()} ({payload.get('count', len(records))})\\n\\n"
            if records:
                reply += "```json\\n" + json.dumps(records, indent=2, default=str, ensure_ascii=False)[:9000] + "\\n```"
            else:
                reply += "No matching records were found for your recruiter account."
            if collection in {"users", "recruiters"}:
                reply += "\\n\\nFor security, only your own profile is available."
        return {"reply": reply, "pending_action": None}

    started_at = datetime.now(timezone.utc)
    config = {"configurable": {"thread_id": session_id}, "recursion_limit": 10}
    result = chatbot.invoke(
        {"messages": [HumanMessage(content=message.strip())],
         "recruiter_id": recruiter_id, "session_id": session_id},
        config=config,
    )
    content = result["messages"][-1].content
    reply = content if isinstance(content, str) else str(content)
    pending_action = None
    if _db is not None:
        action = _db.pending_actions.find_one(
            {"recruiterId": _owner_id(recruiter_id), "sessionId": session_id,
             "status": "pending", "createdAt": {"$gte": started_at}},
            sort=[("createdAt", -1)],
        )
        if action:
            pending_action = {
                "id": str(action["_id"]),
                "actionType": action.get("actionType"),
                "candidateName": action.get("candidateName"),
                "recipient": action.get("candidateEmail"),
                "subject": action.get("subject"),
                "body": action.get("body"),
                "status": action.get("status"),
            }
    return {"reply": reply[:12000], "pending_action": pending_action}


def reset_session(session_id: str) -> None:
    storage = getattr(chatbot.checkpointer, "storage", None)
    if isinstance(storage, dict):
        for checkpoint_key in list(storage):
            if isinstance(checkpoint_key, tuple) and checkpoint_key and checkpoint_key[0] == session_id:
                storage.pop(checkpoint_key, None)
