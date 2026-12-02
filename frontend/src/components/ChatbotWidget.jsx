
import { useState, useRef, useEffect } from "react";
import {
  Bot,
  X,
  Send,
  RotateCcw,
  ExternalLink,
  LoaderCircle,
  User,
  AlertCircle,
  Sparkles,
  MessageCircle,
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const AGENT_URL = (
  // import.meta.env.VITE_AGENT_URL || "http://localhost:8000"
  import.meta.env.VITE_AGENT_URL || "https://hireflow-agent-33qu.onrender.com"
).replace(/\/$/, "");

const createSessionId = () =>
  `hf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const INITIAL_MESSAGE = {
  role: "assistant",
  content: `Hello! I'm your **HireFlow AI assistant**.

I can help you with:
- Reviewing candidate applications.
- Finding candidate information.
- Analyzing recruitment data.
- Scheduling interviews.
- Managing your hiring workflow.

What would you like to do today?`,
};

function MessageContent({ content }) {
  return (
    <div className="min-w-0 break-words text-[13px] leading-7 text-[#d9dce2]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mb-3 mt-4 text-lg font-bold tracking-tight text-[#f4f5f7] first:mt-0">
              {children}
            </h1>
          ),

          h2: ({ children }) => (
            <h2 className="mb-2 mt-4 border-b border-[#383d47] pb-2 text-base font-bold text-[#f4cf45] first:mt-0">
              {children}
            </h2>
          ),

          h3: ({ children }) => (
            <h3 className="mb-2 mt-3 text-sm font-bold text-[#f4f5f7]">
              {children}
            </h3>
          ),

          p: ({ children }) => (
            <p className="mb-3 last:mb-0">{children}</p>
          ),

          strong: ({ children }) => (
            <strong className="font-bold text-white">{children}</strong>
          ),

          em: ({ children }) => (
            <em className="text-[#f4cf45]">{children}</em>
          ),

          ul: ({ children }) => (
            <ul className="mb-3 ml-5 list-disc space-y-1 marker:text-[#f4cf45]">
              {children}
            </ul>
          ),

          ol: ({ children }) => (
            <ol className="mb-3 ml-5 list-decimal space-y-1 marker:font-bold marker:text-[#f4cf45]">
              {children}
            </ol>
          ),

          li: ({ children }) => (
            <li className="pl-1">{children}</li>
          ),

          table: ({ children }) => (
            <div className="my-3 max-w-full overflow-x-auto rounded-xl border border-[#3a3f49]">
              <table className="w-full min-w-[420px] border-collapse text-left text-xs">
                {children}
              </table>
            </div>
          ),

          thead: ({ children }) => (
            <thead className="bg-[#30343d] text-[#f4cf45]">
              {children}
            </thead>
          ),

          tbody: ({ children }) => (
            <tbody className="divide-y divide-[#343943]">
              {children}
            </tbody>
          ),

          tr: ({ children }) => (
            <tr className="transition-colors hover:bg-[#30343d]/50">
              {children}
            </tr>
          ),

          th: ({ children }) => (
            <th className="whitespace-nowrap px-3 py-3 font-bold">
              {children}
            </th>
          ),

          td: ({ children }) => (
            <td className="whitespace-nowrap px-3 py-3 text-[#d9dce2]">
              {children}
            </td>
          ),

          blockquote: ({ children }) => (
            <blockquote className="my-3 rounded-r-lg border-l-4 border-[#f4cf45] bg-[#30343d] px-3 py-2 text-[#c4c8d0]">
              {children}
            </blockquote>
          ),

          code: ({ children, className }) => (
            <code
              className={
                className
                  ? "font-mono text-xs text-[#f4cf45]"
                  : "rounded-md border border-[#424753] bg-[#111318] px-1.5 py-0.5 font-mono text-xs text-[#f4cf45]"
              }
            >
              {children}
            </code>
          ),

          pre: ({ children }) => (
            <pre className="my-3 max-w-full overflow-x-auto rounded-xl border border-[#3a3f49] bg-[#111318] p-4 text-xs leading-6 text-[#e5e7eb]">
              {children}
            </pre>
          ),

          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#f4cf45] underline decoration-[#f4cf45]/40 underline-offset-4 hover:text-white"
            >
              {children}
            </a>
          ),

          hr: () => (
            <hr className="my-4 border-[#383d47]" />
          ),
        }}
      >
        {content || "No response content available."}
      </ReactMarkdown>
    </div>
  );
}

function Avatar({ role }) {
  const isUser = role === "user";

  return (
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
        isUser
          ? "border-[#424752] bg-[#30343d] text-[#d9dce2]"
          : "border-[#f4cf45]/30 bg-[#f4cf45] text-[#171717] shadow-[0_4px_15px_rgba(244,207,69,0.12)]"
      }`}
    >
      {isUser ? <User size={17} /> : <Bot size={19} />}
    </div>
  );
}

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [message, setMessage] = useState("");
  const [sessionId, setSessionId] = useState(createSessionId);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, sending, error]);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  async function sendMessage(e) {
    e.preventDefault();

    const text = message.trim();

    if (!text || sending) return;

    setMessages((current) => [
      ...current,
      { role: "user", content: text },
    ]);

    setMessage("");
    setSending(true);
    setError("");

    try {
      const response = await fetch(`${AGENT_URL}/chatbot/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          session_id: sessionId,
          message: text,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Chatbot request failed"
        );
      }

      const reply =
        typeof data.reply === "string"
          ? data.reply
          : JSON.stringify(data.reply ?? "No response received.");

      setMessages((current) => [
        ...current,
        { role: "assistant", content: reply },
      ]);
    } catch (err) {
      setError(
        `${err.message}. Please check your agent connection and try again.`
      );
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  async function resetChat() {
    if (sending) return;

    try {
      await fetch(`${AGENT_URL}/chatbot/reset`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          session_id: sessionId,
        }),
      });
    } catch {
      // Reset the local conversation even if the API is unavailable.
    }

    setSessionId(createSessionId());
    setMessages([
      {
        role: "assistant",
        content: "A new conversation has started. How can I help you?",
      },
    ]);
    setMessage("");
    setError("");
  }

  return (
    <>
      {/* Floating launcher */}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close HireFlow assistant" : "Open HireFlow assistant"}
        className="fixed bottom-6 right-6 z-[81] grid h-14 w-14 place-items-center rounded-2xl border border-[#f4cf45] bg-[#f4cf45] text-[#171717] shadow-[0_8px_30px_rgba(0,0,0,0.4)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_35px_rgba(244,207,69,0.2)] active:translate-y-0 sm:bottom-7 sm:right-7 sm:h-16 sm:w-16"
      >
        {open ? <X size={25} /> : <MessageCircle size={27} />}
      </button>

      {/* Chat window */}
      {open && (
        <section
          aria-label="HireFlow AI chat"
          className="fixed bottom-24 right-3 z-[80] flex h-[min(680px,calc(100dvh-120px))] w-[calc(100vw-24px)] max-w-[440px] flex-col overflow-hidden rounded-2xl border border-[#393e48] bg-[#191c22] text-[#f4f5f7] shadow-[0_24px_80px_rgba(0,0,0,0.6)] sm:bottom-28 sm:right-7 sm:w-[440px]"
        >
          {/* Header */}
          <header className="relative flex shrink-0 items-center justify-between border-b border-[#343943] bg-[#202329] px-4 py-4 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#f4cf45]/30 bg-[#f4cf45] text-[#171717]">
                <Bot size={23} />
              </div>

              <div className="min-w-0">
                <h2 className="truncate font-['Space_Grotesk'] text-sm font-bold tracking-tight text-white sm:text-base">
                  HireFlow Agent
                </h2>

                <div className="mt-1 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#f4cf45]" />
                  <p className="text-[10px] font-medium text-[#9ba1ad]">
                    AI Recruitment Assistant
                  </p>
                </div>
              </div>
            </div>

            <div className="ml-2 flex shrink-0 items-center gap-1">
              <button
                type="button"
                title="Reset conversation"
                onClick={resetChat}
                disabled={sending}
                className="grid h-9 w-9 place-items-center rounded-lg border border-[#393e48] bg-[#292d35] text-[#c4c8d0] transition hover:border-[#f4cf45] hover:text-[#f4cf45] disabled:opacity-40"
              >
                <RotateCcw size={16} />
              </button>

              <button
                type="button"
                title="API documentation"
                onClick={() =>
                  window.open(
                    `${AGENT_URL}/docs`,
                    "_blank",
                    "noopener,noreferrer"
                  )
                }
                className="grid h-9 w-9 place-items-center rounded-lg border border-[#393e48] bg-[#292d35] text-[#c4c8d0] transition hover:border-[#f4cf45] hover:text-[#f4cf45]"
              >
                <ExternalLink size={16} />
              </button>

              <button
                type="button"
                title="Close chatbot"
                onClick={() => setOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-lg border border-[#393e48] bg-[#292d35] text-[#c4c8d0] transition hover:border-[#f4cf45] hover:text-[#f4cf45]"
              >
                <X size={18} />
              </button>
            </div>
          </header>

          {/* Assistant status */}
          <div className="flex shrink-0 items-center gap-2 border-b border-[#30343d] bg-[#1c1f25] px-4 py-2.5">
            <Sparkles size={13} className="text-[#f4cf45]" />
            <span className="text-[10px] font-semibold tracking-wide text-[#aeb4bf]">
              YOUR RECRUITMENT WORKSPACE
            </span>
            <span className="ml-auto rounded-full border border-[#f4cf45]/20 bg-[#f4cf45]/10 px-2 py-0.5 text-[9px] font-bold text-[#f4cf45]">
              AI POWERED
            </span>
          </div>

          {/* Messages */}
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain bg-[#14161b] px-3 py-5 sm:px-4">
            <div className="flex justify-center">
              <span className="rounded-full border border-[#343943] bg-[#202329] px-3 py-1 text-[9px] font-bold tracking-[0.18em] text-[#858c99]">
                H I R E F L O W
              </span>
            </div>

            {messages.map((item, index) => {
              const isUser = item.role === "user";

              return (
                <div
                  key={`${index}-${item.role}`}
                  className={`flex items-end gap-2.5 ${
                    isUser ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <Avatar role={item.role} />

                  <div
                    className={`min-w-0 max-w-[86%] overflow-hidden rounded-2xl px-3.5 py-3 shadow-sm sm:px-4 ${
                      isUser
                        ? "rounded-br-md border border-[#f4cf45] bg-[#f4cf45] text-[#171717]"
                        : "rounded-bl-md border border-[#363b45] bg-[#202329]"
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap break-words text-[13px] leading-6 text-[#171717]">
                        {item.content}
                      </p>
                    ) : (
                      <MessageContent content={item.content} />
                    )}
                  </div>
                </div>
              );
            })}

            {/* Loading indicator */}
            {sending && (
              <div className="flex items-end gap-2.5">
                <Avatar role="assistant" />

                <div className="flex items-center gap-2.5 rounded-2xl rounded-bl-md border border-[#363b45] bg-[#202329] px-4 py-3">
                  <LoaderCircle
                    size={16}
                    className="animate-spin text-[#f4cf45]"
                  />
                  <span className="text-xs font-medium text-[#aeb4bf]">
                    Analyzing your request...
                  </span>
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="mx-2 flex items-start gap-2 rounded-xl border border-[#713b43] bg-[#3b2227] p-3 text-xs leading-5 text-[#ffadb6]">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={sendMessage}
            className="shrink-0 border-t border-[#343943] bg-[#191c22] p-3 sm:p-4"
          >
            <div className="flex items-center gap-2 rounded-xl border border-[#3a3f49] bg-[#111318] p-1.5 transition focus-within:border-[#f4cf45] focus-within:ring-2 focus-within:ring-[#f4cf45]/10">
              <input
                ref={inputRef}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask HireFlow anything..."
                disabled={sending}
                autoComplete="off"
                className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2.5 text-[13px] text-white outline-none placeholder:text-[#777e8b] focus:outline-none focus:ring-0 disabled:opacity-50"
              />

              <button
                type="submit"
                disabled={sending || !message.trim()}
                aria-label="Send message"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#f4cf45] bg-[#f4cf45] text-[#171717] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {sending ? (
                  <LoaderCircle size={18} className="animate-spin" />
                ) : (
                  <Send size={17} />
                )}
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between px-1">
              <p className="text-[10px] text-[#777e8b]">
                Powered by HireFlow AI
              </p>

              <button
                type="button"
                onClick={resetChat}
                disabled={sending}
                className="flex items-center gap-1.5 text-[10px] font-semibold text-[#9299a5] transition hover:text-[#f4cf45] disabled:opacity-40"
              >
                <RotateCcw size={11} />
                Reset conversation
              </button>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
