import jsPDF from "jspdf";
import { Download, Edit3, Eye, FileDown, Loader2, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const feedbackTypes = ["Performance Feedback", "Behaviour Feedback", "Attendance Feedback", "Goal Feedback", "KPI Feedback", "Improvement Feedback", "Promotion Recommendation", "Warning Feedback", "Appreciation", "Training Recommendation"];
const ratings = ["1 Poor", "2 Needs Improvement", "3 Average", "4 Good", "5 Excellent"];
const blankForm = { employeeName: "", employeeId: "", department: "", designation: "", managerName: "", reviewCycle: "", feedbackType: "Performance Feedback", strengths: "", improvementAreas: "", performanceNotes: "", goalsAchieved: "", pendingGoals: "", trainingRequired: "", promotionRecommendation: "No", appraisalRecommendation: "No", overallRating: 3, attachmentName: "", hrVisibility: true, employeeVisibility: true, comments: "", employeeComment: "" };

const ManagerFeedback = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", department: "", designation: "", manager: "", feedbackType: "", reviewCycle: "", rating: "", status: "", dateRange: "", page: 1, limit: 10, sortOrder: "desc" });
  const [form, setForm] = useState(blankForm);
  const [detail, setDetail] = useState(null);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [loading, setLoading] = useState(true);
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
      const [dashRes, listRes] = await Promise.all([api.get(`/performance/manager-feedback/dashboard?${query}`), api.get(`/performance/manager-feedback?${query}`)]);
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
  }, [filters.page, filters.department, filters.designation, filters.manager, filters.feedbackType, filters.reviewCycle, filters.rating, filters.status, filters.dateRange, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.feedbackId} ${row.employeeName} ${row.employeeId}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const save = async (status = "Draft") => {
    if (!form.employeeName || !form.employeeId || !form.managerName) {
      notify("Employee name, employee ID, and manager name are required", "error");
      return;
    }
    try {
      const payload = { ...form, status };
      if (editing) await api.put(`/performance/manager-feedback/${editing.id}`, payload);
      else await api.post("/performance/manager-feedback", payload);
      notify(status === "Draft" ? "Feedback draft saved" : "Feedback submitted");
      setEditing(null);
      setForm(blankForm);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({ ...blankForm, ...row, managerName: row.manager });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const runAction = async (row, action) => {
    try {
      if (action === "delete") await api.delete(`/performance/manager-feedback/${row.id}`);
      else await api.post(`/performance/manager-feedback/${row.id}/${action}`, form);
      notify(action === "submit" ? "Feedback submitted" : action === "hr-review" ? "Feedback reviewed by HR" : action === "acknowledge" ? "Feedback acknowledged" : "Feedback deleted");
      setConfirm(null);
      setDetail(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format, row = null) => {
    if (format === "pdf") return downloadPdf(row || rows[0]);
    await api.post("/performance/manager-feedback/export", { format, filters, feedbackId: row?.id });
    const exportRows = row ? [row] : rows;
    const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `manager-feedback.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Feedback report ${format.toUpperCase()} exported`);
  };

  const downloadPdf = (row = detail) => {
    if (!row) return;
    makePdf(row).save(`feedback-${row.feedbackId}.pdf`);
    notify("Feedback PDF downloaded");
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onExport={exportData} />
        <Summary cards={dashboard?.summary} />
        <FormPanel form={form} setForm={setForm} onSave={save} onReset={() => { setForm(blankForm); setEditing(null); }} editing={editing} />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} />
        <FeedbackTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onEdit={openEdit} onConfirm={setConfirm} onExport={exportData} />
        <Workflow />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} form={form} setForm={setForm} onClose={() => setDetail(null)} onEdit={() => { openEdit(detail); setDetail(null); }} onConfirm={setConfirm} onPdf={() => downloadPdf(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this feedback action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => runAction(confirm.row, confirm.action)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Performance</p><h1 className="mt-1 text-2xl font-black">Manager Feedback</h1><p className="mt-1 text-sm font-semibold text-slate-600">Manage manager notes, performance feedback, improvement inputs, strengths, weaknesses, and review comments.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Feedback Report</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Feedback", cards.totalFeedback], ["Pending Feedback", cards.pendingFeedback], ["Submitted Feedback", cards.submittedFeedback], ["Positive Feedback", cards.positiveFeedback], ["Improvement Feedback", cards.improvementFeedback], ["Review Due", cards.reviewDue], ["Team Members Reviewed", cards.teamMembersReviewed], ["Feedback Awaiting HR", cards.feedbackAwaitingHr]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const FormPanel = ({ form, setForm, onSave, onReset, editing }) => <section className="carbon-panel"><h2 className="carbon-title">{editing ? "Edit Feedback" : "Add Feedback"}</h2><div className="mt-4 grid gap-3 md:grid-cols-4">{["employeeName", "employeeId", "department", "designation", "managerName", "reviewCycle", "goalsAchieved", "pendingGoals", "trainingRequired"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></Field>)}<Field label="Feedback Type"><select className={inputClass} value={form.feedbackType} onChange={(e) => setForm((f) => ({ ...f, feedbackType: e.target.value }))}>{feedbackTypes.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Promotion Recommendation"><select className={inputClass} value={form.promotionRecommendation} onChange={(e) => setForm((f) => ({ ...f, promotionRecommendation: e.target.value }))}><option>No</option><option>Yes</option></select></Field><Field label="Appraisal Recommendation"><select className={inputClass} value={form.appraisalRecommendation} onChange={(e) => setForm((f) => ({ ...f, appraisalRecommendation: e.target.value }))}><option>No</option><option>Yes</option></select></Field><Field label="Overall Rating"><select className={inputClass} value={`${form.overallRating} ${ratings[Number(form.overallRating || 1) - 1]?.split(" ").slice(1).join(" ") || ""}`} onChange={(e) => setForm((f) => ({ ...f, overallRating: Number(e.target.value[0]) }))}>{ratings.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Attachment Upload"><input className={inputClass} type="file" onChange={(e) => setForm((f) => ({ ...f, attachmentName: e.target.files?.[0]?.name || "" }))} /></Field><label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={form.hrVisibility} onChange={(e) => setForm((f) => ({ ...f, hrVisibility: e.target.checked }))} /> HR Visibility</label><label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={form.employeeVisibility} onChange={(e) => setForm((f) => ({ ...f, employeeVisibility: e.target.checked }))} /> Employee Visibility</label>{["strengths", "improvementAreas", "performanceNotes", "comments"].map((key) => <label className="md:col-span-2" key={key}><span className="text-xs font-bold uppercase text-slate-500">{key.replace(/([A-Z])/g, " $1")}</span><textarea className={`${inputClass} min-h-[78px]`} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></label>)}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={() => onSave("Draft")}>Save Draft</button><button className="btn-primary" onClick={() => onSave("Submitted")}>Submit Feedback</button><button className="btn-soft" onClick={onReset}>Cancel</button><button className="btn-soft" onClick={onReset}>Reset</button></div></section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-9"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["department", "designation", "manager", "reviewCycle", "status"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key.replace(/([A-Z])/g, " $1")}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.feedbackType} onChange={(e) => setFilters((f) => ({ ...f, feedbackType: e.target.value, page: 1 }))}><option value="">Feedback Type</option>{feedbackTypes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.rating} onChange={(e) => setFilters((f) => ({ ...f, rating: e.target.value, page: 1 }))}><option value="">Rating</option>{ratings.map((item) => <option key={item} value={item[0]}>{item}</option>)}</select><input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const FeedbackTable = ({ rows, page, pages, setFilters, onView, onEdit, onConfirm, onExport }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Manager Feedback Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Feedback ID", "Employee Name", "Employee ID", "Department", "Designation", "Manager", "Review Cycle", "Feedback Type", "Rating", "Status", "Submitted Date", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.feedbackId}</td><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.manager}</td><td className="px-3 py-3">{row.reviewCycle}</td><td className="px-3 py-3">{row.feedbackType}</td><td className="px-3 py-3">{row.rating}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3">{formatDate(row.submittedDate)}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onEdit(row)}>Add</button><button className="btn-soft px-2" onClick={() => onEdit(row)}><Edit3 size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Submit feedback?", row, action: "submit" })}>Submit</button><button className="btn-soft px-2" onClick={() => onExport("pdf", row)}>Download</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="12">No manager feedback found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const Workflow = () => <section className="carbon-panel"><h2 className="carbon-title">Feedback Workflow</h2><div className="mt-4 grid gap-2 md:grid-cols-5">{["Manager Draft", "Manager Submit", "HR Review", "Employee Acknowledgement", "Completed"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-center text-xs font-black" key={item}>{item}</div>)}</div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Feedback by Type"><PieChart><Pie data={charts.byType || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.byType || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28"][index % 4]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Rating Distribution"><BarChart data={charts.ratingDistribution || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Department-wise Feedback"><BarChart data={charts.departmentFeedback || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#24a148" /></BarChart></Chart><Chart title="Improvement Areas Trend"><LineChart data={charts.improvementTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#da1e28" strokeWidth={2} /></LineChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Manager Feedback Report", "Employee Feedback Report", "Department Feedback Report", "Review Cycle Report", "Training Recommendation Report", "Promotion Recommendation Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">No feedback notifications</div>}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-5">{["Employee: Own visible feedback and acknowledgement", "Manager: Team feedback", "HR: Review all feedback", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, form, setForm, onClose, onEdit, onConfirm, onPdf }) => <Modal title="Feedback Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} (${row.employeeId}) - ${row.department}`} /><Info label="Manager Information" value={row.manager} /><Info label="Review Cycle" value={row.reviewCycle} /><Info label="Feedback Type" value={row.feedbackType} /><Info label="Strengths" value={row.strengths} /><Info label="Improvement Areas" value={row.improvementAreas} /><Info label="Performance Notes" value={row.performanceNotes} /><Info label="Training Recommendations" value={row.trainingRequired} /><Info label="Promotion Recommendation" value={row.promotionRecommendation} /><Info label="Appraisal Recommendation" value={row.appraisalRecommendation} /><Info label="Rating" value={row.rating} /><Info label="Attachments" value={row.attachmentName} /><Info label="Comments" value={row.comments} /><Info label="Activity Timeline" value={row.history?.map((item) => `${item.action}: ${item.status}`).join(", ")} /><Info label="Status History" value={row.status} /></div><label className="mt-4 block"><span className="text-xs font-bold uppercase text-slate-500">Employee Acknowledgement Comment</span><textarea className={`${inputClass} min-h-[78px]`} value={form.employeeComment} onChange={(e) => setForm((f) => ({ ...f, employeeComment: e.target.value }))} /></label><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onEdit}>Edit Feedback</button><button className="btn-soft" onClick={() => onConfirm({ title: "Submit to HR?", row, action: "submit" })}>Submit to HR</button><button className="btn-soft" onClick={() => onConfirm({ title: "Mark HR reviewed?", row, action: "hr-review" })}>HR Review</button><button className="btn-soft" onClick={() => onConfirm({ title: "Acknowledge feedback?", row, action: "acknowledge" })}>Acknowledge</button><button className="btn-primary" onClick={onPdf}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : "";
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Manager Feedback - ${row.feedbackId}`, 14, 25); pdf.text(`${row.employeeName} | ${row.feedbackType} | Rating ${row.rating}`, 14, 35); pdf.text(`Status: ${row.status}`, 14, 45); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.feedbackId}</td><td>${row.employeeName}</td><td>${row.feedbackType}</td><td>${row.rating}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default ManagerFeedback;
