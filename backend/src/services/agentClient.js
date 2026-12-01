export async function analyzeCandidate({ resumeText, job }) {
  const base = process.env.AGENT_API_URL || "https://hireflow-agent-33qu.onrender.com";
  const response = await fetch(`${base}/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Agent-API-Key": process.env.AGENT_API_KEY || ""
    },
    body: JSON.stringify({
      resume_text: resumeText,
      job_description: job.description,
      job_title: job.title,
      required_skills: job.requiredSkills || [],
      experience_required: job.experience || ""
    }),
    signal: AbortSignal.timeout(120000)
  });
  if (!response.ok) throw new Error(`Agent returned ${response.status}: ${(await response.text()).slice(0, 500)}`);
  return response.json();
}
