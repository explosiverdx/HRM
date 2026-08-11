import { Archive, Bell, CheckCircle2, Eye, Loader2, Printer, Search, Trash2, Undo2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const categories = ["Attendance", "Leave", "Payroll", "Approvals", "Documents", "Profile Updates", "Recruitment", "Training", "Assets", "Help Desk", "Announcements", "System Alerts", "Security Alerts"];
const priorities = ["Low", "Medium", "High", "Critical"];
const statuses = ["Unread", "Read", "Archived", "Deleted", "Action Required"];

const EmployeeNotifications = () => {
  const navigate = useNavigate();
  const [data, setData] = useState({ rows: [], stats: {}, total: 0, page: 1, pages: 1 });
  const [preferences, setPreferences] = useState([]);
  const [filters, setFilters] = useState({ search: "", category: "", priority: "", status: "", startDate: "", endDate: "", actionRequired: "", page: 1, limit: 10, sortBy: "createdAt", sortOrder: "desc" });
  const [selected, setSelected] = useState([]);
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadNotifications = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const [listRes, prefRes] = await Promise.all([
        api.get(`/notifications/my?${params}`),
        api.get("/notifications/preferences"),
      ]);
      setData(listRes.data.data);
      setPreferences(prefRes.data.data || []);
      setSelected([]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [filters.category, filters.priority, filters.status, filters.startDate, filters.endDate, filters.actionRequired, filters.page, filters.sortBy, filters.sortOrder]);

  const rows = data.rows || [];
  const stats = data.stats || {};
  const allSelected = rows.length > 0 && selected.length === rows.length;
  const recent = useMemo(() => rows.slice(0, 4), [rows]);

  const runAction = async (action, ids = selected) => {
    if (action === "bulk-read") await api.post("/notifications/bulk-read", { ids });
    if (action === "bulk-archive") await api.post("/notifications/bulk-archive", { ids });
    if (action === "bulk-delete") await api.post("/notifications/bulk-delete", { ids });
    if (action === "bulk-unread") await Promise.all(ids.map((id) => api.post(`/notifications/${id}/unread`)));
    notify("Notification action completed");
    loadNotifications();
  };

  const rowAction = async (row, action) => {
    if (action === "read") await api.post(`/notifications/${row.id}/read`);
    if (action === "unread") await api.post(`/notifications/${row.id}/unread`);
    if (action === "archive") await api.post(`/notifications/${row.id}/archive`);
    if (action === "delete") await api.delete(`/notifications/${row.id}`);
    notify("Notification updated");
    loadNotifications();
  };

  const savePreferences = async () => {
    await api.put("/notifications/preferences", { preferences });
    notify("Notification preferences saved");
  };

  const togglePreference = (index, field) => {
    setPreferences((items) => items.map((item, i) => i === index ? { ...item, [field]: !item[field] } : item));
  };

  const openRelated = (row) => {
    if (row?.relatedUrl) navigate(row.relatedUrl);
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadNotifications}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Employee Alerts</p>
              <h1 className="mt-1 text-2xl font-black">Notifications</h1>
              <p className="mt-1 text-sm font-semibold text-slate-600">View HRMS alerts, approvals, reminders, payroll updates, attendance updates, leave updates, and system messages.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 border border-slate-200 bg-white px-3 py-2 text-sm font-bold"><Bell size={16} className="text-[#0f62fe]" /> {stats.unread || 0} unread</span>
              <button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button>
            </div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Total Notifications", stats.total || 0],
            ["Unread Notifications", stats.unread || 0],
            ["Read Notifications", stats.read || 0],
            ["High Priority Alerts", stats.highPriority || 0],
            ["Today's Notifications", stats.today || 0],
            ["Pending Actions", stats.pendingActions || 0],
            ["Approval Alerts", stats.approvalAlerts || 0],
            ["System Alerts", stats.systemAlerts || 0],
          ].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-3xl font-black">{value}</p></div>)}
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Notification Categories</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className={`btn-soft ${filters.category === "" ? "bg-[#0f62fe] text-white" : ""}`} onClick={() => setFilters((f) => ({ ...f, category: "", page: 1 }))}>All</button>
            {categories.map((category) => <button className={`btn-soft ${filters.category === category ? "bg-[#0f62fe] text-white" : ""}`} key={category} onClick={() => setFilters((f) => ({ ...f, category, page: 1 }))}>{category}</button>)}
          </div>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Filters</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-6">
            <label className="relative md:col-span-2 xl:col-span-1"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Notification" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && loadNotifications()} /></label>
            <select className={inputClass} value={filters.priority} onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value, page: 1 }))}><option value="">All Priority</option>{priorities.map((item) => <option key={item}>{item}</option>)}</select>
            <select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">All Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select>
            <input className={inputClass} type="date" value={filters.startDate} onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value, page: 1 }))} />
            <input className={inputClass} type="date" value={filters.endDate} onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value, page: 1 }))} />
            <select className={inputClass} value={filters.actionRequired} onChange={(e) => setFilters((f) => ({ ...f, actionRequired: e.target.value, page: 1 }))}><option value="">All Actions</option><option value="true">Action Required</option><option value="false">No Action</option></select>
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_340px]">
          <NotificationTable
            rows={rows}
            selected={selected}
            setSelected={setSelected}
            allSelected={allSelected}
            setFilters={setFilters}
            page={data.page}
            pages={data.pages}
            onView={setDetail}
            onRelated={openRelated}
            onAction={rowAction}
            onConfirm={setConfirm}
          />
          <section className="space-y-4">
            <div className="carbon-panel">
              <h2 className="carbon-title">Recent Notifications</h2>
              <div className="mt-3 space-y-2">{recent.length ? recent.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.category} · {item.priority}</p></div>) : <Empty text="No recent notifications" />}</div>
            </div>
            <Preferences rows={preferences} onToggle={togglePreference} onSave={savePreferences} />
          </section>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Bulk Actions</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn-soft" disabled={!selected.length} onClick={() => runAction("bulk-read")}><CheckCircle2 size={16} /> Mark Selected as Read</button>
            <button className="btn-soft" disabled={!selected.length} onClick={() => runAction("bulk-unread")}><Undo2 size={16} /> Mark Selected as Unread</button>
            <button className="btn-soft" disabled={!selected.length} onClick={() => setConfirm({ title: "Archive selected notifications?", action: () => runAction("bulk-archive") })}><Archive size={16} /> Archive Selected</button>
            <button className="btn-soft text-red-700" disabled={!selected.length} onClick={() => setConfirm({ title: "Delete selected notifications?", action: () => runAction("bulk-delete") })}><Trash2 size={16} /> Delete Selected</button>
          </div>
        </section>
      </div>

      {detail && <DetailsModal row={detail} onClose={() => setDetail(null)} onRead={() => rowAction(detail, "read")} onArchive={() => setConfirm({ title: "Archive notification?", action: () => rowAction(detail, "archive") })} onDelete={() => setConfirm({ title: "Delete notification?", action: () => rowAction(detail, "delete") })} onRelated={() => openRelated(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this notification action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => { const action = confirm.action; setConfirm(null); action(); }}>Confirm</button></div></Modal>}
    </div>
  );
};

