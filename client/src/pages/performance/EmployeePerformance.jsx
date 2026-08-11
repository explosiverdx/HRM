import jsPDF from "jspdf";
import { Download, Edit3, Eye, FileDown, Loader2, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const statuses = ["Excellent", "Good", "Average", "Needs Improvement", "Under Review", "Not Rated", "Appraisal Eligible"];
const blankReview = { achievements: "", challenges: "", skillsImproved: "", trainingRequired: "", careerGoals: "", selfRating: 0, strengths: "", improvementAreas: "", performanceNotes: "", promotionRecommendation: "No", appraisalRecommendation: "No", finalRating: 0 };
const blankGoal = { goalTitle: "", goalDescription: "", targetDate: "", weightage: 0, progress: 0, achievement: 0, status: "Pending", managerComment: "" };

const EmployeePerformance = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", department: "", designation: "", manager: "", reviewCycle: "", performanceStatus: "", ratingRange: "", dateRange: "", page: 1, limit: 10, sortOrder: "desc" });
  const [detail, setDetail] = useState(null);
  const [review, setReview] = useState(blankReview);
  const [goal, setGoal] = useState(blankGoal);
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
      const [dashRes, listRes] = await Promise.all([api.get(`/performance/employee-performance/dashboard?${query}`), api.get(`/performance/employee-performance?${query}`)]);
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
  }, [filters.page, filters.department, filters.designation, filters.manager, filters.reviewCycle, filters.performanceStatus, filters.ratingRange, filters.dateRange, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.employeeName} ${row.employeeId} ${row.department}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const exportData = async (format, row = null) => {
    if (format === "pdf") return downloadPdf(row || rows[0]);
    await api.post("/performance/employee-performance/export", { format, filters, performanceId: row?.id });
    const exportRows = row ? [row] : rows;
    const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `employee-performance.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Performance report ${format.toUpperCase()} exported`);
  };

  const downloadPdf = (row = detail) => {
    if (!row) return;
    api.post("/performance/employee-performance/export", { format: "pdf", performanceId: row.id });
    makePdf(row).save(`performance-${row.employeeId}.pdf`);
    notify("Performance PDF downloaded");
  };

  const submitAction = async (row, action) => {
    try {
      if (action === "goal") await api.post(`/performance/employee-performance/${row.id}/goals`, goal);
      if (action === "self-review") await api.post(`/performance/employee-performance/${row.id}/self-review`, review);
      if (action === "manager-feedback") await api.post(`/performance/employee-performance/${row.id}/manager-feedback`, review);
      if (action === "rating") await api.post(`/performance/employee-performance/${row.id}/rating`, { finalRating: review.finalRating, appraisalRecommendation: review.appraisalRecommendation });
      notify(action === "goal" ? "Goal updated" : action === "rating" ? "Rating updated" : "Review submitted");
      setConfirm(null);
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
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onExport={exportData} />
        <Summary cards={dashboard?.summary} />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} />
        <PerformanceTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onExport={exportData} onConfirm={setConfirm} />
        <GoalSection rows={dashboard?.goals || []} />
        <KpiSection rows={dashboard?.kpis || []} />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} review={review} setReview={setReview} goal={goal} setGoal={setGoal} onClose={() => setDetail(null)} onConfirm={setConfirm} onPdf={() => downloadPdf(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this performance action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => submitAction(confirm.row, confirm.action)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Performance</p><h1 className="mt-1 text-2xl font-black">Employee Performance</h1><p className="mt-1 text-sm font-semibold text-slate-600">Track employee goals, achievements, productivity, ratings, review cycles, feedback, and performance history.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Report</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Employees", cards.totalEmployees], ["Top Performers", cards.topPerformers], ["Average Performance Score", cards.averagePerformanceScore], ["Goals Completed", cards.goalsCompleted], ["Goals Pending", cards.goalsPending], ["Reviews Due", cards.reviewsDue], ["Underperforming Employees", cards.underperformingEmployees], ["Appraisal Eligible", cards.appraisalEligible]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-8"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["department", "designation", "manager", "reviewCycle"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key.replace(/([A-Z])/g, " $1")}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.performanceStatus} onChange={(e) => setFilters((f) => ({ ...f, performanceStatus: e.target.value, page: 1 }))}><option value="">Performance Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.ratingRange} onChange={(e) => setFilters((f) => ({ ...f, ratingRange: e.target.value, page: 1 }))}><option value="">Rating Range</option><option value="0-2">0 - 2</option><option value="2-4">2 - 4</option><option value="4-5">4 - 5</option></select><input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const PerformanceTable = ({ rows, page, pages, setFilters, onView, onExport, onConfirm }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Employee Performance Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Employee Name", "Employee ID", "Department", "Designation", "Manager", "Review Cycle", "Goals Assigned", "Goals Completed", "KPI Score", "Manager Rating", "Final Rating", "Performance Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.manager}</td><td className="px-3 py-3">{row.reviewCycle}</td><td className="px-3 py-3">{row.goalsAssigned}</td><td className="px-3 py-3">{row.goalsCompleted}</td><td className="px-3 py-3">{row.kpiScore}</td><td className="px-3 py-3">{row.managerRating}</td><td className="px-3 py-3">{row.finalRating}</td><td className="px-3 py-3 font-bold">{row.performanceStatus}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Add review?", row, action: "manager-feedback" })}>Review</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Edit goals?", row, action: "goal" })}><Edit3 size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Add feedback?", row, action: "manager-feedback" })}>Feedback</button><button className="btn-soft px-2" onClick={() => onExport("pdf", row)}>Download</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="13">No employee performance records found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const GoalSection = ({ rows = [] }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Goal / Achievement Section</h2><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Goal Title", "Goal Description", "Target Date", "Weightage", "Progress %", "Achievement %", "Status", "Manager Comment"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.id || row.goalTitle}><td className="px-3 py-3 font-bold">{row.goalTitle}</td><td className="px-3 py-3">{row.goalDescription}</td><td className="px-3 py-3">{formatDate(row.targetDate)}</td><td className="px-3 py-3">{row.weightage}</td><td className="px-3 py-3">{row.progress}%</td><td className="px-3 py-3">{row.achievement}%</td><td className="px-3 py-3">{row.status}</td><td className="px-3 py-3">{row.managerComment}</td></tr>)}</tbody></table></div></section>;
