import jsPDF from "jspdf";
import { CalendarDays, Download, Edit3, Eye, FileDown, Loader2, Mail, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const rounds = ["HR Screening", "Technical Round 1", "Technical Round 2", "Manager Round", "Practical / Assignment Round", "Final HR Round", "Salary Discussion", "Founder / Director Round"];
const modes = ["Online", "Offline", "Phone Call", "Google Meet", "Zoom", "Microsoft Teams", "Walk-in"];
const statuses = ["Draft", "Scheduled", "Rescheduled", "In Progress", "Completed", "Cancelled", "No Show", "Selected", "Rejected", "On Hold", "Feedback Pending"];
const feedbackStatuses = ["Pending", "Submitted", "Not Required"];
const blankForm = { candidateName: "", candidateId: "", appliedJob: "", department: "", interviewRound: "HR Screening", interviewerName: "", interviewerEmail: "", interviewDate: "", startTime: "", endTime: "", interviewMode: "Online", meetingLink: "", location: "", instructions: "", reminderTime: "30 minutes before", resumeAttachment: "", notes: "", status: "Scheduled" };

const InterviewSchedule = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", jobTitle: "", department: "", interviewRound: "", interviewer: "", interviewMode: "", status: "", feedbackStatus: "", dateRange: "", page: 1, limit: 10, sortOrder: "asc" });
  const [form, setForm] = useState(blankForm);
  const [feedbackForm, setFeedbackForm] = useState({ technicalSkillsRating: 0, communicationRating: 0, experienceRating: 0, cultureFitRating: 0, overallRating: 0, feedbackNotes: "", recommendation: "Next Round" });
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
      const [dashRes, listRes] = await Promise.all([api.get(`/recruitment/interview-schedule/dashboard?${query}`), api.get(`/recruitment/interview-schedule?${query}`)]);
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
  }, [filters.page, filters.jobTitle, filters.department, filters.interviewRound, filters.interviewer, filters.interviewMode, filters.status, filters.feedbackStatus, filters.dateRange, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.candidateName} ${row.candidateId} ${row.appliedJob}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const save = async (status = form.status) => {
    if (!form.candidateName || !form.appliedJob || !form.interviewerName || !form.interviewDate || !form.startTime) {
      notify("Candidate, job, interviewer, date, and start time are required", "error");
      return;
    }
    const payload = { ...form, status };
    try {
      if (editing) await api.put(`/recruitment/interview-schedule/${editing.id}`, payload);
      else await api.post("/recruitment/interview-schedule", payload);
      notify(status === "Draft" ? "Interview draft saved" : editing ? "Interview updated" : "Interview scheduled");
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
      if (action === "delete") await api.delete(`/recruitment/interview-schedule/${row.id}`);
      else if (action === "feedback") await api.post(`/recruitment/interview-schedule/${row.id}/feedback`, feedbackForm);
      else await api.post(`/recruitment/interview-schedule/${row.id}/${action}`, { notes: `${action} from interview schedule` });
      notify(action === "send-invite" ? "Interview invite sent" : action === "feedback" ? "Feedback submitted" : `Interview ${action} completed`);
      setConfirm(null);
      setDetail(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format, row = null) => {
    if (format === "pdf") return downloadPdf(row || rows[0]);
    await api.post("/recruitment/interview-schedule/export", { format, filters, interviewId: row?.id });
    const exportRows = row ? [row] : rows;
    const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `interview-schedule.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Interview schedule ${format.toUpperCase()} exported`);
  };

  const downloadPdf = (row = detail) => {
    if (!row) return;
    makePdf(row).save(`interview-${row.interviewId}.pdf`);
    notify("Interview PDF downloaded");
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
        <InterviewTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onEdit={openEdit} onConfirm={setConfirm} onExport={exportData} />
        <CalendarView rows={dashboard?.calendar || []} />
        <InterviewerMapping rows={dashboard?.interviewers || []} />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} feedbackForm={feedbackForm} setFeedbackForm={setFeedbackForm} onClose={() => setDetail(null)} onEdit={() => { openEdit(detail); setDetail(null); }} onAction={(action) => setConfirm({ title: `${actionLabel(action)} interview?`, row: detail, action })} onPdf={() => downloadPdf(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this interview schedule action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => runAction(confirm.row, confirm.action)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Recruitment</p><h1 className="mt-1 text-2xl font-black">Interview Schedule</h1><p className="mt-1 text-sm font-semibold text-slate-600">Schedule, manage, reschedule, and track candidate interviews, rounds, slots, interviewers, and feedback.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Interview Schedule</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Interviews Today", cards.interviewsToday], ["Upcoming Interviews", cards.upcomingInterviews], ["Completed Interviews", cards.completedInterviews], ["Pending Feedback", cards.pendingFeedback], ["Rescheduled Interviews", cards.rescheduledInterviews], ["Cancelled Interviews", cards.cancelledInterviews], ["Selected Candidates", cards.selectedCandidates], ["Rejected Candidates", cards.rejectedCandidates]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const FormPanel = ({ form, setForm, onSave, onReset, editing }) => <section className="carbon-panel"><h2 className="carbon-title">{editing ? "Edit Interview" : "Schedule Interview"}</h2><div className="mt-4 grid gap-3 md:grid-cols-4">{["candidateName", "candidateId", "appliedJob", "department", "interviewerName", "interviewerEmail", "interviewDate", "startTime", "endTime", "meetingLink", "location", "reminderTime"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} type={key === "interviewDate" ? "date" : key.includes("Time") && key !== "reminderTime" ? "time" : "text"} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></Field>)}<Field label="Interview Round"><select className={inputClass} value={form.interviewRound} onChange={(e) => setForm((f) => ({ ...f, interviewRound: e.target.value }))}>{rounds.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Interview Mode"><select className={inputClass} value={form.interviewMode} onChange={(e) => setForm((f) => ({ ...f, interviewMode: e.target.value }))}>{modes.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Status"><select className={inputClass} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Resume Attachment"><input className={inputClass} type="file" onChange={(e) => setForm((f) => ({ ...f, resumeAttachment: e.target.files?.[0]?.name || "" }))} /></Field>{["instructions", "notes"].map((key) => <label className="md:col-span-2" key={key}><span className="text-xs font-bold uppercase text-slate-500">{key}</span><textarea className={`${inputClass} min-h-[78px]`} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></label>)}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-primary" onClick={() => onSave("Scheduled")}>Schedule Interview</button><button className="btn-soft" onClick={() => onSave("Draft")}>Save Draft</button><button className="btn-soft" onClick={onReset}>Cancel</button><button className="btn-soft" onClick={onReset}>Reset</button></div></section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-9"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Candidate" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{[["jobTitle", "appliedJob"], ["department", "department"], ["interviewer", "interviewerName"]].map(([filterKey, rowKey]) => <select key={filterKey} className={inputClass} value={filters[filterKey]} onChange={(e) => setFilters((f) => ({ ...f, [filterKey]: e.target.value, page: 1 }))}><option value="">{filterKey.replace(/([A-Z])/g, " $1")}</option>{[...new Set(rows.map((row) => row[rowKey]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.interviewRound} onChange={(e) => setFilters((f) => ({ ...f, interviewRound: e.target.value, page: 1 }))}><option value="">Interview Round</option>{rounds.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.interviewMode} onChange={(e) => setFilters((f) => ({ ...f, interviewMode: e.target.value, page: 1 }))}><option value="">Interview Mode</option>{modes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.feedbackStatus} onChange={(e) => setFilters((f) => ({ ...f, feedbackStatus: e.target.value, page: 1 }))}><option value="">Feedback Status</option>{feedbackStatuses.map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const InterviewTable = ({ rows, page, pages, setFilters, onView, onEdit, onConfirm, onExport }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Interview Schedule Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Interview ID", "Candidate Name", "Applied Job", "Department", "Interview Round", "Interviewer", "Interview Date", "Interview Time", "Mode", "Status", "Feedback Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.interviewId}</td><td className="px-3 py-3">{row.candidateName}</td><td className="px-3 py-3">{row.appliedJob}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.interviewRound}</td><td className="px-3 py-3">{row.interviewerName}</td><td className="px-3 py-3">{formatDate(row.interviewDate)}</td><td className="px-3 py-3">{row.startTime} - {row.endTime}</td><td className="px-3 py-3">{row.interviewMode}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3">{row.feedbackStatus}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button title="Edit" className="btn-soft px-2" onClick={() => onEdit(row)}><Edit3 size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Reschedule interview?", row, action: "reschedule" })}>Reschedule</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Cancel interview?", row, action: "cancel" })}>Cancel</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Mark completed?", row, action: "feedback" })}>Feedback</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Send invite?", row, action: "send-invite" })}><Mail size={14} /></button><button className="btn-soft px-2" onClick={() => onExport("pdf", row)}>Download</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="12">No interviews scheduled</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const CalendarView = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Calendar View</h2><div className="mt-4 grid gap-3 md:grid-cols-3 xl:grid-cols-5">{["Today's Interviews", "Upcoming Interviews", "Interviewer-wise Slots", "Candidate Timeline", "Available / Booked Slots"].map((title, index) => <div className="border border-slate-200 bg-white p-3" key={title}><div className="flex items-center gap-2 font-bold"><CalendarDays size={16} />{title}</div><div className="mt-3 space-y-2">{rows.slice(index, index + 2).map((row) => <p className="text-xs font-semibold text-slate-600" key={`${title}-${row.interviewId}`}>{row.candidateName} - {row.startTime}</p>)}</div></div>)}</div></section>;
