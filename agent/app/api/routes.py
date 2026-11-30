import json
import hmac
from fastapi import APIRouter, UploadFile, File, Form, Header, HTTPException
from app.core.config import AGENT_API_KEY, MAX_UPLOAD_MB
from app.schemas import JobInput
from app.services.resume_parser import extract_text
from app.services.scoring import score_resume

router = APIRouter()

@router.post("/evaluate")
async def evaluate_resume(
    resume: UploadFile = File(...),
    job: str = Form(...),
    x_agent_api_key: str | None = Header(default=None)
):
    if AGENT_API_KEY and not hmac.compare_digest(x_agent_api_key or "", AGENT_API_KEY):
        raise HTTPException(status_code=401, detail="Unauthorized agent request.")
    content = await resume.read()
    if len(content) > MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Resume exceeds upload size limit.")
    try:
        job_data = JobInput.model_validate(json.loads(job))
        text = extract_text(resume.filename or "resume.pdf", content)
        if len(text.strip()) < 40:
            raise ValueError("Not enough readable text. Scanned PDFs may require OCR.")
        result = score_resume(text, job_data)
        return result
    except (ValueError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=422, detail=str(exc))
