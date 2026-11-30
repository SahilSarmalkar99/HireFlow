import os
from dotenv import load_dotenv
load_dotenv()
AGENT_API_KEY = os.getenv("AGENT_API_KEY", "")
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "5"))
