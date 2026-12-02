# LangGraph + LangChain + Groq Recruitment Agent

A standalone Python agent service. LangGraph controls a multi-node workflow;
LangChain's `ChatGroq` connects the graph nodes to a Groq-hosted language model.

## Graph architecture

```text
START
  |
  v
[extract_job_requirements]
  |  LangChain structured output -> JobRequirements
  v
[evaluate_candidate]
  |  LangChain structured output -> CandidateEvaluation
  v
[validate_score]
  |  clamp score to 0..10; enforce human review
  v
[format_result]
  |
  v
 END
```

### Nodes

1. `extract_job_requirements`: extracts required/preferred skills, experience,
   education and responsibilities from the JD.
2. `evaluate_candidate`: compares resume evidence with the extracted requirements.
3. `validate_score`: validates the score range and keeps human review mandatory.
4. `format_result`: returns a consistent API response with graph execution trace.

The graph is defined in `app/graph.py`; node implementations are in `app/nodes.py`;
shared graph state is in `app/state.py`.

## Setup

Python 3.10 or newer is recommended.

### Windows PowerShell

```powershell
py -m venv .venv
.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

### Linux / macOS

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Set `GROQ_API_KEY` in `.env`. Create a key at https://console.groq.com/keys.
Check your Groq Console for currently supported model IDs and update `GROQ_MODEL`
if needed.

## Run the API

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

- Swagger docs: http://localhost:8000/docs
- Health check: http://localhost:8000/health

## API endpoints

### POST `/analyze`

JSON request:

```json
{
  "resume_text": "Resume text with at least 30 characters...",
  "job_description": "Job description with at least 30 characters..."
}
```

### POST `/analyze-file`

Multipart form data:
- `resume`: PDF, DOCX or TXT
- `job_description`: job description text

Example:

```bash
curl -X POST http://localhost:8000/analyze-file \\
  -F "resume=@candidate_resume.pdf" \\
  -F "job_description=We need a Python developer with FastAPI and SQL experience."
```

Response structure:

```json
{
  "job_requirements": {
    "required_skills": ["Python", "FastAPI"],
    "preferred_skills": ["Docker"],
    "minimum_experience_years": 2,
    "education_requirements": [],
    "key_responsibilities": ["Build APIs"]
  },
  "evaluation": {
    "score": 8.2,
    "recommendation": "Strong match",
    "matching_skills": ["Python", "FastAPI"],
    "partially_matching_skills": ["SQL"],
    "missing_skills": ["Docker"],
    "relevant_experience": "Evidence summary",
    "education_relevance": "Evidence summary",
    "strengths": ["Relevant API development"],
    "concerns": ["Docker experience not demonstrated"],
    "explanation": "Evidence-based comparison",
    "review_required": true
  },
  "workflow": [
    "extract_job_requirements",
    "evaluate_candidate",
    "validate_score_and_require_human_review",
    "format_final_response"
  ],
  "review_required": true
}
```

The sample response is illustrative only.

## Call from Node.js

Keep the Groq key and agent service private behind your backend. Your Node backend
can send extracted resume text and JD to `/analyze`:

```js
const response = await fetch("http://localhost:8000/analyze", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    resume_text: extractedResumeText,
    job_description: jobDescription
  })
});

if (!response.ok) {
  throw new Error(`Agent error ${response.status}: ${await response.text()}`);
}

const analysis = await response.json();
// Example business rule: send for recruiter review when score > 8.
// Do not auto-reject candidates based on this score.
if (analysis.evaluation.score > 8) {
  // Notify recruiter; recruiter makes the decision.
}
```

## Important hiring and security notes

- The score is an evidence-based job-relevance estimate, not a probability of
  being hired and not a final hiring decision.
- Do not infer or score protected/sensitive characteristics. Human review is
  mandatory; do not use a single model score as the sole reason to reject.
- Obtain appropriate candidate notice/consent and a lawful basis before
  processing or sending resumes to Groq.
- Keep `.env` out of Git and never expose the Groq key to React.
- CORS is not authentication. Add service-to-service authentication, HTTPS,
  rate limits, malware scanning, private storage, privacy-safe logs and a
  retention/deletion policy before production.
- This ZIP contains only the Python agent. It does not include the Node backend,
  MongoDB, email notifications, interview scheduling or resume storage/deletion.