const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Badge = ({ children, tone = "slate" }) => <span className={`inline-flex items-center border px-2 py-1 text-xs font-bold ${tone === "red" ? "border-red-200 bg-red-50 text-red-700" : tone === "blue" ? "border-blue-200 bg-blue-50 text-blue-700" : tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-700"}`}>{children}</span>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not available"}</p></div>;

const NotificationTable = ({ rows, selected, setSelected, allSelected, setFilters, page, pages, onView, onRelated, onAction, onConfirm }) => (
  <section className="carbon-panel overflow-hidden">
    <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
      <h2 className="carbon-title">Notification List</h2>
      <div className="flex gap-2"><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortBy: "createdAt", sortOrder: f.sortOrder === "desc" ? "asc" : "desc" }))}>Sort Date</button><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortBy: "priority", sortOrder: f.sortOrder === "desc" ? "asc" : "desc" }))}>Sort Priority</button></div>
    </div>
    <div className="mt-4 overflow-x-auto">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            <th className="px-3 py-3"><input type="checkbox" checked={allSelected} onChange={(e) => setSelected(e.target.checked ? rows.map((row) => row.id) : [])} /></th>
            {["Notification ID", "Title", "Message", "Category", "Priority", "Date & Time", "Status", "Action Required", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length ? rows.map((row) => (
            <tr className="border-t border-slate-100 align-top" key={row.id}>
              <td className="px-3 py-3"><input type="checkbox" checked={selected.includes(row.id)} onChange={(e) => setSelected((items) => e.target.checked ? [...items, row.id] : items.filter((id) => id !== row.id))} /></td>
              <td className="px-3 py-3 font-bold">{row.notificationId}</td>
              <td className="px-3 py-3 font-bold">{row.title}</td>
              <td className="max-w-xs px-3 py-3 text-slate-600">{row.message}</td>
              <td className="px-3 py-3">{row.category}</td>
              <td className="px-3 py-3"><Badge tone={["High", "Critical"].includes(row.priority) ? "red" : "blue"}>{row.priority}</Badge></td>
              <td className="px-3 py-3">{new Date(row.createdAt).toLocaleString()}</td>
              <td className="px-3 py-3"><Badge tone={row.status === "Read" ? "green" : row.status === "Deleted" ? "red" : "slate"}>{row.status}</Badge></td>
              <td className="px-3 py-3">{row.actionRequired ? "Yes" : "No"}</td>
              <td className="px-3 py-3">
                <div className="flex flex-wrap gap-1">
                  <button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button>
                  <button className="btn-soft px-2" onClick={() => onAction(row, "read")}>Read</button>
                  <button className="btn-soft px-2" onClick={() => onAction(row, "unread")}>Unread</button>
                  <button className="btn-soft px-2" onClick={() => onConfirm({ title: "Archive notification?", action: () => onAction(row, "archive") })}>Archive</button>
                  <button className="btn-soft px-2 text-red-700" onClick={() => onConfirm({ title: "Delete notification?", action: () => onAction(row, "delete") })}>Delete</button>
                  <button className="btn-soft px-2" disabled={!row.relatedUrl} onClick={() => onRelated(row)}>Open</button>
                </div>
              </td>
            </tr>
          )) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="10">No notifications found</td></tr>}
        </tbody>
      </table>
    </div>
    <div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div>
  </section>
);

