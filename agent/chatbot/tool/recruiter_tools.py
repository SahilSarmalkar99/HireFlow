"""Recruiter-scoped live data and human-approved email proposal tools."""
import json
import os
import re
from datetime import datetime, timezone
from typing import Annotated

from bson import ObjectId
from dotenv import load_dotenv
from langchain.tools import tool
from langgraph.prebuilt import InjectedState
from pymongo import MongoClient

load_dotenv()
_uri = os.getenv("MONGO_URI", "")
_db_name = os.getenv("DATABASE_NAME", "ai_recruitment")
_client = MongoClient(_uri, serverSelectionTimeoutMS=5000, connectTimeoutMS=5000,
                      socketTimeoutMS=10000, maxPoolSize=30) if _uri else None
_db = _client[_db_name] if _client is not None else None


def _owner_id(value: str):
    try:
        return ObjectId(str(value))
    except Exception:
        return None


def _owned_application_pipeline(recruiter_id: str, match: dict | None = None):
    owner = _owner_id(recruiter_id)
    if owner is None:
        return None
    pipeline = [
        {"$lookup": {"from": "jobs", "localField": "job", "foreignField": "_id", "as": "_job"}},
        {"$unwind": "$_job"},
        {"$match": {"_job.createdBy": owner}},
    ]
    if match:
        pipeline.append({"$match": match})
    return pipeline


@tool
def recruiter_overview(recruiter_id: Annotated[str, InjectedState("recruiter_id")]) -> str:
    """Get live hiring totals for the authenticated recruiter: open jobs, total applications and status breakdown."""
    if _db is None:
        return json.dumps({"success": False, "message": "Recruitment database is unavailable."})
    owner = _owner_id(recruiter_id)
    if owner is None:
        return json.dumps({"success": False, "message": "Recruiter context is invalid."})
    try:
        jobs = _db.jobs
        apps = _db.applications
        job_ids = [j["_id"] for j in jobs.find({"createdBy": owner}, {"_id": 1})]
        counts = list(apps.aggregate([
            {"$match": {"job": {"$in": job_ids}}},
            {"$group": {"_id": "$status", "count": {"$sum": 1}}}
        ]))
        return json.dumps({
            "success": True,
            "open_jobs": jobs.count_documents({"createdBy": owner, "status": "open"}),
            "total_jobs": len(job_ids),
            "applications_by_status": {str(x["_id"]): x["count"] for x in counts},
            "total_applications": sum(x["count"] for x in counts),
        }, default=str)
    except Exception:
        return json.dumps({"success": False, "message": "Unable to retrieve hiring overview."})


@tool
def search_recruiter_candidates(
    search: str,
    status: str = "",
    recruiter_id: Annotated[str, InjectedState("recruiter_id")] = "",
) -> str:
    """Search the authenticated recruiter's candidate applications by candidate name, email or status. Returns up to 15 safe summaries."""
    if _db is None:
        return json.dumps({"success": False, "message": "Recruitment database is unavailable."})
    cleaned = re.sub(r"[^\w@ .+'-]", "", (search or "").strip())[:100]
    if len(cleaned) < 2:
        return json.dumps({"success": False, "message": "Provide at least two characters to search."})
    match = {"$or": [
        {"candidateName": {"$regex": re.escape(cleaned), "$options": "i"}},
        {"candidateEmail": {"$regex": re.escape(cleaned), "$options": "i"}},
    ]}
    if status:
        allowed = {"received", "under_review", "shortlisted", "interview_scheduled", "rejected", "hired"}
        if status not in allowed:
            return json.dumps({"success": False, "message": "Unsupported application status."})
        match["status"] = status
    pipeline = _owned_application_pipeline(recruiter_id, match)
    if pipeline is None:
        return json.dumps({"success": False, "message": "Recruiter context is invalid."})
    pipeline += [
        {"$sort": {"createdAt": -1}}, {"$limit": 15},
        {"$project": {"_id": 0, "candidateName": 1, "candidateEmail": 1, "status": 1,
                      "score": 1, "createdAt": 1, "interviewAt": 1,
                      "jobTitle": "$_job.title", "company": "$_job.company"}}
    ]
    try:
        rows = list(_db.applications.aggregate(pipeline, maxTimeMS=5000))
        return json.dumps({"success": True, "count": len(rows), "candidates": rows}, default=str, ensure_ascii=False)
    except Exception:
        return json.dumps({"success": False, "message": "Candidate search failed. Try a narrower search."})



