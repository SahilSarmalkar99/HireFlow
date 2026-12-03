"""Read-only, allow-listed MongoDB tools for the recruiter assistant."""
import json
import os
import re
from typing import Any

from dotenv import load_dotenv
from langchain.tools import tool
from pymongo import MongoClient

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "")
DATABASE_NAME = os.getenv("DATABASE_NAME", "ai_recruitment")
ALLOWED_COLLECTIONS = {
    name.strip() for name in os.getenv("CHATBOT_ALLOWED_COLLECTIONS", "applications;jobs").split(";")
    if name.strip()
}

client = MongoClient(
    MONGO_URI,
    serverSelectionTimeoutMS=5000,
    connectTimeoutMS=5000,
    socketTimeoutMS=10000,
    maxPoolSize=30,
    minPoolSize=1,
) if MONGO_URI else None
db = client[DATABASE_NAME] if client is not None else None

# Keep recruiter chat results deliberately small and avoid returning resume text,
# credentials, tokens, or other unrestricted document fields.
SAFE_FIELDS = {
    "applications": {
        "candidateName", "candidateEmail", "status", "score", "createdAt",
        "job", "analysis", "interviewAt", "interviewTimezone",
    },
    "jobs": {"title", "company", "location", "status", "employmentType", "createdAt"},
}


def format_result(data: Any) -> str:
    return json.dumps(data, default=str, ensure_ascii=False)


def _safe_filter(value: Any, depth: int = 0) -> dict:
    """Accept only simple equality and bounded logical filters; no operator injection."""
    if depth > 3 or not isinstance(value, dict):
        return {}
    result = {}
    for key, item in list(value.items())[:8]:
        if key in {"$and", "$or"} and isinstance(item, list):
            result[key] = [_safe_filter(part, depth + 1) for part in item[:5] if isinstance(part, dict)]
        elif isinstance(key, str) and not key.startswith("$") and isinstance(item, (str, int, float, bool)):
            result[key] = item[:160] if isinstance(item, str) else item
    return result


@tool
def get_collections() -> str:
    """List the recruitment data collections available to this read-only assistant."""
    return format_result(sorted(ALLOWED_COLLECTIONS))


@tool
def mongodb_query(collection_name: str, operation: str, filter_query: dict | None = None) -> str:
    """Read recruitment records. Allowed operations are find and count only.

    Args:
        collection_name: Must be applications or jobs (configured allow-list).
        operation: find or count. Updates and deletes are not supported.
        filter_query: Optional simple equality filter, with limited $and/$or.
    """
    if db is None:
        return format_result({"success": False, "message": "Recruitment database is not configured."})
    if collection_name not in ALLOWED_COLLECTIONS or collection_name not in SAFE_FIELDS:
        return format_result({"success": False, "message": "That data collection is not available to the assistant."})
    if operation not in {"find", "count"}:
        return format_result({"success": False, "message": "Only read-only find and count operations are allowed."})

    try:
        collection = db[collection_name]
        query = _safe_filter(filter_query or {})
        if operation == "count":
            return format_result({"success": True, "count": collection.count_documents(query, limit=10000)})
        projection = {field: 1 for field in SAFE_FIELDS[collection_name]}
        projection["_id"] = 1
        documents = list(collection.find(query, projection).limit(20).max_time_ms(5000))
        return format_result({"success": True, "count": len(documents), "results": documents})
    except Exception:
        # Do not leak connection strings, query internals, or server details to the model.
        return format_result({"success": False, "message": "The recruitment data query failed. Try a narrower request."})
