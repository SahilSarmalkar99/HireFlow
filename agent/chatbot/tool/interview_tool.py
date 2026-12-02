
import os
import requests
import html

from datetime import datetime, timezone
from bson import ObjectId
from pymongo import MongoClient
from dotenv import load_dotenv
from langchain.tools import tool
import json

def format_result(data):
    return json.dumps(data, default=str, ensure_ascii=False)

load_dotenv()

# MongoDB
client = MongoClient(os.getenv("MONGO_URI"))
db = client[os.getenv("DATABASE_NAME", "test")]

applications = db[
    os.getenv("APPLICATIONS_COLLECTION", "applications")
]

jobs = db[
    os.getenv("JOBS_COLLECTION", "jobs")
]

# Brevo
BREVO_API_KEY = os.getenv("BREVO_API_KEY")
MAIL_FROM = os.getenv("MAIL_FROM")
MAIL_FROM_NAME = os.getenv("MAIL_FROM_NAME", "HireFlow")


def send_brevo_email(to, subject, body):
    """Send a transactional email using Brevo."""

    if not BREVO_API_KEY:
        raise ValueError("BREVO_API_KEY is missing")

    if not MAIL_FROM:
        raise ValueError("MAIL_FROM is missing")

    url = "https://api.brevo.com/v3/smtp/email"

    payload = {
        "sender": {
            "name": MAIL_FROM_NAME,
            "email": MAIL_FROM
        },
        "to": [{"email": to}],
        "subject": subject,
        "textContent": body,
        "htmlContent": (
            "<html><body><pre style='font-family:Arial;"
            "white-space:pre-wrap;'>"
            + html.escape(body)
            + "</pre></body></html>"
        )
    }

    headers = {
        "accept": "application/json",
        "api-key": BREVO_API_KEY,
        "content-type": "application/json"
    }

    response = requests.post(
        url,
        json=payload,
        headers=headers,
        timeout=30
    )

    response.raise_for_status()

    return response.json()


@tool
def find_candidate_by_name(name: str) -> dict:
    """
    Find a candidate and return the application details needed
    for interview scheduling.
    """

    candidate = applications.find_one(
        {
            "candidateName": {
                "$regex": name,
                "$options": "i"
            }
        },
        {
            "_id": 1,
            "candidateName": 1,
            "candidateEmail": 1,
            "status": 1,
            "job": 1
        }
    )

    if not candidate:
        return {
            "success": False,
            "message": f"No candidate found with name {name}"
        }

    return format_result({
    "success": True,
        "application_id": str(candidate["_id"]),
        "candidate_name": candidate.get("candidateName"),
        "candidate_email": candidate.get("candidateEmail"),
        "status": candidate.get("status"),
        "job_id": str(candidate.get("job"))
        if candidate.get("job")
        else None,
    })

