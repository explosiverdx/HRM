import { BellRing, CheckCircle2, Copy, Download, Eye, Loader2, Mail, MessageSquare, Pencil, RotateCcw, Save, Search, Send, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const modules = ["Attendance", "Leave", "Payroll", "Recruitment", "Performance", "Administration", "Reports"];
const channels = ["Email", "SMS", "Push Notification", "WhatsApp", "In-App Notification", "Browser Notification"];
const roles = ["Super Admin", "Admin", "HR", "Manager", "Employee", "Recruiter", "Payroll", "Finance"];
const emptyRule = { ruleName: "", module: "Attendance", triggerEvent: "Check In Reminder", channel: "Email", recipientType: "Role", recipientEmail: "", recipientPhone: "", messageTemplate: "", priority: "Medium", delay: "0 minutes", repeat: "Once", status: "Active" };

const NotificationSettings = () => {
  const [summary, setSummary] = useState({});
  const [settingsData, setSettingsData] = useState({ settings: {}, channels: [], moduleNotifications: [], schedules: [], auditLogs: [] });
  const [rulesData, setRulesData] = useState({ rows: [], page: 1, pages: 1, total: 0 });
  const [templates, setTemplates] = useState([]);
  const [historyData, setHistoryData] = useState({ rows: [], page: 1, pages: 1 });
  const [preferences, setPreferences] = useState([]);
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: "", module: "", channel: "", status: "", sortBy: "ruleName", sortOrder: "asc" });
  const [historyFilters, setHistoryFilters] = useState({ page: 1, limit: 10, search: "", module: "", channel: "", status: "", sortBy: "date", sortOrder: "desc" });
  const [ruleDraft, setRuleDraft] = useState(emptyRule);
  const [templateDraft, setTemplateDraft] = useState(null);
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 2400);
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const ruleParams = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const historyParams = new URLSearchParams(Object.entries(historyFilters).filter(([, value]) => value !== "")).toString();
      const [dashboard, settings, rules, templateRows, history, prefs] = await Promise.all([
        api.get("/settings/notification-settings/dashboard"),
        api.get("/settings/notification-settings"),
        api.get(`/settings/notification-rules?${ruleParams}`),
        api.get("/settings/notification-templates"),
        api.get(`/settings/notification-history?${historyParams}`),
        api.get("/settings/notification-preferences")
      ]);
      setSummary(dashboard.data.data || {});
      setSettingsData(settings.data.data || {});
      setRulesData(rules.data.data || {});
      setTemplates(templateRows.data.data || []);
      setHistoryData(history.data.data || {});
      setPreferences(prefs.data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, [filters.page, filters.module, filters.channel, filters.status, filters.sortOrder, historyFilters.page, historyFilters.module, historyFilters.channel, historyFilters.status]);

  const eventsByModule = useMemo(() => {
    const grouped = {};
    (settingsData.moduleNotifications || []).forEach((row) => {
      grouped[row.module] = [...(grouped[row.module] || []), row.event];
    });
    return grouped;
  }, [settingsData.moduleNotifications]);

  const run = async (label, request) => {
    try {
      await request();
      notify(label);
      await loadAll();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  const updateSettings = (patch) => setSettingsData((state) => ({ ...state, settings: { ...state.settings, ...patch } }));
  const saveSettings = () => run("Notification settings updated", () => api.put("/settings/notification-settings", settingsData));

  const saveRule = () => {
    if (!ruleDraft.ruleName || !ruleDraft.module || !ruleDraft.triggerEvent) return notify("Rule name, module, and trigger event are required", "error");
    const request = ruleDraft.id ? api.put(`/settings/notification-rules/${ruleDraft.id}`, ruleDraft) : api.post("/settings/notification-rules", ruleDraft);
    return run(ruleDraft.id ? "Notification rule updated" : "Notification rule created", () => request).then(() => setRuleDraft(emptyRule));
  };

  const duplicateRule = (row) => setRuleDraft({ ...row, id: undefined, ruleName: `${row.ruleName} Copy`, status: "Draft" });
  const toggleRule = (row) => run(row.status === "Active" ? "Rule disabled" : "Rule enabled", () => api.put(`/settings/notification-rules/${row.id}`, { ...row, status: row.status === "Active" ? "Inactive" : "Active" }));
  const deleteRule = (row) => setConfirm({ title: "Delete notification rule?", action: () => run("Notification rule deleted", () => api.delete(`/settings/notification-rules/${row.id}`)) });
  const saveTemplate = () => run("Notification template updated", () => api.put(`/settings/notification-templates/${templateDraft.id}`, templateDraft)).then(() => setTemplateDraft(null));
  const sendTest = (channel) => run(`Test ${channel} sent`, () => api.post("/settings/test-notification", { channel, message: `Test ${channel} notification` }));
  const savePreferences = () => run("Notification preferences updated", () => api.put("/settings/notification-preferences", { preferences }));

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onSave={() => setConfirm({ title: "Save notification settings?", action: saveSettings })} />
        <Summary summary={summary} />
        <GlobalSettings settings={settingsData.settings || {}} update={updateSettings} onSave={() => setConfirm({ title: "Save global notification settings?", action: saveSettings })} />
        <Channels rows={settingsData.channels || []} setRows={(rows) => setSettingsData((state) => ({ ...state, channels: rows }))} />
        <ModuleNotifications rows={settingsData.moduleNotifications || []} setRows={(rows) => setSettingsData((state) => ({ ...state, moduleNotifications: rows }))} />
        <RuleForm draft={ruleDraft} setDraft={setRuleDraft} eventsByModule={eventsByModule} onSave={() => setConfirm({ title: ruleDraft.id ? "Update notification rule?" : "Save notification rule?", action: saveRule })} onDraft={() => { setRuleDraft((row) => ({ ...row, status: "Draft" })); notify("Notification rule draft saved"); }} onReset={() => setRuleDraft(emptyRule)} />
        <RuleFilters filters={filters} setFilters={setFilters} onSearch={loadAll} />
        <RulesTable data={rulesData} setFilters={setFilters} onView={setDetail} onEdit={setRuleDraft} onDuplicate={duplicateRule} onToggle={toggleRule} onDelete={deleteRule} />
        <section className="grid gap-4 xl:grid-cols-2">
          <Templates rows={templates} onEdit={setTemplateDraft} />
          <Schedules rows={settingsData.schedules || []} />
        </section>
        <section className="grid gap-4 xl:grid-cols-2">
          <HistoryTable data={historyData} filters={historyFilters} setFilters={setHistoryFilters} onSearch={loadAll} />
          <TestNotifications onSend={sendTest} />
        </section>
        <Preferences rows={preferences} setRows={setPreferences} onSave={() => setConfirm({ title: "Save notification preferences?", action: savePreferences })} />
        <Audit rows={settingsData.auditLogs || []} />
      </div>
      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onEdit={() => { setRuleDraft(detail); setDetail(null); }} />}
      {templateDraft && <TemplateModal draft={templateDraft} setDraft={setTemplateDraft} onClose={() => setTemplateDraft(null)} onSave={() => setConfirm({ title: "Save notification template?", action: saveTemplate })} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this notification settings action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onSave }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Administration</p><h1 className="mt-1 text-2xl font-black">Notification Settings</h1><p className="mt-1 text-sm font-semibold text-slate-600">Manage email, SMS, push notifications, WhatsApp alerts, reminders, approvals, and notification preferences.</p></div><button className="btn-primary" onClick={onSave}><Save size={16} /> Save Settings</button></div></section>;
const Summary = ({ summary }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Notification Rules", summary.totalNotificationRules], ["Active Notifications", summary.activeNotifications], ["Email Notifications", summary.emailNotifications], ["SMS Notifications", summary.smsNotifications], ["Push Notifications", summary.pushNotifications], ["WhatsApp Notifications", summary.whatsAppNotifications], ["Pending Alerts", summary.pendingAlerts], ["Failed Notifications", summary.failedNotifications]].map(([label, value]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><BellRing size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;

const GlobalSettings = ({ settings, update, onSave }) => <section className="carbon-panel"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Global Notification Settings</h2><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => update({ enableAllNotifications: true })}>Enable All Notifications</button><button className="btn-soft" onClick={() => update({ enableAllNotifications: false })}>Disable All Notifications</button><button className="btn-primary" onClick={onSave}><Save size={16} /> Save</button></div></div><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-4"><Input label="Quiet Hours" value={settings.quietHours} onChange={(value) => update({ quietHours: value })} />{["weekendNotifications", "holidayNotifications", "workingHourNotifications", "notificationSound", "desktopNotification", "mobileNotification", "enableAllNotifications"].map((key) => <Toggle key={key} label={labelize(key)} checked={settings[key]} onChange={(checked) => update({ [key]: checked })} />)}</div></section>;
const Channels = ({ rows, setRows }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Notification Channels</h2><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Channel", "Enable / Disable", "Default Sender", "Priority", "Retry Attempts", "Delivery Status"].map((head) => <th className="px-3 py-3" key={head}>{head}</th>)}</tr></thead><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.name}</td><td className="px-3 py-3"><input type="checkbox" checked={row.enabled} onChange={(e) => setRows(rows.map((item) => item.id === row.id ? { ...item, enabled: e.target.checked } : item))} /></td><td className="px-3 py-3"><input className={inputClass} value={row.defaultSender} onChange={(e) => setRows(rows.map((item) => item.id === row.id ? { ...item, defaultSender: e.target.value } : item))} /></td><td className="px-3 py-3"><Select value={row.priority} options={["High", "Medium", "Low"]} onChange={(value) => setRows(rows.map((item) => item.id === row.id ? { ...item, priority: value } : item))} /></td><td className="px-3 py-3"><input className={inputClass} value={row.retryAttempts} onChange={(e) => setRows(rows.map((item) => item.id === row.id ? { ...item, retryAttempts: e.target.value } : item))} /></td><td className="px-3 py-3 font-bold">{row.deliveryStatus}</td></tr>)}</tbody></table></div></section>;
const ModuleNotifications = ({ rows, setRows }) => <section className="carbon-panel"><h2 className="carbon-title">HRMS Module Notifications</h2><div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{modules.map((module) => <div className="border border-slate-200 bg-white p-3" key={module}><p className="font-black">{module}</p><div className="mt-2 grid gap-2">{rows.filter((row) => row.module === module).map((row) => <Toggle key={row.id} label={row.event} checked={row.enabled} onChange={(checked) => setRows(rows.map((item) => item.id === row.id ? { ...item, enabled: checked } : item))} />)}</div></div>)}</div></section>;

const RuleForm = ({ draft, setDraft, eventsByModule, onSave, onDraft, onReset }) => <section className="carbon-panel"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Create Notification Rule</h2><div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={onSave}><Save size={16} /> Save</button><button className="btn-soft" onClick={onDraft}>Save Draft</button><button className="btn-soft" onClick={() => setDraft(emptyRule)}><X size={16} /> Cancel</button><button className="btn-soft" onClick={onReset}><RotateCcw size={16} /> Reset</button></div></div><div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4"><Input label="Rule Name" value={draft.ruleName} onChange={(value) => setDraft((row) => ({ ...row, ruleName: value }))} /><Select label="Module" value={draft.module} options={modules} onChange={(value) => setDraft((row) => ({ ...row, module: value, triggerEvent: eventsByModule[value]?.[0] || "" }))} /><Select label="Event Trigger" value={draft.triggerEvent} options={eventsByModule[draft.module] || []} onChange={(value) => setDraft((row) => ({ ...row, triggerEvent: value }))} /><Select label="Notification Channel" value={draft.channel} options={channels} onChange={(value) => setDraft((row) => ({ ...row, channel: value }))} /><Select label="Recipient Type" value={draft.recipientType} options={["Role", "Employee", "Manager", "Department", "All Employees"]} onChange={(value) => setDraft((row) => ({ ...row, recipientType: value }))} /><Input label="Recipient Email" value={draft.recipientEmail} onChange={(value) => setDraft((row) => ({ ...row, recipientEmail: value }))} /><Input label="Recipient Phone" value={draft.recipientPhone} onChange={(value) => setDraft((row) => ({ ...row, recipientPhone: value }))} /><Input label="Message Template" value={draft.messageTemplate} onChange={(value) => setDraft((row) => ({ ...row, messageTemplate: value }))} /><Select label="Priority" value={draft.priority} options={["High", "Medium", "Low"]} onChange={(value) => setDraft((row) => ({ ...row, priority: value }))} /><Input label="Delay" value={draft.delay} onChange={(value) => setDraft((row) => ({ ...row, delay: value }))} /><Input label="Repeat" value={draft.repeat} onChange={(value) => setDraft((row) => ({ ...row, repeat: value }))} /><Select label="Status" value={draft.status} options={["Active", "Inactive", "Draft"]} onChange={(value) => setDraft((row) => ({ ...row, status: value }))} /></div></section>;
const RuleFilters = ({ filters, setFilters, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Rule Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-5"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search" value={filters.search} onChange={(e) => setFilters((row) => ({ ...row, search: e.target.value }))} onBlur={onSearch} /></label><Select label="Module" value={filters.module} options={modules} onChange={(value) => setFilters((row) => ({ ...row, module: value, page: 1 }))} /><Select label="Channel" value={filters.channel} options={channels} onChange={(value) => setFilters((row) => ({ ...row, channel: value, page: 1 }))} /><Select label="Status" value={filters.status} options={["Active", "Inactive", "Draft"]} onChange={(value) => setFilters((row) => ({ ...row, status: value, page: 1 }))} /><button className="btn-soft" onClick={() => setFilters((row) => ({ ...row, sortOrder: row.sortOrder === "asc" ? "desc" : "asc" }))}>Sort {filters.sortOrder}</button></div></section>;
const RulesTable = ({ data, setFilters, onView, onEdit, onDuplicate, onToggle, onDelete }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Notification Rules Table</h2><div className="mt-3 overflow-x-auto"><table className="min-w-[1200px] w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Rule Name", "Module", "Channel", "Trigger Event", "Recipients", "Priority", "Status", "Last Triggered", "Actions"].map((head) => <th className="px-3 py-3" key={head}>{head}</th>)}</tr></thead><tbody>{data.rows?.length ? data.rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.ruleName}</td><td className="px-3 py-3">{row.module}</td><td className="px-3 py-3">{row.channel}</td><td className="px-3 py-3">{row.triggerEvent}</td><td className="px-3 py-3">{row.recipients}</td><td className="px-3 py-3">{row.priority}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3">{row.lastTriggered}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onEdit(row)}><Pencil size={14} /></button><button className="btn-soft px-2" onClick={() => onDuplicate(row)}><Copy size={14} /></button><button className="btn-soft px-2" onClick={() => onToggle(row)}>{row.status === "Active" ? "Disable" : "Enable"}</button><button className="btn-soft px-2 text-red-700" onClick={() => onDelete(row)}><Trash2 size={14} /></button></div></td></tr>) : <tr><td className="px-3 py-8 text-center font-bold text-slate-500" colSpan="9">No notification rules found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={data.page <= 1} onClick={() => setFilters((row) => ({ ...row, page: row.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {data.page} of {data.pages}</span><button className="btn-soft" disabled={data.page >= data.pages} onClick={() => setFilters((row) => ({ ...row, page: row.page + 1 }))}>Next</button></div></section>;

const Templates = ({ rows, onEdit }) => <section className="carbon-panel"><h2 className="carbon-title">Notification Templates</h2><div className="mt-3 grid gap-3 md:grid-cols-2">{rows.map((row) => <div className="border border-slate-200 bg-white p-3" key={row.id}><div className="flex items-center justify-between gap-2"><div><p className="font-black">{row.name}</p><p className="text-xs font-bold uppercase text-slate-500">{row.type}</p></div><button className="btn-soft px-2" onClick={() => onEdit(row)}><Pencil size={14} /> Edit</button></div><p className="mt-2 text-sm font-semibold text-slate-600">{row.subject || row.body}</p><p className="mt-2 text-xs font-bold text-slate-500">Variables: {row.variables}</p><p className="mt-2 border border-slate-200 bg-slate-50 p-2 text-sm">{row.preview}</p></div>)}</div></section>;
const Schedules = ({ rows }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Scheduled Notifications</h2><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Notification Name", "Frequency", "Schedule Time", "Recipients", "Status", "Next Run", "Actions"].map((head) => <th className="px-3 py-3" key={head}>{head}</th>)}</tr></thead><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.notificationName}</td><td className="px-3 py-3">{row.frequency}</td><td className="px-3 py-3">{row.scheduleTime}</td><td className="px-3 py-3">{row.recipients}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3">{row.nextRun}</td><td className="px-3 py-3">{row.actions}</td></tr>)}</tbody></table></div></section>;
const HistoryTable = ({ data, filters, setFilters, onSearch }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Notification History</h2><div className="mt-3 grid gap-3 md:grid-cols-5"><input className={inputClass} placeholder="Search" value={filters.search} onChange={(e) => setFilters((row) => ({ ...row, search: e.target.value }))} onBlur={onSearch} /><Select label="Module" value={filters.module} options={modules} onChange={(value) => setFilters((row) => ({ ...row, module: value, page: 1 }))} /><Select label="Channel" value={filters.channel} options={channels} onChange={(value) => setFilters((row) => ({ ...row, channel: value, page: 1 }))} /><Select label="Status" value={filters.status} options={["Delivered", "Failed", "Pending"]} onChange={(value) => setFilters((row) => ({ ...row, status: value, page: 1 }))} /><input className={inputClass} placeholder="Date Range" /></div><div className="mt-3 overflow-x-auto"><table className="min-w-[900px] w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Date", "User", "Module", "Channel", "Message", "Delivery Status", "Error", "Sent By"].map((head) => <th className="px-3 py-3" key={head}>{head}</th>)}</tr></thead><tbody>{data.rows?.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3">{row.date}</td><td className="px-3 py-3 font-bold">{row.user}</td><td className="px-3 py-3">{row.module}</td><td className="px-3 py-3">{row.channel}</td><td className="px-3 py-3">{row.message}</td><td className="px-3 py-3 font-bold">{row.deliveryStatus}</td><td className="px-3 py-3">{row.error || "-"}</td><td className="px-3 py-3">{row.sentBy}</td></tr>)}</tbody></table></div></section>;
const TestNotifications = ({ onSend }) => <section className="carbon-panel"><h2 className="carbon-title">Test Notification</h2><div className="mt-3 grid gap-2 sm:grid-cols-2">{[["Send Test Email", "Email", Mail], ["Send Test SMS", "SMS", MessageSquare], ["Send Test Push", "Push Notification", Send], ["Send Test WhatsApp", "WhatsApp", MessageSquare], ["Send Test In-App Notification", "In-App Notification", BellRing]].map(([label, channel, Icon]) => <button className="btn-soft justify-start" key={channel} onClick={() => onSend(channel)}><Icon size={16} /> {label}</button>)}</div></section>;
const Preferences = ({ rows, setRows, onSave }) => <section className="carbon-panel overflow-hidden"><div className="flex items-center justify-between gap-2"><h2 className="carbon-title">Role Based Notification Settings</h2><button className="btn-primary" onClick={onSave}><Save size={16} /> Save Preferences</button></div><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Role", "Email", "SMS", "WhatsApp", "Push", "Browser", "In-App"].map((head) => <th className="px-3 py-3" key={head}>{head}</th>)}</tr></thead><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.role}</td>{["email", "sms", "whatsapp", "push", "browser", "inApp"].map((key) => <td className="px-3 py-3" key={key}><input type="checkbox" checked={row[key]} onChange={(e) => setRows(rows.map((item) => item.id === row.id ? { ...item, [key]: e.target.checked } : item))} /></td>)}</tr>)}</tbody></table></div><div className="mt-3 grid gap-2 md:grid-cols-4">{roles.map((role) => <div className="border border-slate-200 bg-white p-3 text-sm font-bold" key={role}><CheckCircle2 className="mb-2 text-[#0f62fe]" size={18} />{role}</div>)}</div></section>;
const Audit = ({ rows }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Notification Setting Change Log</h2><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Action", "Actor", "Notes", "Created At"].map((head) => <th className="px-3 py-3" key={head}>{head}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.action}</td><td className="px-3 py-3">{row.actor}</td><td className="px-3 py-3">{row.notes}</td><td className="px-3 py-3">{String(row.createdAt).slice(0, 24)}</td></tr>) : <tr><td className="px-3 py-8 text-center font-bold text-slate-500" colSpan="4">No audit logs found</td></tr>}</tbody></table></div></section>;

const DetailModal = ({ row, onClose, onEdit }) => <Modal title="Notification Rule Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2">{Object.entries(row).filter(([key]) => key !== "id").map(([key, value]) => <Info key={key} label={labelize(key)} value={value} />)}</div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Close</button><button className="btn-primary" onClick={onEdit}>Edit Rule</button></div></Modal>;
const TemplateModal = ({ draft, setDraft, onClose, onSave }) => <Modal title={`${draft.type} Template Editor`} onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Input label="Template Name" value={draft.name} onChange={(value) => setDraft((row) => ({ ...row, name: value }))} /><Input label="Subject / Title" value={draft.subject || draft.title || ""} onChange={(value) => setDraft((row) => ({ ...row, subject: value, title: value }))} /><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Email Body / Message</span><textarea className={inputClass} rows={4} value={draft.body || ""} onChange={(e) => setDraft((row) => ({ ...row, body: e.target.value, message: e.target.value, preview: e.target.value }))} /></label><Input label="Variables" value={draft.variables} onChange={(value) => setDraft((row) => ({ ...row, variables: value }))} /><Input label="Redirect URL" value={draft.redirectUrl || ""} onChange={(value) => setDraft((row) => ({ ...row, redirectUrl: value }))} /><Input label="Icon" value={draft.icon || ""} onChange={(value) => setDraft((row) => ({ ...row, icon: value }))} /><Input label="Action Button" value={draft.actionButton || ""} onChange={(value) => setDraft((row) => ({ ...row, actionButton: value }))} /><Info label="Character Counter" value={`${(draft.body || "").length} characters`} /><Info label="Preview" value={draft.preview || draft.body} /></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={onSave}>Save Template</button></div></Modal>;

const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{String(value || "Not updated")}</p></div>;
const Input = ({ label, value, onChange }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span><input className={inputClass} value={value ?? ""} onChange={(event) => onChange(event.target.value)} /></label>;
const Select = ({ label, value, options, onChange }) => <select className={inputClass} value={value || ""} onChange={(event) => onChange(event.target.value)}><option value="">{label || "Select"}</option>{options.map((item) => <option key={item}>{item}</option>)}</select>;
const Toggle = ({ label, checked, onChange }) => <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={Boolean(checked)} onChange={(event) => onChange(event.target.checked)} />{label}</label>;
const labelize = (key) => key.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());

export default NotificationSettings;
