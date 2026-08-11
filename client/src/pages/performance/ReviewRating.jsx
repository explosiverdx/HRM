import jsPDF from "jspdf";
import { Download, Edit3, Eye, FileDown, Loader2, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const cycles = ["Monthly Review", "Quarterly Review", "Half-Yearly Review", "Annual Review", "Probation Review", "Confirmation Review", "Appraisal Review", "Custom Review"];
const statuses = ["Draft", "Self Review Pending", "Self Review Submitted", "Manager Review Pending", "Manager Review Submitted", "HR Review Pending", "Final Rating Approved", "Completed", "Reopened"];
const ratings = ["1 Poor", "2 Needs Improvement", "3 Average", "4 Good", "5 Excellent"];
const blankReview = { employeeName: "", employeeId: "", department: "", designation: "", manager: "", reviewCycle: "Quarterly Review", achievements: "", goalsCompleted: "", challengesFaced: "", skillsImproved: "", trainingRequired: "", careerGoals: "", selfRating: 3, employeeComments: "", strengths: "", improvementAreas: "", kpiScore: 0, goalCompletionScore: 0, attendanceImpact: "", attendanceScore: 0, behaviourRating: 3, productivityRating: 3, managerRating: 3, managerComments: "", promotionRecommendation: "No", appraisalRecommendation: "No", hrAdjustment: 0, finalRating: 3, hrComments: "" };

const ReviewRating = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", department: "", designation: "", manager: "", reviewCycle: "", ratingRange: "", status: "", dateRange: "", page: 1, limit: 10, sortOrder: "desc" });
  const [form, setForm] = useState(blankReview);
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const computed = calculateGrade(form);
  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const [dashRes, listRes] = await Promise.all([api.get(`/performance/review-rating/dashboard?${query}`), api.get(`/performance/review-rating?${query}`)]);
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
  }, [filters.page, filters.department, filters.designation, filters.manager, filters.reviewCycle, filters.ratingRange, filters.status, filters.dateRange, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.reviewId} ${row.employeeName} ${row.employeeId}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const runAction = async (row, action) => {
    try {
      if (action === "start") await api.post("/performance/review-rating/start", { ...form, ...computed });
      else await api.post(`/performance/review-rating/${row.id}/${action}`, { ...form, ...computed });
      notify(action === "approve" ? "Final rating approved" : action === "reopen" ? "Review reopened" : action === "final-rating" ? "Final rating updated" : "Review updated");
      setConfirm(null);
      setDetail(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format, row = null) => {
    if (format === "pdf") return downloadPdf(row || rows[0]);
    await api.post("/performance/review-rating/export", { format, filters, reviewId: row?.id });
    const exportRows = row ? [row] : rows;
    const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `review-rating.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Rating report ${format.toUpperCase()} exported`);
  };

  const downloadPdf = (row = detail) => {
    if (!row) return;
    makePdf(row).save(`review-rating-${row.reviewId}.pdf`);
    notify("Rating PDF downloaded");
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onExport={exportData} />
        <Summary cards={dashboard?.summary} />
        <ReviewForm form={form} setForm={setForm} computed={computed} onStart={() => setConfirm({ title: "Start review?", row: { id: 0 }, action: "start" })} />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} />
        <ReviewTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onExport={exportData} onConfirm={setConfirm} setForm={setForm} />
        <Workflow />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} form={form} setForm={setForm} computed={computed} onClose={() => setDetail(null)} onConfirm={setConfirm} onPdf={() => downloadPdf(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this review/rating action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => runAction(confirm.row, confirm.action)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Performance</p><h1 className="mt-1 text-2xl font-black">Review / Rating</h1><p className="mt-1 text-sm font-semibold text-slate-600">Manage employee review cycles, ratings, self-review, manager review, final ratings, and performance evaluation.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Rating Report</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Reviews", cards.totalReviews], ["Pending Reviews", cards.pendingReviews], ["Completed Reviews", cards.completedReviews], ["Average Rating", cards.averageRating], ["Self Reviews Submitted", cards.selfReviewsSubmitted], ["Manager Reviews Pending", cards.managerReviewsPending], ["Final Ratings Approved", cards.finalRatingsApproved], ["Appraisal Eligible", cards.appraisalEligible]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const ReviewForm = ({ form, setForm, computed, onStart }) => <section className="carbon-panel"><h2 className="carbon-title">Self Review / Manager Review / Final Rating</h2><div className="mt-4 grid gap-3 md:grid-cols-4">{["employeeName", "employeeId", "department", "designation", "manager"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></Field>)}<Field label="Review Cycle"><select className={inputClass} value={form.reviewCycle} onChange={(e) => setForm((f) => ({ ...f, reviewCycle: e.target.value }))}>{cycles.map((item) => <option key={item}>{item}</option>)}</select></Field>{["selfRating", "kpiScore", "goalCompletionScore", "attendanceScore", "behaviourRating", "productivityRating", "managerRating", "hrAdjustment", "finalRating"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} type="number" min="0" max="5" value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: Number(e.target.value) }))} /></Field>)}{["achievements", "goalsCompleted", "challengesFaced", "skillsImproved", "trainingRequired", "careerGoals", "employeeComments", "strengths", "improvementAreas", "attendanceImpact", "managerComments", "hrComments"].map((key) => <label className="md:col-span-2" key={key}><span className="text-xs font-bold uppercase text-slate-500">{key.replace(/([A-Z])/g, " $1")}</span><textarea className={`${inputClass} min-h-[70px]`} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></label>)}{["promotionRecommendation", "appraisalRecommendation"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><select className={inputClass} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}><option>No</option><option>Yes</option></select></Field>)}</div><div className="mt-4 grid gap-2 md:grid-cols-4">{[["Final Rating", computed.finalRating], ["Final Grade", computed.finalGrade], ["Rating Scale", ratings[Math.max(Math.ceil(computed.finalRating), 1) - 1]], ["Status", "Calculated"]].map(([label, value]) => <div className="border border-slate-200 bg-white p-3 text-sm font-bold" key={label}>{label}: {value}</div>)}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-primary" onClick={onStart}>Start Review</button></div></section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-8"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["department", "designation", "manager", "reviewCycle", "status"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key.replace(/([A-Z])/g, " $1")}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.ratingRange} onChange={(e) => setFilters((f) => ({ ...f, ratingRange: e.target.value, page: 1 }))}><option value="">Rating Range</option><option value="0-2">0 - 2</option><option value="2-4">2 - 4</option><option value="4-5">4 - 5</option></select><input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const ReviewTable = ({ rows, page, pages, setFilters, onView, onExport, onConfirm, setForm }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Review / Rating Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Review ID", "Employee Name", "Employee ID", "Department", "Designation", "Manager", "Review Cycle", "Self Rating", "Manager Rating", "Final Rating", "Review Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.reviewId}</td><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.manager}</td><td className="px-3 py-3">{row.reviewCycle}</td><td className="px-3 py-3">{row.selfRating}</td><td className="px-3 py-3">{row.managerRating}</td><td className="px-3 py-3">{row.finalRating}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Start review?", row, action: "start" })}>Start</button><button className="btn-soft px-2" onClick={() => { setForm((f) => ({ ...f, ...row })); onConfirm({ title: "Add rating?", row, action: "manager-review" }); }}>Rating</button><button className="btn-soft px-2" onClick={() => { setForm((f) => ({ ...f, ...row })); onConfirm({ title: "Edit final rating?", row, action: "final-rating" }); }}><Edit3 size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Approve final rating?", row, action: "approve" })}>Approve</button><button className="btn-soft px-2" onClick={() => onExport("pdf", row)}>Download</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="12">No review ratings found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const Workflow = () => <section className="carbon-panel"><h2 className="carbon-title">Approval Workflow</h2><div className="mt-4 grid gap-2 md:grid-cols-6">{["Review Started", "Employee Self Review", "Manager Review", "HR Review", "Final Rating Approved", "Completed"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-center text-xs font-black" key={item}>{item}</div>)}</div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Rating Distribution"><PieChart><Pie data={charts.ratingDistribution || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.ratingDistribution || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28"][index % 4]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Department-wise Average Rating"><BarChart data={charts.departmentAverage || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Manager-wise Review Completion"><BarChart data={charts.managerCompletion || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#24a148" /></BarChart></Chart><Chart title="Review Status Trend"><LineChart data={charts.statusTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart><Chart title="Top Rated Employees"><BarChart data={charts.topRated || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#8a3ffc" /></BarChart></Chart><Chart title="Appraisal Eligible Employees"><BarChart data={charts.appraisalEligible || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#f1c21b" /></BarChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Review Rating Report", "Department Rating Report", "Manager Rating Report", "Pending Review Report", "Completed Review Report", "Appraisal Eligibility Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">No review notifications</div>}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-5">{["Employee: Self review and own rating", "Manager: Team ratings", "HR: Final approval", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, form, setForm, computed, onClose, onConfirm, onPdf }) => <Modal title="Review Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} (${row.employeeId}) - ${row.department}`} /><Info label="Review Cycle Details" value={row.reviewCycle} /><Info label="Self Review" value={row.achievements || row.employeeComments} /><Info label="Manager Review" value={row.managerComments} /><Info label="KPI Scores" value={row.kpiScore} /><Info label="Goal Completion" value={row.goalCompletionScore} /><Info label="Attendance Impact" value={row.attendanceImpact} /><Info label="Final Rating" value={row.finalRating} /><Info label="Final Grade" value={row.finalGrade} /><Info label="HR Comments" value={row.hrComments} /><Info label="Approval Timeline" value={row.approvalTimeline} /><Info label="Rating History" value={row.history?.map((item) => `${item.action}: ${item.status}`).join(", ")} /></div><label className="mt-4 block"><span className="text-xs font-bold uppercase text-slate-500">HR Comments</span><textarea className={`${inputClass} min-h-[78px]`} value={form.hrComments} onChange={(e) => setForm((f) => ({ ...f, hrComments: e.target.value }))} /></label><div className="mt-4 grid gap-2 md:grid-cols-3">{[["Self Rating", row.selfRating], ["Manager Rating", row.managerRating], ["Calculated Final Grade", computed.finalGrade]].map(([label, value]) => <div className="border border-slate-200 bg-white p-3 text-sm font-bold" key={label}>{label}: {value}</div>)}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={() => onConfirm({ title: "Add rating?", row, action: "manager-review" })}>Add Rating</button><button className="btn-soft" onClick={() => onConfirm({ title: "Edit rating?", row, action: "final-rating" })}>Edit Rating</button><button className="btn-soft" onClick={() => onConfirm({ title: "Approve final rating?", row, action: "approve" })}>Approve Final Rating</button><button className="btn-soft" onClick={() => onConfirm({ title: "Reopen review?", row, action: "reopen" })}>Reopen Review</button><button className="btn-primary" onClick={onPdf}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const calculateGrade = (row) => { const finalRating = Math.min(Math.max(Number(row.finalRating || ((Number(row.selfRating || 0) + Number(row.managerRating || 0) + Number(row.kpiScore || 0) + Number(row.goalCompletionScore || 0) + Number(row.attendanceScore || 0)) / 5) + Number(row.hrAdjustment || 0)), 0), 5); const finalGrade = finalRating >= 4.8 ? "A+ Outstanding" : finalRating >= 4.2 ? "A Excellent" : finalRating >= 3.4 ? "B Good" : finalRating >= 2.6 ? "C Average" : finalRating >= 1.6 ? "D Needs Improvement" : "E Critical"; return { finalRating: Math.round(finalRating * 10) / 10, finalGrade }; };
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Review / Rating - ${row.reviewId}`, 14, 25); pdf.text(`${row.employeeName} | ${row.reviewCycle} | ${row.status}`, 14, 35); pdf.text(`Self: ${row.selfRating}, Manager: ${row.managerRating}, Final: ${row.finalRating}`, 14, 45); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.reviewId}</td><td>${row.employeeName}</td><td>${row.reviewCycle}</td><td>${row.finalRating}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default ReviewRating;
