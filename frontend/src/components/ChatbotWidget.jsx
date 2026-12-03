
import { useState, useRef, useEffect } from "react";
import {
  X,
  Send,
  RotateCcw,
  LoaderCircle,
  User,
  AlertCircle,
  Sparkles,
  MessageCircle,
  CheckCircle2,
  XCircle,
  ShieldCheck,
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import api from "../api";

// --------------------------------------------------
// SESSION
// --------------------------------------------------

const createSessionId = () =>
  `hf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const INITIAL_MESSAGE = {
  role: "assistant",
  content: `Hello! I'm your **HireFlow AI assistant**.

I can help with candidates, applications, job postings, hiring metrics and interview preparation.

I can retrieve live hiring data, search candidates and jobs, and prepare candidate emails. You review and approve every email before it is sent.

What would you like to work on today?`,
};

// --------------------------------------------------
// MARKDOWN MESSAGE CONTENT
// --------------------------------------------------

function MessageContent({ content }) {
  return (
    <div className="min-w-0 break-words text-[13px] leading-6 text-[#394150]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mb-3 mt-4 text-lg font-bold tracking-tight text-[#1e2632] first:mt-0">
              {children}
            </h1>
          ),

          h2: ({ children }) => (
            <h2 className="mb-2 mt-4 border-b border-gray-200 pb-2 text-base font-bold text-[#967900] first:mt-0">
              {children}
            </h2>
          ),

          h3: ({ children }) => (
            <h3 className="mb-2 mt-3 text-sm font-bold text-[#1e2632]">
              {children}
            </h3>
          ),

          p: ({ children }) => (
            <p className="mb-3 last:mb-0">{children}</p>
          ),

          strong: ({ children }) => (
            <strong className="font-bold text-[#1e2632]">
              {children}
            </strong>
          ),

          em: ({ children }) => (
            <em className="text-[#967900]">{children}</em>
          ),

          ul: ({ children }) => (
            <ul className="mb-3 ml-5 list-disc space-y-1 marker:text-[#b18c12]">
              {children}
            </ul>
          ),

          ol: ({ children }) => (
            <ol className="mb-3 ml-5 list-decimal space-y-1 marker:font-bold marker:text-[#b18c12]">
              {children}
            </ol>
          ),

          li: ({ children }) => (
            <li className="pl-1">{children}</li>
          ),

          table: ({ children }) => (
            <div className="my-3 max-w-full overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full min-w-[420px] border-collapse text-left text-xs">
                {children}
              </table>
            </div>
          ),

          thead: ({ children }) => (
            <thead className="bg-[#f5f6f7] text-[#1e2632]">
              {children}
            </thead>
          ),

          tbody: ({ children }) => (
            <tbody className="divide-y divide-gray-100">
              {children}
            </tbody>
          ),

          tr: ({ children }) => (
            <tr className="transition-colors hover:bg-gray-50">
              {children}
            </tr>
          ),

          th: ({ children }) => (
            <th className="whitespace-nowrap px-3 py-3 font-bold">
              {children}
            </th>
          ),

          td: ({ children }) => (
            <td className="whitespace-nowrap px-3 py-3 text-gray-700">
              {children}
            </td>
          ),

          blockquote: ({ children }) => (
            <blockquote className="my-3 rounded-r-lg border-l-4 border-[#e4c33c] bg-[#fffbea] px-3 py-2 text-gray-700">
              {children}
            </blockquote>
          ),

          code: ({ children, className }) => (
            <code
              className={
                className
                  ? "font-mono text-xs text-[#80630b]"
                  : "rounded-md border border-gray-200 bg-gray-100 px-1.5 py-0.5 font-mono text-xs text-[#80630b]"
              }
            >
              {children}
            </code>
          ),

          pre: ({ children }) => (
            <pre className="my-3 max-w-full overflow-x-auto rounded-xl border border-gray-200 bg-[#f5f6f7] p-4 text-xs leading-6 text-gray-800">
              {children}
            </pre>
          ),

          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#967400] underline decoration-[#d8b83d]/50 underline-offset-4 hover:text-[#1e2632]"
            >
              {children}
            </a>
          ),

          hr: () => (
            <hr className="my-4 border-gray-200" />
          ),
        }}
      >
        {content || "No response content available."}
      </ReactMarkdown>
    </div>
  );
}

// --------------------------------------------------
// AVATAR - STATIC, NO MASCOT ANIMATION
// --------------------------------------------------

function Avatar({ role }) {
  const isUser = role === "user";

  return (
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
        isUser
          ? "border-gray-200 bg-[#eef0f3] text-[#536071]"
          : "border-[#e8d46f] bg-[#f5d84e] text-[#1e2632]"
      }`}
    >
      {isUser ? (
        <User size={17} />
      ) : (
        <Sparkles size={18} />
      )}
    </div>
  );
}

