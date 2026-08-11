import jsPDF from "jspdf";
import { AlertTriangle, Download, Eye, FileDown, History, Loader2, Printer, Search, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const fallbackCategories = ["Login History", "Logout History", "User Activity Logs", "Admin Action Logs", "Role & Permission Changes", "Employee Data Changes", "Payroll Changes", "Attendance Changes", "Leave Changes", "Recruitment Changes", "Report Downloads", "Export Logs", "Security Alerts", "System Errors"];
const severities = ["Info", "Low", "Medium", "High", "Critical"];
const statuses = ["Success", "Failed", "Warning", "Blocked", "Unauthorized"];
const reports = ["Daily Audit Report", "User Activity Report", "Admin Action Report", "Security Report", "Login History Report", "Export History Report", "Permission Change Report"];

const AuditLogs = () => {
  const [summary, setSummary] = useState({});
  const [data, setData] = useState({ rows: [], page: 1, pages: 1, total: 0, categories: fallbackCategories, securityAlerts: [], notifications: [] });
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: "", role: "", module: "", actionType: "", status: "", dateRange: "", ipAddress: "", device: "", severity: "", sortBy: "timestamp", sortOrder: "desc" });
  const [detail, setDetail] = useState(null);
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
      const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const [dashboard, logs] = await Promise.all([
        api.get("/settings/audit-logs/dashboard"),
        api.get(`/settings/audit-logs?${params}`)
      ]);
      setSummary(dashboard.data.data || {});
      setData(logs.data.data || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, [filters.page, filters.role, filters.module, filters.actionType, filters.status, filters.severity, filters.sortOrder]);

  const roles = useMemo(() => [...new Set((data.rows || []).map((row) => row.userRole).filter(Boolean))], [data.rows]);
  const modules = useMemo(() => [...new Set((data.rows || []).map((row) => row.module).filter(Boolean))], [data.rows]);
  const categories = data.categories || fallbackCategories;

  const openDetail = async (row) => {
    try {
      const response = await api.get(`/settings/audit-logs/${row.id}`);
      setDetail(response.data.data);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format) => {
    try {
      const response = await api.post("/settings/audit-logs/export", { ...filters, format });
      const rows = response.data.data.records || [];
      if (format === "pdf") {
        downloadPdf(rows, "Audit Logs Report");
      } else {
        const content = format === "xlsx" ? toExcel(rows) : toCsv(rows);
        const url = URL.createObjectURL(new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = `audit-logs.${format === "xlsx" ? "xls" : "csv"}`;
        link.click();
        URL.revokeObjectURL(url);
      }
      notify(`Audit logs exported as ${format.toUpperCase()}`);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const generateReport = async (type) => {
    try {
      const response = await api.get(`/settings/audit-logs/report?type=${encodeURIComponent(type)}`);
      downloadPdf(response.data.data.records || [], type);
      notify("Audit report generated");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onExport={exportData} />
        <Summary summary={summary} />
        <Categories rows={categories} />
        <Filters filters={filters} setFilters={setFilters} roles={roles} modules={modules} categories={categories} onSearch={loadAll} />
        <LogsTable data={data} setFilters={setFilters} onView={openDetail} onDownload={(row) => downloadPdf([row], row.logId)} />
        <section className="grid gap-4 xl:grid-cols-2">
          <SecurityAlerts rows={data.securityAlerts || []} />
          <Analytics rows={data.rows || []} />
        </section>
        <section className="grid gap-4 xl:grid-cols-2">
          <Reports onGenerate={generateReport} />
          <Notifications rows={data.notifications || []} />
        </section>
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onDownload={() => downloadPdf([detail], detail.logId)} />}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Administration</p><h1 className="mt-1 text-2xl font-black">Audit Logs</h1><p className="mt-1 text-sm font-semibold text-slate-600">Track login history, admin actions, user activities, security events, data changes, and system audit trails.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Audit Report</button></div></div></section>;
const Summary = ({ summary }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Logs", summary.totalLogs], ["Login Logs", summary.loginLogs], ["Admin Actions", summary.adminActions], ["Failed Login Attempts", summary.failedLoginAttempts], ["Data Changes", summary.dataChanges], ["Security Alerts", summary.securityAlerts], ["Today's Activities", summary.todaysActivities], ["Suspicious Activities", summary.suspiciousActivities]].map(([label, value]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><History size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Categories = ({ rows }) => <section className="carbon-panel"><h2 className="carbon-title">Audit Log Categories</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{rows.map((row) => <div className="border border-slate-200 bg-white p-3 text-sm font-bold" key={row}>{row}</div>)}</div></section>;
const Filters = ({ filters, setFilters, roles, modules, categories, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-9"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search User" value={filters.search} onChange={(e) => setFilters((row) => ({ ...row, search: e.target.value }))} onBlur={onSearch} /></label><Select label="Role" value={filters.role} options={roles} onChange={(value) => setFilters((row) => ({ ...row, role: value, page: 1 }))} /><Select label="Module" value={filters.module} options={modules} onChange={(value) => setFilters((row) => ({ ...row, module: value, page: 1 }))} /><Select label="Action Type" value={filters.actionType} options={categories} onChange={(value) => setFilters((row) => ({ ...row, actionType: value, page: 1 }))} /><Select label="Status" value={filters.status} options={statuses} onChange={(value) => setFilters((row) => ({ ...row, status: value, page: 1 }))} /><input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((row) => ({ ...row, dateRange: e.target.value }))} /><input className={inputClass} placeholder="IP Address" value={filters.ipAddress} onChange={(e) => setFilters((row) => ({ ...row, ipAddress: e.target.value }))} onBlur={onSearch} /><input className={inputClass} placeholder="Device" value={filters.device} onChange={(e) => setFilters((row) => ({ ...row, device: e.target.value }))} onBlur={onSearch} /><Select label="Severity" value={filters.severity} options={severities} onChange={(value) => setFilters((row) => ({ ...row, severity: value, page: 1 }))} /></div><div className="mt-3 flex flex-wrap gap-2"><button className="btn-soft" onClick={onSearch}>Apply Search</button><button className="btn-soft" onClick={() => setFilters((row) => ({ ...row, sortOrder: row.sortOrder === "asc" ? "desc" : "asc" }))}>Sort {filters.sortOrder}</button></div></section>;

const LogsTable = ({ data, setFilters, onView, onDownload }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Audit Logs Table</h2><div className="mt-3 overflow-x-auto"><table className="min-w-[1700px] w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Log ID", "User Name", "User Role", "Module", "Action Type", "Description", "Old Value", "New Value", "IP Address", "Device", "Browser", "Date & Time", "Status", "Actions"].map((head) => <th className="px-3 py-3" key={head}>{head}</th>)}</tr></thead><tbody>{data.rows?.length ? data.rows.map((row) => <tr className="border-t border-slate-100 align-top" key={row.id}><td className="px-3 py-3 font-bold">{row.logId}</td><td className="px-3 py-3">{row.userName}</td><td className="px-3 py-3">{row.userRole}</td><td className="px-3 py-3">{row.module}</td><td className="px-3 py-3">{row.actionType}</td><td className="px-3 py-3">{row.description}</td><td className="px-3 py-3">{row.oldValue || "-"}</td><td className="px-3 py-3">{row.newValue || "-"}</td><td className="px-3 py-3">{row.ipAddress}</td><td className="px-3 py-3">{row.device}</td><td className="px-3 py-3">{row.browser}</td><td className="px-3 py-3">{row.timestamp}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /> View</button><button className="btn-soft px-2" onClick={() => onDownload(row)}><Download size={14} /> Download</button><button className="btn-soft px-2" onClick={() => window.print()}><Printer size={14} /> Print</button><button className="btn-soft px-2" onClick={() => onDownload(row)}>Export</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center font-bold text-slate-500" colSpan="14">No audit logs found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={data.page <= 1} onClick={() => setFilters((row) => ({ ...row, page: row.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {data.page} of {data.pages}</span><button className="btn-soft" disabled={data.page >= data.pages} onClick={() => setFilters((row) => ({ ...row, page: row.page + 1 }))}>Next</button></div></section>;
const SecurityAlerts = ({ rows }) => <section className="carbon-panel"><h2 className="carbon-title">Security Alerts</h2><div className="mt-3 grid gap-2">{["Failed Login Attempt", "Unauthorized Access Attempt", "Permission Change", "Role Change", "Password Change", "Suspicious IP", "Multiple Login Attempts", "Data Export Alert"].map((type) => <div className="flex items-center justify-between border border-slate-200 bg-white p-3" key={type}><span className="font-bold">{type}</span><span className="text-sm font-bold text-slate-500">{rows.filter((row) => row.alertType === type || row.alertType === type.replace("Attempt", "Attempts")).length}</span></div>)}</div></section>;
const Analytics = ({ rows }) => { const charts = [["Logs by Module", countRows(rows, "module")], ["Logs by Action Type", countRows(rows, "actionType")], ["Failed Login Trend", rows.filter((row) => row.status === "Failed").map((row) => ({ label: row.timestamp, value: 1 }))], ["Security Alerts Trend", rows.filter((row) => ["High", "Critical"].includes(row.severity)).map((row) => ({ label: row.timestamp, value: 1 }))], ["User Activity Trend", countRows(rows, "userName")], ["Admin Actions Trend", rows.filter((row) => row.userRole === "admin").map((row) => ({ label: row.timestamp, value: 1 }))]]; return <section className="carbon-panel"><h2 className="carbon-title">Charts / Analytics</h2><div className="mt-3 grid gap-3 sm:grid-cols-2">{charts.map(([title, items]) => <div className="border border-slate-200 bg-white p-3" key={title}><p className="min-h-8 text-xs font-bold uppercase leading-4 text-slate-600">{title}</p><div className="mt-3 flex h-24 items-end gap-1 overflow-hidden">{items.length ? items.map((item) => <span className="w-full bg-[#0f62fe]" title={`${item.label}: ${item.value}`} style={{ height: `${Math.min(88, Math.max(12, Number(item.value || 0) * 18))}px` }} key={`${title}-${item.label}`} />) : <span className="w-full bg-slate-200" style={{ height: "12px" }} />}</div></div>)}</div></section>; };
const Reports = ({ onGenerate }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{reports.map((report) => <button className="btn-soft justify-start" key={report} onClick={() => onGenerate(report)}><FileDown size={16} /> {report}</button>)}</div></section>;
const Notifications = ({ rows }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 grid gap-2">{rows.length ? rows.map((row) => <div className="border border-slate-200 bg-white p-3" key={row.id}><p className="font-bold">{row.title}</p><p className="text-sm font-semibold text-slate-500">{row.message}</p></div>) : <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">No audit notifications</div>}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access</h2><div className="mt-3 grid gap-2 md:grid-cols-5">{["Employee: No access", "Manager: No access unless allowed", "HR: View HR-related audit logs if allowed", "Admin: View audit logs", "Super Admin: Full access"].map((row) => <div className="border border-slate-200 bg-white p-3 text-sm font-bold" key={row}><ShieldCheck className="mb-2 text-[#0f62fe]" size={18} />{row}</div>)}</div><p className="mt-3 text-sm font-bold text-slate-600">Audit logs are read-only. Sensitive old/new values are masked by the backend.</p></section>;

const DetailModal = ({ row, onClose, onDownload }) => <Modal title="Audit Log Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="User Information" value={row.userName} /><Info label="Role" value={row.userRole} /><Info label="Module" value={row.module} /><Info label="Action Performed" value={row.actionType} /><Info label="Description" value={row.description} /><Info label="Old Value" value={row.oldValue} /><Info label="New Value" value={row.newValue} /><Info label="IP Address" value={row.ipAddress} /><Info label="Device Details" value={row.device} /><Info label="Browser Details" value={row.browser} /><Info label="Location" value={row.location} /><Info label="Timestamp" value={row.timestamp} /><Info label="Status" value={row.status} /><Info label="Related Record ID" value={row.relatedRecordId} /></div><div className="mt-3 border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">Activity Timeline</p><div className="mt-2 grid gap-2">{(row.timeline || []).map((item) => <div className="border border-slate-100 bg-slate-50 p-2 text-sm font-semibold" key={item}>{item}</div>)}</div></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onDownload}><Download size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button><button className="btn-primary" onClick={onClose}>Close</button></div></Modal>;

const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not available"}</p></div>;
const Select = ({ label, value, options, onChange }) => <select className={inputClass} value={value || ""} onChange={(event) => onChange(event.target.value)}><option value="">{label}</option>{options.map((item) => <option key={item}>{item}</option>)}</select>;
const countRows = (rows, key) => Object.entries(rows.reduce((acc, row) => ({ ...acc, [row[key] || "Unknown"]: (acc[row[key] || "Unknown"] || 0) + 1 }), {})).map(([label, value]) => ({ label, value }));
const downloadPdf = (rows, title) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text(title || "Audit Logs Report", 14, 16); pdf.setFontSize(9); rows.slice(0, 28).forEach((row, index) => pdf.text(`${row.logId || ""} ${row.userName || ""} ${row.module || ""} ${row.actionType || ""} ${row.status || ""}`, 14, 28 + index * 7)); pdf.save(`${String(title || "audit-logs").toLowerCase().replaceAll(" ", "-")}.pdf`); };
const toCsv = (rows) => [["Log ID", "User Name", "Role", "Module", "Action Type", "Description", "Old Value", "New Value", "IP Address", "Device", "Browser", "Timestamp", "Status"].join(","), ...rows.map((row) => [row.logId, row.userName, row.userRole, row.module, row.actionType, row.description, row.oldValue, row.newValue, row.ipAddress, row.device, row.browser, row.timestamp, row.status].map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.logId}</td><td>${row.userName}</td><td>${row.module}</td><td>${row.actionType}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default AuditLogs;
