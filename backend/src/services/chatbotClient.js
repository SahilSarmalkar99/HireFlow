const AGENT_URL = (process.env.AGENT_API_URL || process.env.AGENT_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

async function agentRequest(path, payload) {
  if (!process.env.AGENT_API_KEY) {
    const error = new Error("Chat assistant is not configured.");
    error.status = 503;
    throw error;
  }

  let response;
  try {
    response = await fetch(`${AGENT_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Agent-API-Key": process.env.AGENT_API_KEY,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(90000),
    });
  } catch (cause) {
    const error = new Error("The AI assistant is temporarily unavailable. Please try again.");
    error.status = 503;
    error.cause = cause;
    throw error;
  }

  const data = await response.json().catch(() => ({}));

if (!response.ok) {
    const error = new Error(
        data.detail ||
        data.message ||
        "The AI assistant could not process this request."
    );

    error.status = response.status;
    throw error;
}

return data;
}

export function sendChatMessage(sessionId, message, recruiterId) {
  return agentRequest("/chatbot/chat", { session_id: sessionId, recruiter_id: recruiterId, message });
}

export function resetChatSession(sessionId) {
  return agentRequest("/chatbot/reset", { session_id: sessionId });
}
