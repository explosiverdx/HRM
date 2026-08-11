import jsPDF from "jspdf";
import { AlertTriangle, CheckCircle2, Download, Edit3, Eye, FileDown, Loader2, Moon, Printer, RefreshCw, Search, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const statusTypes = ["On Time", "Late", "Half Day", "Early Check-out", "Late + Half Day", "Approved Late", "Rejected Correction", "Payroll Deduction Applied"];
const correctionTypes = ["Late Check-in Correction", "Half Day Correction", "Early Check-out Correction", "Shift Timing Correction", "Work From Home Correction", "Official Duty Correction"];
const today = () => new Date().toISOString().slice(0, 10);
const employeeName = (employee) => [employee?.firstName, employee?.lastName].filter(Boolean).join(" ") || "Employee";

const LateHalfDay = () => {
  const [data, setData] = useState({ rows: [], corrections: [], notifications: [], policy: {}, summary: {}, page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: "", department: "", designation: "", shift: "", from: "", to: "", attendanceStatus: "", deductionStatus: "", approvalStatus: "", graceUsed: "", sortBy: "date", sortOrder: "desc" });
  const [detail, setDetail] = useState(null);
  const [editRow, setEditRow] = useState(null);
  const [correction, setCorrection] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const params = useMemo(() => new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString(), [filters]);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/attendance/late-half-day/dashboard?${params}`);
      setData(response.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [filters.page, filters.attendanceStatus, filters.deductionStatus, filters.approvalStatus, filters.graceUsed, filters.sortBy, filters.sortOrder]);

  const runAction = async (message, request) => {
    try {
      await request();
      notify(message);
      setConfirm(null);
      setEditRow(null);
      setCorrection(null);
      await loadDashboard();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format) => {
    const response = await api.post("/attendance/late-half-day/export", { ...filters, format });
    const rows = response.data.data.records || [];
    if (format === "pdf") {
      const pdf = new jsPDF();
      pdf.setFontSize(14);
      pdf.text("Late / Half Day Report", 14, 16);
      pdf.setFontSize(9);
      rows.slice(0, 30).forEach((row, index) => pdf.text(`ATT-${row.id} ${employeeName(row.employee)} ${row.status} late ${row.lateBy || 0}m early ${row.earlyBy || 0}m`, 14, 28 + index * 7));
      pdf.save("late-half-day-report.pdf");
      return;
    }
    const lines = [["Record ID", "Employee Name", "Employee ID", "Department", "Date", "Shift", "Check-in", "Check-out", "Late By", "Early By", "Working Hours", "Status", "Deduction", "Approval"]];
    rows.forEach((row) => lines.push([`ATT-${row.id}`, employeeName(row.employee), row.employee?.employeeId, row.employee?.department?.name, new Date(row.date).toLocaleDateString(), row.shift, row.checkIn, row.checkOut, row.lateBy, row.earlyBy, row.totalHours, row.lateHalfStatus || row.status, row.deductionStatus, row.approvalStatus]));
    const csv = lines.map((line) => line.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const excel = `<table>${lines.map((line) => `<tr>${line.map((cell) => `<td>${String(cell ?? "")}</td>`).join("")}</tr>`).join("")}</table>`;
    const blob = new Blob([format === "excel" ? excel : csv], { type: format === "excel" ? "application/vnd.ms-excel" : "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `late-half-day.${format === "excel" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const openCorrection = (row) => setCorrection({
    employeeName: employeeName(row.employee),
    employeeId: row.employee?.employeeId || "",
    department: row.employee?.department?.name || "",
    date: new Date(row.date).toISOString().slice(0, 10),
    correctionType: row.status === "Half Day" ? "Half Day Correction" : "Late Check-in Correction",
    currentStatus: row.lateHalfStatus || row.status,
    requestedStatus: "Approved Late",
    reason: "",
    attachmentUrl: "",
    managerComment: "",
    hrComment: "",
    status: "Pending",
  });

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel mx-auto max-w-xl text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadDashboard}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Attendance Exceptions</p><h1 className="mt-1 text-2xl font-black">Late / Half Day</h1><p className="mt-1 text-sm font-semibold text-slate-600">Track late arrivals, early check-outs, half-day attendance, grace time usage, deductions, approvals, and correction requests.</p></div>
            <div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => exportData("excel")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => exportData("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Report</button></div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[["Late Arrivals Today", data.summary?.lateArrivalsToday, Moon], ["Half Day Employees", data.summary?.halfDayEmployees, AlertTriangle], ["Early Check-outs", data.summary?.earlyCheckOuts, AlertTriangle], ["Grace Time Used", data.summary?.graceTimeUsed, CheckCircle2], ["Pending Corrections", data.summary?.pendingCorrections, RefreshCw], ["Approved Corrections", data.summary?.approvedCorrections, CheckCircle2], ["Payroll Deduction Cases", data.summary?.payrollDeductionCases, XCircle], ["Repeat Late Employees", data.summary?.repeatLateEmployees, AlertTriangle]].map(([label, value, Icon]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><Icon size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_420px]">
          <Panel title="Filters"><div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onBlur={loadDashboard} /></label><input className={inputClass} placeholder="Department" value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))} onBlur={loadDashboard} /><input className={inputClass} placeholder="Designation" value={filters.designation} onChange={(e) => setFilters((f) => ({ ...f, designation: e.target.value }))} onBlur={loadDashboard} /><input className={inputClass} placeholder="Shift" value={filters.shift} onChange={(e) => setFilters((f) => ({ ...f, shift: e.target.value }))} onBlur={loadDashboard} /><input className={inputClass} type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))} /><input className={inputClass} type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))} /><select className={inputClass} value={filters.attendanceStatus} onChange={(e) => setFilters((f) => ({ ...f, attendanceStatus: e.target.value, page: 1 }))}><option value="">Attendance Status</option><option>Late</option><option>Half Day</option></select><select className={inputClass} value={filters.deductionStatus} onChange={(e) => setFilters((f) => ({ ...f, deductionStatus: e.target.value, page: 1 }))}><option value="">Deduction Status</option><option>Applied</option><option>No Deduction</option></select><select className={inputClass} value={filters.approvalStatus} onChange={(e) => setFilters((f) => ({ ...f, approvalStatus: e.target.value, page: 1 }))}><option value="">Approval Status</option><option>Pending</option><option>Approved</option><option>Rejected</option></select><select className={inputClass} value={filters.graceUsed} onChange={(e) => setFilters((f) => ({ ...f, graceUsed: e.target.value, page: 1 }))}><option value="">Grace Used</option><option>Yes</option><option>No</option></select></div><button className="btn-primary mt-3" onClick={loadDashboard}><RefreshCw size={16} /> Refresh</button></Panel>
          <Panel title="Grace Time Policy"><div className="grid gap-2 sm:grid-cols-2"><Info label="Shift Start Time" value={data.policy?.shiftStartTime} /><Info label="Allowed Grace Minutes" value={data.policy?.allowedGraceMinutes} /><Info label="Monthly Grace Limit" value={data.policy?.monthlyGraceLimit} /><Info label="Grace Used" value={data.summary?.graceTimeUsed} /><Info label="Remaining Grace" value={Math.max((data.policy?.monthlyGraceLimit || 0) - (data.summary?.graceTimeUsed || 0), 0)} /><Info label="Late Deduction Rule" value={data.policy?.lateDeductionRule} /><Info label="Half Day Rule" value={data.policy?.halfDayRule} /><Info label="Auto Mark Half Day Rule" value={data.policy?.autoMarkHalfDayRule} /></div></Panel>
        </section>

        <section className="carbon-panel">
          <div className="flex items-center justify-between gap-3"><h2 className="carbon-title">Late / Half Day Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort {filters.sortOrder}</button></div>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-[1500px] w-full border-collapse text-sm">
              <thead><tr className="bg-slate-100 text-left text-xs uppercase text-slate-600">{["Record ID", "Employee Name", "Employee ID", "Department", "Designation", "Shift", "Date", "Check-in Time", "Check-out Time", "Late By", "Early By", "Working Hours", "Attendance Status", "Deduction Status", "Approval Status", "Actions"].map((head) => <th className="border border-slate-200 px-3 py-2" key={head}>{head}</th>)}</tr></thead>
              <tbody>{data.rows?.length ? data.rows.map((row) => <tr className="align-top" key={row.id}><td className="border border-slate-200 px-3 py-2 font-bold">ATT-{row.id}</td><td className="border border-slate-200 px-3 py-2">{employeeName(row.employee)}</td><td className="border border-slate-200 px-3 py-2">{row.employee?.employeeId}</td><td className="border border-slate-200 px-3 py-2">{row.employee?.department?.name || "-"}</td><td className="border border-slate-200 px-3 py-2">{row.employee?.designation || "-"}</td><td className="border border-slate-200 px-3 py-2">{row.shift}</td><td className="border border-slate-200 px-3 py-2">{new Date(row.date).toLocaleDateString()}</td><td className="border border-slate-200 px-3 py-2">{row.checkIn || "-"}</td><td className="border border-slate-200 px-3 py-2">{row.checkOut || "-"}</td><td className="border border-slate-200 px-3 py-2">{row.lateBy || 0} min</td><td className="border border-slate-200 px-3 py-2">{row.earlyBy || 0} min</td><td className="border border-slate-200 px-3 py-2">{row.totalHours || 0}h</td><td className="border border-slate-200 px-3 py-2"><Badge value={row.lateHalfStatus || row.status} /></td><td className="border border-slate-200 px-3 py-2"><Badge value={row.deductionStatus} /></td><td className="border border-slate-200 px-3 py-2"><Badge value={row.approvalStatus} /></td><td className="border border-slate-200 px-3 py-2"><div className="flex flex-wrap gap-1"><button className="btn-soft px-2 py-1" onClick={() => setDetail(row)}><Eye size={14} /> View</button><button className="btn-soft px-2 py-1" onClick={() => setEditRow(row)}><Edit3 size={14} /> Edit</button><button className="btn-soft px-2 py-1" onClick={() => setConfirm({ title: "Approve Record", body: "Approve this late / half day record?", action: () => runAction("Record approved", () => api.post(`/attendance/late-half-day/${row.id}/approve`, {})) })}>Approve</button><button className="btn-soft px-2 py-1" onClick={() => setConfirm({ title: "Reject Record", body: "Reject this late / half day record?", action: () => runAction("Record rejected", () => api.post(`/attendance/late-half-day/${row.id}/reject`, { reason: "Rejected from Late / Half Day" })) })}>Reject</button><button className="btn-soft px-2 py-1" onClick={() => setConfirm({ title: "Mark Half Day", body: "Mark this record as half day?", action: () => runAction("Half day marked", () => api.post(`/attendance/late-half-day/${row.id}/mark-half-day`, { reason: "Manual HR marked" })) })}>Mark Half Day</button><button className="btn-soft px-2 py-1" onClick={() => setConfirm({ title: "Remove Late Mark", body: "Remove late mark from this record?", action: () => runAction("Late mark removed", () => api.post(`/attendance/late-half-day/${row.id}/remove-late`, { reason: "Approved late" })) })}>Remove Late</button><button className="btn-soft px-2 py-1" onClick={() => openCorrection(row)}>Correction</button><button className="btn-soft px-2 py-1" onClick={() => exportData("pdf")}><Download size={14} /> Download</button><button className="btn-soft px-2 py-1" onClick={() => window.print()}><Printer size={14} /> Print</button></div></td></tr>) : <tr><td className="border border-slate-200 px-3 py-8 text-center font-bold text-slate-500" colSpan={16}>No late or half day records found.</td></tr>}</tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm font-bold"><span>Page {data.page || filters.page} of {data.pages || 1} | Total {data.total || 0}</span><div className="flex gap-2"><button className="btn-soft" disabled={filters.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: Math.max(f.page - 1, 1) }))}>Previous</button><button className="btn-soft" disabled={filters.page >= (data.pages || 1)} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></div>
        </section>

        <section className="grid gap-4 xl:grid-cols-2"><Panel title="Half Day Rules"><div className="grid gap-2 sm:grid-cols-2">{["First Half", "Second Half", "Less Working Hours", "Early Check-out", "Late Check-in", "Manual HR Marked", "Leave Approved Half Day"].map((item) => <Info key={item} label={item} value="Supported" />)}</div></Panel><Panel title="Approval Workflow"><Workflow /></Panel><Panel title="Correction Requests">{data.corrections?.length ? data.corrections.map((item) => <div className="mb-2 border border-slate-200 p-3 text-sm" key={item.id}><p className="font-black">{item.requestId || `COR-${item.id}`} - {item.correctionType}</p><p>{item.employeeName} - {item.status} - {item.reason}</p></div>) : <Empty text="No correction requests found." />}</Panel><Panel title="Charts / Analytics"><Analytics rows={data.rows || []} /></Panel><Panel title="Reports"><div className="grid gap-2 sm:grid-cols-2">{["Daily Late Report", "Monthly Late Report", "Half Day Report", "Early Check-out Report", "Grace Usage Report", "Payroll Deduction Report", "Repeat Late Employee Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => exportData("pdf")}>{item}</button>)}</div></Panel><Panel title="Notifications">{data.notifications?.length ? data.notifications.map((item) => <div className="mb-2 border border-slate-200 p-3 text-sm" key={item.id}><p className="font-black">{item.title}</p><p>{item.message}</p></div>) : <Empty text="No late / half day notifications." />}</Panel></section>
      </div>

      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onApprove={() => setConfirm({ title: "Approve Correction", body: "Approve this correction?", action: () => runAction("Correction approved", () => api.post(`/attendance/late-half-day/${detail.id}/approve`, {})) })} onReject={() => setConfirm({ title: "Reject Correction", body: "Reject this correction?", action: () => runAction("Correction rejected", () => api.post(`/attendance/late-half-day/${detail.id}/reject`, { reason: "Rejected from detail" })) })} />}
      {editRow && <EditModal row={editRow} onClose={() => setEditRow(null)} onSave={(payload) => setConfirm({ title: "Update Record", body: "Save changes to this record?", action: () => runAction("Record updated", () => api.put(`/attendance/late-half-day/${editRow.id}`, payload)) })} />}
      {correction && <CorrectionModal draft={correction} setDraft={setCorrection} onClose={() => setCorrection(null)} onSubmit={() => !correction.reason.trim() ? notify("Reason is required", "error") : runAction("Correction submitted", () => api.post("/attendance/late-half-day/correction", correction))} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-700">{confirm.body}</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Badge = ({ value }) => <span className={`inline-flex rounded-full px-2 py-1 text-xs font-black ${["Approved", "Approved Late", "No Deduction", "On Time"].includes(value) ? "bg-emerald-50 text-emerald-700" : ["Rejected", "Rejected Correction", "Payroll Deduction Applied"].includes(value) ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>{value || "Pending"}</span>;
const Panel = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-3">{children}</div></section>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Info = ({ label, value }) => <div className="border border-slate-200 p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "-"}</p></div>;
const Workflow = () => <div className="grid gap-2 sm:grid-cols-5">{["Employee Submit", "Manager Approval", "HR Verification", "Payroll Impact Check", "Approved / Rejected"].map((step, index) => <div className="border border-slate-200 p-3 text-center text-sm font-black" key={step}><span className="mx-auto mb-2 grid h-8 w-8 place-items-center rounded-full bg-[#0f62fe] text-white">{index + 1}</span>{step}</div>)}</div>;

const DetailModal = ({ row, onClose, onApprove, onReject }) => <Modal title="Late / Half Day Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${employeeName(row.employee)} (${row.employee?.employeeId || "-"})`} /><Info label="Shift Details" value={`${row.shift} ${row.shiftStart}-${row.shiftEnd}`} /><Info label="Attendance Details" value={`${new Date(row.date).toLocaleDateString()} - ${row.status}`} /><Info label="Late Calculation" value={`${row.lateBy || 0} minutes`} /><Info label="Early Check-out Calculation" value={`${row.earlyBy || 0} minutes`} /><Info label="Working Hours Calculation" value={`${row.totalHours || 0} hours`} /><Info label="Grace Time Usage" value={row.graceUsed ? "Used" : "Not used"} /><Info label="Deduction Impact" value={row.deductionStatus} /><Info label="Payroll Impact" value={row.deductionStatus === "Payroll Deduction Applied" ? "Impact" : "No impact"} /><Info label="GPS Details" value={row.locations?.map((item) => item.address).join(", ") || row.location} /><Info label="Device Details" value={row.devices?.map((item) => item.deviceName).join(", ") || row.deviceUsed} /><Info label="Comments" value={row.managerComments || row.hrComments} /><Info label="Approval Timeline" value={row.approvals?.map((item) => `${item.stage}: ${item.status}`).join(", ") || row.approvalStatus} /><Info label="History" value={row.history?.map((item) => item.action).join(", ") || "-"} /></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-primary" onClick={onApprove}>Approve Correction</button><button className="btn-soft" onClick={onReject}>Reject Correction</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button></div></Modal>;

const EditModal = ({ row, onClose, onSave }) => {
  const [form, setForm] = useState({ status: row.status || "Late", checkIn: row.checkIn || "", checkOut: row.checkOut || "", lateReason: row.lateReason || "", earlyReason: row.earlyReason || "", reason: "", managerComment: row.managerComments || "", hrComment: row.hrComments || "" });
  return <Modal title="Edit Late / Half Day Record" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><select className={inputClass} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>{["Late", "Half Day", "Present"].map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} type="time" value={form.checkIn} onChange={(e) => setForm((f) => ({ ...f, checkIn: e.target.value }))} /><input className={inputClass} type="time" value={form.checkOut} onChange={(e) => setForm((f) => ({ ...f, checkOut: e.target.value }))} /><input className={inputClass} placeholder="Late reason" value={form.lateReason} onChange={(e) => setForm((f) => ({ ...f, lateReason: e.target.value }))} /><input className={inputClass} placeholder="Early reason" value={form.earlyReason} onChange={(e) => setForm((f) => ({ ...f, earlyReason: e.target.value }))} /><input className={inputClass} placeholder="Manager comment" value={form.managerComment} onChange={(e) => setForm((f) => ({ ...f, managerComment: e.target.value }))} /><textarea className={`${inputClass} md:col-span-2`} placeholder="HR comment / reason" value={form.hrComment} onChange={(e) => setForm((f) => ({ ...f, hrComment: e.target.value, reason: e.target.value }))} /></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={() => onSave(form)}>Save Changes</button></div></Modal>;
};

const CorrectionModal = ({ draft, setDraft, onClose, onSubmit }) => <Modal title="Correction Request" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Name" value={draft.employeeName} /><Info label="Employee ID" value={draft.employeeId} /><Info label="Department" value={draft.department} /><input className={inputClass} type="date" value={draft.date || today()} onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))} /><select className={inputClass} value={draft.correctionType} onChange={(e) => setDraft((d) => ({ ...d, correctionType: e.target.value }))}>{correctionTypes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={draft.requestedStatus} onChange={(e) => setDraft((d) => ({ ...d, requestedStatus: e.target.value }))}>{statusTypes.map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} placeholder="Current Status" value={draft.currentStatus} onChange={(e) => setDraft((d) => ({ ...d, currentStatus: e.target.value }))} /><input className={inputClass} type="file" onChange={(e) => setDraft((d) => ({ ...d, attachmentUrl: e.target.files?.[0]?.name || "" }))} /><textarea className={`${inputClass} md:col-span-2`} placeholder="Reason" value={draft.reason} onChange={(e) => setDraft((d) => ({ ...d, reason: e.target.value }))} /><textarea className={`${inputClass} md:col-span-2`} placeholder="Manager Comment" value={draft.managerComment} onChange={(e) => setDraft((d) => ({ ...d, managerComment: e.target.value }))} /><textarea className={`${inputClass} md:col-span-2`} placeholder="HR Comment" value={draft.hrComment} onChange={(e) => setDraft((d) => ({ ...d, hrComment: e.target.value }))} /><Info label="Status" value={draft.status} /></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={onSubmit}>Submit Request</button></div></Modal>;

const Analytics = ({ rows }) => <div className="grid gap-3 md:grid-cols-2">{["Late Arrival Trend", "Department-wise Late Employees", "Half Day Trend", "Early Check-out Trend", "Grace Usage Trend", "Payroll Deduction Trend", "Repeat Late Employees"].map((label, index) => <div className="border border-slate-200 p-3" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><div className="mt-3 flex h-20 items-end gap-1">{rows.slice(0, 8).map((row, i) => { const value = index === 2 ? (row.status === "Half Day" ? 8 : 2) : index === 3 ? (row.earlyBy || 1) : index === 4 ? (row.graceUsed ? 8 : 2) : index === 5 ? (row.deductionStatus === "Payroll Deduction Applied" ? 8 : 2) : (row.lateBy || 1); return <span className="w-full bg-[#0f62fe]" style={{ height: `${Math.min(72, Math.max(10, Number(value) * 4))}px` }} key={`${label}-${row.id}-${i}`} />; })}</div></div>)}</div>;

export default LateHalfDay;
