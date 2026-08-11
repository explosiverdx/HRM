import jsPDF from "jspdf";
import { Download, Edit3, Eye, FileDown, Loader2, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const statuses = ["Shortlisted", "Interview Scheduled", "In Progress", "Interview Completed", "Feedback Pending", "Selected", "Rejected", "On Hold", "Next Round", "Offer Recommended", "Offer Sent", "Joined", "No Show", "Withdrawn"];
const recommendations = ["Selected", "Rejected", "On Hold", "Next Round", "Offer Recommended"];
const blankFeedback = { candidateName: "", interviewRound: "", interviewer: "", technicalSkillsRating: 0, communicationRating: 0, problemSolvingRating: 0, experienceRating: 0, cultureFitRating: 0, overallRating: 0, strengths: "", weaknesses: "", feedbackNotes: "", recommendation: "Next Round", nextStep: "" };

const InterviewStatus = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", appliedJob: "", department: "", interviewRound: "", interviewer: "", interviewStatus: "", feedbackStatus: "", recommendation: "", dateRange: "", page: 1, limit: 10, sortOrder: "desc" });
  const [detail, setDetail] = useState(null);
  const [feedback, setFeedback] = useState(blankFeedback);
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
      const [dashRes, listRes] = await Promise.all([api.get(`/recruitment/interview-status/dashboard?${query}`), api.get(`/recruitment/interview-status?${query}`)]);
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
  }, [filters.page, filters.appliedJob, filters.department, filters.interviewRound, filters.interviewer, filters.interviewStatus, filters.feedbackStatus, filters.recommendation, filters.dateRange, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.candidateId} ${row.candidateName} ${row.appliedJob}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const openFeedback = (row) => {
    setDetail(row);
    setFeedback({ ...blankFeedback, candidateName: row.candidateName, interviewRound: row.interviewRound, interviewer: row.interviewer, recommendation: row.recommendation || "Next Round" });
  };

  const updateStatus = async (row, interviewStatus) => {
    try {
      await api.put(`/recruitment/interview-status/${row.id}`, { interviewStatus });
      notify("Interview status updated");
      setConfirm(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const runAction = async (row, action) => {
    try {
      if (action === "feedback") await api.post(`/recruitment/interview-status/${row.id}/feedback`, feedback);
      else await api.post(`/recruitment/interview-status/${row.id}/${action}`, { remarks: `${action} from interview status` });
      notify(action === "send-offer" ? "Offer status updated" : action === "next-round" ? "Candidate moved to next round" : action === "on-hold" ? "Candidate put on hold" : action === "feedback" ? "Feedback submitted" : "Candidate rejected");
      setConfirm(null);
      setDetail(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format, row = null) => {
    if (format === "pdf") return downloadPdf(row || rows[0]);
    await api.post("/recruitment/interview-status/export", { format, filters, statusId: row?.id });
    const exportRows = row ? [row] : rows;
    const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `interview-status.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Interview status ${format.toUpperCase()} exported`);
  };

  const downloadPdf = (row = detail) => {
    if (!row) return;
    makePdf(row).save(`interview-status-${row.candidateId}.pdf`);
    notify("Interview status PDF downloaded");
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
        <StatusTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onFeedback={openFeedback} onStatus={updateStatus} onConfirm={setConfirm} onExport={exportData} />
        <Pipeline />
        <Timeline rows={dashboard?.timeline || []} />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} feedback={feedback} setFeedback={setFeedback} onClose={() => setDetail(null)} onStatus={updateStatus} onAction={(action) => setConfirm({ title: `${actionLabel(action)}?`, row: detail, action })} onPdf={() => downloadPdf(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this interview status action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => runAction(confirm.row, confirm.action)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Recruitment</p><h1 className="mt-1 text-2xl font-black">Interview Status</h1><p className="mt-1 text-sm font-semibold text-slate-600">Track candidate interview progress, feedback, selection status, rejection status, offer progress, and hiring pipeline.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Interview Status Report</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Interviews", cards.totalInterviews], ["Shortlisted Candidates", cards.shortlistedCandidates], ["Pending Interviews", cards.pendingInterviews], ["Completed Interviews", cards.completedInterviews], ["Selected Candidates", cards.selectedCandidates], ["Rejected Candidates", cards.rejectedCandidates], ["On Hold Candidates", cards.onHoldCandidates], ["Feedback Pending", cards.feedbackPending]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-9"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Candidate" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["appliedJob", "department", "interviewRound", "interviewer"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key.replace(/([A-Z])/g, " $1")}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.interviewStatus} onChange={(e) => setFilters((f) => ({ ...f, interviewStatus: e.target.value, page: 1 }))}><option value="">Interview Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.feedbackStatus} onChange={(e) => setFilters((f) => ({ ...f, feedbackStatus: e.target.value, page: 1 }))}><option value="">Feedback Status</option>{["Pending", "Submitted"].map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.recommendation} onChange={(e) => setFilters((f) => ({ ...f, recommendation: e.target.value, page: 1 }))}><option value="">Recommendation</option>{recommendations.map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const StatusTable = ({ rows, page, pages, setFilters, onView, onFeedback, onStatus, onConfirm, onExport }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Interview Status Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Candidate ID", "Candidate Name", "Applied Job", "Department", "Interview Round", "Interviewer", "Interview Date", "Interview Mode", "Rating", "Recommendation", "Feedback Status", "Interview Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.candidateId}</td><td className="px-3 py-3">{row.candidateName}</td><td className="px-3 py-3">{row.appliedJob}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.interviewRound}</td><td className="px-3 py-3">{row.interviewer}</td><td className="px-3 py-3">{formatDate(row.interviewDate)}</td><td className="px-3 py-3">{row.interviewMode}</td><td className="px-3 py-3">{row.rating}</td><td className="px-3 py-3">{row.recommendation}</td><td className="px-3 py-3">{row.feedbackStatus}</td><td className="px-3 py-3 font-bold">{row.interviewStatus}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button title="Update Status" className="btn-soft px-2" onClick={() => onStatus(row, "Interview Completed")}><Edit3 size={14} /></button><button className="btn-soft px-2" onClick={() => onFeedback(row)}>Feedback</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Move to next round?", row, action: "next-round" })}>Next Round</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Reject candidate?", row, action: "reject" })}>Reject</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Put candidate on hold?", row, action: "on-hold" })}>Hold</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Send offer?", row, action: "send-offer" })}>Offer</button><button className="btn-soft px-2" onClick={() => onExport("pdf", row)}>Download</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="13">No interview statuses found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const Pipeline = () => <section className="carbon-panel"><h2 className="carbon-title">Hiring Pipeline View</h2><div className="mt-4 grid gap-2 md:grid-cols-7">{["Shortlisted", "Interview Scheduled", "Interview Completed", "Feedback Submitted", "Selected / Rejected / On Hold", "Offer Sent", "Joined"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-center text-xs font-black" key={item}>{item}</div>)}</div></section>;
