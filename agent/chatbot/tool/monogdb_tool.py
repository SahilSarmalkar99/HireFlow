
import os
import json

from pymongo import MongoClient
from langchain.tools import tool
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")

client = MongoClient(MONGO_URI)
db = client["test"]


def format_result(data):
    """Always return a valid, non-empty string."""
    return json.dumps(data, default=str, ensure_ascii=False)


@tool
def get_collections() -> str:
    """Get all available collections in the database."""
    try:
        collections = db.list_collection_names()

        if not collections:
            return "No collections found in the database."

        return format_result(collections)

    except Exception as error:
        return format_result({
            "success": False,
            "error": str(error)
        })


@tool
def mongodb_query(
    collection_name: str,
    operation: str,
    filter_query: dict = None,
    update_query: dict = None,
) -> str:
    """
    Dynamic MongoDB operations.

    Args:
        collection_name: Collection to query.
        operation: find, count, update, delete.
        filter_query: MongoDB filter.
        update_query: Fields to update.
    """

    try:
        collection = db[collection_name]
        filter_query = filter_query or {}

        if operation == "count":
            result = {
                "count": collection.count_documents(filter_query)
            }

        elif operation == "find":
            data = list(
                collection.find(
                    filter_query,
                    {"_id": 0}
                )
            )

            if not data:
                return "No matching documents found."

            result = {
                "success": True,
                "count": len(data),
                "results": data
            }

        elif operation == "update":

            if not update_query:
                return "update_query is required."

            response = collection.update_many(
                filter_query,
                {"$set": update_query}
            )

            result = {
                "matched": response.matched_count,
                "modified": response.modified_count
            }

        elif operation == "delete":

            response = collection.delete_many(filter_query)

            result = {
                "deleted": response.deleted_count
            }

        else:
            return f"Invalid operation: {operation}"

        return format_result(result)

    except Exception as error:
        return format_result({
            "success": False,
            "error": str(error)
        })
