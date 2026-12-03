# HireFlow assistant guardrails

The chat assistant is intentionally limited to HireFlow recruitment workflows. It has three read-only tools: hiring summary, open-job listing, and candidate lookup. Arbitrary MongoDB queries, updates, deletes, and direct interview-email sending are not exposed to the model. Interview scheduling and email delivery remain in the authenticated recruiter dashboard, where a human explicitly confirms the action.

The graph has a strict system policy, a deterministic topic gate, bounded message length, bounded LangGraph recursion, Groq request timeouts, tool-error handling, CORS origin allowlisting, and a lightweight per-IP request limit.

## Production scaling notes

- The current `MemorySaver` is process-local and ephemeral. It is suitable for a single agent instance or development, not multi-replica production. Before horizontal scaling, replace it with a durable LangGraph checkpointer (MongoDB/PostgreSQL/Redis-compatible implementation) and add TTL cleanup for abandoned sessions.
- The built-in rate limiter is process-local. Use a shared Redis-backed limiter behind a trusted reverse proxy for multi-instance deployments.
- Restrict `CHATBOT_CORS_ORIGINS` to exact deployed frontend origins. CORS is not authentication; put the chat route behind authenticated backend proxying or a verified user-token mechanism before exposing sensitive recruiter data publicly.
- Keep the agent API key, Groq key, MongoDB URI and mail credentials in the hosting provider's secret store. Never put them in `VITE_*` frontend variables.
- The assistant is decision support only. A recruiter must review all candidate-fit assessments and approve every state-changing operation.