def _recent_applications_data(recruiter_id: str, limit: int = 10) -> dict:
    """Internal deterministic query used by tools and common list intents."""
    if _db is None:
        return {"success": False, "message": "Recruitment database is unavailable."}
    pipeline = _owned_application_pipeline(recruiter_id)
    if pipeline is None:
        return {"success": False, "message": "Recruiter context is invalid."}
    pipeline += [
        {"$sort": {"createdAt": -1}},
        {"$limit": max(1, min(int(limit or 10), 20))},
        {"$project": {
            "_id": 0, "candidateName": 1, "candidateEmail": 1, "phone": 1,
            "status": 1, "score": 1, "createdAt": 1, "interviewAt": 1,
            "jobTitle": "$_job.title", "company": "$_job.company"
        }},
    ]
    try:
        rows = list(_db.applications.aggregate(pipeline, maxTimeMS=5000))
        return {"success": True, "count": len(rows), "applications": rows}
    except Exception:
        return {"success": False, "message": "Unable to retrieve recent applications."}


def _candidate_detail_data(recruiter_id: str, candidate_name: str = "") -> dict:
    """Return a safe, recruiter-scoped candidate application summary."""
    if _db is None:
        return {"success": False, "message": "Recruitment database is unavailable."}
    pipeline = _owned_application_pipeline(recruiter_id)
    if pipeline is None:
        return {"success": False, "message": "Recruiter context is invalid."}
    if candidate_name.strip():
        term = re.escape(candidate_name.strip()[:100])
        pipeline.append({"$match": {"$or": [
            {"candidateName": {"$regex": term, "$options": "i"}},
            {"candidateEmail": {"$regex": term, "$options": "i"}},
        ]}})
    pipeline += [
        {"$sort": {"createdAt": -1}}, {"$limit": 1},
        {"$project": {
            "_id": 0, "candidateName": 1, "candidateEmail": 1, "phone": 1,
            "status": 1, "score": 1, "createdAt": 1, "interviewAt": 1,
            "interviewTimezone": 1, "meetingLink": 1, "recruiterNotes": 1,
            "analysis": 1, "jobTitle": "$_job.title", "company": "$_job.company"
        }},
    ]
    try:
        rows = list(_db.applications.aggregate(pipeline, maxTimeMS=5000))
        if not rows:
            return {"success": True, "candidate": None, "message": "No matching candidate applications were found."}
        row = rows[0]
        # Keep analysis output concise and avoid returning arbitrary nested payloads.
        analysis = row.get("analysis")
        if isinstance(analysis, dict):
            row["analysis"] = {
                key: analysis.get(key) for key in ("summary", "matchedSkills", "missingSkills", "experienceAssessment")
                if analysis.get(key) is not None
            }
        return {"success": True, "candidate": row}
    except Exception:
        return {"success": False, "message": "Unable to retrieve candidate details."}


@tool
def list_recent_applications(
    limit: int = 10,
    recruiter_id: Annotated[str, InjectedState("recruiter_id")] = "",
) -> str:
    """List the newest candidate applications for the authenticated recruiter. Use when the recruiter asks to show/list applicants, applications, all applicants, or recent applications. Returns names, job, status, score and application date."""
    return json.dumps(_recent_applications_data(recruiter_id, limit), default=str, ensure_ascii=False)


