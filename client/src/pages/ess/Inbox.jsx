import { Archive, CheckCircle2, Eye, Loader2, Mail, Reply, Search, Send, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const categories = ["HR Messages", "Manager Messages", "Payroll Messages", "Leave Updates", "Attendance Updates", "Recruitment Messages", "System Messages"];
const priorities = ["Low", "Medium", "High", "Critical"];
const statuses = ["Unread", "Read", "Archived"];

const Inbox = () => {
  const [data, setData] = useState({ rows: [], stats: {}, total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", category: "", priority: "", status: "", page: 1, limit: 10, sortOrder: "desc" });
  const [detail, setDetail] = useState(null);
  const [reply, setReply] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 2600);
  };

  const loadInbox = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const res = await api.get(`/inbox/my?${params}`);
      setData(res.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInbox();
  }, [filters.category, filters.priority, filters.status, filters.page, filters.sortOrder]);

  const rows = data.rows || [];
  const stats = data.stats || {};
  const recent = useMemo(() => rows.slice(0, 4), [rows]);

  const rowAction = async (row, action) => {
    if (action === "read") await api.post(`/inbox/${row.id}/read`);
    if (action === "archive") await api.post(`/inbox/${row.id}/archive`);
    if (action === "delete") await api.delete(`/inbox/${row.id}`);
    notify("Inbox message updated");
    loadInbox();
  };

  const markAllRead = async () => {
    await api.post("/inbox/mark-all-read");
    notify("All inbox messages marked as read");
    loadInbox();
  };

  const sendReply = async () => {
    const message = String(reply?.message || "").trim();
    if (!message) {
      notify("Reply message is required", "error");
      return;
    }
    await api.post(`/inbox/${reply.row.id}/reply`, { message });
    notify("Reply sent");
    setReply(null);
    loadInbox();
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadInbox}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Messages</p>
              <h1 className="mt-1 text-2xl font-black">Inbox</h1>
              <p className="mt-1 text-sm font-semibold text-slate-600">View HR messages, manager updates, payroll messages, leave updates, attendance updates, recruitment messages, and system messages.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 border border-slate-200 bg-white px-3 py-2 text-sm font-bold"><Mail size={16} className="text-[#0f62fe]" /> {stats.unread || 0} unread</span>
              <button className="btn-soft" onClick={markAllRead}><CheckCircle2 size={16} /> Mark All as Read</button>
            </div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Total Messages", stats.total || 0],
            ["Unread Messages", stats.unread || 0],
            ["Read Messages", stats.read || 0],
            ["Archived Messages", stats.archived || 0],
            ["High Priority", stats.highPriority || 0],
            ["Today's Messages", stats.today || 0],
            ["Categories", categories.length],
            ["Recent Messages", recent.length],
          ].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-3xl font-black">{value}</p></div>)}
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Inbox Categories</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className={`btn-soft ${filters.category === "" ? "bg-[#0f62fe] text-white" : ""}`} onClick={() => setFilters((f) => ({ ...f, category: "", page: 1 }))}>All</button>
            {categories.map((category) => <button className={`btn-soft ${filters.category === category ? "bg-[#0f62fe] text-white" : ""}`} key={category} onClick={() => setFilters((f) => ({ ...f, category, page: 1 }))}>{category}</button>)}
          </div>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Filters</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search inbox" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && loadInbox()} /></label>
            <select className={inputClass} value={filters.priority} onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value, page: 1 }))}><option value="">All Priority</option>{priorities.map((item) => <option key={item}>{item}</option>)}</select>
            <select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">All Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select>
            <select className={inputClass} value={filters.category} onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))}><option value="">All Categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
            <button className="btn-primary" onClick={loadInbox}>Search</button>
          </div>
        </section>

        <section className="carbon-panel overflow-hidden">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <h2 className="carbon-title">Inbox Messages</h2>
            <button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "desc" ? "asc" : "desc" }))}>Sort Date</button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>{["Message ID", "Title", "Sender", "Preview", "Module", "Date/Time", "Priority", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr>
              </thead>
              <tbody>
                {rows.length ? rows.map((row) => (
                  <tr className="border-t border-slate-100 align-top" key={row.id}>
                    <td className="px-3 py-3 font-bold">{row.messageId}</td>
                    <td className="px-3 py-3 font-bold">{row.title}</td>
                    <td className="px-3 py-3">{row.senderName}</td>
                    <td className="max-w-xs px-3 py-3 text-slate-600">{row.messagePreview || row.message}</td>
                    <td className="px-3 py-3">{row.module}</td>
                    <td className="px-3 py-3">{new Date(row.createdAt).toLocaleString()}</td>
                    <td className="px-3 py-3"><Badge tone={["High", "Critical"].includes(row.priority) ? "red" : "blue"}>{row.priority}</Badge></td>
                    <td className="px-3 py-3"><Badge tone={row.status === "Read" ? "green" : row.status === "Archived" ? "slate" : "blue"}>{row.status}</Badge></td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        <button className="btn-soft px-2" onClick={() => setDetail(row)}><Eye size={14} /></button>
                        <button className="btn-soft px-2" onClick={() => rowAction(row, "read")}>Read</button>
                        <button className="btn-soft px-2" onClick={() => setReply({ row, message: "" })}><Reply size={14} /></button>
                        <button className="btn-soft px-2" onClick={() => setConfirm({ title: "Archive message?", action: () => rowAction(row, "archive") })}>Archive</button>
                        <button className="btn-soft px-2 text-red-700" onClick={() => setConfirm({ title: "Delete message?", action: () => rowAction(row, "delete") })}>Delete</button>
                      </div>
                    </td>
                  </tr>
                )) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="9">No inbox messages found</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={data.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {data.page} of {data.pages}</span><button className="btn-soft" disabled={data.page >= data.pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div>
        </section>
      </div>

      {detail && <DetailsModal row={detail} onClose={() => setDetail(null)} onReply={() => setReply({ row: detail, message: "" })} onRead={() => rowAction(detail, "read")} onArchive={() => setConfirm({ title: "Archive message?", action: () => rowAction(detail, "archive") })} onDelete={() => setConfirm({ title: "Delete message?", action: () => rowAction(detail, "delete") })} />}
      {reply && <Modal title={`Reply to ${reply.row.senderName}`} onClose={() => setReply(null)}><textarea className="input min-h-[130px]" placeholder="Write reply" value={reply.message} onChange={(e) => setReply((current) => ({ ...current, message: e.target.value }))} /><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setReply(null)}>Cancel</button><button className="btn-primary" onClick={sendReply}><Send size={16} /> Send Reply</button></div></Modal>}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this inbox action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => { const action = confirm.action; setConfirm(null); action(); }}>Confirm</button></div></Modal>}
    </div>
  );
};

