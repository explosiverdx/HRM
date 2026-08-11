import {
  Archive,
  Bot,
  BriefcaseBusiness,
  CalendarCheck,
  FileBarChart,
  Inbox,
  LayoutDashboard,
  Mail,
  Mic,
  Paperclip,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
  UserRoundCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import api from "../services/api";

const quickActions = [
  { label: "Add Employee", icon: UserRoundCheck, to: "/employees/add" },
  { label: "Apply Leave", icon: CalendarCheck, to: "/employees/apply-leave" },
  { label: "Run Payroll", icon: Wallet, to: "/payroll/generate-salary" },
  { label: "Create Candidate", icon: BriefcaseBusiness, to: "/recruitment/candidate-list" },
  { label: "Generate Report", icon: FileBarChart, to: "/reports" },
  { label: "Attendance Summary", icon: CalendarCheck, to: "/attendance" },
  { label: "Employee Performance", icon: TrendingUp, to: "/performance/employee-performance" },
  { label: "KPI Summary", icon: Sparkles, to: "/performance/kpi-tracking" },
  { label: "Company Policies", icon: LayoutDashboard, to: "/help" },
  { label: "HR Help", icon: Bot, to: "/help" },
  { label: "Open Notifications", icon: Mail, to: "/employees/notifications" },
  { label: "Open Inbox", icon: Inbox, to: "/inbox" },
  { label: "Raise Support Ticket", icon: Plus, to: "/help" },
];

const suggestions = [
  "Recent activities",
  "Pending approvals",
  "Upcoming interviews",
  "Employees absent today",
  "Payroll due",
  "Upcoming birthdays",
  "Work anniversaries",
  "Low attendance warning",
  "Performance alerts",
];

const smartCommands = [
  "Show employees",
  "Show attendance today",
  "Employees on leave",
  "Pending leave requests",
  "Generate payroll summary",
  "Show candidates",
  "Interview schedule",
  "Pending offers",
  "Performance report",
  "Department report",
  "Open employee page",
  "Open recruitment",
  "Open payroll",
  "Open reports",
  "Open administration",
  "Open settings",
];

const starterMessage = {
  id: "starter",
  role: "assistant",
  content: "Hi, I am your AI HR Assistant. Ask me about employees, attendance, leave, payroll, recruitment, reports, or settings.",
  createdAt: new Date().toISOString(),
};

const AIAssistantDrawer = ({ open, onClose, navigate }) => {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([starterMessage]);
  const [input, setInput] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [typing, setTyping] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [renameId, setRenameId] = useState(null);
  const [renameText, setRenameText] = useState("");
  const [quickActionsExpanded, setQuickActionsExpanded] = useState(false);
  const scrollRef = useRef(null);

  const activeConversation = useMemo(() => conversations.find((item) => item.id === activeId), [activeId, conversations]);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 2400);
  };

  const loadHistory = async (hydrateActive = true) => {
    setLoadingHistory(true);
    try {
      const res = await api.get("/ai/history");
      const rows = res.data.data || [];
      setConversations(rows);
      if (hydrateActive && !activeId && rows[0]) {
        setActiveId(rows[0].id);
        setMessages(rows[0].messages?.length ? rows[0].messages : [starterMessage]);
      }
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (open) loadHistory();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape" && open) onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, typing]);

  const newChat = () => {
    setActiveId(null);
    setMessages([starterMessage]);
    setInput("");
    setHistoryOpen(false);
  };

  const continueChat = (conversation) => {
    setActiveId(conversation.id);
    setMessages(conversation.messages?.length ? conversation.messages : [starterMessage]);
    setHistoryOpen(false);
  };

  const deleteChat = async (id) => {
    try {
      await api.delete(`/ai/history/${id}`);
      setConversations((rows) => rows.filter((item) => item.id !== id));
      if (activeId === id) newChat();
      notify("Chat deleted");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const renameChat = async (id) => {
    const title = renameText.trim();
    if (!title) return;
    try {
      const res = await api.patch(`/ai/history/${id}`, { title });
      setConversations((rows) => rows.map((item) => item.id === id ? res.data.data : item));
      setRenameId(null);
      setRenameText("");
      notify("Chat renamed");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const pinChat = async (conversation) => {
    try {
      const res = await api.patch(`/ai/history/${conversation.id}`, { pinned: !conversation.pinned });
      setConversations((rows) => rows.map((item) => item.id === conversation.id ? res.data.data : item).sort((a, b) => Number(b.pinned) - Number(a.pinned)));
      notify("Chat pin updated");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const runNavigate = (to) => {
    navigate(to);
    notify("Opening HRMS page");
  };

  const sendMessage = async (value = input) => {
    const message = String(value || "").trim();
    if (!message) return;
    const userMessage = { id: `user-${Date.now()}`, role: "user", content: message, createdAt: new Date().toISOString() };
    setMessages((items) => [...items, userMessage]);
    setInput("");
    setTyping(true);
    try {
      const res = await api.post("/ai/chat", { message, conversationId: activeId });
      const data = res.data.data;
      setActiveId(data.conversationId);
      setMessages((items) => [...items.filter((item) => item.id !== userMessage.id), ...(data.messages || [userMessage])]);
      if (data.action?.type === "navigate" && data.action.to) runNavigate(data.action.to);
      loadHistory(false);
    } catch (err) {
      setMessages((items) => [...items, { id: `error-${Date.now()}`, role: "assistant", content: `I could not process that request: ${err.message}`, createdAt: new Date().toISOString() }]);
    } finally {
      setTyping(false);
    }
  };

  const placeholderAction = (label) => notify(`${label} is ready for future browser support`, "success");

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[95]">
      <button className="absolute inset-0 bg-slate-950/30" onClick={onClose} aria-label="Close AI Assistant overlay" />
      <aside className="absolute bottom-0 right-0 top-0 flex h-screen max-h-screen w-full overflow-hidden border-l border-slate-200 bg-white text-slate-900 shadow-2xl sm:w-[420px] lg:w-[520px]">
        <div className="flex min-h-0 w-full flex-col">
        <header className="shrink-0 border-b border-slate-200 bg-[#141d4f] px-4 py-4 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Bot size={22} />
                <h2 className="text-lg font-black">AI HR Assistant</h2>
              </div>
              <p className="mt-1 flex items-center gap-2 text-xs font-bold text-blue-100"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Online</p>
            </div>
            <button className="grid h-8 w-8 place-items-center border border-white/20 text-white hover:bg-white/10" onClick={onClose} aria-label="Close AI Assistant">
              <X size={18} />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <button className="border border-white/20 px-2 py-2 text-xs font-black hover:bg-white/10" onClick={newChat}><Plus className="mr-1 inline" size={14} />New Chat</button>
            <button className="border border-white/20 px-2 py-2 text-xs font-black hover:bg-white/10" onClick={() => setHistoryOpen((value) => !value)}><Archive className="mr-1 inline" size={14} />Chat History</button>
            <button className="border border-white/20 px-2 py-2 text-xs font-black hover:bg-white/10" onClick={() => setMessages([starterMessage])}><RefreshCw className="mr-1 inline" size={14} />Clear</button>
          </div>
        </header>

        {toast && <div className={`mx-4 mt-3 border px-3 py-2 text-xs font-bold ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#f4f4f4]">
          {historyOpen && (
            <section className="shrink-0 border-b border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-black uppercase text-slate-500">Chat History</p>
                {loadingHistory && <p className="text-xs font-bold text-[#0f62fe]">Loading...</p>}
              </div>
              <div className="max-h-36 space-y-2 overflow-y-auto">
                {conversations.length ? conversations.map((item) => (
                  <div className="border border-slate-200 bg-white p-2" key={item.id}>
                    {renameId === item.id ? (
                      <div className="flex gap-1">
                        <input className="h-8 flex-1 border border-slate-200 px-2 text-xs font-bold" value={renameText} onChange={(event) => setRenameText(event.target.value)} />
                        <button className="border border-[#0f62fe] px-2 text-xs font-black text-[#0f62fe]" onClick={() => renameChat(item.id)}>Save</button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <button className="min-w-0 flex-1 text-left text-xs font-black" onClick={() => continueChat(item)}>{item.pinned ? "Pinned - " : ""}{item.title}</button>
                        <button className="text-slate-500" onClick={() => pinChat(item)}><Pin size={14} /></button>
                        <button className="text-slate-500" onClick={() => { setRenameId(item.id); setRenameText(item.title); }}><Pencil size={14} /></button>
                        <button className="text-red-600" onClick={() => deleteChat(item.id)}><Trash2 size={14} /></button>
                      </div>
                    )}
                  </div>
                )) : <div className="border border-dashed border-slate-300 p-4 text-center text-xs font-bold text-slate-500">No saved chats yet</div>}
              </div>
            </section>
          )}

          <section className="shrink-0 border-b border-slate-200 bg-white p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-black uppercase text-slate-500">Quick Actions</p>
              <button className="text-xs font-black text-[#0f62fe]" onClick={() => setQuickActionsExpanded((value) => !value)}>
                {quickActionsExpanded ? "Show Less" : "Show More"}
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(quickActionsExpanded ? quickActions : quickActions.slice(0, 6)).map(({ label, icon: Icon, to }) => (
                <button className="min-h-[46px] border border-slate-200 bg-white p-2 text-left text-[11px] font-black hover:border-[#0f62fe] hover:bg-blue-50" key={label} onClick={() => runNavigate(to)}>
                  <Icon className="mb-1 text-[#0f62fe]" size={15} />
                  {label}
                </button>
              ))}
            </div>
          </section>

          <main className="min-h-0 flex-1 overflow-y-auto p-4">
            <div className="mb-3 grid gap-2">
              <SuggestionBox title="Smart HR Commands" items={smartCommands.slice(0, 4)} onPick={sendMessage} />
              <SuggestionBox title="AI Suggestions" items={suggestions.slice(0, 4)} onPick={sendMessage} />
            </div>
            <div className="space-y-3">
              {messages.map((message) => <ChatBubble key={message.id} message={message} />)}
              {typing && (
                <div className="flex justify-start">
                  <div className="border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-600">
                    <span className="inline-flex gap-1"><span className="h-2 w-2 animate-bounce rounded-full bg-[#0f62fe]" /><span className="h-2 w-2 animate-bounce rounded-full bg-[#0f62fe] [animation-delay:120ms]" /><span className="h-2 w-2 animate-bounce rounded-full bg-[#0f62fe] [animation-delay:240ms]" /></span>
                  </div>
                </div>
              )}
              <div ref={scrollRef} />
            </div>
          </main>
        </div>

        <footer className="shrink-0 border-t border-slate-200 bg-white p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="flex items-end gap-2">
            <button className="grid h-11 w-11 shrink-0 place-items-center border border-slate-200 text-slate-600 hover:border-[#0f62fe] hover:text-[#0f62fe]" onClick={() => placeholderAction("Voice input")} aria-label="Voice input">
              <Mic size={18} />
            </button>
            <button className="grid h-11 w-11 shrink-0 place-items-center border border-slate-200 text-slate-600 hover:border-[#0f62fe] hover:text-[#0f62fe]" onClick={() => placeholderAction("Attach file")} aria-label="Attach file">
              <Paperclip size={18} />
            </button>
            <textarea className="min-h-[44px] flex-1 resize-none border border-slate-300 px-3 py-2 text-sm font-semibold outline-none focus:border-[#0f62fe]" placeholder="Ask anything..." value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} />
            <button className="grid h-11 w-11 shrink-0 place-items-center bg-[#0f62fe] text-white disabled:bg-slate-300" onClick={() => sendMessage()} disabled={typing || !input.trim()} aria-label="Send message">
              <Send size={18} />
            </button>
          </div>
        </footer>
        </div>
      </aside>
    </div>
  );
};

const SuggestionBox = ({ title, items, onPick }) => (
  <div className="border border-slate-200 bg-white p-3">
    <p className="text-xs font-black uppercase text-slate-500">{title}</p>
    <div className="mt-2 flex flex-wrap gap-1">
      {items.map((item) => <button className="border border-slate-200 px-2 py-1 text-[11px] font-bold hover:border-[#0f62fe] hover:text-[#0f62fe]" key={item} onClick={() => onPick(item)}>{item}</button>)}
    </div>
  </div>
);

const ChatBubble = ({ message }) => {
  const isUser = message.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[88%] border px-3 py-2 ${isUser ? "border-[#0f62fe] bg-[#0f62fe] text-white" : "border-slate-200 bg-white text-slate-900"}`}>
        <div className="text-sm font-semibold leading-6"><MarkdownLite content={message.content} /></div>
        <p className={`mt-2 text-[10px] font-bold ${isUser ? "text-blue-100" : "text-slate-400"}`}>{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
      </div>
    </div>
  );
};

const MarkdownLite = ({ content }) => {
  const parts = String(content || "").split(/```/g);
  return parts.map((part, index) => {
    if (index % 2 === 1) return <pre className="my-2 overflow-x-auto bg-slate-950 p-2 text-xs text-white" key={index}><code>{part}</code></pre>;
    return part.split("\n").map((line, lineIndex) => {
      if (line.startsWith("### ")) return <h3 className="mt-2 font-black" key={`${index}-${lineIndex}`}>{line.replace("### ", "")}</h3>;
      if (line.startsWith("- ")) return <p className="pl-3" key={`${index}-${lineIndex}`}>- {line.replace("- ", "")}</p>;
      return <p key={`${index}-${lineIndex}`}>{line.replace(/\*\*/g, "") || " "}</p>;
    });
  });
};

export default AIAssistantDrawer;
