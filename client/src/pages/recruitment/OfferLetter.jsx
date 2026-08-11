import jsPDF from "jspdf";
import { Download, Edit3, Eye, FileDown, Loader2, Mail, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const statuses = ["Draft", "Pending Approval", "Approved", "Sent", "Viewed", "Accepted", "Rejected", "Expired", "Withdrawn", "Joined"];
const blankForm = { candidateName: "", candidateEmail: "", candidatePhone: "", jobTitle: "", department: "", designation: "", workLocation: "", reportingManager: "", employmentType: "Full Time", offeredCtc: "", basicSalary: "", allowances: "", bonusIncentive: "", joiningDate: "", probationPeriod: "6 months", noticePeriod: "30 days", offerValidTill: "", termsConditions: "", hrNotes: "", attachmentName: "", status: "Draft" };
const blankEmail = { candidateEmail: "", cc: "", subject: "Offer Letter", message: "Please find your offer letter attached.", pdfAttachment: "offer-letter.pdf" };

const OfferLetter = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", jobTitle: "", department: "", status: "", dateRange: "", joiningDate: "", ctcRange: "", recruiter: "", page: 1, limit: 10, sortOrder: "desc" });
  const [form, setForm] = useState(blankForm);
  const [email, setEmail] = useState(blankEmail);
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
      const [dashRes, listRes] = await Promise.all([api.get(`/recruitment/offer-letter/dashboard?${query}`), api.get(`/recruitment/offer-letter?${query}`)]);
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
  }, [filters.page, filters.jobTitle, filters.department, filters.status, filters.dateRange, filters.joiningDate, filters.ctcRange, filters.recruiter, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.offerId} ${row.candidateName} ${row.candidateEmail} ${row.jobTitle}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const save = async (status = form.status) => {
    if (!form.candidateName || !form.candidateEmail || !form.jobTitle || !form.offeredCtc) {
      notify("Candidate name, email, job title, and offered CTC are required", "error");
      return;
    }
    const payload = { ...form, status };
    try {
      if (editing) await api.put(`/recruitment/offer-letter/${editing.id}`, payload);
      else await api.post("/recruitment/offer-letter", payload);
      notify(status === "Draft" ? "Offer draft saved" : status === "Pending Approval" ? "Offer submitted for approval" : status === "Sent" ? "Offer sent" : "Offer saved");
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
      if (action === "delete") await api.delete(`/recruitment/offer-letter/${row.id}`);
      else await api.post(`/recruitment/offer-letter/${row.id}/${action}`, action === "send" ? email : { remarks: `${action} from offer letter` });
      notify(action === "send" ? "Offer sent" : action === "withdraw" ? "Offer withdrawn" : `Offer ${action} completed`);
      setConfirm(null);
      setDetail(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format, row = null) => {
    if (format === "pdf") return downloadPdf(row || rows[0]);
    await api.post("/recruitment/offer-letter/export", { format, filters, offerId: row?.id });
    const exportRows = row ? [row] : rows;
    const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `offer-letter.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Offer report ${format.toUpperCase()} exported`);
  };

  const downloadPdf = async (row = detail) => {
    if (!row) return;
    await api.get(`/recruitment/offer-letter/${row.id}/pdf`);
    makePdf(row).save(`offer-${row.offerId}.pdf`);
    notify("Offer PDF downloaded");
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
        <OfferTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onEdit={openEdit} onConfirm={setConfirm} onExport={exportData} />
        <Workflow />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} email={email} setEmail={setEmail} onClose={() => setDetail(null)} onEdit={() => { openEdit(detail); setDetail(null); }} onAction={(action) => setConfirm({ title: `${actionLabel(action)} offer?`, row: detail, action })} onPdf={() => downloadPdf(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this offer letter action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => runAction(confirm.row, confirm.action)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Recruitment</p><h1 className="mt-1 text-2xl font-black">Offer Letter</h1><p className="mt-1 text-sm font-semibold text-slate-600">Create, approve, send, track, download, and manage candidate offer letters.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Offer Report</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Offer Letters", cards.totalOfferLetters], ["Draft Offers", cards.draftOffers], ["Pending Approval", cards.pendingApproval], ["Approved Offers", cards.approvedOffers], ["Sent Offers", cards.sentOffers], ["Accepted Offers", cards.acceptedOffers], ["Rejected Offers", cards.rejectedOffers], ["Expiring Offers", cards.expiringOffers]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const FormPanel = ({ form, setForm, onSave, onReset, editing }) => <section className="carbon-panel"><h2 className="carbon-title">{editing ? "Edit Offer Letter" : "Create Offer Letter"}</h2><div className="mt-4 grid gap-3 md:grid-cols-4">{["candidateName", "candidateEmail", "candidatePhone", "jobTitle", "department", "designation", "workLocation", "reportingManager", "employmentType", "offeredCtc", "basicSalary", "allowances", "bonusIncentive", "joiningDate", "probationPeriod", "noticePeriod", "offerValidTill"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} type={key.includes("Date") || key === "offerValidTill" ? "date" : "text"} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></Field>)}<Field label="Status"><select className={inputClass} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Attachment Upload"><input className={inputClass} type="file" onChange={(e) => setForm((f) => ({ ...f, attachmentName: e.target.files?.[0]?.name || "" }))} /></Field>{["termsConditions", "hrNotes"].map((key) => <label className="md:col-span-2" key={key}><span className="text-xs font-bold uppercase text-slate-500">{key.replace(/([A-Z])/g, " $1")}</span><textarea className={`${inputClass} min-h-[78px]`} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></label>)}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={() => onSave("Draft")}>Save Draft</button><button className="btn-primary" onClick={() => onSave("Pending Approval")}>Submit for Approval</button><button className="btn-soft" onClick={() => onSave("Sent")}>Send Offer</button><button className="btn-soft" onClick={onReset}>Cancel</button><button className="btn-soft" onClick={onReset}>Reset</button></div></section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-8"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Candidate" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["jobTitle", "department", "recruiter"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key.replace(/([A-Z])/g, " $1")}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">Offer Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /><input className={inputClass} type="date" value={filters.joiningDate} onChange={(e) => setFilters((f) => ({ ...f, joiningDate: e.target.value, page: 1 }))} /><input className={inputClass} placeholder="Offered CTC Range" value={filters.ctcRange} onChange={(e) => setFilters((f) => ({ ...f, ctcRange: e.target.value, page: 1 }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const OfferTable = ({ rows, page, pages, setFilters, onView, onEdit, onConfirm, onExport }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Offer Letter Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Offer ID", "Candidate Name", "Candidate Email", "Job Title", "Department", "Offered CTC", "Joining Date", "Offer Date", "Expiry Date", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.offerId}</td><td className="px-3 py-3">{row.candidateName}</td><td className="px-3 py-3">{row.candidateEmail}</td><td className="px-3 py-3">{row.jobTitle}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.offeredCtc}</td><td className="px-3 py-3">{formatDate(row.joiningDate)}</td><td className="px-3 py-3">{formatDate(row.offerDate)}</td><td className="px-3 py-3">{formatDate(row.offerValidTill)}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button title="Edit" className="btn-soft px-2" onClick={() => onEdit(row)}><Edit3 size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Approve offer?", row, action: "approve" })}>Approve</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Reject offer?", row, action: "reject" })}>Reject</button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Send offer?", row, action: "send" })}><Mail size={14} /></button><button className="btn-soft px-2" onClick={() => onExport("pdf", row)}>PDF</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="11">No offer letters found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const Workflow = () => <section className="carbon-panel"><h2 className="carbon-title">Approval Workflow</h2><div className="mt-4 grid gap-2 md:grid-cols-6">{["Recruiter Draft", "HR Review", "Finance Approval", "Admin Approval", "Offer Sent", "Candidate Response"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-center text-xs font-black" key={item}>{item}</div>)}</div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Offers by Status"><PieChart><Pie data={charts.byStatus || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.byStatus || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28"][index % 4]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Accepted vs Rejected"><BarChart data={charts.acceptedVsRejected || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Department-wise Offers"><BarChart data={charts.departmentOffers || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#24a148" /></BarChart></Chart><Chart title="Monthly Offers Sent"><LineChart data={charts.monthlyOffers || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Offer Letter Report", "Pending Offer Report", "Accepted Offer Report", "Rejected Offer Report", "Expired Offer Report", "Joining Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">No offer notifications</div>}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-6">{["Recruiter: Create and send offers", "HR: Review and approve offers", "Finance: Approve salary / CTC", "Admin: Full access", "Super Admin: Full control", "Candidate: View/respond when portal exists"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, email, setEmail, onClose, onEdit, onAction, onPdf }) => <Modal title="Offer Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Candidate Information" value={`${row.candidateName} - ${row.candidateEmail} - ${row.candidatePhone}`} /><Info label="Job Details" value={`${row.jobTitle} / ${row.designation} / ${row.department}`} /><Info label="Salary Details" value={`CTC ${row.offeredCtc}, Basic ${row.basicSalary}, Allowances ${row.allowances}, Bonus ${row.bonusIncentive}`} /><Info label="Offer Letter Preview" value={`AlishbaTech Human Resource offers ${row.candidateName} the role of ${row.jobTitle} at ${row.workLocation}. Joining date: ${formatDate(row.joiningDate)}. Terms: ${row.termsConditions || "Standard company terms apply."}`} /><Info label="Approval Timeline" value={row.approvalTimeline} /><Info label="Email Sent History" value={row.emailSentHistory} /><Info label="Candidate Response" value={`${row.candidateResponse || "Pending"} ${row.responseDate ? `on ${formatDate(row.responseDate)}` : ""}`} /><Info label="Attachments" value={row.attachmentName} /><Info label="Activity History" value={row.activityHistory} /><Info label="Comments" value={row.hrNotes} /></div><h3 className="mt-5 font-black">Email Offer Letter</h3><div className="mt-3 grid gap-3 md:grid-cols-2">{["candidateEmail", "cc", "subject", "pdfAttachment"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} value={email[key] || (key === "candidateEmail" ? row.candidateEmail : "")} onChange={(e) => setEmail((f) => ({ ...f, [key]: e.target.value }))} /></Field>)}<label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Message</span><textarea className={`${inputClass} min-h-[78px]`} value={email.message} onChange={(e) => setEmail((f) => ({ ...f, message: e.target.value }))} /></label></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onEdit}>Edit</button><button className="btn-soft" onClick={() => onAction("approve")}>Approve</button><button className="btn-soft" onClick={() => onAction("reject")}>Reject</button><button className="btn-soft" onClick={() => onAction("send")}>Send Offer</button><button className="btn-soft" onClick={() => onAction("withdraw")}>Withdraw Offer</button><button className="btn-primary" onClick={onPdf}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : "";
const actionLabel = (action) => action === "send" ? "Send" : action === "withdraw" ? "Withdraw" : action === "delete" ? "Delete" : action;
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(15); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text("Company Address: HRMS Corporate Office", 14, 24); pdf.text(`Date: ${formatDate(row.offerDate)}`, 14, 34); pdf.text(`Dear ${row.candidateName},`, 14, 48); pdf.text(`We are pleased to offer you the position of ${row.jobTitle} (${row.designation}) in ${row.department}.`, 14, 58); pdf.text(`Work Location: ${row.workLocation} | Reporting Manager: ${row.reportingManager}`, 14, 68); pdf.text(`Joining Date: ${formatDate(row.joiningDate)} | Offered CTC: ${row.offeredCtc}`, 14, 78); pdf.text(`Probation: ${row.probationPeriod} | Notice Period: ${row.noticePeriod}`, 14, 88); pdf.text(`Acceptance Deadline: ${formatDate(row.offerValidTill)}`, 14, 98); pdf.text("Terms, confidentiality, leave policy, working hours, and acceptance are governed by company policy.", 14, 108, { maxWidth: 180 }); pdf.text("HR Signature: __________________", 14, 130); pdf.text("Candidate Acceptance: __________________", 14, 142); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.offerId}</td><td>${row.candidateName}</td><td>${row.jobTitle}</td><td>${row.offeredCtc}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default OfferLetter;