const KpiSection = ({ rows = [] }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">KPI Section</h2><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["KPI Name", "Target Value", "Achieved Value", "Weightage", "KPI Score", "Status"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.id || row.kpiName}><td className="px-3 py-3 font-bold">{row.kpiName}</td><td className="px-3 py-3">{row.targetValue}</td><td className="px-3 py-3">{row.achievedValue}</td><td className="px-3 py-3">{row.weightage}</td><td className="px-3 py-3">{row.kpiScore}</td><td className="px-3 py-3">{row.status}</td></tr>)}</tbody></table></div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Department-wise Performance"><BarChart data={charts.departmentPerformance || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Rating Distribution"><PieChart><Pie data={charts.ratingDistribution || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.ratingDistribution || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28"][index % 4]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Goal Completion Trend"><LineChart data={charts.goalCompletionTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#24a148" strokeWidth={2} /></LineChart></Chart><Chart title="KPI Score Trend"><LineChart data={charts.kpiScoreTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart><Chart title="Top Performers"><BarChart data={charts.topPerformers || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#8a3ffc" /></BarChart></Chart><Chart title="Appraisal Eligibility"><BarChart data={charts.appraisalEligibility || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#f1c21b" /></BarChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Employee Performance Report", "Department Performance Report", "KPI Report", "Goal Completion Report", "Appraisal Eligibility Report", "Manager Feedback Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">No performance notifications</div>}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access</h2><div className="mt-3 grid gap-3 md:grid-cols-5">{["Employee: Own performance and self review", "Manager: Team review and feedback", "HR: All performance data", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, review, setReview, goal, setGoal, onClose, onConfirm, onPdf }) => <Modal title="Review Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} (${row.employeeId}) - ${row.department}`} /><Info label="Review Cycle" value={row.reviewCycle} /><Info label="Goals & Achievements" value={row.goals?.map((item) => `${item.goalTitle}: ${item.status}`).join(", ")} /><Info label="KPI Scores" value={row.kpis?.map((item) => `${item.kpiName}: ${item.kpiScore}`).join(", ")} /><Info label="Productivity Summary" value={row.productivitySummary} /><Info label="Attendance Impact" value={row.attendanceImpact} /><Info label="Manager Feedback" value={row.managerFeedback} /><Info label="Self Review" value={row.selfReviewText} /><Info label="Final Rating" value={row.finalRating} /><Info label="Appraisal Recommendation" value={row.appraisalRecommendation} /><Info label="Performance History" value={row.history?.map((item) => `${item.action}: ${item.status}`).join(", ")} /></div><h3 className="mt-5 font-black">Self Review</h3><div className="mt-3 grid gap-3 md:grid-cols-2">{["achievements", "challenges", "skillsImproved", "trainingRequired", "careerGoals"].map((key) => <label key={key}><span className="text-xs font-bold uppercase text-slate-500">{key.replace(/([A-Z])/g, " $1")}</span><textarea className={`${inputClass} min-h-[70px]`} value={review[key]} onChange={(e) => setReview((f) => ({ ...f, [key]: e.target.value }))} /></label>)}<label><span className="text-xs font-bold uppercase text-slate-500">Self Rating</span><input className={inputClass} type="number" min="0" max="5" value={review.selfRating} onChange={(e) => setReview((f) => ({ ...f, selfRating: Number(e.target.value) }))} /></label></div><h3 className="mt-5 font-black">Manager Feedback & Goal</h3><div className="mt-3 grid gap-3 md:grid-cols-2">{["strengths", "improvementAreas", "performanceNotes"].map((key) => <label key={key}><span className="text-xs font-bold uppercase text-slate-500">{key.replace(/([A-Z])/g, " $1")}</span><textarea className={`${inputClass} min-h-[70px]`} value={review[key]} onChange={(e) => setReview((f) => ({ ...f, [key]: e.target.value }))} /></label>)}<label><span className="text-xs font-bold uppercase text-slate-500">Final Rating</span><input className={inputClass} type="number" min="0" max="5" value={review.finalRating} onChange={(e) => setReview((f) => ({ ...f, finalRating: Number(e.target.value) }))} /></label>{["promotionRecommendation", "appraisalRecommendation"].map((key) => <label key={key}><span className="text-xs font-bold uppercase text-slate-500">{key.replace(/([A-Z])/g, " $1")}</span><select className={inputClass} value={review[key]} onChange={(e) => setReview((f) => ({ ...f, [key]: e.target.value }))}><option>No</option><option>Yes</option></select></label>)}{["goalTitle", "goalDescription", "managerComment"].map((key) => <label key={key}><span className="text-xs font-bold uppercase text-slate-500">{key.replace(/([A-Z])/g, " $1")}</span><input className={inputClass} value={goal[key]} onChange={(e) => setGoal((f) => ({ ...f, [key]: e.target.value }))} /></label>)}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={() => onConfirm({ title: "Add feedback?", row, action: "manager-feedback" })}>Add Feedback</button><button className="btn-soft" onClick={() => onConfirm({ title: "Update rating?", row, action: "rating" })}>Update Rating</button><button className="btn-soft" onClick={() => onConfirm({ title: "Recommend appraisal?", row, action: "rating" })}>Recommend Appraisal</button><button className="btn-primary" onClick={onPdf}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : "";
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Employee Performance - ${row.employeeId}`, 14, 25); pdf.text(`${row.employeeName} | ${row.department} | ${row.performanceStatus}`, 14, 35); pdf.text(`KPI: ${row.kpiScore}, Manager Rating: ${row.managerRating}, Final Rating: ${row.finalRating}`, 14, 45); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.employeeId}</td><td>${row.employeeName}</td><td>${row.department}</td><td>${row.finalRating}</td><td>${row.performanceStatus}</td></tr>`).join("")}</table></body></html>`;

export default EmployeePerformance;