@tool
def get_candidate_details(
    candidate_name: str = "",
    recruiter_id: Annotated[str, InjectedState("recruiter_id")] = "",
) -> str:
    """Get details for a named candidate, or the most recently received candidate when candidate_name is empty. Use for candidate profile/details/latest/recent candidate requests."""
    return json.dumps(_candidate_detail_data(recruiter_id, candidate_name), default=str, ensure_ascii=False)


@tool
def search_recruiter_jobs(
    search: str = "",
    recruiter_id: Annotated[str, InjectedState("recruiter_id")] = "",
) -> str:
    """Search jobs owned by the authenticated recruiter and show their current status and application counts."""
    if _db is None:
        return json.dumps({"success": False, "message": "Recruitment database is unavailable."})
    owner = _owner_id(recruiter_id)
    if owner is None:
        return json.dumps({"success": False, "message": "Recruiter context is invalid."})
    query = {"createdBy": owner}
    if search.strip():
        query["title"] = {"$regex": re.escape(search.strip()[:100]), "$options": "i"}
    try:
        rows = list(_db.jobs.find(query, {"title": 1, "company": 1, "location": 1, "status": 1, "employmentType": 1, "createdAt": 1}).sort("createdAt", -1).limit(20))
        for row in rows:
            row["application_count"] = _db.applications.count_documents({"job": row["_id"]}, limit=10000)
            row.pop("_id", None)
        return json.dumps({"success": True, "count": len(rows), "jobs": rows}, default=str, ensure_ascii=False)
    except Exception:
        return json.dumps({"success": False, "message": "Job search failed. Try again."})


@tool
def propose_candidate_email(
    candidate_name: str,
    subject: str,
    body: str,
    recruiter_id: Annotated[str, InjectedState("recruiter_id")] = "",
    session_id: Annotated[str, InjectedState("session_id")] = "",
) -> str:
    """Prepare an email draft for a candidate belonging to this recruiter. This NEVER sends the email. The recruiter must approve it in the HireFlow chat UI."""
    if _db is None:
        return json.dumps({"success": False, "message": "Recruitment database is unavailable."})
    cleaned = re.sub(r"[^\w .'-]", "", (candidate_name or "").strip())[:100]
    safe_subject = (subject or "").strip()[:180]
    safe_body = (body or "").strip()[:8000]
    if len(cleaned) < 2 or not safe_subject or len(safe_body) < 10:
        return json.dumps({"success": False, "message": "A candidate name, subject and meaningful email body are required."})
    pipeline = _owned_application_pipeline(recruiter_id, {"candidateName": {"$regex": "^" + re.escape(cleaned) + "$", "$options": "i"}})
    if pipeline is None:
        return json.dumps({"success": False, "message": "Recruiter context is invalid."})
    pipeline += [{"$sort": {"createdAt": -1}}, {"$limit": 2},
                 {"$project": {"candidateName": 1, "candidateEmail": 1, "status": 1, "jobTitle": "$_job.title"}}]
    try:
        matches = list(_db.applications.aggregate(pipeline, maxTimeMS=5000))
        if len(matches) != 1:
            return json.dumps({"success": False, "message": "Candidate was not uniquely identified. Search by a more specific full name before drafting."})
        candidate = matches[0]
        action = {
            "recruiterId": _owner_id(recruiter_id),
            "sessionId": session_id[:140],
            "actionType": "candidate_email",
            "status": "pending",
            "candidateName": candidate["candidateName"],
            "candidateEmail": candidate["candidateEmail"],
            "jobTitle": candidate.get("jobTitle", ""),
            "subject": safe_subject,
            "body": safe_body,
            "createdAt": datetime.now(timezone.utc),
        }
        result = _db.pending_actions.insert_one(action)
        return json.dumps({
            "success": True,
            "message": "Email draft prepared. It has NOT been sent. Ask the recruiter to review and approve it.",
            "pending_action_id": str(result.inserted_id),
            "candidate_name": candidate["candidateName"],
            "recipient": candidate["candidateEmail"],
            "subject": safe_subject,
        }, ensure_ascii=False)
    except Exception:
        return json.dumps({"success": False, "message": "Unable to prepare the email draft."})
