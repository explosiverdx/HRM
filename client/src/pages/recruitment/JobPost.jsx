import jsPDF from "jspdf";
import { Download, Edit3, Eye, FileDown, Loader2, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const employmentTypes = ["Full Time", "Part Time", "Contract", "Internship", "Freelancer", "Temporary", "Consultant"];
const workModes = ["Work From Office", "Work From Home", "Hybrid", "Field Work", "Remote"];
const statuses = ["Draft", "Pending Approval", "Approved", "Published", "Paused", "Closed", "Rejected", "Expired"];
const priorities = ["Low", "Medium", "High", "Urgent"];
const blankForm = { jobTitle: "", department: "", designation: "", reportingManager: "", hiringManager: "", recruiter: "", openPositions: "1", employmentType: "Full Time", workMode: "Work From Office", location: "", salaryRange: "", experienceRequired: "", qualificationRequired: "", skillsRequired: "", jobDescription: "", responsibilities: "", keyRequirements: "", benefits: "", interviewRounds: "HR, Technical, Manager", applicationDeadline: new Date().toISOString().slice(0, 10), priority: "Medium", approvalStatus: "Draft" };

const JobPost = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", department: "", designation: "", location: "", employmentType: "", workMode: "", status: "", priority: "", dateRange: "", page: 1, limit: 10, sortBy: "postedDate", sortOrder: "desc" });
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
      const [dashRes, listRes] = await Promise.all([api.get(`/recruitment/job-post/dashboard?${query}`), api.get(`/recruitment/job-post?${query}`)]);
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
  }, [filters.page, filters.department, filters.designation, filters.location, filters.employmentType, filters.workMode, filters.status, filters.priority, filters.dateRange, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.jobTitle} ${row.jobId}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const save = async (status = form.approvalStatus) => {
    if (!form.jobTitle || !form.department || !form.hiringManager) {
      notify("Job title, department, and hiring manager are required", "error");
      return;
    }
    const payload = { ...form, approvalStatus: status };
    try {
      if (editing) await api.put(`/recruitment/job-post/${editing.id}`, payload);
      else await api.post("/recruitment/job-post", payload);
      notify(editing ? "Job post updated" : "Job post created");
      setEditing(null);
      setForm(blankForm);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || err.message, "error");
    }
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({ ...blankForm, ...row, approvalStatus: row.status || row.approvalStatus });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const runAction = async (row, action) => {
    try {
      if (action === "duplicate") await api.post("/recruitment/job-post", { ...row, jobTitle: `${row.jobTitle} Copy`, approvalStatus: "Draft" });
      else if (action === "delete") await api.delete(`/recruitment/job-post/${row.id}`);
      else await api.post(`/recruitment/job-post/${row.id}/${action}`, { remarks: `${action} from job post page` });
      notify(`Job ${action === "duplicate" ? "duplicated" : action === "delete" ? "deleted" : `${action}d`}`);
      setConfirm(null);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || err.message, "error");
    }
  };

  const exportData = async (format, row = null) => {
    if (format === "pdf") return downloadPdf(row || rows[0]);
    await api.post("/recruitment/job-post/export", { format, filters, jobId: row?.id });
    const exportRows = row ? [row] : rows;
    const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `job-post.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Job report ${format.toUpperCase()} exported`);
  };

  const downloadPdf = (row = detail) => {
    if (!row) return;
    makePdf(row).save(`job-post-${row.jobId}.pdf`);
    notify("Job post PDF downloaded");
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
        <JobTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onEdit={openEdit} onDownload={downloadPdf} onConfirm={setConfirm} />
        <Pipeline cards={dashboard?.pipeline} />
        <Workflow />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onEdit={() => { openEdit(detail); setDetail(null); }} onAction={(action) => setConfirm({ title: `${action} job?`, row: detail, action })} onDownload={() => downloadPdf(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this job post action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => runAction(confirm.row, confirm.action)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Recruitment</p><h1 className="mt-1 text-2xl font-black">Job Post</h1><p className="mt-1 text-sm font-semibold text-slate-600">Create, publish, manage, approve, and track open job positions and hiring requirements.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Job Report</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Job Posts", cards.totalJobPosts], ["Active Openings", cards.activeOpenings], ["Draft Jobs", cards.draftJobs], ["Pending Approvals", cards.pendingApprovals], ["Published Jobs", cards.publishedJobs], ["Closed Jobs", cards.closedJobs], ["Total Applications", cards.totalApplications], ["Urgent Hiring", cards.urgentHiring]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const FormPanel = ({ form, setForm, onSave, onReset, editing }) => <section className="carbon-panel"><h2 className="carbon-title">{editing ? "Edit Job Post" : "Create Job Post"}</h2><div className="mt-4 grid gap-3 md:grid-cols-4">{["jobTitle", "department", "designation", "reportingManager", "hiringManager", "recruiter", "location", "salaryRange", "experienceRequired", "qualificationRequired"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></Field>)}<Field label="Number of Openings"><input className={inputClass} type="number" value={form.openPositions} onChange={(e) => setForm((f) => ({ ...f, openPositions: e.target.value }))} /></Field><Field label="Employment Type"><select className={inputClass} value={form.employmentType} onChange={(e) => setForm((f) => ({ ...f, employmentType: e.target.value }))}>{employmentTypes.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Work Mode"><select className={inputClass} value={form.workMode} onChange={(e) => setForm((f) => ({ ...f, workMode: e.target.value }))}>{workModes.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Interview Rounds"><input className={inputClass} value={form.interviewRounds} onChange={(e) => setForm((f) => ({ ...f, interviewRounds: e.target.value }))} /></Field><Field label="Application Deadline"><input className={inputClass} type="date" value={form.applicationDeadline} onChange={(e) => setForm((f) => ({ ...f, applicationDeadline: e.target.value }))} /></Field><Field label="Priority"><select className={inputClass} value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}>{priorities.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Approval Status"><select className={inputClass} value={form.approvalStatus} onChange={(e) => setForm((f) => ({ ...f, approvalStatus: e.target.value }))}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></Field>{["skillsRequired", "jobDescription", "responsibilities", "keyRequirements", "benefits"].map((key) => <label className="md:col-span-2" key={key}><span className="text-xs font-bold uppercase text-slate-500">{key.replace(/([A-Z])/g, " $1")}</span><textarea className={`${inputClass} min-h-[78px]`} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></label>)}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={() => onSave("Draft")}>Save Draft</button><button className="btn-soft" onClick={() => onSave("Pending Approval")}>Submit for Approval</button><button className="btn-primary" onClick={() => onSave("Published")}>Publish Job</button><button className="btn-soft" onClick={onReset}>Cancel</button><button className="btn-soft" onClick={onReset}>Reset</button></div></section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-9"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Job Title" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["department", "designation", "location"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.employmentType} onChange={(e) => setFilters((f) => ({ ...f, employmentType: e.target.value, page: 1 }))}><option value="">Employment Type</option>{employmentTypes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.workMode} onChange={(e) => setFilters((f) => ({ ...f, workMode: e.target.value, page: 1 }))}><option value="">Work Mode</option>{workModes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.priority} onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value, page: 1 }))}><option value="">Priority</option>{priorities.map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const JobTable = ({ rows, page, pages, setFilters, onView, onEdit, onDownload, onConfirm }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Job Post Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Job ID", "Job Title", "Department", "Designation", "Location", "Employment Type", "Open Positions", "Posted Date", "Closing Date", "Hiring Manager", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.jobId}</td><td className="px-3 py-3">{row.jobTitle}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.location}</td><td className="px-3 py-3">{row.employmentType}</td><td className="px-3 py-3">{row.openPositions}</td><td className="px-3 py-3">{new Date(row.postedDate).toLocaleDateString()}</td><td className="px-3 py-3">{new Date(row.closingDate).toLocaleDateString()}</td><td className="px-3 py-3">{row.hiringManager}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button title="Edit" className="btn-soft px-2" onClick={() => onEdit(row)}><Edit3 size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Publish job?", row, action: "publish" })}>Publish</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Close job?", row, action: "close" })}>Close</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Duplicate job?", row, action: "duplicate" })}>Duplicate</button><button className="btn-soft px-2" onClick={() => onDownload(row)}>PDF</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="12">No job posts found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const Pipeline = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Applications", cards.totalApplications], ["New Applications", cards.newApplications], ["Shortlisted", cards.shortlisted], ["Interview Scheduled", cards.interviewScheduled], ["Selected", cards.selected], ["Rejected", cards.rejected], ["Offer Sent", cards.offerSent], ["Joined", cards.joined]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Workflow = () => <section className="carbon-panel"><h2 className="carbon-title">Approval Workflow</h2><div className="mt-4 grid gap-2 md:grid-cols-5">{["Recruiter Creates Job", "HR Review", "Hiring Manager Approval", "Admin Approval", "Published"].map((item, index) => <div className="border border-[#0f62fe] bg-white p-3 text-center text-sm font-black text-[#0f62fe]" key={item}>{index + 1}. {item}</div>)}</div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Jobs by Department"><BarChart data={charts.jobsByDepartment || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Jobs by Status"><PieChart><Pie data={charts.jobsByStatus || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.jobsByStatus || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28"][index % 4]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Applications by Job"><BarChart data={charts.applicationsByJob || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#24a148" /></BarChart></Chart><Chart title="Monthly Job Posts"><LineChart data={charts.monthlyJobPosts || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Job Post Report", "Open Position Report", "Department Hiring Report", "Recruiter Report", "Hiring Manager Report", "Job Approval Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No job post notifications" />}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-5">{["Recruiter: Create and manage job posts", "HR: Review and approve job posts", "Hiring Manager: Approve department jobs", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, onClose, onEdit, onAction, onDownload }) => <Modal title="Job Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Job Information" value={`${row.jobTitle} (${row.jobId}) - ${row.status}`} /><Info label="Department Details" value={`${row.department} - ${row.designation}`} /><Info label="Hiring Manager" value={row.hiringManager} /><Info label="Recruiter" value={row.recruiter} /><Info label="Job Description" value={row.jobDescription} /><Info label="Roles and Responsibilities" value={row.responsibilities} /><Info label="Skills Required" value={row.skillsRequired} /><Info label="Salary Range" value={row.salaryRange} /><Info label="Openings" value={row.openPositions} /><Info label="Application Count" value={row.applicationCount} /><Info label="Candidate Pipeline" value={row.pipelineSummary} /><Info label="Approval Timeline" value={row.approvals?.map((item) => `${item.stage}: ${item.status}`).join(", ")} /><Info label="Activity History" value={row.history?.map((item) => `${item.action}: ${item.status}`).join(", ")} /></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onEdit}>Edit</button><button className="btn-soft" onClick={() => onAction("publish")}>Publish</button><button className="btn-soft" onClick={() => onAction("close")}>Close Job</button><button className="btn-primary" onClick={onDownload}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Job Post - ${row.jobId}`, 14, 25); pdf.text(`${row.jobTitle} | ${row.department} | ${row.location}`, 14, 35); pdf.text(`Openings: ${row.openPositions} | Status: ${row.status}`, 14, 45); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.jobId}</td><td>${row.jobTitle}</td><td>${row.department}</td><td>${row.openPositions}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default JobPost;