const InterviewerMapping = ({ rows = [] }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Interviewer Mapping</h2><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Interviewer Name", "Department", "Designation", "Email", "Availability", "Assigned Interviews", "Pending Feedback"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.email}><td className="px-3 py-3 font-bold">{row.name}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.email}</td><td className="px-3 py-3">{row.availability}</td><td className="px-3 py-3">{row.assignedInterviews}</td><td className="px-3 py-3">{row.pendingFeedback}</td></tr>)}</tbody></table></div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Interviews by Status"><PieChart><Pie data={charts.byStatus || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.byStatus || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28"][index % 4]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Interviews by Round"><BarChart data={charts.byRound || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Interviewer-wise Interviews"><BarChart data={charts.byInterviewer || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#24a148" /></BarChart></Chart><Chart title="Monthly Interview Trend"><LineChart data={charts.monthlyTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{["Interview Schedule Report", "Daily Interview Report", "Interviewer Report", "Candidate Interview Report", "Pending Feedback Report", "Selected Candidate Report", "Rejected Candidate Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No interview notifications" />}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-6">{["Recruiter: Schedule and reschedule interviews", "HR: Full interview management", "Interviewer: Assigned interviews and feedback", "Hiring Manager: Candidate progress", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, feedbackForm, setFeedbackForm, onClose, onEdit, onAction, onPdf }) => <Modal title="Interview Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Candidate Information" value={`${row.candidateName} (${row.candidateId})`} /><Info label="Job Details" value={`${row.appliedJob} - ${row.department}`} /><Info label="Interview Round Details" value={row.interviewRound} /><Info label="Interviewer Details" value={`${row.interviewerName} - ${row.interviewerEmail}`} /><Info label="Date & Time" value={`${formatDate(row.interviewDate)} ${row.startTime} - ${row.endTime}`} /><Info label="Mode / Location / Meeting Link" value={`${row.interviewMode} | ${row.location || row.meetingLink}`} /><Info label="Resume Preview" value={row.resumeAttachment} /><Info label="Interview Instructions" value={row.instructions} /><Info label="Feedback" value={row.feedbackNotes} /><Info label="Rating" value={row.overallRating} /><Info label="Activity Timeline" value={row.history?.map((item) => `${item.action}: ${item.status}`).join(", ")} /><Info label="Status History" value={row.status} /></div><h3 className="mt-5 font-black">Feedback Form</h3><div className="mt-3 grid gap-3 md:grid-cols-3">{["technicalSkillsRating", "communicationRating", "experienceRating", "cultureFitRating", "overallRating"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} type="number" min="0" max="5" value={feedbackForm[key]} onChange={(e) => setFeedbackForm((f) => ({ ...f, [key]: Number(e.target.value) }))} /></Field>)}<Field label="Recommendation"><select className={inputClass} value={feedbackForm.recommendation} onChange={(e) => setFeedbackForm((f) => ({ ...f, recommendation: e.target.value }))}>{["Selected", "Rejected", "On Hold", "Next Round"].map((item) => <option key={item}>{item}</option>)}</select></Field><label className="md:col-span-3"><span className="text-xs font-bold uppercase text-slate-500">Feedback Notes</span><textarea className={`${inputClass} min-h-[78px]`} value={feedbackForm.feedbackNotes} onChange={(e) => setFeedbackForm((f) => ({ ...f, feedbackNotes: e.target.value }))} /></label></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={() => onAction("reschedule")}>Reschedule</button><button className="btn-soft" onClick={() => onAction("cancel")}>Cancel Interview</button><button className="btn-soft" onClick={() => onAction("feedback")}>Add Feedback</button><button className="btn-soft" onClick={() => onAction("feedback")}>Mark Completed</button><button className="btn-primary" onClick={onPdf}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button><button className="btn-soft" onClick={onEdit}>Edit</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : "";
const actionLabel = (action) => action === "send-invite" ? "send invite for" : action;
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Interview Schedule - ${row.interviewId}`, 14, 25); pdf.text(`${row.candidateName} | ${row.appliedJob} | ${row.interviewRound}`, 14, 35); pdf.text(`${formatDate(row.interviewDate)} ${row.startTime} - ${row.endTime}`, 14, 45); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.interviewId}</td><td>${row.candidateName}</td><td>${row.appliedJob}</td><td>${row.interviewRound}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default InterviewSchedule;
