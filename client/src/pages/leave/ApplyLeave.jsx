import jsPDF from "jspdf";
import { CalendarDays, Download, Eye, FileDown, Loader2, Printer, RotateCcw, Save, Search, Send, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const leaveTypes = ["Casual Leave", "Sick Leave", "Earned Leave", "Annual Leave", "Work From Home", "Half Day", "Leave Without Pay", "Emergency Leave"];
const inputClass = "input min-h-[40px]";
const initialForm = { leaveType: "Casual Leave", startDate: "", endDate: "", totalDays: 0, halfDayOption: "None", halfDayPart: "", reason: "", emergencyContact: "", handoverPerson: "", handoverNotes: "", attachmentUrl: "", medicalCertificateUrl: "", contactDuringLeave: "", addressDuringLeave: "", status: "Pending" };

const daysBetween = (start, end, halfDayOption) => {
  if (!start || !end) return 0;
  const total = Math.floor((new Date(end) - new Date(start)) / 86400000) + 1;
  return halfDayOption !== "None" ? 0.5 : Math.max(total, 0);
};

const ApplyLeave = () => {
  const [balances, setBalances] = useState([]);
  const [requests, setRequests] = useState({ rows: [], employee: null, total: 0, page: 1, pages: 1, notifications: [] });
  const [calendar, setCalendar] = useState({ myLeaves: [], holidays: [], teamLeaves: [] });
  const [form, setForm] = useState(initialForm);
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: "", leaveType: "", status: "", currentApprover: "", month: new Date().getMonth() + 1, year: new Date().getFullYear(), sortBy: "createdAt", sortOrder: "desc" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [detail, setDetail] = useState(null);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const [balanceRes, requestRes, calendarRes] = await Promise.all([
        api.get("/leave/my-balance"),
        api.get(`/leave/my-requests?${params}`),
        api.get(`/leave/calendar?month=${filters.month}&year=${filters.year}`),
      ]);
      setBalances(balanceRes.data.data);
      setRequests(requestRes.data.data);
      setCalendar(calendarRes.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [filters.page, filters.leaveType, filters.status, filters.currentApprover, filters.month, filters.year, filters.sortOrder]);

  useEffect(() => {
    setForm((current) => ({ ...current, totalDays: daysBetween(current.startDate, current.endDate, current.halfDayOption) }));
  }, [form.startDate, form.endDate, form.halfDayOption]);

  const selectedBalance = balances.find((item) => item.leaveType === form.leaveType);
  const warnings = useMemo(() => {
    const list = [];
    if (form.leaveType === "Leave Without Pay") list.push("Payroll impact warning: salary deduction may apply.");
    if (calendar.holidays.some((item) => new Date(item.date) >= new Date(form.startDate || 0) && new Date(item.date) <= new Date(form.endDate || 0))) list.push("Selected range overlaps with a holiday.");
    if (calendar.teamLeaves.some((item) => new Date(item.startDate) <= new Date(form.endDate || 0) && new Date(item.endDate) >= new Date(form.startDate || 0))) list.push("A team member is already on leave in this range.");
    return list;
  }, [calendar, form]);

  const validate = () => {
    const errors = [];
    if (!form.startDate || !form.endDate) errors.push("Start and end dates are required");
    if (new Date(form.startDate) > new Date(form.endDate)) errors.push("Start date cannot be after end date");
    if (new Date(form.startDate) < new Date(new Date().toDateString()) && !form.reason.trim()) errors.push("Past date leave requires reason");
    if (form.leaveType === "Sick Leave" && form.totalDays > 2 && !form.medicalCertificateUrl) errors.push("Sick leave above 2 days requires medical certificate");
    if (form.leaveType !== "Leave Without Pay" && selectedBalance && form.totalDays > selectedBalance.remaining) errors.push("Leave exceeds available balance");
    if (!form.reason.trim()) errors.push("Reason is required");
    if (errors.length) notify(errors.join(", "), "error");
    return !errors.length;
  };

  const submit = async (status = "Pending") => {
    if (!validate()) return;
    try {
      await api.post("/leave/apply", { ...form, status });
      notify(status === "Draft" ? "Leave draft saved" : "Leave request submitted");
      setForm(initialForm);
      await loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const cancelLeave = async (row) => {
    try {
      await api.post(`/leave/${row.id}/cancel`, { reason: "Cancelled by employee" });
      notify("Leave request cancelled");
      await loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format) => {
    const response = await api.post("/leave/export", { format });
    const rows = response.data.data.rows;
    if (format === "pdf") {
      const pdf = new jsPDF();
      pdf.text("Leave Report", 14, 16);
      rows.slice(0, 30).forEach((row, index) => pdf.text(`${row.requestId} ${row.leaveType} ${new Date(row.startDate).toLocaleDateString()}-${new Date(row.endDate).toLocaleDateString()} ${row.status}`, 14, 28 + index * 7));
      pdf.save("leave-report.pdf");
      return;
    }
    const content = format === "xlsx" ? toExcel(rows) : toCsv(rows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `leave-report.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Employee Leave</p><h1 className="mt-1 text-2xl font-black">Apply Leave</h1><p className="mt-1 text-sm font-semibold text-slate-600">Submit leave requests, check leave balance, upload documents, and track approval status.</p></div>
            <div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => exportData("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => exportData("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Leave Report</button></div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {balances.map((item) => <div className="carbon-tile" key={item.leaveType}><p className="text-xs font-bold uppercase text-slate-500">{item.leaveType} Balance</p><p className="mt-3 text-2xl font-black">{item.remaining}</p><div className="mt-3 grid grid-cols-4 gap-2 text-xs font-bold"><span>Alloc {item.allocated}</span><span>Used {item.used}</span><span>Rem {item.remaining}</span><span>Pen {item.pending}</span></div></div>)}
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_340px]">
          <div className="carbon-panel space-y-4">
            <h2 className="carbon-title">Apply Leave Form</h2>
            <div className="grid gap-3 md:grid-cols-3">
              <Info label="Employee Name" value={`${requests.employee?.firstName} ${requests.employee?.lastName}`} /><Info label="Employee ID" value={requests.employee?.employeeId} /><Info label="Department" value={requests.employee?.department?.name} /><Info label="Designation" value={requests.employee?.designation} /><Info label="Reporting Manager" value={requests.employee?.profile?.reportingManager || "Reporting Manager"} />
              <Field label="Leave Type"><select className={inputClass} value={form.leaveType} onChange={(e) => setForm((f) => ({ ...f, leaveType: e.target.value }))}>{leaveTypes.map((item) => <option key={item}>{item}</option>)}</select></Field>
              <Field label="Start Date"><input className={inputClass} type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} /></Field>
              <Field label="End Date"><input className={inputClass} type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} /></Field>
              <Info label="Total Days" value={form.totalDays} />
              <Field label="Half Day Option"><select className={inputClass} value={form.halfDayOption} onChange={(e) => setForm((f) => ({ ...f, halfDayOption: e.target.value }))}><option>None</option><option>Half Day</option></select></Field>
              <Field label="First Half / Second Half"><select className={inputClass} value={form.halfDayPart} onChange={(e) => setForm((f) => ({ ...f, halfDayPart: e.target.value }))}><option value="">Select</option><option>First Half</option><option>Second Half</option></select></Field>
              <Field label="Emergency Contact Number"><input className={inputClass} value={form.emergencyContact} onChange={(e) => setForm((f) => ({ ...f, emergencyContact: e.target.value }))} /></Field>
              <Field label="Handover Person"><input className={inputClass} value={form.handoverPerson} onChange={(e) => setForm((f) => ({ ...f, handoverPerson: e.target.value }))} /></Field>
              <Field label="Attachment Upload"><input className={inputClass} type="file" onChange={(e) => setForm((f) => ({ ...f, attachmentUrl: e.target.files?.[0]?.name || "" }))} /></Field>
              <Field label="Medical Certificate Upload"><input className={inputClass} type="file" onChange={(e) => setForm((f) => ({ ...f, medicalCertificateUrl: e.target.files?.[0]?.name || "" }))} /></Field>
              <Field label="Contact During Leave"><input className={inputClass} value={form.contactDuringLeave} onChange={(e) => setForm((f) => ({ ...f, contactDuringLeave: e.target.value }))} /></Field>
              <Field label="Address During Leave"><input className={inputClass} value={form.addressDuringLeave} onChange={(e) => setForm((f) => ({ ...f, addressDuringLeave: e.target.value }))} /></Field>
              <Field label="Reason"><textarea className={inputClass} value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} /></Field>
              <Field label="Handover Notes"><textarea className={inputClass} value={form.handoverNotes} onChange={(e) => setForm((f) => ({ ...f, handoverNotes: e.target.value }))} /></Field>
            </div>
            {warnings.length ? <div className="border border-amber-200 bg-amber-50 p-3 text-sm font-bold text-amber-800">{warnings.map((item) => <p key={item}>{item}</p>)}</div> : null}
            <div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={() => setConfirm({ title: "Submit leave request?", action: () => submit("Pending") })}><Send size={16} /> Submit Leave Request</button><button className="btn-soft" onClick={() => submit("Draft")}><Save size={16} /> Save Draft</button><button className="btn-soft" onClick={() => setForm(initialForm)}><X size={16} /> Cancel</button><button className="btn-soft" onClick={() => setForm(initialForm)}><RotateCcw size={16} /> Reset Form</button></div>
          </div>
          <div className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{requests.notifications?.length ? requests.notifications.map((item) => <div className="border border-slate-200 p-3" key={item.id}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No notifications" />}</div></div>
        </section>

        <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-5"><select className={inputClass} value={filters.leaveType} onChange={(e) => setFilters((f) => ({ ...f, leaveType: e.target.value, page: 1 }))}><option value="">All Leave Types</option>{leaveTypes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">All Status</option><option>Draft</option><option>Pending</option><option>Approved</option><option>Rejected</option><option>Cancelled</option></select><input className={inputClass} type="month" value={`${filters.year}-${String(filters.month).padStart(2, "0")}`} onChange={(e) => { const [year, month] = e.target.value.split("-"); setFilters((f) => ({ ...f, year, month })); }} /><input className={inputClass} placeholder="Current Approver" value={filters.currentApprover} onChange={(e) => setFilters((f) => ({ ...f, currentApprover: e.target.value }))} onBlur={loadAll} /><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onBlur={loadAll} /></label></div></section>

        <RequestsTable data={requests} filters={filters} setFilters={setFilters} onView={setDetail} onCancel={(row) => setConfirm({ title: "Cancel leave request?", action: () => cancelLeave(row) })} />
        <LeaveCalendar calendar={calendar} month={Number(filters.month)} year={Number(filters.year)} />
        <section className="carbon-panel"><h2 className="carbon-title">Approval Workflow</h2><div className="mt-4 grid gap-3 md:grid-cols-5">{["Employee Submit", "Reporting Manager Approval", "HR Verification", "Payroll Validation if required", "Approved / Rejected"].map((step, index) => <div className="border border-slate-200 bg-white p-4 text-center font-black" key={step}>{index + 1}. {step}</div>)}</div></section>
      </div>
      {detail && <LeaveDetail row={detail} onClose={() => setDetail(null)} onCancel={() => cancelLeave(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this leave action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => { const action = confirm.action; setConfirm(null); action(); }}>Confirm</button></div></Modal>}
    </div>
  );
};

const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;

const RequestsTable = ({ data, filters, setFilters, onView, onCancel }) => <section className="carbon-panel overflow-hidden"><div className="flex justify-between gap-2"><h2 className="carbon-title">My Leave Requests</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort {filters.sortOrder}</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Request ID", "Leave Type", "Start Date", "End Date", "Total Days", "Reason", "Submitted Date", "Current Approver", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{data.rows?.length ? data.rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.requestId}</td><td className="px-3 py-3">{row.leaveType}</td><td className="px-3 py-3">{new Date(row.startDate).toLocaleDateString()}</td><td className="px-3 py-3">{new Date(row.endDate).toLocaleDateString()}</td><td className="px-3 py-3">{row.totalDays}</td><td className="px-3 py-3">{row.reason}</td><td className="px-3 py-3">{new Date(row.createdAt).toLocaleDateString()}</td><td className="px-3 py-3">{row.currentApprover}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2">Edit</button><button className="btn-soft px-2" onClick={() => onCancel(row)}>Cancel</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="10">No leave requests found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={data.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {data.page} of {data.pages}</span><button className="btn-soft" disabled={data.page >= data.pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;

const LeaveCalendar = ({ calendar, month, year }) => { const days = new Date(year, month, 0).getDate(); return <section className="carbon-panel"><h2 className="carbon-title">Leave Calendar</h2><div className="mt-4 grid grid-cols-7 gap-2">{Array.from({ length: days }, (_, index) => { const day = index + 1; const date = new Date(year, month - 1, day); const my = calendar.myLeaves?.find((x) => new Date(x.startDate) <= date && new Date(x.endDate) >= date); const holiday = calendar.holidays?.find((x) => new Date(x.date).toDateString() === date.toDateString()); const team = calendar.teamLeaves?.find((x) => new Date(x.startDate) <= date && new Date(x.endDate) >= date); const label = my ? my.status : holiday ? "Holiday" : team ? "Team Leave" : date.getDay() === 0 ? "Week Off" : ""; return <div className="min-h-16 border border-slate-200 bg-white p-2" key={day}><p className="font-black">{day}</p><p className="mt-2 truncate text-[11px] font-bold text-[#0f62fe]">{label}</p></div>; })}</div></section>; };

const LeaveDetail = ({ row, onClose, onCancel }) => <Modal title="Leave Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} · ${row.employeeCode} · ${row.department}`} /><Info label="Leave Details" value={`${row.leaveType} · ${new Date(row.startDate).toLocaleDateString()} - ${new Date(row.endDate).toLocaleDateString()} · ${row.totalDays} days`} /><Info label="Leave Balance Impact" value={`${row.totalDays} day(s) will be blocked after approval`} /><Info label="Handover Details" value={`${row.handoverPerson || "Not updated"} · ${row.handoverNotes || ""}`} /><Info label="Attachments" value={[row.attachmentUrl, row.medicalCertificateUrl].filter(Boolean).join(", ")} /><Info label="Comments" value={row.comments?.map((x) => `${x.author}: ${x.message}`).join(", ")} /><Info label="Approval Timeline" value={row.approvals?.map((x) => `${x.stage}: ${x.status}`).join(", ")} /><Info label="Status History" value={row.history?.map((x) => `${x.action}: ${x.status}`).join(", ")} /><Info label="Payroll Impact" value={row.payrollImpact} /></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft">Edit</button><button className="btn-soft" onClick={onCancel}>Cancel Request</button><button className="btn-soft" onClick={() => window.print()}>Print</button><button className="btn-primary" onClick={() => window.print()}>Download PDF</button></div></Modal>;

const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.requestId}</td><td>${row.leaveType}</td><td>${row.startDate}</td><td>${row.endDate}</td><td>${row.totalDays}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default ApplyLeave;