const Preferences = ({ rows, onToggle, onSave }) => (
  <section className="carbon-panel">
    <h2 className="carbon-title">Notification Preferences</h2>
    <div className="mt-3 space-y-3">
      {rows.map((item, index) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.category}><p className="font-bold">{item.category}</p><div className="mt-2 grid grid-cols-2 gap-2 text-xs font-bold"><label><input type="checkbox" checked={item.emailNotifications} onChange={() => onToggle(index, "emailNotifications")} /> Email</label><label><input type="checkbox" checked={item.inAppNotifications} onChange={() => onToggle(index, "inAppNotifications")} /> In-App</label><label><input type="checkbox" checked={item.smsNotifications} onChange={() => onToggle(index, "smsNotifications")} /> SMS</label><label><input type="checkbox" checked={item.pushNotifications} onChange={() => onToggle(index, "pushNotifications")} /> Push</label></div></div>)}
    </div>
    <button className="btn-primary mt-3" onClick={onSave}>Save Preferences</button>
  </section>
);

const DetailsModal = ({ row, onClose, onRead, onArchive, onDelete, onRelated }) => (
  <Modal title="Notification Details" onClose={onClose}>
    <div className="grid gap-3 md:grid-cols-2">
      <Info label="Title" value={row.title} />
      <Info label="Category" value={row.category} />
      <Info label="Priority" value={row.priority} />
      <Info label="Created Date" value={new Date(row.createdAt).toLocaleString()} />
      <Info label="Related Module" value={row.relatedModule} />
      <Info label="Related Request ID" value={row.relatedRequestId} />
      <Info label="Action Required" value={row.actionRequired ? "Yes" : "No"} />
      <Info label="Status" value={row.status} />
    </div>
    <div className="mt-3 border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">Full Message</p><p className="mt-1 font-semibold">{row.fullMessage || row.message}</p></div>
    <div className="mt-3 grid gap-3 md:grid-cols-2">
      <div className="border border-slate-200 bg-white p-3"><p className="font-bold">Attachments</p>{row.attachments?.length ? row.attachments.map((item) => <p className="mt-1 text-sm font-semibold" key={item.id}>{item.fileName}</p>) : <p className="mt-1 text-sm text-slate-500">No attachments</p>}</div>
      <div className="border border-slate-200 bg-white p-3"><p className="font-bold">Activity History</p>{row.history?.length ? row.history.map((item) => <p className="mt-1 text-sm font-semibold" key={item.id}>{item.action} by {item.actor}</p>) : <p className="mt-1 text-sm text-slate-500">No history</p>}</div>
    </div>
    <div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onRead}>Mark as Read</button><button className="btn-soft" onClick={onRelated}>Open Related Page</button><button className="btn-soft" onClick={onArchive}>Archive</button><button className="btn-soft text-red-700" onClick={onDelete}>Delete</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div>
  </Modal>
);

export default EmployeeNotifications;
