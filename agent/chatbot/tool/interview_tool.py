"""Read-only candidate lookup tool. Interview changes stay in the recruiter UI."""
import json
import os
import re
from dotenv import load_dotenv
from langchain.tools import tool
from pymongo import MongoClient

load_dotenv()
MONGO_URI = os.getenv("MONGO_URI", "")
DATABASE_NAME = os.getenv("DATABASE_NAME", "ai_recruitment")
client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000, maxPoolSize=20) if MONGO_URI else None
db = client[DATABASE_NAME] if client is not None else None
applications = db[os.getenv("APPLICATIONS_COLLECTION", "applications")] if db is not None else None


@tool
def find_candidate_by_name(name: str) -> str:
    """Find a candidate by name and return safe, limited application details."""
    if applications is None:
        return json.dumps({"success": False, "message": "Recruitment database is not configured."})
    cleaned = re.sub(r"[^\w .'-]", "", (name or "").strip())[:100]
    if len(cleaned) < 2:
        return json.dumps({"success": False, "message": "Provide at least two characters of the candidate's name."})
    escaped = re.escape(cleaned)
    try:
        docs = list(applications.find(
            {"candidateName": {"$regex": escaped, "$options": "i"}},
            {"candidateName": 1, "candidateEmail": 1, "status": 1, "score": 1, "job": 1, "createdAt": 1, "_id": 1},
        ).limit(10).max_time_ms(5000))
        if not docs:
            return json.dumps({"success": False, "message": "No matching candidate was found."})
        return json.dumps({"success": True, "count": len(docs), "candidates": docs}, default=str, ensure_ascii=False)
    except Exception:
        return json.dumps({"success": False, "message": "Candidate lookup failed. Try again with a more specific name."})