// --------------------------------------------------
// MAIN CHATBOT COMPONENT
// --------------------------------------------------

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);

  const [messages, setMessages] = useState([
    INITIAL_MESSAGE,
  ]);

  const [message, setMessage] = useState("");

  const [sessionId, setSessionId] = useState(
    createSessionId
  );

  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // ------------------------------------------------
  // AUTO SCROLL
  // ------------------------------------------------

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, sending, error]);

  // ------------------------------------------------
  // INPUT FOCUS
  // ------------------------------------------------

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  // ------------------------------------------------
  // SEND MESSAGE
  // ------------------------------------------------

  async function sendMessage(e) {
    e.preventDefault();

    const text = message.trim();

    if (!text || sending) return;

    setMessages((current) => [
      ...current,
      {
        role: "user",
        content: text,
      },
    ]);

    setMessage("");
    setSending(true);
    setError("");

    try {
      const { data } = await api.post("/chatbot/chat", {
        session_id: sessionId,
        message: text,
      });

      const reply =
        typeof data.reply === "string"
          ? data.reply
          : JSON.stringify(
              data.reply ?? "No response received."
            );

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: reply,
          pendingAction: data.pending_action || null,
          actionStatus: data.pending_action?.status || null,
        },
      ]);
    } catch (err) {
      console.error("HireFlow chatbot error:", err);

      setError(
        `${err.response?.data?.message || err.message || "Chat request failed"}. Please try again.`
      );
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  async function approveAction(actionId, messageIndex) {
    if (sending) return;
    setSending(true);
    setError("");
    try {
      const { data } = await api.post(`/chatbot/actions/${actionId}/approve`);
      setMessages((current) => current.map((item, index) =>
        index === messageIndex ? { ...item, actionStatus: "sent", actionMessage: data.message } : item
      ));
    } catch (err) {
      const message = err.response?.data?.message || "Could not approve this action.";
      setMessages((current) => current.map((item, index) =>
        index === messageIndex ? { ...item, actionStatus: "failed", actionMessage: message } : item
      ));
      setError(message);
    } finally {
      setSending(false);
    }
  }

  async function rejectAction(actionId, messageIndex) {
    if (sending) return;
    setSending(true);
    setError("");
    try {
      const { data } = await api.post(`/chatbot/actions/${actionId}/reject`);
      setMessages((current) => current.map((item, index) =>
        index === messageIndex ? { ...item, actionStatus: "rejected", actionMessage: data.message } : item
      ));
    } catch (err) {
      setError(err.response?.data?.message || "Could not reject this draft.");
    } finally {
      setSending(false);
    }
  }

  // ------------------------------------------------
  // RESET CHAT
  // ------------------------------------------------

  async function resetChat() {
    if (sending) return;

    try {
      await api.post("/chatbot/reset", {
        session_id: sessionId,
      });
    } catch {
      // Reset the local conversation even if API is unavailable.
    }

    setSessionId(createSessionId());

    setMessages([
      {
        role: "assistant",
        content:
          "A new conversation has started. How can I help you?",
      },
    ]);

    setMessage("");
    setError("");
  }

  // ------------------------------------------------
  // UI
  // ------------------------------------------------

  return (
    <>
      {/* FLOATING LAUNCHER */}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={
          open
            ? "Close HireFlow assistant"
            : "Open HireFlow assistant"
        }
        className="fixed bottom-6 right-6 z-[81] grid h-14 w-14 place-items-center rounded-2xl border border-[#e4c33c] bg-[#f5d84e] text-[#1e2632] shadow-[0_6px_22px_rgba(30,38,50,0.18)] transition-all duration-200 hover:-translate-y-1 hover:bg-[#ebce37] hover:shadow-lg active:translate-y-0 sm:bottom-7 sm:right-7 sm:h-16 sm:w-16"
      >
        {open ? (
          <X size={25} />
        ) : (
          <MessageCircle size={27} />
        )}
      </button>

      {/* CHAT WINDOW */}

      {open && (
        <section
          aria-label="HireFlow AI chat"
          className="fixed bottom-24 right-3 z-[80] flex h-[min(680px,calc(100dvh-120px))] w-[calc(100vw-24px)] max-w-[440px] flex-col overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white text-[#1e2632] shadow-[0_18px_60px_rgba(30,38,50,0.15)] sm:bottom-28 sm:right-7 sm:w-[440px]"
        >

          {/* HEADER */}

          <header className="relative flex shrink-0 items-center justify-between border-b border-[#eee9d9] bg-[#fffdf5] px-4 py-4 sm:px-5">

            <div className="flex min-w-0 items-center gap-3">

              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#e8d46f] bg-[#f5d84e]">
                <Sparkles
                  size={23}
                  className="text-[#1e2632]"
                />
              </div>

              <div className="min-w-0">

                <h2 className="truncate font-['Space_Grotesk'] text-sm font-bold tracking-tight text-[#1e2632] sm:text-base">
                  HireFlow Agent
                </h2>

                <div className="mt-1 flex items-center gap-1.5">

                  <span className="h-2 w-2 rounded-full bg-green-500" />

                  <p className="text-[10px] font-medium text-gray-500">
                    AI Recruitment Assistant
                  </p>

                </div>
              </div>
            </div>

            {/* HEADER ACTIONS */}

            <div className="ml-2 flex shrink-0 items-center gap-1">

              <button
                type="button"
                title="Reset conversation"
                onClick={resetChat}
                disabled={sending}
                className="grid h-9 w-9 place-items-center rounded-lg border border-gray-200 bg-white text-gray-600 transition hover:border-[#e4c33c] hover:bg-[#fffbea] disabled:opacity-40"
              >
                <RotateCcw size={16} />
              </button>

              <button
                type="button"
                title="Close chatbot"
                onClick={() => setOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-lg border border-gray-200 bg-white text-gray-600 transition hover:bg-gray-100"
              >
                <X size={18} />
              </button>

            </div>
          </header>

          {/* ASSISTANT STATUS */}

          <div className="flex shrink-0 items-center gap-2 border-b border-gray-100 bg-white px-4 py-2.5">

            <Sparkles
              size={13}
              className="text-[#a48618]"
            />

            <span className="text-[10px] font-semibold tracking-wide text-gray-600">
              RECRUITER AGENT · HUMAN APPROVAL FOR ACTIONS
            </span>

            <span className="ml-auto rounded-full border border-[#eadb9b] bg-[#fff8d9] px-2 py-0.5 text-[9px] font-bold text-[#80630b]">
              AI POWERED
            </span>

          </div>

          {/* MESSAGES */}

          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain bg-[#fafafa] px-3 py-5 sm:px-4">

            {/* BRAND LABEL */}

            <div className="flex justify-center">

              <span className="rounded-full border border-gray-200 bg-white px-3 py-1 text-[9px] font-bold tracking-[0.18em] text-[#8a929e]">
                H I R E F L O W
              </span>

            </div>

            {/* MESSAGE LIST */}

            {messages.map((item, index) => {
              const isUser = item.role === "user";

              return (
                <div
                  key={`${index}-${item.role}`}
                  className={`flex items-end gap-2.5 ${
                    isUser
                      ? "flex-row-reverse"
                      : "flex-row"
                  }`}
                >

                  <Avatar role={item.role} />

                  <div
                    className={`min-w-0 max-w-[86%] overflow-hidden rounded-2xl px-3.5 py-3 shadow-sm sm:px-4 ${
                      isUser
                        ? "rounded-br-md border border-[#e9d36d] bg-[#fff4bd] text-[#1e2632]"
                        : "rounded-bl-md border border-[#e7e9ed] bg-white"
                    }`}
                  >

                    {isUser ? (
                      <p className="whitespace-pre-wrap break-words text-[13px] leading-6 text-[#1e2632]">
                        {item.content}
                      </p>
                    ) : (
                      <>
                        <MessageContent content={item.content} />
                        {item.pendingAction && (
                          <div className="mt-4 w-full min-w-0 rounded-xl border border-[#e6dcae] bg-[#fffdf4] p-3 text-left">
                            <div className="mb-2 flex items-center gap-2 text-xs font-bold text-[#435b4d]">
                              <ShieldCheck size={15} />
                              HUMAN APPROVAL REQUIRED
                            </div>
                            <p className="text-xs text-[#68746d]">To: <strong className="break-all text-[#263b35]">{item.pendingAction.recipient}</strong></p>
                            <p className="mt-1 text-xs text-[#68746d]">Subject: <strong className="text-[#263b35]">{item.pendingAction.subject}</strong></p>
                            <div className="mt-2 max-h-36 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#e7e9df] bg-white p-3 text-xs leading-5 text-[#39483f]">{item.pendingAction.body}</div>
                            {item.actionStatus === "sent" ? (
                              <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-700"><CheckCircle2 size={15}/>{item.actionMessage || "Email sent."}</p>
                            ) : item.actionStatus === "rejected" ? (
                              <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-slate-500"><XCircle size={15}/>Draft rejected. Nothing was sent.</p>
                            ) : item.actionStatus === "failed" ? (
                              <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-rose-700"><AlertCircle size={15}/>{item.actionMessage || "Email delivery failed. Check the mail service before creating a new draft."}</p>
                            ) : (
                              <div className="mt-3 flex flex-wrap gap-2">
                                <button type="button" disabled={sending} onClick={() => approveAction(item.pendingAction.id, index)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#2e5142] px-3 py-2 text-xs font-bold text-white hover:bg-[#263f34] disabled:opacity-50"><CheckCircle2 size={14}/> Approve &amp; Send</button>
                                <button type="button" disabled={sending} onClick={() => rejectAction(item.pendingAction.id, index)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#d9dfda] bg-white px-3 py-2 text-xs font-semibold text-[#5b665f] hover:bg-[#f4f6f3] disabled:opacity-50"><XCircle size={14}/> Reject</button>
                              </div>
                            )}
                            <p className="mt-2 text-[10px] leading-4 text-[#8b948e]">No email is sent until you approve. Verify the recipient and message before proceeding.</p>
                          </div>
                        )}
                      </>
                    )}

                  </div>
                </div>
              );
            })}

            {/* LOADING INDICATOR */}

            {sending && (
              <div className="flex items-end gap-2.5">

                <Avatar role="assistant" />

                <div className="flex items-center gap-2.5 rounded-2xl rounded-bl-md border border-[#e7e9ed] bg-white px-4 py-3 shadow-sm">

                  <LoaderCircle
                    size={16}
                    className="animate-spin text-[#a48618]"
                  />

                  <span className="text-xs font-medium text-[#687180]">
                    Analyzing your request...
                  </span>

                </div>
              </div>
            )}

            {/* ERROR */}

            {error && (
              <div className="mx-2 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700">

                <AlertCircle
                  size={16}
                  className="mt-0.5 shrink-0"
                />

                <p>{error}</p>

              </div>
            )}

            <div ref={messagesEndRef} />

          </div>

          {/* INPUT */}

          <form
            onSubmit={sendMessage}
            className="shrink-0 border-t border-[#e9ebef] bg-white p-3 sm:p-4"
          >

            <div className="flex items-center gap-2 rounded-xl border border-[#dfe3e8] bg-white p-1.5 transition focus-within:border-[#d5b832] focus-within:ring-2 focus-within:ring-[#f5d84e]/20">

              <input
                ref={inputRef}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask HireFlow anything..."
                disabled={sending}
                autoComplete="off"
                className="!min-w-0 !flex-1 !border-0 !bg-white !px-3 !py-2.5 !text-[13px] !text-[#1e2632] !outline-none !shadow-none placeholder:!text-gray-400 focus:!bg-white focus:!ring-0 disabled:!opacity-50"
              />

              <button
                type="submit"
                disabled={sending || !message.trim()}
                aria-label="Send message"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#e4c33c] bg-[#f5d84e] text-[#1e2632] transition hover:bg-[#ebce37] hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-40"
              >

                {sending ? (
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <Send size={17} />
                )}

              </button>

            </div>

            {/* FOOTER */}

            <div className="mt-3 flex items-center justify-between px-1">

              <p className="text-[10px] text-[#9299a4]">
                Powered by HireFlow AI
              </p>

              <button
                type="button"
                onClick={resetChat}
                disabled={sending}
                className="flex items-center gap-1.5 text-[10px] font-semibold text-[#77808d] transition hover:text-[#8c7012] disabled:opacity-40"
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