const Timeline = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Candidate Status Timeline</h2><div className="mt-3 grid gap-3 md:grid-cols-3">{rows.map((row) => <div className="border border-slate-200 bg-white p-3" key={row.candidateId}><p className="font-black">{row.candidateName}</p>{["Shortlisted Date", "Interview Scheduled Date", "Feedback Submitted Date", "Selected / Rejected Date", "Offer Sent Date", "Joining Date"].map((label) => <p className="mt-2 text-xs font-semibold text-slate-600" key={label}>{label}: {row[label] || "Pending"}</p>)}</div>)}</div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Interviews by Status"><PieChart><Pie data={charts.byStatus || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.byStatus || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28"][index % 4]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Selected vs Rejected"><BarChart data={charts.selectedVsRejected || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Interviewer-wise Feedback"><BarChart data={charts.byInterviewer || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#24a148" /></BarChart></Chart><Chart title="Monthly Interview Status Trend"><LineChart data={charts.monthlyTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{["Interview Status Report", "Shortlisted Candidate Report", "Selected Candidate Report", "Rejected Candidate Report", "Feedback Pending Report", "Interviewer Feedback Report", "Hiring Pipeline Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">No interview status notifications</div>}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-6">{["Recruiter: View and update status", "HR: Full status management", "Interviewer: Assigned feedback only", "Hiring Manager: Approve hiring status", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, feedback, setFeedback, onClose, onStatus, onAction, onPdf }) => <Modal title="Interview Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Candidate Information" value={`${row.candidateName} (${row.candidateId})`} /><Info label="Job Details" value={`${row.appliedJob} - ${row.department}`} /><Info label="Interview Round Details" value={row.interviewRound} /><Info label="Interviewer Details" value={row.interviewer} /><Info label="Interview Date & Time" value={`${formatDate(row.interviewDate)} ${row.interviewTime || ""}`} /><Info label="Interview Mode" value={row.interviewMode} /><Info label="Resume Preview" value={row.resumeAttachment} /><Info label="Rating Breakdown" value={`Overall ${row.rating}, Technical ${row.technicalSkillsRating}, Communication ${row.communicationRating}`} /><Info label="Feedback Notes" value={row.feedbackNotes} /><Info label="Recommendation" value={row.recommendation} /><Info label="Status History" value={row.statusHistory} /><Info label="Activity Timeline" value={row.activityTimeline} /><Info label="Recruiter Comments" value={row.recruiterComments} /><Info label="HR Comments" value={row.hrComments} /></div><h3 className="mt-5 font-black">Feedback Form</h3><div className="mt-3 grid gap-3 md:grid-cols-3">{["candidateName", "interviewRound", "interviewer"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} value={feedback[key]} onChange={(e) => setFeedback((f) => ({ ...f, [key]: e.target.value }))} /></Field>)}{["technicalSkillsRating", "communicationRating", "problemSolvingRating", "experienceRating", "cultureFitRating", "overallRating"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} type="number" min="0" max="5" value={feedback[key]} onChange={(e) => setFeedback((f) => ({ ...f, [key]: Number(e.target.value) }))} /></Field>)}<Field label="Recommendation"><select className={inputClass} value={feedback.recommendation} onChange={(e) => setFeedback((f) => ({ ...f, recommendation: e.target.value }))}>{recommendations.map((item) => <option key={item}>{item}</option>)}</select></Field>{["strengths", "weaknesses", "feedbackNotes", "nextStep"].map((key) => <label className="md:col-span-3" key={key}><span className="text-xs font-bold uppercase text-slate-500">{key.replace(/([A-Z])/g, " $1")}</span><textarea className={`${inputClass} min-h-[72px]`} value={feedback[key]} onChange={(e) => setFeedback((f) => ({ ...f, [key]: e.target.value }))} /></label>)}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={() => onStatus(row, "Interview Completed")}>Update Status</button><button className="btn-soft" onClick={() => onAction("feedback")}>Add Feedback</button><button className="btn-soft" onClick={() => onAction("next-round")}>Move to Next Round</button><button className="btn-soft" onClick={() => onAction("reject")}>Reject Candidate</button><button className="btn-soft" onClick={() => onAction("on-hold")}>Put On Hold</button><button className="btn-soft" onClick={() => onAction("send-offer")}>Send Offer</button><button className="btn-primary" onClick={onPdf}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : "";
const actionLabel = (action) => action === "send-offer" ? "Send offer" : action === "next-round" ? "Move candidate to next round" : action === "on-hold" ? "Put candidate on hold" : action === "feedback" ? "Add feedback" : "Reject candidate";
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Interview Status - ${row.candidateId}`, 14, 25); pdf.text(`${row.candidateName} | ${row.appliedJob} | ${row.interviewStatus}`, 14, 35); pdf.text(`Recommendation: ${row.recommendation || "Pending"}`, 14, 45); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.candidateId}</td><td>${row.candidateName}</td><td>${row.appliedJob}</td><td>${row.recommendation}</td><td>${row.interviewStatus}</td></tr>`).join("")}</table></body></html>`;

export default InterviewStatus;
