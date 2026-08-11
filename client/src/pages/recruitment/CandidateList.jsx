import jsPDF from "jspdf";
import { Download, Edit3, Eye, FileDown, Loader2, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const stages = ["Applied", "Screening", "Shortlisted", "Interview Scheduled", "Selected", "Rejected", "Offer Sent", "Joined", "On Hold"];
const statuses = ["Applied", "Screening", "Shortlisted", "Interview Scheduled", "Selected", "Rejected", "Offer Sent", "Joined", "On Hold", "Draft"];
const blankForm = { candidateName: "", email: "", phone: "", alternatePhone: "", currentLocation: "", preferredLocation: "", appliedJob: "", department: "", designation: "", experience: "", currentCompany: "", currentDesignation: "", currentCtc: "", expectedCtc: "", noticePeriod: "", skills: "", qualification: "", source: "LinkedIn", linkedInProfile: "", portfolioUrl: "", resumeFileName: "", resumeSize: 0, coverLetter: "", recruiterNotes: "", status: "Applied", pipelineStage: "Applied" };

const CandidateList = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", appliedJob: "", department: "", experienceRange: "", location: "", source: "", pipelineStage: "", status: "", dateRange: "", noticePeriod: "", page: 1, limit: 10, sortBy: "applicationDate", sortOrder: "desc" });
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
      const [dashRes, listRes] = await Promise.all([api.get(`/recruitment/candidate-list/dashboard?${query}`), api.get(`/recruitment/candidate-list?${query}`)]);
      setDashboard(dashRes.data.data);
      setData(listRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [filters.page, filters.appliedJob, filters.department, filters.experienceRange, filters.location, filters.source, filters.pipelineStage, filters.status, filters.dateRange, filters.noticePeriod, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.candidateName} ${row.candidateId} ${row.email}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const save = async (status = form.status) => {
    const required = ["candidateName", "email", "phone", "appliedJob", "department", "designation"];
    const missing = required.filter((key) => !String(form[key] || "").trim());
    if (missing.length) {
      notify(`${missing.map((key) => key.replace(/([A-Z])/g, " $1")).join(", ")} required`, "error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      notify("Enter a valid email", "error");
      return;
    }
    if (!/^[0-9+\-\s()]{7,15}$/.test(form.phone)) {
      notify("Enter a valid phone number", "error");
      return;
    }
    const duplicate = (data.rows || []).find((row) => String(row.id) !== String(editing?.id) && (row.email?.toLowerCase() === form.email.toLowerCase() || row.phone === form.phone));
    if (duplicate) {
      notify("Candidate email or phone already exists", "error");
      return;
    }
    if (form.resumeFileName && !/\.(pdf|doc|docx)$/i.test(form.resumeFileName)) {
      notify("Resume must be PDF, DOC, or DOCX", "error");
      return;
    }
    if (form.resumeSize > 5 * 1024 * 1024) {
      notify("Resume file size must be 5 MB or less", "error");
      return;
    }
    const payload = { ...form, status };
    try {
      if (editing) await api.put(`/recruitment/candidate-list/${editing.id}`, payload);
      else await api.post("/recruitment/candidate-list", payload);
      notify(editing ? "Candidate updated" : "Candidate saved");
      setEditing(null);
      setForm(blankForm);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || err.message, "error");
    }
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({ ...blankForm, ...row });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const runAction = async (row, action) => {
    try {
      if (action === "delete") await api.delete(`/recruitment/candidate-list/${row.id}`);
      else await api.post(`/recruitment/candidate-list/${row.id}/${action}`, { remarks: `${action} from candidate list` });
      notify(`Candidate ${action === "delete" ? "deleted" : action === "schedule-interview" ? "interview scheduled" : `${action}ed`}`);
      setConfirm(null);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || err.message, "error");
    }
  };

  const uploadResume = async (row, fileName) => {
    await api.post(`/recruitment/candidate-list/${row.id}/upload-resume`, { fileName });
    notify("Resume uploaded");
    loadAll();
  };

  const downloadResume = async (row) => {
    await api.get(`/recruitment/candidate-list/${row.id}/resume`);
    makePdf(row, "Resume").save(`resume-${row.candidateId}.pdf`);
    notify("Resume downloaded");
  };

  const exportData = async (format, row = null) => {
    if (format === "pdf") return downloadPdf(row || rows[0]);
    await api.post("/recruitment/candidate-list/export", { format, filters, candidateId: row?.id });
    const exportRows = row ? [row] : rows;
    const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `candidate-list.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Candidate report ${format.toUpperCase()} exported`);
  };

  const downloadPdf = (row = detail) => {
    if (!row) return;
    makePdf(row, "Candidate Profile").save(`candidate-${row.candidateId}.pdf`);
    notify("Candidate PDF downloaded");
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
        <CandidateTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onEdit={openEdit} onResume={downloadResume} onConfirm={setConfirm} />
        <ScreeningPanel />
        <InterviewHistory rows={dashboard?.interviews || []} />
        <ResumePanel onUpload={(fileName) => detail ? uploadResume(detail, fileName) : notify("Open a candidate before uploading resume", "error")} />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onEdit={() => { openEdit(detail); setDetail(null); }} onAction={(action) => setConfirm({ title: `${action} candidate?`, row: detail, action })} onResume={() => downloadResume(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this candidate action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => runAction(confirm.row, confirm.action)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Recruitment</p><h1 className="mt-1 text-2xl font-black">Candidate List</h1><p className="mt-1 text-sm font-semibold text-slate-600">Manage candidate profiles, applications, resumes, hiring pipeline, screening status, and recruitment progress.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Candidate Report</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Candidates", cards.totalCandidates], ["New Applications", cards.newApplications], ["Shortlisted Candidates", cards.shortlistedCandidates], ["Interview Scheduled", cards.interviewScheduled], ["Selected Candidates", cards.selectedCandidates], ["Rejected Candidates", cards.rejectedCandidates], ["Offer Sent", cards.offerSent], ["Joined Candidates", cards.joinedCandidates]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const FormPanel = ({ form, setForm, onSave, onReset, editing }) => <section className="carbon-panel"><h2 className="carbon-title">{editing ? "Edit Candidate" : "Add Candidate"}</h2><div className="mt-4 grid gap-3 md:grid-cols-4">{["candidateName", "email", "phone", "alternatePhone", "currentLocation", "preferredLocation", "appliedJob", "department", "designation", "experience", "currentCompany", "currentDesignation", "currentCtc", "expectedCtc", "noticePeriod", "qualification", "source", "linkedInProfile", "portfolioUrl"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></Field>)}<Field label="Pipeline Stage"><select className={inputClass} value={form.pipelineStage} onChange={(e) => setForm((f) => ({ ...f, pipelineStage: e.target.value }))}>{stages.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Status"><select className={inputClass} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Resume Upload"><input className={inputClass} type="file" accept=".pdf,.doc,.docx" onChange={(e) => { const file = e.target.files?.[0]; setForm((f) => ({ ...f, resumeFileName: file?.name || "", resumeSize: file?.size || 0 })); }} /></Field>{["skills", "coverLetter", "recruiterNotes"].map((key) => <label className="md:col-span-2" key={key}><span className="text-xs font-bold uppercase text-slate-500">{key.replace(/([A-Z])/g, " $1")}</span><textarea className={`${inputClass} min-h-[78px]`} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></label>)}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-primary" onClick={() => onSave("Applied")}>Save Candidate</button><button className="btn-soft" onClick={() => onSave("Draft")}>Save Draft</button><button className="btn-soft" onClick={onReset}>Cancel</button><button className="btn-soft" onClick={onReset}>Reset</button></div></section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-10"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Candidate" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["appliedJob", "department", "currentLocation", "source"].map((key) => <select key={key} className={inputClass} value={filters[key === "currentLocation" ? "location" : key]} onChange={(e) => setFilters((f) => ({ ...f, [key === "currentLocation" ? "location" : key]: e.target.value, page: 1 }))}><option value="">{key.replace(/([A-Z])/g, " $1")}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.pipelineStage} onChange={(e) => setFilters((f) => ({ ...f, pipelineStage: e.target.value, page: 1 }))}><option value="">Pipeline Stage</option>{stages.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.experienceRange} onChange={(e) => setFilters((f) => ({ ...f, experienceRange: e.target.value, page: 1 }))}><option value="">Experience Range</option><option value="0-2">0 - 2 years</option><option value="2-5">2 - 5 years</option><option value="5-99">5+ years</option></select><input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /><input className={inputClass} placeholder="Notice Period" value={filters.noticePeriod} onChange={(e) => setFilters((f) => ({ ...f, noticePeriod: e.target.value, page: 1 }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const CandidateTable = ({ rows, page, pages, setFilters, onView, onEdit, onResume, onConfirm }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Candidate Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Candidate ID", "Candidate Name", "Email", "Phone", "Applied Job", "Department", "Experience", "Current CTC", "Expected CTC", "Notice Period", "Source", "Application Date", "Pipeline Stage", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.candidateId}</td><td className="px-3 py-3">{row.candidateName}</td><td className="px-3 py-3">{row.email}</td><td className="px-3 py-3">{row.phone}</td><td className="px-3 py-3">{row.appliedJob}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.experience}</td><td className="px-3 py-3">{row.currentCtc}</td><td className="px-3 py-3">{row.expectedCtc}</td><td className="px-3 py-3">{row.noticePeriod}</td><td className="px-3 py-3">{row.source}</td><td className="px-3 py-3">{new Date(row.applicationDate).toLocaleDateString()}</td><td className="px-3 py-3">{row.pipelineStage}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button title="Edit" className="btn-soft px-2" onClick={() => onEdit(row)}><Edit3 size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Shortlist candidate?", row, action: "shortlist" })}>Shortlist</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Reject candidate?", row, action: "reject" })}>Reject</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Schedule interview?", row, action: "schedule-interview" })}>Schedule</button><button className="btn-soft px-2" onClick={() => onResume(row)}>Resume</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="15">No candidates found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const ScreeningPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Screening Section</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{["Screening Status", "Screening Score", "Skill Match %", "Experience Match", "Salary Fit", "Notice Period Fit", "Recruiter Notes", "Resume Parsing Placeholder"].map((item) => <div className="border border-slate-200 bg-white p-2 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const ResumePanel = ({ onUpload }) => <section className="carbon-panel"><h2 className="carbon-title">Resume Management</h2><div className="mt-3 flex flex-wrap gap-2"><label className="btn-soft cursor-pointer">Resume Upload<input className="hidden" type="file" onChange={(e) => onUpload(e.target.files?.[0]?.name || "")} /></label><button className="btn-soft">Resume Preview</button><button className="btn-soft">Resume Download</button><button className="btn-soft">Resume Parsing Placeholder</button><button className="btn-soft">Resume Version History</button></div></section>;
const InterviewHistory = ({ rows = [] }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Interview History</h2><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Interview Round", "Interviewer", "Date & Time", "Mode", "Feedback", "Rating", "Status"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3">{row.round}</td><td className="px-3 py-3">{row.interviewer}</td><td className="px-3 py-3">{new Date(row.dateTime).toLocaleString()}</td><td className="px-3 py-3">{row.mode}</td><td className="px-3 py-3">{row.feedback}</td><td className="px-3 py-3">{row.rating}</td><td className="px-3 py-3">{row.status}</td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="7">No interview history</td></tr>}</tbody></table></div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Candidates by Stage"><PieChart><Pie data={charts.byStage || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.byStage || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28"][index % 4]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Candidates by Source"><BarChart data={charts.bySource || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Applications by Job"><BarChart data={charts.byJob || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#24a148" /></BarChart></Chart><Chart title="Monthly Applications"><LineChart data={charts.monthlyApplications || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{["Candidate Report", "Pipeline Report", "Source Report", "Shortlisted Candidate Report", "Rejected Candidate Report", "Interview Pipeline Report", "Selected Candidate Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No candidate notifications" />}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-6">{["Recruiter: Add, edit, shortlist, reject candidates", "HR: Full candidate management", "Hiring Manager: View and feedback", "Interviewer: Assigned candidates only", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, onClose, onEdit, onAction, onResume }) => <Modal title="Candidate Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Candidate Profile" value={`${row.candidateName} (${row.candidateId}) - ${row.email}`} /><Info label="Applied Job Details" value={`${row.appliedJob} - ${row.department}`} /><Info label="Resume Preview" value={row.resumeFileName || "No resume uploaded"} /><Info label="Skills" value={row.skills} /><Info label="Experience History" value={`${row.experience} at ${row.currentCompany}`} /><Info label="Education Details" value={row.qualification} /><Info label="Screening Notes" value={row.screeningNotes} /><Info label="Interview History" value={row.interviews?.map((item) => `${item.round}: ${item.status}`).join(", ")} /><Info label="Feedback" value={row.feedback?.map((item) => item.comments).join(", ")} /><Info label="Offer Details" value={row.offerDetails} /><Info label="Documents" value={row.documents?.map((item) => item.fileName).join(", ")} /><Info label="Activity Timeline" value={row.history?.map((item) => `${item.action}: ${item.status}`).join(", ")} /><Info label="Recruiter Comments" value={row.recruiterNotes} /></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onEdit}>Edit</button><button className="btn-soft" onClick={() => onAction("shortlist")}>Shortlist</button><button className="btn-soft" onClick={() => onAction("reject")}>Reject</button><button className="btn-soft" onClick={() => onAction("schedule-interview")}>Schedule Interview</button><button className="btn-soft">Send Offer</button><button className="btn-primary" onClick={onResume}>Download Resume</button><button className="btn-soft" onClick={() => window.print()}>Print Profile</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const makePdf = (row, title) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`${title} - ${row.candidateId}`, 14, 25); pdf.text(`${row.candidateName} | ${row.appliedJob} | ${row.pipelineStage}`, 14, 35); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.candidateId}</td><td>${row.candidateName}</td><td>${row.appliedJob}</td><td>${row.pipelineStage}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default CandidateList;