@tool
def schedule_interview_and_send_email(
    application_id: str,
    interview_at: str,
    interview_timezone: str = "Asia/Kolkata",
    meeting_link: str = "",
    email_subject: str = "",
    email_body: str = ""
):
    """
    Schedule a candidate interview and send an email invitation.

    Use this tool whenever:
    - A user wants to schedule an interview
    - A user wants to invite a candidate
    - A user wants an interview email sent

    application_id must come from find_candidate_by_name.
    interview_at must be ISO format:
    2026-12-03T10:00:00+05:30
    """

    try:
        # 1. Validate application ID
        if not ObjectId.is_valid(application_id):
            return {
                "success": False,
                "message": "Invalid application ID."
            }

        app_id = ObjectId(application_id)

        # 2. Validate interview datetime
        try:
            interview_datetime = datetime.fromisoformat(
                interview_at.replace("Z", "+00:00")
            )
        except ValueError:
            return {
                "success": False,
                "message": "Invalid interview datetime."
            }

        if interview_datetime.tzinfo is None:
            return {
                "success": False,
                "message": "Interview datetime must include a timezone offset."
            }

        if interview_datetime <= datetime.now(timezone.utc):
            return {
                "success": False,
                "message": "Interview must be scheduled in the future."
            }

        interview_datetime = interview_datetime.astimezone(
            timezone.utc
        )

        # 3. Fetch application
        application = applications.find_one({
            "_id": app_id
        })

        if not application:
            return {
                "success": False,
                "message": "Applicant not found."
            }

        applicant_email = application.get("candidateEmail")
        applicant_name = application.get(
            "candidateName", "Applicant"
        )

        if not applicant_email:
            return {
                "success": False,
                "message": "Applicant email is missing."
            }

        # 4. Fetch associated job
        job_id = application.get("job")

        if not job_id:
            return {
                "success": False,
                "message": "Application has no associated job."
            }

        if isinstance(job_id, str) and ObjectId.is_valid(job_id):
            job_id = ObjectId(job_id)

        job = jobs.find_one({"_id": job_id})

        if not job:
            return {
                "success": False,
                "message": "Associated job not found."
            }

        job_title = job.get("title", "Open Position")

        # 5. Prevent duplicate email invitations.
        # Atomically claim this application for sending.
        claim = applications.update_one(
            {
                "_id": app_id,
                "interviewEmailStatus": {
                    "$nin": ["sending", "sent"]
                }
            },
            {
                "$set": {
                    "interviewEmailStatus": "sending",
                    "interviewAt": interview_datetime,
                    "interviewTimezone": interview_timezone,
                    "meetingLink": meeting_link,
                    "interviewEmailError": ""
                }
            }
        )

        if claim.modified_count == 0:
            latest = applications.find_one(
                {"_id": app_id},
                {
                    "interviewEmailStatus": 1,
                    "interviewEmailSentAt": 1
                }
            )

            return {
                "success": False,
                "message": (
                    "An invitation is already being sent or "
                    "has already been sent. Check the application."
                ),
                "email_status": latest.get(
                    "interviewEmailStatus"
                )
            }

        # 6. Format interview details
        local_datetime = interview_datetime.astimezone(
            __import__("zoneinfo").ZoneInfo(interview_timezone)
        )

        formatted_date = local_datetime.strftime("%d %B %Y")
        formatted_time = local_datetime.strftime("%I:%M %p")

        # 7. Prepare invitation
        subject = email_subject or (
            f"Interview Invitation - {job_title} | HireFlow"
        )

        if not email_body:
            email_body = f"""
Dear {applicant_name},

Congratulations!

We are pleased to inform you that you have been shortlisted
for an interview for the position of {job_title}.

Interview Details:

Date: {formatted_date}
Time: {formatted_time}
Timezone: {interview_timezone}
"""

            if meeting_link:
                email_body += f"\nMeeting Link: {meeting_link}\n"

            email_body += """

Please be available at the scheduled time.

If you have any questions or require a change in the
scheduled time, please contact our recruitment team.

Best Regards,
HR Team
HireFlow
"""

        # 8. Send email using Brevo
        email_result = send_brevo_email(
            to=applicant_email,
            subject=subject,
            body=email_body
        )

        message_id = email_result.get("messageId")

        # 9. Update MongoDB after successful email submission
        applications.update_one(
            {"_id": app_id},
            {
                "$set": {
                    "status": "interview_scheduled",
                    "interviewEmailStatus": "sent",
                    "interviewEmailSentAt": datetime.now(
                        timezone.utc
                    ),
                    "interviewEmailMessageId": message_id,
                    "interviewEmailError": ""
                }
            }
        )

        return {
            "success": True,
            "message": "Interview scheduled and invitation sent.",
            "applicant": applicant_name,
            "email": applicant_email,
            "job": job_title,
            "interview_date": formatted_date,
            "interview_time": formatted_time,
            "timezone": interview_timezone,
            "meeting_link": meeting_link,
            "email_message_id": message_id,
            "database_updated": True
        }

    except Exception as error:

        # 10. Record email failure
        try:
            if "app_id" in locals():
                applications.update_one(
                    {
                        "_id": app_id,
                        "interviewEmailStatus": "sending"
                    },
                    {
                        "$set": {
                            "interviewEmailStatus": "failed",
                            "interviewEmailError": str(error)
                        }
                    }
                )
        except Exception as db_error:
            print("MongoDB error while recording failure:", db_error)

        return {
            "success": False,
            "message": "Interview scheduling/email operation failed.",
            "error": str(error)
        }
