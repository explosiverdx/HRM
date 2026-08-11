import jsPDF from "jspdf";
import { AlertTriangle, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Download, Edit3, Eye, FileDown, Loader2, Printer, RefreshCw, Search, UserCheck, UserX } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const statuses = ["Present", "Absent", "Late", "Half Day", "Leave", "Work From Home", "Holiday", "Week Off", "On Break", "Checked Out", "Pending Approval"];
const approvalStatuses = ["Pending", "Approved", "Rejected"];

const todayKey = () => new Date().toISOString().slice(0, 10);
const addDays = (date, days) => {
  const value = new Date(`${date}T00:00:00`);
  value.setDate(value.getDate() + days);
  return value.toISOString().slice(0, 10);
};
const employeeName = (employee) => [employee?.firstName, employee?.lastName].filter(Boolean).join(" ") || "Employee";

const DailyAttendance = () => {
  const [data, setData] = useState({ rows: [], corrections: [], notifications: [], summary: {}, page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ date: todayKey(), page: 1, limit: 10, search: "", department: "", designation: "", shift: "", attendanceStatus: "", approvalStatus: "", locationStatus: "", gpsStatus: "", sortBy: "checkIn", sortOrder: "desc" });
  const [detail, setDetail] = useState(null);
  const [editRow, setEditRow] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const params = useMemo(() => new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString(), [filters]);

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/attendance/daily/dashboard?${params}`);
      setData(response.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [filters.date, filters.page, filters.attendanceStatus, filters.approvalStatus, filters.shift, filters.sortBy, filters.sortOrder]);

  const runAction = async (message, request) => {
    try {
      await request();
      notify(message);
      setConfirm(null);
      setEditRow(null);
      await loadDashboard();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format) => {
    const response = await api.post("/attendance/daily/export", { ...filters, format });
    const rows = response.data.data.records || [];
    if (format === "pdf") {
      const pdf = new jsPDF();
      pdf.setFontSize(14);
      pdf.text("Daily Attendance Report", 14, 16);
      pdf.setFontSize(9);
      rows.slice(0, 30).forEach((row, index) => {
        pdf.text(`${row.id} ${employeeName(row.employee)} ${row.employee?.employeeId || ""} ${row.status || ""} ${row.checkIn || "-"} ${row.checkOut || "-"}`, 14, 28 + index * 7);
      });
      pdf.save("daily-attendance-report.pdf");
      return;
    }
    const lines = [["Attendance ID", "Employee Name", "Employee ID", "Department", "Shift", "Check-in", "Check-out", "Break Duration", "Total Hours", "Overtime", "Status", "Approval Status"]];
    rows.forEach((row) => lines.push([row.id, employeeName(row.employee), row.employee?.employeeId, row.employee?.department?.name, row.shift, row.checkIn, row.checkOut, row.breakTime, row.totalHours, row.overtimeHours, row.status, row.approvalStatus]));
    const content = lines.map((line) => line.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const excelContent = `<table>${lines.map((line) => `<tr>${line.map((cell) => `<td>${String(cell ?? "")}</td>`).join("")}</tr>`).join("")}</table>`;
    const blob = new Blob([format === "excel" ? excelContent : content], { type: format === "excel" ? "application/vnd.ms-excel" : "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `daily-attendance.${format === "excel" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const printRow = (row) => {
    setDetail(row);
    window.setTimeout(() => window.print(), 120);
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel mx-auto max-w-xl text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadDashboard}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Attendance Operations</p>
              <h1 className="mt-1 text-2xl font-black">Daily Attendance</h1>
              <p className="mt-1 text-sm font-semibold text-slate-600">View and manage today's employee attendance, check-in/check-out status, working hours, late marks, absences, and approvals.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn-soft" onClick={() => exportData("excel")}><Download size={16} /> Export Excel</button>
              <button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button>
              <button className="btn-soft" onClick={() => exportData("pdf")}><FileDown size={16} /> Download PDF</button>
              <button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Daily Attendance</button>
            </div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["Total Employees", data.summary?.totalEmployees, UserCheck],
            ["Present Today", data.summary?.presentToday, CheckCircle2],
            ["Absent Today", data.summary?.absentToday, UserX],
            ["Late Check-ins", data.summary?.lateCheckIns, AlertTriangle],
            ["Early Check-outs", data.summary?.earlyCheckOuts, AlertTriangle],
            ["Half Day Employees", data.summary?.halfDayEmployees, CalendarDays],
            ["On Leave Today", data.summary?.onLeaveToday, CalendarDays],
            ["Work From Home", data.summary?.workFromHome, UserCheck],
            ["On Break", data.summary?.onBreak, RefreshCw],
            ["Overtime Today", data.summary?.overtimeToday, CheckCircle2],
          ].map(([label, value, Icon]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><Icon size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}
        </section>

        <section className="carbon-panel">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid gap-3 sm:grid-cols-4">
              <label><span className="text-xs font-bold uppercase text-slate-500">Select Date</span><input className={inputClass} type="date" value={filters.date} onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value, page: 1 }))} /></label>
              <button className="btn-soft self-end" onClick={() => setFilters((f) => ({ ...f, date: todayKey(), page: 1 }))}>Today</button>
              <button className="btn-soft self-end" onClick={() => setFilters((f) => ({ ...f, date: addDays(f.date, -1), page: 1 }))}><ChevronLeft size={16} /> Previous Day</button>
              <button className="btn-soft self-end" onClick={() => setFilters((f) => ({ ...f, date: addDays(f.date, 1), page: 1 }))}>Next Day <ChevronRight size={16} /></button>
            </div>
            <button className="btn-primary" onClick={loadDashboard}><RefreshCw size={16} /> Refresh</button>
          </div>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Filters</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-8">
            <label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onBlur={loadDashboard} /></label>
            <input className={inputClass} placeholder="Department" value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))} onBlur={loadDashboard} />
            <input className={inputClass} placeholder="Designation" value={filters.designation} onChange={(e) => setFilters((f) => ({ ...f, designation: e.target.value }))} onBlur={loadDashboard} />
            <input className={inputClass} placeholder="Shift" value={filters.shift} onChange={(e) => setFilters((f) => ({ ...f, shift: e.target.value, page: 1 }))} onBlur={loadDashboard} />
            <select className={inputClass} value={filters.attendanceStatus} onChange={(e) => setFilters((f) => ({ ...f, attendanceStatus: e.target.value, page: 1 }))}><option value="">Attendance Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select>
            <select className={inputClass} value={filters.approvalStatus} onChange={(e) => setFilters((f) => ({ ...f, approvalStatus: e.target.value, page: 1 }))}><option value="">Approval Status</option>{approvalStatuses.map((item) => <option key={item}>{item}</option>)}</select>
            <input className={inputClass} placeholder="Location Status" value={filters.locationStatus} onChange={(e) => setFilters((f) => ({ ...f, locationStatus: e.target.value }))} onBlur={loadDashboard} />
            <select className={inputClass} value={filters.sortBy} onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}><option value="checkIn">Sort Check-in</option><option value="date">Sort Date</option><option value="status">Sort Status</option><option value="approvalStatus">Sort Approval</option></select>
          </div>
        </section>

        <section className="carbon-panel">
          <div className="flex items-center justify-between gap-3">
            <h2 className="carbon-title">Daily Attendance Table</h2>
            <button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort {filters.sortOrder === "asc" ? "Asc" : "Desc"}</button>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-[1500px] w-full border-collapse text-sm">
              <thead><tr className="bg-slate-100 text-left text-xs uppercase text-slate-600">{["Attendance ID", "Employee Name", "Employee ID", "Department", "Designation", "Shift", "Check-in Time", "Check-out Time", "Break Duration", "Total Working Hours", "Overtime", "Location Status", "GPS Status", "Attendance Status", "Approval Status", "Actions"].map((head) => <th className="border border-slate-200 px-3 py-2" key={head}>{head}</th>)}</tr></thead>
              <tbody>
                {data.rows?.length ? data.rows.map((row) => <tr key={row.id} className="align-top">
                  <td className="border border-slate-200 px-3 py-2">ATT-{row.id}</td>
                  <td className="border border-slate-200 px-3 py-2 font-bold">{employeeName(row.employee)}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.employee?.employeeId}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.employee?.department?.name || "-"}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.employee?.designation || "-"}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.shift || "-"}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.checkIn || "-"}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.checkOut || "-"}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.breakTime || "00:00"}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.totalHours || 0}h</td>
                  <td className="border border-slate-200 px-3 py-2">{row.overtimeHours || 0}h</td>
                  <td className="border border-slate-200 px-3 py-2">{row.location || "-"}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.locations?.length ? "GPS Logged" : "Pending"}</td>
                  <td className="border border-slate-200 px-3 py-2"><Status value={row.status} /></td>
                  <td className="border border-slate-200 px-3 py-2"><Status value={row.approvalStatus || "Pending"} /></td>
                  <td className="border border-slate-200 px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      <button className="btn-soft px-2 py-1" onClick={() => setDetail(row)}><Eye size={14} /> View</button>
                      <button className="btn-soft px-2 py-1" onClick={() => setEditRow(row)}><Edit3 size={14} /> Edit</button>
                      <button className="btn-soft px-2 py-1" onClick={() => setConfirm({ title: "Approve Attendance", message: "Approve this daily attendance record?", action: () => runAction("Attendance approved", () => api.post(`/attendance/daily/${row.id}/approve`, {})) })}>Approve</button>
                      <button className="btn-soft px-2 py-1" onClick={() => setConfirm({ title: "Reject Attendance", message: "Reject this daily attendance record?", action: () => runAction("Attendance rejected", () => api.post(`/attendance/daily/${row.id}/reject`, { reason: "Rejected from daily attendance" })) })}>Reject</button>
                      <button className="btn-soft px-2 py-1" onClick={() => setConfirm({ title: "Mark Present", message: "Mark this employee present?", action: () => runAction("Marked present", () => api.post(`/attendance/daily/${row.id}/mark-present`, {})) })}>Mark Present</button>
                      <button className="btn-soft px-2 py-1" onClick={() => setConfirm({ title: "Mark Absent", message: "Mark this employee absent?", action: () => runAction("Marked absent", () => api.post(`/attendance/daily/${row.id}/mark-absent`, {})) })}>Mark Absent</button>
                      <button className="btn-soft px-2 py-1" onClick={() => exportData("pdf")}><Download size={14} /> Download</button>
                      <button className="btn-soft px-2 py-1" onClick={() => printRow(row)}><Printer size={14} /> Print</button>
                    </div>
                  </td>
                </tr>) : <tr><td className="border border-slate-200 px-3 py-8 text-center font-bold text-slate-500" colSpan={16}>No daily attendance records found.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm font-bold">
            <span>Page {data.page || filters.page} of {data.pages || 1} | Total {data.total || 0}</span>
            <div className="flex gap-2"><button className="btn-soft" disabled={filters.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: Math.max(f.page - 1, 1) }))}>Previous</button><button className="btn-soft" disabled={filters.page >= (data.pages || 1)} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div>
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Attendance Correction Requests">{data.corrections?.length ? data.corrections.map((item) => <div className="mb-2 border border-slate-200 p-3 text-sm" key={item.id}><p className="font-black">COR-{item.id} · {item.correctionType}</p><p>{new Date(item.date).toLocaleDateString()} · {item.status} · {item.reason}</p></div>) : <Empty text="No pending correction requests." />}</Panel>
          <Panel title="Notifications">{data.notifications?.length ? data.notifications.map((item) => <div className="mb-2 border border-slate-200 p-3 text-sm" key={item.id}><p className="font-black">{item.title}</p><p>{item.message}</p></div>) : <Empty text="No daily attendance notifications." />}</Panel>
          <Panel title="Charts / Analytics"><MiniCharts rows={data.rows || []} /></Panel>
          <Panel title="Reports"><div className="grid gap-2 sm:grid-cols-2">{["Daily Attendance Report", "Department Daily Report", "Late Arrival Report", "Absentee Report", "Overtime Report", "WFH Daily Report", "GPS Failed Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => exportData("pdf")}>{item}</button>)}</div></Panel>
        </section>
      </div>

      {detail && <Modal title="Daily Attendance Details" onClose={() => setDetail(null)}><Details row={detail} onApprove={() => setConfirm({ title: "Approve Attendance", message: "Approve this attendance?", action: () => runAction("Attendance approved", () => api.post(`/attendance/daily/${detail.id}/approve`, {})) })} onReject={() => setConfirm({ title: "Reject Attendance", message: "Reject this attendance?", action: () => runAction("Attendance rejected", () => api.post(`/attendance/daily/${detail.id}/reject`, { reason: "Rejected from details" })) })} onEdit={() => setEditRow(detail)} /></Modal>}
      {editRow && <EditModal row={editRow} onClose={() => setEditRow(null)} onSave={(payload) => setConfirm({ title: "Update Attendance", message: "Save manual attendance update?", action: () => runAction("Attendance updated", () => api.put(`/attendance/daily/${editRow.id}`, payload)) })} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-700">{confirm.message}</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Status = ({ value }) => <span className={`inline-flex rounded-full px-2 py-1 text-xs font-black ${["Approved", "Present"].includes(value) ? "bg-emerald-50 text-emerald-700" : ["Rejected", "Absent"].includes(value) ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>{value || "Pending"}</span>;
const Panel = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-3">{children}</div></section>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Info = ({ label, value }) => <div className="border border-slate-200 p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "-"}</p></div>;

const Details = ({ row, onApprove, onReject, onEdit }) => (
  <div className="space-y-4">
    <div className="grid gap-2 md:grid-cols-2">
      <Info label="Employee Information" value={`${employeeName(row.employee)} (${row.employee?.employeeId || "-"})`} />
      <Info label="Date" value={new Date(row.date).toLocaleDateString()} />
      <Info label="Shift Details" value={row.shift} />
      <Info label="Check-in Details" value={`${row.checkIn || "-"} · ${row.location || "-"}`} />
      <Info label="Check-out Details" value={row.checkOut || "-"} />
      <Info label="Break Logs" value={row.breaks?.map((item) => `${item.breakType}: ${item.startTime}-${item.endTime || "Open"}`).join(", ") || "No break logs"} />
      <Info label="Total Hours Calculation" value={`${row.totalHours || 0} hours`} />
      <Info label="Overtime Calculation" value={`${row.overtimeHours || 0} hours`} />
      <Info label="GPS Location" value={row.locations?.map((item) => item.address).join(", ") || row.location} />
      <Info label="Office Radius Status" value={row.locations?.length ? "Inside office radius" : "Pending GPS validation"} />
      <Info label="Device Details" value={row.devices?.map((item) => item.deviceName).join(", ") || row.deviceUsed} />
      <Info label="Manager Comments" value={row.managerComments} />
      <Info label="HR Comments" value={row.hrComments} />
      <Info label="Approval History" value={row.approvals?.map((item) => `${item.stage}: ${item.status}`).join(", ") || row.approvalStatus} />
    </div>
    <Panel title="Attendance Timeline">{(row.history?.length ? row.history : [{ action: row.status, actor: "System", createdAt: row.updatedAt }]).map((item) => <div className="mb-2 border-l-4 border-[#0f62fe] bg-slate-50 px-3 py-2 text-sm" key={`${item.action}-${item.createdAt}`}><p className="font-black">{item.action}</p><p>{item.actor || "System"} · {new Date(item.createdAt).toLocaleString()} · {item.notes || ""}</p></div>)}</Panel>
    <div className="flex flex-wrap justify-end gap-2"><button className="btn-primary" onClick={onApprove}>Approve</button><button className="btn-soft" onClick={onReject}>Reject</button><button className="btn-soft" onClick={onEdit}>Edit Attendance</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button></div>
  </div>
);

const EditModal = ({ row, onClose, onSave }) => {
  const [form, setForm] = useState({ checkIn: row.checkIn || "", checkOut: row.checkOut || "", status: row.status || "Present", reason: "", attachment: "", remarks: "" });
  const [validation, setValidation] = useState("");
  const submit = () => {
    if (!form.reason.trim()) {
      setValidation("Reason is required for manual attendance update.");
      return;
    }
    onSave(form);
  };
  return <Modal title="Manual Attendance Update" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><label><span className="text-xs font-bold uppercase text-slate-500">Check-in Time</span><input className={inputClass} type="time" value={form.checkIn} onChange={(e) => setForm((f) => ({ ...f, checkIn: e.target.value }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">Check-out Time</span><input className={inputClass} type="time" value={form.checkOut} onChange={(e) => setForm((f) => ({ ...f, checkOut: e.target.value }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">Attendance Status</span><select className={inputClass} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></label><label><span className="text-xs font-bold uppercase text-slate-500">Attachment</span><input className={inputClass} type="file" onChange={(e) => setForm((f) => ({ ...f, attachment: e.target.files?.[0]?.name || "" }))} /></label><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Reason</span><textarea className="input min-h-[80px]" value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} /></label><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Remarks</span><textarea className="input min-h-[80px]" value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} /></label></div>{validation && <p className="mt-3 text-sm font-bold text-red-700">{validation}</p>}<div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={submit}>Save Changes</button></div></Modal>;
};

const MiniCharts = ({ rows }) => {
  const total = Math.max(rows.length, 1);
  const count = (status) => rows.filter((row) => row.status === status).length;
  const bars = [
    ["Present vs Absent", count("Present") + count("Late"), count("Absent")],
    ["Late Check-in Trend", count("Late"), total - count("Late")],
    ["Overtime Today", rows.filter((row) => Number(row.overtimeHours || 0) > 0).length, total],
    ["WFH vs Office Attendance", count("Work From Home"), total - count("Work From Home")],
  ];
  return <div className="grid gap-3 md:grid-cols-2">{bars.map(([label, first, second]) => <div className="border border-slate-200 p-3" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><div className="mt-3 flex h-20 items-end gap-2"><div className="w-1/2 bg-[#0f62fe]" style={{ height: `${Math.max((first / total) * 100, 8)}%` }} /><div className="w-1/2 bg-[#63b995]" style={{ height: `${Math.max((second / total) * 100, 8)}%` }} /></div></div>)}</div>;
};

export default DailyAttendance;
