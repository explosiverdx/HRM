import { Archive, CheckCircle2, MessageSquare, Paperclip, Plus, Search, Send, Smile, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const chatCategories = ["HR Chat", "Manager Chat", "Payroll Chat", "Recruitment Chat", "Team Chat", "Support Chat", "System Chat"];

const ChatPanel = ({ open = true, onClose, mode = "drawer", onUnreadChange }) => {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [categories, setCategories] = useState(chatCategories);
  const [activeId, setActiveId] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [newMessage, setNewMessage] = useState({ search: "", recipient: "", category: "Team Chat", message: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const notify = (text, type = "success") => {
    setToast({ text, type });
    window.setTimeout(() => setToast(null), 2400);
  };

  const loadConversations = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams(Object.entries({ search, category }).filter(([, value]) => value)).toString();
      const res = await api.get(`/chat/conversations${params ? `?${params}` : ""}`);
      const data = res.data.data || {};
      const nextRows = data.rows || [];
      setRows(nextRows);
      setCategories(data.categories || chatCategories);
      setActiveId((current) => current || nextRows[0]?.id || null);
      onUnreadChange?.(nextRows.reduce((sum, item) => sum + Number(item.unreadCount || 0), 0));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) loadConversations();
  }, [open, category]);

  const active = useMemo(() => rows.find((item) => item.id === activeId) || rows[0] || null, [rows, activeId]);
  const messages = active?.messages || [];
  const updateUnreadTotal = (items) => onUnreadChange?.(items.reduce((sum, item) => sum + Number(item.unreadCount || 0), 0));

  const markConversationSeen = async (id) => {
    const current = rows.find((item) => item.id === id);
    if (!current?.unreadCount) return;
    setRows((items) => {
      const next = items.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          unreadCount: 0,
          messages: (item.messages || []).map((messageItem) => messageItem.direction === "incoming" ? { ...messageItem, status: "Read" } : messageItem),
        };
      });
      updateUnreadTotal(next);
      return next;
    });
    try {
      await api.post(`/chat/conversations/${id}/read`);
    } catch (err) {
      notify(err.message, "error");
      loadConversations();
    }
  };

  useEffect(() => {
    if (open && active?.id && active.unreadCount > 0) markConversationSeen(active.id);
  }, [open, active?.id, active?.unreadCount]);

  const filteredRecipients = useMemo(() => {
    const query = newMessage.search.trim().toLowerCase();
    return rows
      .map((item) => item.title)
      .filter((name, index, list) => name && list.indexOf(name) === index && (!query || name.toLowerCase().includes(query)))
      .slice(0, 6);
  }, [rows, newMessage.search]);

  const sendMessage = async (payload = {}) => {
    const text = String(payload.message ?? message).trim();
    if (!text) {
      notify("Message is required", "error");
      return;
    }
    try {
      const res = await api.post("/chat/messages", {
        conversationId: payload.conversationId ?? active?.id,
        recipient: payload.recipient,
        category: payload.category,
        message: text,
        attachmentName: payload.attachmentName,
      });
      const updated = res.data.data;
      const seenUpdated = { ...updated, unreadCount: 0, messages: (updated.messages || []).map((item) => item.direction === "incoming" ? { ...item, status: "Read" } : item) };
      setRows((items) => {
        const next = [seenUpdated, ...items.filter((item) => item.id !== seenUpdated.id)];
        updateUnreadTotal(next);
        return next;
      });
      setActiveId(updated.id);
      setMessage("");
      setNewMessage({ search: "", recipient: "", category: "Team Chat", message: "" });
      setShowNew(false);
      notify("Message sent");
      await api.post(`/chat/conversations/${updated.id}/read`);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const conversationAction = async (id, action) => {
    try {
      if (action === "read") await api.post(`/chat/conversations/${id}/read`);
      if (action === "archive") await api.post(`/chat/conversations/${id}/archive`);
      if (action === "delete") await api.delete(`/chat/conversations/${id}`);
      notify(action === "read" ? "Chat marked as read" : action === "archive" ? "Chat archived" : "Chat deleted");
      await loadConversations();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (!open) return null;

  const content = (
    <div className={`${mode === "drawer" ? "fixed right-0 top-0 z-[100] h-screen w-full max-w-[520px] shadow-2xl" : "min-h-[calc(100vh-160px)]"} bg-white text-slate-900`}>
      <div className="flex h-full flex-col border-l border-slate-200">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-[#141d4f] px-4 py-3 text-white">
          <div>
            <h2 className="text-base font-black">HRMS Chat</h2>
            <p className="mt-1 text-xs font-bold text-emerald-200">{active?.online ? "Online now" : "Available for internal messages"}</p>
          </div>
          <div className="flex items-center gap-2">
            <button className="grid h-9 w-9 place-items-center border border-white/20 bg-white/10" onClick={() => setShowNew(true)} title="New Message"><Plus size={16} /></button>
            {mode === "drawer" && <button className="grid h-9 w-9 place-items-center border border-white/20 bg-white/10" onClick={onClose} title="Close"><X size={16} /></button>}
          </div>
        </div>

        {toast && <div className={`mx-4 mt-3 border px-3 py-2 text-xs font-bold ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.text}</div>}

        <div className="grid min-h-0 flex-1 md:grid-cols-[210px_1fr]">
          <aside className="min-h-0 border-r border-slate-200 bg-slate-50">
            <div className="space-y-2 border-b border-slate-200 p-3">
              <label className="relative block">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
                <input className="input h-9 pl-9 text-xs" placeholder="Search Messages" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && loadConversations()} />
              </label>
              <select className="input h-9 text-xs" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All Chat Categories</option>
                {categories.map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div className="max-h-[34vh] overflow-y-auto md:max-h-[calc(100vh-290px)]">
              {loading && <div className="grid gap-2 p-3">{Array.from({ length: 4 }, (_, index) => <div className="h-16 animate-pulse bg-white" key={index} />)}</div>}
              {!loading && error && <div className="m-3 border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">{error}</div>}
              {!loading && !error && !rows.length && <div className="m-3 border border-dashed border-slate-300 bg-white p-4 text-center text-xs font-bold text-slate-500">No chats found</div>}
              {!loading && !error && rows.map((item) => (
                <button key={item.id} className={`w-full border-b border-slate-200 p-3 text-left ${active?.id === item.id ? "bg-white" : "hover:bg-white"}`} onClick={() => { setActiveId(item.id); markConversationSeen(item.id); }}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black">{item.title}</p>
                      <p className="mt-1 line-clamp-1 text-xs font-semibold text-slate-500">{item.lastMessage || "No messages yet"}</p>
                    </div>
                    {item.unreadCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-black text-white">{item.unreadCount}</span>}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-slate-500">
                    <span className={item.online ? "text-emerald-600" : "text-slate-400"}>{item.online ? "Online" : "Offline"}</span>
                    <span>{item.lastMessageAt ? new Date(item.lastMessageAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</span>
                  </div>
                </button>
              ))}
            </div>
          </aside>

          <main className="flex min-h-0 flex-col">
            {showNew ? (
              <div className="space-y-3 p-4">
                <h3 className="text-sm font-black">New Message</h3>
                <input className="input" placeholder="Search employee" value={newMessage.search} onChange={(e) => setNewMessage((current) => ({ ...current, search: e.target.value }))} />
                <select className="input" value={newMessage.recipient} onChange={(e) => setNewMessage((current) => ({ ...current, recipient: e.target.value }))}>
                  <option value="">Select recipient</option>
                  {filteredRecipients.map((item) => <option key={item}>{item}</option>)}
                  <option>HR Desk</option>
                  <option>Manager Office</option>
                  <option>Payroll Team</option>
                  <option>Support Desk</option>
                </select>
                <select className="input" value={newMessage.category} onChange={(e) => setNewMessage((current) => ({ ...current, category: e.target.value }))}>{categories.map((item) => <option key={item}>{item}</option>)}</select>
                <textarea className="input min-h-[120px]" placeholder="Message" value={newMessage.message} onChange={(e) => setNewMessage((current) => ({ ...current, message: e.target.value }))} />
                <div className="flex justify-end gap-2"><button className="btn-soft" onClick={() => setShowNew(false)}>Cancel</button><button className="btn-primary" onClick={() => sendMessage(newMessage)}><Send size={16} /> Send</button></div>
              </div>
            ) : active ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-3">
                  <div>
                    <p className="text-sm font-black">{active.title}</p>
                    <p className="text-xs font-bold text-slate-500">{active.category} · {active.online ? "Online" : "Offline"}</p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <button className="btn-soft px-2 py-1 text-xs" onClick={() => setMessage((current) => current || `@${active.title} `)}>Reply</button>
                    <button className="btn-soft px-2 py-1 text-xs" onClick={() => conversationAction(active.id, "read")}><CheckCircle2 size={14} /> Read</button>
                    <button className="btn-soft px-2 py-1 text-xs" onClick={() => conversationAction(active.id, "archive")}><Archive size={14} /> Archive</button>
                    <button className="btn-soft px-2 py-1 text-xs text-red-700" onClick={() => conversationAction(active.id, "delete")}><Trash2 size={14} /> Delete</button>
                  </div>
                </div>
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
                  {messages.map((item) => <ChatBubble key={item.id} message={item} />)}
                  <div className="text-xs font-bold text-slate-500">No one is typing right now</div>
                </div>
                <div className="border-t border-slate-200 p-3">
                  <div className="flex items-end gap-2">
                    <button className="grid h-10 w-10 shrink-0 place-items-center border border-slate-200 bg-white" title="Attachment placeholder"><Paperclip size={16} /></button>
                    <button className="grid h-10 w-10 shrink-0 place-items-center border border-slate-200 bg-white" title="Emoji placeholder"><Smile size={16} /></button>
                    <textarea className="input min-h-[42px] resize-none" placeholder="Type message" value={message} onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} />
                    <button className="grid h-10 w-10 shrink-0 place-items-center bg-[#0f62fe] text-white disabled:bg-slate-300" onClick={() => sendMessage()} disabled={!message.trim()} title="Send Message"><Send size={16} /></button>
                  </div>
                  <div className="mt-3 flex justify-end"><button className="btn-primary" onClick={() => { onClose?.(); navigate("/chat"); }}><MessageSquare size={16} /> View Full Chat</button></div>
                </div>
              </>
            ) : (
              <div className="grid flex-1 place-items-center p-6 text-center text-sm font-bold text-slate-500">Select a chat to start messaging</div>
            )}
          </main>
        </div>
      </div>
    </div>
  );

  return mode === "drawer" ? <>{content}</> : <div className="bg-[#f4f4f4] p-4 md:p-6">{content}</div>;
};

const ChatBubble = ({ message }) => {
  const outgoing = message.direction === "outgoing";
  return (
    <div className={`flex ${outgoing ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[82%] border px-3 py-2 text-sm ${outgoing ? "border-blue-200 bg-blue-50" : "border-slate-200 bg-white"}`}>
        <p className="text-xs font-black text-slate-500">{message.senderName}</p>
        <p className="mt-1 font-semibold text-slate-900">{message.message}</p>
        {message.attachments?.length > 0 && <p className="mt-2 border border-dashed border-slate-300 p-2 text-xs font-bold text-slate-500">Attachment: {message.attachments[0].fileName}</p>}
        <div className="mt-2 flex items-center justify-between gap-3 text-[10px] font-bold text-slate-500">
          <span>{message.createdAt ? new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</span>
          <span>{message.status || "Unread"}</span>
        </div>
      </div>
    </div>
  );
};

export default ChatPanel;
