import jsPDF from "jspdf";
import { Download, Eye, FileDown, Loader2, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const statuses = ["Draft", "Pending Manager Review", "Pending HR Review", "Pending Finance Approval", "Approved", "Rejected", "Completed", "Report Generated"];

const AppraisalReport = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", department: "", designation: "", manager: "", reviewCycle: "", finalRating: "", status: "", promotionRecommended: "", salaryRevisionRange: "", dateRange: "", page: 1, limit: 10, sortOrder: "desc" });
  const [detail, setDetail] = useState(null);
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
      const [dashRes, listRes] = await Promise.all([api.get(`/performance/appraisal-report/dashboard?${query}`), api.get(`/performance/appraisal-report?${query}`)]);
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
  }, [filters.page, filters.department, filters.designation, filters.manager, filters.reviewCycle, filters.finalRating, filters.status, filters.promotionRecommended, filters.salaryRevisionRange, filters.dateRange, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.appraisalId} ${row.employeeName} ${row.employeeId}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const runAction = async (row, action) => {
    try {
      if (action === "generate") await api.post("/performance/appraisal-report/generate", { appraisalId: row.id });
      else await api.post(`/performance/appraisal-report/${row.id}/${action}`, { remarks: `${action} appraisal` });
      notify(action === "generate" ? "Appraisal report generated" : `Appraisal ${action} completed`);
      setConfirm(null);
      setDetail(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format, row = null) => {
    if (format === "pdf") return downloadPdf(row || rows[0]);
    await api.post("/performance/appraisal-report/export", { format, filters, appraisalId: row?.id });
    const exportRows = row ? [row] : rows;
    const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `appraisal-report.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Appraisal report ${format.toUpperCase()} exported`);
  };

  const downloadPdf = async (row = detail) => {
    if (!row) return;
    await api.get(`/performance/appraisal-report/${row.id}/pdf`);
    makePdf(row).save(`appraisal-${row.appraisalId}.pdf`);
    notify("Appraisal PDF downloaded");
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
        <AppraisalTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onExport={exportData} onConfirm={setConfirm} />
        <Workflow />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onConfirm={setConfirm} onPdf={() => downloadPdf(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this appraisal action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => runAction(confirm.row, confirm.action)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Performance</p><h1 className="mt-1 text-2xl font-black">Appraisal Report</h1><p className="mt-1 text-sm font-semibold text-slate-600">Generate and manage employee appraisal reports, salary revision recommendations, promotion eligibility, ratings, and performance history.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Report</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Appraisals", cards.totalAppraisals], ["Pending Appraisals", cards.pendingAppraisals], ["Completed Appraisals", cards.completedAppraisals], ["Appraisal Eligible Employees", cards.appraisalEligible], ["Promotion Recommended", cards.promotionRecommended], ["Salary Revision Recommended", cards.salaryRevisionRecommended], ["Average Rating", cards.averageRating], ["Reports Generated", cards.reportsGenerated]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-10"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["department", "designation", "manager", "reviewCycle"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key.replace(/([A-Z])/g, " $1")}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.finalRating} onChange={(e) => setFilters((f) => ({ ...f, finalRating: e.target.value, page: 1 }))}><option value="">Final Rating</option><option value="0-2">0 - 2</option><option value="2-4">2 - 4</option><option value="4-5">4 - 5</option></select><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">Appraisal Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.promotionRecommended} onChange={(e) => setFilters((f) => ({ ...f, promotionRecommended: e.target.value, page: 1 }))}><option value="">Promotion Recommended</option><option>Yes</option><option>No</option></select><input className={inputClass} placeholder="Salary Revision Range" value={filters.salaryRevisionRange} onChange={(e) => setFilters((f) => ({ ...f, salaryRevisionRange: e.target.value, page: 1 }))} /><input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const AppraisalTable = ({ rows, page, pages, setFilters, onView, onExport, onConfirm }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Appraisal Report Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Appraisal ID", "Employee Name", "Employee ID", "Department", "Designation", "Manager", "Review Cycle", "Final Rating", "Appraisal Status", "Promotion Recommendation", "Salary Revision %", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.appraisalId}</td><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.manager}</td><td className="px-3 py-3">{row.reviewCycle}</td><td className="px-3 py-3">{row.finalRating}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3">{row.promotionRecommendation}</td><td className="px-3 py-3">{row.salaryRevisionPercent}%</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Generate appraisal report?", row, action: "generate" })}>Generate</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Approve appraisal?", row, action: "approve" })}>Approve</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Reject appraisal?", row, action: "reject" })}>Reject</button><button className="btn-soft px-2" onClick={() => onExport("pdf", row)}>PDF</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="12">No appraisal reports found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const Workflow = () => <section className="carbon-panel"><h2 className="carbon-title">Approval Workflow</h2><div className="mt-4 grid gap-2 md:grid-cols-5">{["Manager Review", "HR Review", "Finance Approval", "Admin Approval", "Appraisal Completed"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-center text-xs font-black" key={item}>{item}</div>)}</div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Rating Distribution"><PieChart><Pie data={charts.ratingDistribution || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.ratingDistribution || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28"][index % 4]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Department-wise Appraisals"><BarChart data={charts.departmentAppraisals || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Promotion Recommendations"><BarChart data={charts.promotionRecommendations || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#24a148" /></BarChart></Chart><Chart title="Salary Revision Trend"><LineChart data={charts.salaryRevisionTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart><Chart title="Appraisal Status Distribution"><BarChart data={charts.statusDistribution || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#8a3ffc" /></BarChart></Chart><Chart title="Average Rating Trend"><LineChart data={charts.averageRatingTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#f1c21b" strokeWidth={2} /></LineChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Appraisal Report", "Department Appraisal Report", "Promotion Report", "Salary Revision Report", "Rating Report", "Pending Appraisal Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">No appraisal notifications</div>}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-6">{["Employee: Own completed appraisal", "Manager: Team recommendations", "HR: Appraisal process", "Finance: Salary revision approval", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, onClose, onConfirm, onPdf }) => <Modal title="Appraisal Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} (${row.employeeId}) - ${row.department}`} /><Info label="Review Cycle Details" value={row.reviewCycle} /><Info label="KPI Summary" value={`KPI Score: ${row.kpiScore}`} /><Info label="Goal Completion" value={row.goalCompletionScore} /><Info label="Manager Feedback" value={row.managerFeedback} /><Info label="Self Review" value={row.selfReview} /><Info label="Final Rating" value={row.finalRating} /><Info label="Performance Grade" value={row.performanceGrade} /><Info label="Attendance Impact" value={row.attendanceImpact} /><Info label="Promotion Recommendation" value={`${row.promotionRecommendation} - ${row.recommendedDesignation || "No change"}`} /><Info label="Salary Revision Recommendation" value={`Current CTC: ${row.currentCtc}, Recommended CTC: ${row.recommendedCtc}, Revision: ${row.salaryRevisionPercent}%, Increment: ${row.incrementAmount}, Effective: ${formatDate(row.effectiveDate)}, Finance: ${row.financeApprovalStatus}`} /><Info label="HR Comments" value={row.hrComments} /><Info label="Approval Timeline" value={row.approvalTimeline} /><Info label="Appraisal History" value={row.history?.map((item) => `${item.action}: ${item.status}`).join(", ")} /></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={() => onConfirm({ title: "Generate appraisal report?", row, action: "generate" })}>Generate Report</button><button className="btn-soft" onClick={() => onConfirm({ title: "Approve appraisal?", row, action: "approve" })}>Approve Appraisal</button><button className="btn-soft" onClick={() => onConfirm({ title: "Reject appraisal?", row, action: "reject" })}>Reject Appraisal</button><button className="btn-primary" onClick={onPdf}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : "";
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Appraisal Report - ${row.appraisalId}`, 14, 25); pdf.text(`${row.employeeName} | ${row.reviewCycle} | ${row.status}`, 14, 35); pdf.text(`Rating: ${row.finalRating}, Grade: ${row.performanceGrade}, Revision: ${row.salaryRevisionPercent}%`, 14, 45); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.appraisalId}</td><td>${row.employeeName}</td><td>${row.reviewCycle}</td><td>${row.finalRating}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default AppraisalReport;
