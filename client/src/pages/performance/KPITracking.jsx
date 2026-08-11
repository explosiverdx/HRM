import jsPDF from "jspdf";
import { Download, Edit3, Eye, FileDown, Loader2, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const categories = ["Productivity", "Quality", "Attendance", "Sales Target", "Customer Satisfaction", "Task Completion", "Project Delivery", "Team Collaboration", "Compliance", "Training Completion", "Revenue Target", "Support Tickets", "Custom KPI"];
const statuses = ["Draft", "Assigned", "In Progress", "Completed", "Overdue", "On Hold", "Cancelled", "Under Review"];
const levels = ["Excellent", "Good", "Average", "Needs Improvement", "Critical"];
const cycles = ["Weekly", "Monthly", "Quarterly", "Half-Yearly", "Yearly", "Custom"];
const blankForm = { employeeName: "", employeeId: "", department: "", designation: "", manager: "", kpiCategory: "Productivity", kpiName: "", kpiDescription: "", targetValue: 0, achievedValue: 0, measurementUnit: "%", weightage: 0, startDate: "", endDate: "", reviewCycle: "Monthly", priority: "Medium", status: "Assigned", comments: "" };

const KPITracking = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", department: "", designation: "", manager: "", kpiCategory: "", status: "", performanceLevel: "", reviewCycle: "", dateRange: "", page: 1, limit: 10, sortOrder: "desc" });
  const [form, setForm] = useState(blankForm);
  const [detail, setDetail] = useState(null);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const calculated = calculate(form);
  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const [dashRes, listRes] = await Promise.all([api.get(`/performance/kpi-tracking/dashboard?${query}`), api.get(`/performance/kpi-tracking?${query}`)]);
      setDashboard(dashRes.data.data);
      setData(listRes.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [filters.page, filters.department, filters.designation, filters.manager, filters.kpiCategory, filters.status, filters.performanceLevel, filters.reviewCycle, filters.dateRange, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.kpiId} ${row.employeeName} ${row.employeeId} ${row.kpiName}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const save = async (status = form.status) => {
    if (!form.employeeName || !form.employeeId || !form.kpiName) {
      notify("Employee name, employee ID, and KPI name are required", "error");
      return;
    }
    const payload = { ...form, status, ...calculated };
    try {
      if (editing) await api.put(`/performance/kpi-tracking/${editing.id}`, payload);
      else await api.post("/performance/kpi-tracking", payload);
      notify(status === "Draft" ? "KPI draft saved" : editing ? "KPI updated" : "KPI assigned");
      setEditing(null);
      setForm(blankForm);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({ ...blankForm, ...row });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const runAction = async (row, action) => {
    try {
      if (action === "delete") await api.delete(`/performance/kpi-tracking/${row.id}`);
      else await api.post(`/performance/kpi-tracking/${row.id}/${action}`, action === "progress" ? { achievedValue: form.achievedValue, comments: form.comments } : { comment: form.comments });
      notify(action === "complete" ? "KPI marked completed" : action === "comment" ? "Comment added" : action === "progress" ? "KPI progress updated" : "KPI deleted");
      setConfirm(null);
      setDetail(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format, row = null) => {
    if (format === "pdf") return downloadPdf(row || rows[0]);
    await api.post("/performance/kpi-tracking/export", { format, filters, kpiId: row?.id });
    const exportRows = row ? [row] : rows;
    const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `kpi-tracking.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`KPI report ${format.toUpperCase()} exported`);
  };

  const downloadPdf = (row = detail) => {
    if (!row) return;
    makePdf(row).save(`kpi-${row.kpiId}.pdf`);
    notify("KPI PDF downloaded");
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onExport={exportData} />
        <Summary cards={dashboard?.summary} />
        <FormPanel form={form} setForm={setForm} calculated={calculated} onSave={save} onReset={() => { setForm(blankForm); setEditing(null); }} editing={editing} />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} />
        <KPITable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onEdit={openEdit} onConfirm={setConfirm} onExport={exportData} />
        <ProgressTracking rows={rows.slice(0, 4)} />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} form={form} setForm={setForm} onClose={() => setDetail(null)} onEdit={() => { openEdit(detail); setDetail(null); }} onConfirm={setConfirm} onPdf={() => downloadPdf(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this KPI action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => runAction(confirm.row, confirm.action)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Performance</p><h1 className="mt-1 text-2xl font-black">KPI Tracking</h1><p className="mt-1 text-sm font-semibold text-slate-600">Track employee KPIs, goals, targets, productivity, completion percentage, performance scores, and review progress.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print KPI Report</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total KPIs", cards.totalKpis], ["Active KPIs", cards.activeKpis], ["Completed KPIs", cards.completedKpis], ["Pending KPIs", cards.pendingKpis], ["Overdue KPIs", cards.overdueKpis], ["Average KPI Score", cards.averageKpiScore], ["Top Performers", cards.topPerformers], ["Low Performers", cards.lowPerformers]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const FormPanel = ({ form, setForm, calculated, onSave, onReset, editing }) => <section className="carbon-panel"><h2 className="carbon-title">{editing ? "Edit KPI" : "Add KPI"}</h2><div className="mt-4 grid gap-3 md:grid-cols-4">{["employeeName", "employeeId", "department", "designation", "manager", "kpiName", "targetValue", "achievedValue", "measurementUnit", "weightage", "startDate", "endDate", "priority"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} type={key.includes("Date") ? "date" : ["targetValue", "achievedValue", "weightage"].includes(key) ? "number" : "text"} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: ["targetValue", "achievedValue", "weightage"].includes(key) ? Number(e.target.value) : e.target.value }))} /></Field>)}<Field label="KPI Category"><select className={inputClass} value={form.kpiCategory} onChange={(e) => setForm((f) => ({ ...f, kpiCategory: e.target.value }))}>{categories.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Review Cycle"><select className={inputClass} value={form.reviewCycle} onChange={(e) => setForm((f) => ({ ...f, reviewCycle: e.target.value }))}>{cycles.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Status"><select className={inputClass} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></Field><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">KPI Description</span><textarea className={`${inputClass} min-h-[78px]`} value={form.kpiDescription} onChange={(e) => setForm((f) => ({ ...f, kpiDescription: e.target.value }))} /></label><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Comments</span><textarea className={`${inputClass} min-h-[78px]`} value={form.comments} onChange={(e) => setForm((f) => ({ ...f, comments: e.target.value }))} /></label></div><div className="mt-4 grid gap-2 md:grid-cols-4">{[["Achievement Percentage", `${calculated.achievementPercentage}%`], ["Weighted Score", calculated.weightedScore], ["Overall KPI Score", calculated.kpiScore], ["Performance Level", calculated.performanceLevel]].map(([label, value]) => <div className="border border-slate-200 bg-white p-3 text-sm font-bold" key={label}>{label}: {value}</div>)}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={() => onSave("Draft")}>Save Draft</button><button className="btn-primary" onClick={() => onSave("Assigned")}>Assign KPI</button><button className="btn-soft" onClick={() => onSave(form.status)}>Update KPI</button><button className="btn-soft" onClick={onReset}>Cancel</button><button className="btn-soft" onClick={onReset}>Reset</button></div></section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-9"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["department", "designation", "manager"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.kpiCategory} onChange={(e) => setFilters((f) => ({ ...f, kpiCategory: e.target.value, page: 1 }))}><option value="">KPI Category</option>{categories.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">KPI Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.performanceLevel} onChange={(e) => setFilters((f) => ({ ...f, performanceLevel: e.target.value, page: 1 }))}><option value="">Performance Level</option>{levels.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.reviewCycle} onChange={(e) => setFilters((f) => ({ ...f, reviewCycle: e.target.value, page: 1 }))}><option value="">Review Cycle</option>{cycles.map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const KPITable = ({ rows, page, pages, setFilters, onView, onEdit, onConfirm, onExport }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">KPI Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["KPI ID", "Employee Name", "Employee ID", "Department", "Designation", "Manager", "KPI Name", "Target Value", "Achieved Value", "Weightage", "KPI Score", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.kpiId}</td><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.manager}</td><td className="px-3 py-3">{row.kpiName}</td><td className="px-3 py-3">{row.targetValue}</td><td className="px-3 py-3">{row.achievedValue}</td><td className="px-3 py-3">{row.weightage}%</td><td className="px-3 py-3">{row.kpiScore}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onEdit(row)}>Add KPI</button><button className="btn-soft px-2" onClick={() => onEdit(row)}><Edit3 size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Update KPI progress?", row, action: "progress" })}>Progress</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Add KPI comment?", row, action: "comment" })}>Comment</button><button className="btn-soft px-2" onClick={() => onExport("pdf", row)}>Download</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="13">No KPI records found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const ProgressTracking = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">KPI Progress Tracking</h2><div className="mt-3 grid gap-3 md:grid-cols-2">{rows.map((row) => <div className="border border-slate-200 bg-white p-3" key={row.id}><div className="flex justify-between text-sm font-bold"><span>{row.kpiName}</span><span>{row.achievementPercentage}%</span></div><div className="mt-2 h-3 bg-slate-100"><div className="h-3 bg-[#0f62fe]" style={{ width: `${Math.min(Number(row.achievementPercentage || 0), 100)}%` }} /></div><p className="mt-2 text-xs font-semibold text-slate-600">Target: {row.targetValue} | Achieved: {row.achievedValue} | Remaining: {Math.max(Number(row.targetValue || 0) - Number(row.achievedValue || 0), 0)} | Due: {formatDate(row.endDate)} | Days Remaining: {row.daysRemaining} | Overdue: {row.overdueDays}</p></div>)}</div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="KPI Completion Trend"><LineChart data={charts.completionTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart><Chart title="Department-wise KPI Score"><BarChart data={charts.departmentScore || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#24a148" /></BarChart></Chart><Chart title="Target vs Achieved"><BarChart data={charts.targetVsAchieved || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="target" fill="#0f62fe" /><Bar dataKey="achieved" fill="#24a148" /></BarChart></Chart><Chart title="KPI Category Distribution"><PieChart><Pie data={charts.categoryDistribution || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.categoryDistribution || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28"][index % 4]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Top Performers"><BarChart data={charts.topPerformers || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#8a3ffc" /></BarChart></Chart><Chart title="Overdue KPI Trend"><LineChart data={charts.overdueTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#da1e28" strokeWidth={2} /></LineChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["KPI Tracking Report", "Employee KPI Report", "Department KPI Report", "Manager KPI Report", "Overdue KPI Report", "KPI Performance Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">No KPI notifications</div>}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-5">{["Employee: Own KPIs and progress/comments", "Manager: Assign and review team KPIs", "HR: All KPI records", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, form, setForm, onClose, onEdit, onConfirm, onPdf }) => <Modal title="KPI Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} (${row.employeeId}) - ${row.department}`} /><Info label="KPI Details" value={`${row.kpiCategory}: ${row.kpiName}`} /><Info label="Target vs Achieved" value={`${row.targetValue} vs ${row.achievedValue} ${row.measurementUnit}`} /><Info label="Progress %" value={`${row.achievementPercentage}%`} /><Info label="Weightage" value={`${row.weightage}%`} /><Info label="KPI Score" value={row.kpiScore} /><Info label="Performance Level" value={row.performanceLevel} /><Info label="Review Cycle" value={row.reviewCycle} /><Info label="Manager Comments" value={row.managerComments} /><Info label="Employee Comments" value={row.employeeComments} /><Info label="Evidence / Attachment" value={row.attachmentName} /><Info label="Activity Timeline" value={row.history?.map((item) => `${item.action}: ${item.status}`).join(", ")} /><Info label="Status History" value={row.status} /></div><label className="mt-4 block"><span className="text-xs font-bold uppercase text-slate-500">Comment / Progress Note</span><textarea className={`${inputClass} min-h-[78px]`} value={form.comments} onChange={(e) => setForm((f) => ({ ...f, comments: e.target.value }))} /></label><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onEdit}>Edit</button><button className="btn-soft" onClick={() => onConfirm({ title: "Update KPI progress?", row, action: "progress" })}>Update Progress</button><button className="btn-soft" onClick={() => onConfirm({ title: "Add KPI comment?", row, action: "comment" })}>Add Comment</button><button className="btn-soft" onClick={() => onConfirm({ title: "Mark KPI completed?", row, action: "complete" })}>Mark Completed</button><button className="btn-primary" onClick={onPdf}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const calculate = (row) => { const achievementPercentage = row.targetValue ? Math.min(Math.round((Number(row.achievedValue || 0) / Number(row.targetValue)) * 100), 999) : 0; const weightedScore = Math.round((achievementPercentage / 100) * Number(row.weightage || 0) * 10) / 10; const kpiScore = Math.min(Math.round((achievementPercentage / 20) * 10) / 10, 5); const performanceLevel = kpiScore >= 4.5 ? "Excellent" : kpiScore >= 3.5 ? "Good" : kpiScore >= 2.5 ? "Average" : kpiScore >= 1.5 ? "Needs Improvement" : "Critical"; const completionStatus = achievementPercentage >= 100 ? "Completed" : row.status; return { achievementPercentage, weightedScore, kpiScore, performanceLevel, completionStatus }; };
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : "";
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`KPI Tracking - ${row.kpiId}`, 14, 25); pdf.text(`${row.employeeName} | ${row.kpiName} | ${row.status}`, 14, 35); pdf.text(`Target: ${row.targetValue}, Achieved: ${row.achievedValue}, Score: ${row.kpiScore}`, 14, 45); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.kpiId}</td><td>${row.employeeName}</td><td>${row.kpiName}</td><td>${row.kpiScore}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default KPITracking;
