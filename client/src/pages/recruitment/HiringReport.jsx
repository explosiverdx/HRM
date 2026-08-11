import jsPDF from "jspdf";
import { Download, Eye, FileDown, Loader2, Mail, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const blankEmail = { to: "", cc: "", subject: "Hiring Report", message: "Please find the hiring report attached." };

const HiringReport = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", department: "", recruiter: "", hiringManager: "", jobStatus: "", candidateStatus: "", interviewStatus: "", offerStatus: "", dateRange: "", source: "", page: 1, limit: 10, sortOrder: "desc" });
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [email, setEmail] = useState(blankEmail);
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
      const [dashRes, listRes] = await Promise.all([api.get(`/recruitment/hiring-report/dashboard?${query}`), api.get(`/recruitment/hiring-report?${query}`)]);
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
  }, [filters.page, filters.department, filters.recruiter, filters.hiringManager, filters.jobStatus, filters.candidateStatus, filters.interviewStatus, filters.offerStatus, filters.dateRange, filters.source, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.reportId} ${row.jobTitle} ${row.department} ${row.recruiter}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const generateReport = async () => {
    try {
      await api.post("/recruitment/hiring-report/generate", { filters });
      notify("Hiring report generated");
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format, row = null) => {
    if (format === "pdf") return downloadPdf(row || rows[0]);
    await api.post("/recruitment/hiring-report/export", { format, filters, reportId: row?.id });
    const exportRows = row ? [row] : rows;
    const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `hiring-report.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Hiring report ${format.toUpperCase()} exported`);
  };

  const downloadPdf = async (row = detail) => {
    if (!row) return;
    await api.post("/recruitment/hiring-report/export", { format: "pdf", reportId: row.id });
    makePdf(row).save(`hiring-report-${row.reportId}.pdf`);
    notify("Hiring report PDF downloaded");
  };

  const emailReport = async (row = detail) => {
    if (!row) return;
    try {
      await api.post("/recruitment/hiring-report/email", { ...email, reportId: row.id });
      notify("Hiring report emailed");
      setConfirm(null);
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
        <Header onExport={exportData} onGenerate={generateReport} />
        <Summary cards={dashboard?.summary} />
        <Categories />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} />
        <ReportTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onExport={exportData} onEmail={(row) => setConfirm({ title: "Email hiring report?", row, action: "email" })} />
        <HiringFunnel rows={dashboard?.funnel || []} />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} email={email} setEmail={setEmail} onClose={() => setDetail(null)} onPdf={() => downloadPdf(detail)} onEmail={() => setConfirm({ title: "Email hiring report?", row: detail, action: "email" })} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this report action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => emailReport(confirm.row)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport, onGenerate }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Recruitment</p><h1 className="mt-1 text-2xl font-black">Hiring Report</h1><p className="mt-1 text-sm font-semibold text-slate-600">Track jobs, candidates, interviews, offers, joining status, hiring progress, and recruitment analytics.</p></div><div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={onGenerate}>Generate Report</button><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Hiring Report</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{[["Total Job Posts", cards.totalJobPosts], ["Open Positions", cards.openPositions], ["Total Candidates", cards.totalCandidates], ["Shortlisted Candidates", cards.shortlistedCandidates], ["Interviews Scheduled", cards.interviewsScheduled], ["Selected Candidates", cards.selectedCandidates], ["Offers Sent", cards.offersSent], ["Joined Candidates", cards.joinedCandidates], ["Rejected Candidates", cards.rejectedCandidates], ["Hiring Conversion Rate", cards.hiringConversionRate || "0%"]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Categories = () => <section className="carbon-panel"><h2 className="carbon-title">Report Categories</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{["Job Post Report", "Candidate Pipeline Report", "Interview Report", "Offer Letter Report", "Joining Report", "Department Hiring Report", "Recruiter Performance Report", "Source Wise Candidate Report", "Rejection Report", "Hiring Cost Report"].map((item) => <div className="border border-slate-200 bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-10"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Job Title" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["department", "recruiter", "hiringManager", "jobStatus", "candidateStatus", "interviewStatus", "offerStatus", "source"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key.replace(/([A-Z])/g, " $1")}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const ReportTable = ({ rows, page, pages, setFilters, onView, onExport, onEmail }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Hiring Report Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Report ID", "Job Title", "Department", "Hiring Manager", "Recruiter", "Open Positions", "Applications Received", "Shortlisted", "Interviews Scheduled", "Selected", "Offers Sent", "Joined", "Rejected", "Hiring Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.reportId}</td><td className="px-3 py-3">{row.jobTitle}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.hiringManager}</td><td className="px-3 py-3">{row.recruiter}</td><td className="px-3 py-3">{row.openPositions}</td><td className="px-3 py-3">{row.applicationsReceived}</td><td className="px-3 py-3">{row.shortlisted}</td><td className="px-3 py-3">{row.interviewsScheduled}</td><td className="px-3 py-3">{row.selected}</td><td className="px-3 py-3">{row.offersSent}</td><td className="px-3 py-3">{row.joined}</td><td className="px-3 py-3">{row.rejected}</td><td className="px-3 py-3 font-bold">{row.hiringStatus}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onExport("pdf", row)}>PDF</button><button className="btn-soft px-2" onClick={() => onExport("xlsx", row)}>Excel</button><button className="btn-soft px-2" onClick={() => onExport("csv", row)}>CSV</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button><button className="btn-soft px-2" onClick={() => onEmail(row)}><Mail size={14} /></button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="15">No hiring reports found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const HiringFunnel = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Hiring Funnel</h2><div className="mt-4 grid gap-2 md:grid-cols-9">{["Applications Received", "Screening", "Shortlisted", "Interview Scheduled", "Interview Completed", "Selected", "Offer Sent", "Offer Accepted", "Joined"].map((item, index) => <div className="border border-[#e0e0e0] bg-white p-3 text-center text-xs font-black" key={item}><p>{item}</p><p className="mt-2 text-lg">{rows[index]?.value ?? 0}</p></div>)}</div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Hiring Funnel Chart"><BarChart data={charts.funnel || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Department-wise Hiring"><PieChart><Pie data={charts.departmentHiring || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.departmentHiring || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28"][index % 4]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Selected vs Rejected"><BarChart data={charts.selectedVsRejected || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#24a148" /></BarChart></Chart><Chart title="Monthly Hiring Trend"><LineChart data={charts.monthlyHiring || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart><Chart title="Recruiter Performance"><BarChart data={charts.recruiterPerformance || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#8a3ffc" /></BarChart></Chart><Chart title="Hiring Cost Trend"><LineChart data={charts.hiringCost || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#da1e28" strokeWidth={2} /></LineChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{["Daily Hiring Report", "Weekly Hiring Report", "Monthly Hiring Report", "Department Hiring Report", "Recruiter Performance Report", "Candidate Source Report", "Interview Status Report", "Offer Status Report", "Joining Status Report", "Rejection Reason Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">No hiring notifications</div>}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-5">{["Recruiter: Own hiring reports", "HR: All hiring reports", "Hiring Manager: Department reports", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, email, setEmail, onClose, onPdf, onEmail }) => <Modal title="Hiring Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Job Information" value={`${row.jobTitle} - ${row.department} - ${row.hiringManager}`} /><Info label="Candidate Pipeline" value={`${row.applicationsReceived} applications, ${row.shortlisted} shortlisted, ${row.rejected} rejected`} /><Info label="Interview Progress" value={`${row.interviewsScheduled} scheduled, ${row.interviewCompleted} completed`} /><Info label="Offer Letter Status" value={`${row.offersSent} sent, ${row.offerAccepted} accepted`} /><Info label="Joining Status" value={`${row.joined} joined`} /><Info label="Rejection Reasons" value={row.rejectionReasons} /><Info label="Hiring Timeline" value={row.hiringTimeline} /><Info label="Recruiter Notes" value={row.recruiterNotes} /><Info label="Approval History" value={row.approvalHistory} /><Info label="Activity History" value={row.activityHistory} /></div><h3 className="mt-5 font-black">Email Hiring Report</h3><div className="mt-3 grid gap-3 md:grid-cols-2">{["to", "cc", "subject"].map((key) => <label key={key}><span className="text-xs font-bold uppercase text-slate-500">{key}</span><input className={inputClass} value={email[key]} onChange={(e) => setEmail((f) => ({ ...f, [key]: e.target.value }))} /></label>)}<label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Message</span><textarea className={`${inputClass} min-h-[78px]`} value={email.message} onChange={(e) => setEmail((f) => ({ ...f, message: e.target.value }))} /></label></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-primary" onClick={onPdf}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button><button className="btn-soft" onClick={onEmail}>Email</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Hiring Report - ${row.reportId}`, 14, 25); pdf.text(`${row.jobTitle} | ${row.department} | ${row.hiringStatus}`, 14, 35); pdf.text(`Applications: ${row.applicationsReceived}, Selected: ${row.selected}, Joined: ${row.joined}`, 14, 45); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.reportId}</td><td>${row.jobTitle}</td><td>${row.department}</td><td>${row.applicationsReceived}</td><td>${row.hiringStatus}</td></tr>`).join("")}</table></body></html>`;

export default HiringReport;
