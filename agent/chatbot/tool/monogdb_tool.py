from pymongo import MongoClient
from langchain.tools import tool
import os
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")

client = MongoClient(MONGO_URI)

db = client["test"]


@tool
def get_collections() -> str:
    """
    Get all available collections in the database.
    """
    return str(db.list_collection_names())


@tool
def mongodb_query(
    collection_name: str,
    operation: str,
    filter_query: dict = None,
    update_query: dict = None,
):
    """
    Dynamic MongoDB operations.

    Args:
        collection_name: Collection to query.
        operation: find, count, update, delete
        filter_query: MongoDB filter.
        update_query: Fields to update.
    """

    collection = db[collection_name]

    filter_query = filter_query or {}

    if operation == "count":
        return {
            "count": collection.count_documents(filter_query)
        }

    elif operation == "find":
        data = list(
            collection.find(
                filter_query,
                {"_id": 0}
            )
        )

        return data

    elif operation == "update":

        if not update_query:
            return "update_query is required"

        result = collection.update_many(
            filter_query,
            {"$set": update_query}
        )

        return {
            "matched": result.matched_count,
            "modified": result.modified_count
        }

    elif operation == "delete":

        result = collection.delete_many(
            filter_query
        )

        return {
            "deleted": result.deleted_count
        }

    else:
        return f"Invalid operation: {operation}"