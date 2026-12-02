import { useState } from "react";
import { Bot, X, Send, RotateCcw, ExternalLink, LoaderCircle } from "lucide-react";

// const AGENT_URL = (import.meta.env.VITE_AGENT_URL || "http://localhost:8000").replace(/\/$/, "");
const AGENT_URL = (import.meta.env.VITE_AGENT_URL || "https://hireflow-agent-33qu.onrender.com").replace(/\/$/, "");

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ role: "assistant", content: "Hi! I'm the HireFlow assistant. The chatbot service is connected and ready for your agent logic." }]);
  const [message, setMessage] = useState("");
  const [sessionId, setSessionId] = useState(() => `hf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(e) {
    e.preventDefault();
    const text = message.trim();
    if (!text || sending) return;
    setMessages(current => [...current, { role: "user", content: text }]);
    setMessage(""); setSending(true); setError("");
    try {
      const response = await fetch(`${AGENT_URL}/chatbot/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session_id: sessionId, message: text }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Chatbot request failed");
      setMessages(current => [...current, { role: "assistant", content: data.reply || "I couldn't generate a response." }]);
    } catch (err) { setError(`${err.message}. Check VITE_AGENT_URL and the agent service.`); }
    finally { setSending(false); }
  }

  async function resetChat() {
    try {
      await fetch(`${AGENT_URL}/chatbot/reset`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session_id: sessionId }) });
    } catch { /* A new session still resets the local conversation if the API is offline. */ }
    const next = `hf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setSessionId(next);
    setMessages([{ role: "assistant", content: "New conversation started. How can I help?" }]);
    setError("");
  }

  return <>
    <button onClick={() => setOpen(value => !value)} aria-label="Open HireFlow AI assistant" className="fixed bottom-5 right-5 z-40 grid h-16 w-16 place-items-center rounded-2xl border-2 border-black bg-[#b8f36b] text-black shadow-[5px_5px_0_#111] transition hover:-translate-y-1 hover:shadow-[7px_7px_0_#111] lg:bottom-7 lg:right-7"><Bot size={29}/></button>
    {open && <section className="fixed bottom-24 right-3 z-50 flex h-[min(650px,calc(100dvh-8rem))] w-[min(390px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border-2 border-black bg-[#fffdf5] shadow-[7px_7px_0_#111] sm:right-6">
      <header className="flex items-center justify-between border-b-2 border-black bg-[#f7d84a] p-4"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border-2 border-black bg-white"><Bot/></span><div><p className="font-black">HireFlow Agent</p><p className="text-xs font-semibold">Recruitment assistant</p></div></div><div className="flex items-center gap-1"><button title="Reset conversation" onClick={resetChat} className="rounded-lg border-2 border-black bg-white p-2"><RotateCcw size={16}/></button><button title="Open agent API docs" onClick={() => window.open(`${AGENT_URL}/docs`, "_blank", "noopener,noreferrer")} className="rounded-lg border-2 border-black bg-white p-2"><ExternalLink size={16}/></button><button title="Close" onClick={() => setOpen(false)} className="rounded-lg border-2 border-black bg-white p-2"><X size={16}/></button></div></header>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">{messages.map((item, index) => <div key={index} className={`max-w-[88%] whitespace-pre-wrap break-words rounded-xl border-2 border-black p-3 text-sm ${item.role === "user" ? "ml-auto bg-[#b8f36b] font-semibold" : "bg-white"}`}>{item.content}</div>)}{sending && <div className="flex items-center gap-2 text-xs font-bold"><LoaderCircle className="animate-spin" size={15}/> Thinking…</div>}{error && <p className="rounded-lg border-2 border-black bg-[#ff9b91] p-2 text-xs font-semibold">{error}</p>}</div>
      <form onSubmit={sendMessage} className="flex gap-2 border-t-2 border-black p-3"><input value={message} onChange={e => setMessage(e.target.value)} placeholder="Ask the agent…" className="min-w-0 flex-1 rounded-xl border-2 border-black bg-white px-3 py-3 text-sm outline-none"/><button disabled={sending || !message.trim()} className="grid w-12 shrink-0 place-items-center rounded-xl border-2 border-black bg-[#b8f36b] disabled:opacity-50"><Send size={18}/></button></form>
      <footer className="flex items-center justify-between px-4 pb-3 text-[10px] font-bold text-slate-500"><span>Connected to your Agent API</span><button onClick={resetChat} className="underline">Reset chat</button></footer>
    </section>}
  </>;
}
