import jsPDF from "jspdf";
import { Download, Eye, FileDown, Loader2, Mail, Printer, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const categories = ["Employee Reports", "Attendance Reports", "Leave Reports", "Payroll Reports", "Recruitment Reports", "Performance Reports", "Department Reports", "Live Tracking Reports", "Administration Reports", "Audit Logs", "Activity Logs", "User Reports", "System Reports"];
const frequencies = ["Daily", "Weekly", "Monthly", "Quarterly", "Yearly", "Custom"];

const ExportCenter = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [templates, setTemplates] = useState([]);
  const [filters, setFilters] = useState({ search: "", department: "", employee: "", designation: "", location: "", dateRange: "", month: "", year: "", financialYear: "", reportType: "", exportFormat: "", page: 1, limit: 10, sortOrder: "asc" });
  const [detail, setDetail] = useState(null);
  const [emailReport, setEmailReport] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const [dashRes, historyRes, templatesRes] = await Promise.all([
        api.get(`/reports/export-center/dashboard?${query}`),
        api.get(`/reports/export-center/history?${query}`),
        api.get("/reports/export-center/templates")
      ]);
      setDashboard(dashRes.data.data);
      setData(historyRes.data.data);
      setTemplates(templatesRes.data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [filters.page, filters.department, filters.employee, filters.designation, filters.location, filters.dateRange, filters.month, filters.year, filters.financialYear, filters.reportType, filters.exportFormat, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.reportName} ${row.module} ${row.generatedBy}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const confirmAction = (title, action) => setConfirm({ title, action });
  const confirmExport = (format, row = null) => confirmAction(`${format === "pdf" ? "Download PDF" : `Export ${format.toUpperCase()}`}?`, () => exportData(format, row));
  const confirmPrint = (row = null) => confirmAction("Print report?", () => printReport(row));

  const exportData = async (format, row = null) => {
    setProgress(true);
    try {
      notify("Export started");
      if (format === "pdf") return downloadPdf(row || rows[0]);
      const response = await api.post("/reports/export-center/export", { format, reportId: row?.id, action: "export" });
      const exportRows = row ? [row] : rows;
      const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
      const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = response.data.data.fileName;
      link.click();
      URL.revokeObjectURL(link.href);
      notify("Export completed");
      setConfirm(null);
    } catch (err) {
      notify(err.message || "Export failed", "error");
      setConfirm(null);
    } finally {
      setProgress(false);
    }
  };

  const downloadPdf = async (row = detail) => {
    if (!row) {
      notify("No report selected", "error");
      setProgress(false);
      setConfirm(null);
      return;
    }
    try {
      await api.post("/reports/export-center/export", { format: "pdf", reportId: row.id, action: "download" });
      makePdf(row).save(`${row.reportName.toLowerCase().replaceAll(" ", "-")}.pdf`);
      notify("Download ready");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setProgress(false);
      setConfirm(null);
    }
  };

  const printReport = async (row = null) => {
    try {
      await api.post("/reports/export-center/export", { format: "print", reportId: row?.id, action: "print" });
      window.print();
      notify("Export completed");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  const sendEmail = async (payload) => {
    try {
      await api.post("/reports/export-center/email", payload);
      notify("Email sent");
      setEmailReport(null);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const createSchedule = async (payload) => {
    try {
      await api.post("/reports/export-center/schedule", payload);
      notify("Schedule created");
      setSchedule(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const scheduleAction = async (method, item = {}) => {
    try {
      if (method === "delete") await api.delete(`/reports/export-center/schedule/${item.id}`);
      if (method === "pause") await api.put(`/reports/export-center/schedule/${item.id}`, { ...item, status: "Paused" });
      if (method === "run") await api.post("/reports/export-center/export", { reportName: item.reportName, format: "pdf", action: "run-now" });
      notify(method === "run" ? "Export started" : "Schedule updated");
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      {progress && <div className="fixed left-1/2 top-20 z-50 -translate-x-1/2 border border-[#0f62fe] bg-white px-4 py-3 text-sm font-bold text-[#0f62fe] shadow"><Loader2 className="mr-2 inline animate-spin" size={16} /> Export in progress</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onExport={confirmExport} onPrint={() => confirmPrint()} onSchedule={() => setSchedule({})} />
        <Summary cards={dashboard?.summary} />
        <CategoryGrid onExport={confirmExport} />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} templates={templates} />
        <ExportTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onPreview={setDetail} onExport={confirmExport} onEmail={setEmailReport} onPrint={confirmPrint} onDelete={(row) => confirmAction("Delete export history?", () => { notify("Export history deleted"); setConfirm(null); })} />
        <RecentDownloads rows={rows} />
        <ScheduledExports rows={dashboard?.schedules || []} onCreate={() => setSchedule({})} onEdit={setSchedule} onPause={(row) => scheduleAction("pause", row)} onDelete={(row) => scheduleAction("delete", row)} onRun={(row) => scheduleAction("run", row)} />
        <Charts charts={dashboard?.charts} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <PreviewModal row={detail} onClose={() => setDetail(null)} onDownload={() => confirmExport("pdf", detail)} onPrint={() => confirmPrint(detail)} />}
      {emailReport && <EmailModal row={emailReport} onClose={() => setEmailReport(null)} onSend={sendEmail} />}
      {schedule && <ScheduleModal row={schedule} onClose={() => setSchedule(null)} onSave={createSchedule} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this Export Center action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport, onPrint, onSchedule }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Reports & Analytics</p><h1 className="mt-1 text-2xl font-black">Export Center</h1><p className="mt-1 text-sm font-semibold text-slate-600">Export reports, download PDFs, Excel files, CSV reports and schedule automated report generation.</p></div><div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={onPrint}><Printer size={16} /> Print Report</button><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Bulk Export</button><button className="btn-soft" onClick={onSchedule}>Create Schedule</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Reports Available", cards.totalReportsAvailable], ["Excel Exports Today", cards.excelExportsToday], ["PDF Downloads Today", cards.pdfDownloadsToday], ["CSV Exports", cards.csvExports], ["Scheduled Reports", cards.scheduledReports], ["Failed Exports", cards.failedExports], ["Recent Downloads", cards.recentDownloads], ["Storage Used", cards.storageUsed]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const CategoryGrid = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Report Categories</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{categories.map((item) => <div className="border border-[#e0e0e0] bg-white p-3" key={item}><p className="font-bold">{item}</p><div className="mt-3 flex flex-wrap gap-2"><button className="btn-soft px-2" onClick={() => onExport("xlsx")}>Excel</button><button className="btn-soft px-2" onClick={() => onExport("csv")}>CSV</button><button className="btn-soft px-2" onClick={() => onExport("pdf")}>PDF</button></div></div>)}</div></section>;
const Filters = ({ filters, setFilters, rows, onSearch, templates }) => <section className="carbon-panel"><h2 className="carbon-title">Export Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-4 xl:grid-cols-10"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Report" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["department", "employee", "designation", "location", "reportType", "exportFormat", "financialYear"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{labelize(key)}</option>{[...new Set((key === "reportType" ? templates.map((row) => row.reportType) : rows.map((row) => row[key])).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /><input className={inputClass} placeholder="Month" value={filters.month} onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value, page: 1 }))} /><input className={inputClass} placeholder="Year" value={filters.year} onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value, page: 1 }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const ExportTable = ({ rows, page, pages, setFilters, onPreview, onExport, onEmail, onPrint, onDelete }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Export Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Report Name", "Module", "Generated By", "Generated On", "Format", "File Size", "Status", "Download Count", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.reportName}</td><td className="px-3 py-3">{row.module}</td><td className="px-3 py-3">{row.generatedBy}</td><td className="px-3 py-3">{row.generatedOn}</td><td className="px-3 py-3 uppercase">{row.format}</td><td className="px-3 py-3">{row.confidentialMasked ? "Masked" : row.fileSize}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3">{row.downloadCount}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="Preview" className="btn-soft px-2" onClick={() => onPreview(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onExport(row.format === "pdf" ? "pdf" : "xlsx", row)}>Download</button><button className="btn-soft px-2" onClick={() => onExport(row.format, row)}>Regenerate</button><button title="Email" className="btn-soft px-2" onClick={() => onEmail(row)}><Mail size={14} /></button><button title="Print" className="btn-soft px-2" onClick={() => onPrint(row)}><Printer size={14} /></button><button title="Delete" className="btn-soft px-2" onClick={() => onDelete(row)}><Trash2 size={14} /></button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="9">No export records found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const RecentDownloads = ({ rows }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Recent Downloads</h2><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["File Name", "User", "Export Format", "Date", "Time", "Downloaded", "Status"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.slice(0, 6).map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.reportName}</td><td className="px-3 py-3">{row.generatedBy}</td><td className="px-3 py-3 uppercase">{row.format}</td><td className="px-3 py-3">{row.generatedOn}</td><td className="px-3 py-3">14:20</td><td className="px-3 py-3">{row.downloadCount}</td><td className="px-3 py-3">{row.status}</td></tr>)}</tbody></table></div></section>;
const ScheduledExports = ({ rows, onCreate, onEdit, onPause, onDelete, onRun }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Scheduled Exports</h2><button className="btn-primary" onClick={onCreate}>Create Schedule</button></div><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Report Name", "Frequency", "Next Run", "Email Recipient", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.reportName}</td><td className="px-3 py-3">{row.frequency}</td><td className="px-3 py-3">{row.nextRun}</td><td className="px-3 py-3">{row.emailRecipient}</td><td className="px-3 py-3">{row.status}</td><td className="px-3 py-3"><div className="flex gap-1"><button className="btn-soft px-2" onClick={() => onEdit(row)}>Edit</button><button className="btn-soft px-2" onClick={() => onPause(row)}>Pause</button><button className="btn-soft px-2" onClick={() => onDelete(row)}>Delete</button><button className="btn-soft px-2" onClick={() => onRun(row)}>Run Now</button></div></td></tr>)}</tbody></table></div></section>;
const Charts = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Most Downloaded Reports"><BarChart data={charts.mostDownloaded || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Department Wise Downloads"><BarChart data={charts.departmentDownloads || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#24a148" /></BarChart></Chart><Chart title="Monthly Export Trend"><LineChart data={charts.monthlyExportTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart><Chart title="Excel vs PDF Usage"><PieChart><Pie data={charts.formatUsage || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.formatUsage || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b"][index % 3]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Top Generated Reports"><BarChart data={charts.topGenerated || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#8a3ffc" /></BarChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">{rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>)}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Permissions & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-6">{["Employee: Own reports only", "Manager: Team reports", "HR: Employee, attendance, leave, performance", "Payroll: Payroll and finance reports", "Admin: Everything", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div><div className="mt-3 grid gap-3 md:grid-cols-4">{["Permission based exports", "Audit logging", "Prevent unauthorized downloads", "Mask confidential salary fields"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const PreviewModal = ({ row, onClose, onDownload, onPrint }) => <Modal title="Report Preview" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Report Preview" value={`${row.reportName} from ${row.module}`} /><Info label="Page Count" value={row.pageCount} /><Info label="Rows" value={row.rows} /><Info label="Columns" value={row.columns} /><Info label="Generated Date" value={row.generatedOn} /><Info label="Status" value={row.status} /></div><div className="mt-5 flex justify-end gap-2"><button className="btn-primary" onClick={onDownload}>Download</button><button className="btn-soft" onClick={onPrint}>Print</button><button className="btn-soft" onClick={onClose}>Close</button></div></Modal>;
const EmailModal = ({ row, onClose, onSend }) => { const [form, setForm] = useState({ recipientEmail: "", subject: row.reportName, message: "Please find the attached report.", attachmentFormat: "pdf", reportName: row.reportName, module: row.module }); return <Modal title="Email Report" onClose={onClose}><div className="grid gap-3"><input className={inputClass} placeholder="Recipient Email" value={form.recipientEmail} onChange={(e) => setForm((f) => ({ ...f, recipientEmail: e.target.value }))} /><input className={inputClass} placeholder="Subject" value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} /><textarea className={inputClass} placeholder="Message" value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} /><select className={inputClass} value={form.attachmentFormat} onChange={(e) => setForm((f) => ({ ...f, attachmentFormat: e.target.value }))}>{["xlsx", "pdf", "csv"].map((item) => <option key={item} value={item}>{item.toUpperCase()}</option>)}</select></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={() => onSend(form)}>Send</button></div></Modal>; };
const ScheduleModal = ({ row, onClose, onSave }) => { const [form, setForm] = useState({ reportName: row.reportName || "", frequency: row.frequency || "Monthly", nextRun: row.nextRun || "2026-08-01", emailRecipient: row.emailRecipient || "", status: row.status || "Active" }); return <Modal title="Schedule Report" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><input className={inputClass} placeholder="Report Name" value={form.reportName} onChange={(e) => setForm((f) => ({ ...f, reportName: e.target.value }))} /><select className={inputClass} value={form.frequency} onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value }))}>{frequencies.map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} placeholder="Next Run" value={form.nextRun} onChange={(e) => setForm((f) => ({ ...f, nextRun: e.target.value }))} /><input className={inputClass} placeholder="Email Recipient" value={form.emailRecipient} onChange={(e) => setForm((f) => ({ ...f, emailRecipient: e.target.value }))} /><select className={inputClass} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}><option>Active</option><option>Paused</option></select></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={() => onSave(form)}>Create Schedule</button></div></Modal>; };
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const labelize = (value) => value.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Export Center - ${row.reportName}`, 14, 25); pdf.text(`${row.module} | Format: ${row.format.toUpperCase()} | Rows: ${row.rows}`, 14, 35); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.reportName}</td><td>${row.module}</td><td>${row.generatedBy}</td><td>${row.format}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default ExportCenter;