const Badge = ({ children, tone = "slate" }) => <span className={`inline-flex items-center border px-2 py-1 text-xs font-bold ${tone === "red" ? "border-red-200 bg-red-50 text-red-700" : tone === "blue" ? "border-blue-200 bg-blue-50 text-blue-700" : tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-700"}`}>{children}</span>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not available"}</p></div>;

const DetailsModal = ({ row, onClose, onReply, onRead, onArchive, onDelete }) => (
  <Modal title="Inbox Message Details" onClose={onClose}>
    <div className="grid gap-3 md:grid-cols-2">
      <Info label="Title" value={row.title} />
      <Info label="Sender" value={`${row.senderName} (${row.senderRole || "Sender"})`} />
      <Info label="Category" value={row.category} />
      <Info label="Module" value={row.module} />
      <Info label="Priority" value={row.priority} />
      <Info label="Status" value={row.status} />
      <Info label="Date/Time" value={new Date(row.createdAt).toLocaleString()} />
      <Info label="Message ID" value={row.messageId} />
    </div>
    <div className="mt-3 border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">Message</p><p className="mt-1 font-semibold">{row.message}</p></div>
    <div className="mt-3 grid gap-3 md:grid-cols-2">
      <div className="border border-slate-200 bg-white p-3"><p className="font-bold">Replies</p>{row.replies?.length ? row.replies.map((item) => <p className="mt-1 text-sm font-semibold" key={item.id}>{item.author}: {item.message}</p>) : <p className="mt-1 text-sm text-slate-500">No replies yet</p>}</div>
      <div className="border border-slate-200 bg-white p-3"><p className="font-bold">History</p>{row.history?.length ? row.history.map((item) => <p className="mt-1 text-sm font-semibold" key={`${item.action}-${item.createdAt || item.id}`}>{item.action} by {item.actor}</p>) : <p className="mt-1 text-sm text-slate-500">No history</p>}</div>
    </div>
    <div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onRead}><CheckCircle2 size={16} /> Mark as Read</button><button className="btn-soft" onClick={onReply}><Reply size={16} /> Reply</button><button className="btn-soft" onClick={onArchive}><Archive size={16} /> Archive</button><button className="btn-soft text-red-700" onClick={onDelete}><Trash2 size={16} /> Delete</button></div>
  </Modal>
);

export default Inbox;
