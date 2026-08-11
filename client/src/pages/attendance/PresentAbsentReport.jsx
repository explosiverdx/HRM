import jsPDF from "jspdf";
import { AlertTriangle, BarChart3, CheckCircle2, Download, Edit3, Eye, FileDown, Loader2, Printer, RefreshCw, Search, UserCheck, UserX } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const statuses = ["Present", "Absent", "Leave", "Work From Home", "Half Day", "Late", "Holiday", "Week Off", "Missing Punch", "Pending Approval"];
const years = Array.from({ length: 6 }, (_, index) => 2024 + index);
const now = new Date();
const today = () => new Date().toISOString().slice(0, 10);
const employeeName = (employee) => [employee?.firstName, employee?.lastName].filter(Boolean).join(" ") || "Employee";

const PresentAbsentReport = () => {
  const [data, setData] = useState({ rows: [], notifications: [], summary: {}, page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ date: today(), from: "", to: "", month: "", year: now.getFullYear(), page: 1, limit: 10, search: "", department: "", designation: "", shift: "", attendanceStatus: "", leaveStatus: "", gpsStatus: "", approvalStatus: "", location: "", sortBy: "date", sortOrder: "desc" });
  const [detail, setDetail] = useState(null);
  const [editRow, setEditRow] = useState(null);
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
      const response = await api.get(`/attendance/present-absent/dashboard?${params}`);
      setData(response.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [filters.date, filters.month, filters.year, filters.page, filters.attendanceStatus, filters.leaveStatus, filters.gpsStatus, filters.approvalStatus, filters.sortBy, filters.sortOrder]);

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
    const response = await api.post("/attendance/present-absent/export", { ...filters, format });
    const rows = response.data.data.records || [];
    if (format === "pdf") {
      const pdf = new jsPDF();
      pdf.setFontSize(14);
      pdf.text("Present / Absent Report", 14, 16);
      pdf.setFontSize(9);
      rows.slice(0, 30).forEach((row, index) => pdf.text(`${employeeName(row.employee)} ${row.employee?.employeeId || ""} ${row.status} ${row.checkIn || "-"} ${row.checkOut || "-"}`, 14, 28 + index * 7));
      pdf.save("present-absent-report.pdf");
      return;
    }
    const lines = [["Employee Name", "Employee ID", "Department", "Designation", "Shift", "Date", "Check-in", "Check-out", "Total Hours", "Attendance Status", "Leave Status", "GPS Status", "Approval Status", "Remarks"]];
    rows.forEach((row) => lines.push([employeeName(row.employee), row.employee?.employeeId, row.employee?.department?.name, row.employee?.designation, row.shift, new Date(row.date).toLocaleDateString(), row.checkIn, row.checkOut, row.totalHours, row.status, row.status === "Leave" ? "On Leave" : "-", row.locations?.length ? "Logged" : "Pending", row.approvalStatus, row.hrComments || row.managerComments]));
    const csv = lines.map((line) => line.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const excel = `<table>${lines.map((line) => `<tr>${line.map((cell) => `<td>${String(cell ?? "")}</td>`).join("")}</tr>`).join("")}</table>`;
    const blob = new Blob([format === "excel" ? excel : csv], { type: format === "excel" ? "application/vnd.ms-excel" : "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `present-absent-report.${format === "excel" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel mx-auto max-w-xl text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadDashboard}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Attendance Reports</p><h1 className="mt-1 text-2xl font-black">Present / Absent Report</h1><p className="mt-1 text-sm font-semibold text-slate-600">View employee present, absent, leave, WFH, holiday, and attendance status reports.</p></div>
            <div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => exportData("excel")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => exportData("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Report</button></div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[["Total Employees", data.summary?.totalEmployees, UserCheck], ["Present Today", data.summary?.presentToday, CheckCircle2], ["Absent Today", data.summary?.absentToday, UserX], ["On Leave", data.summary?.onLeave, AlertTriangle], ["Work From Home", data.summary?.workFromHome, UserCheck], ["Late Employees", data.summary?.lateEmployees, AlertTriangle], ["Half Day Employees", data.summary?.halfDayEmployees, AlertTriangle], ["Attendance Percentage", `${data.summary?.attendancePercentage || 0}%`, BarChart3]].map(([label, value, Icon]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><Icon size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Date Filters</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-6"><label><span className="text-xs font-bold uppercase text-slate-500">Select Date</span><input className={inputClass} type="date" value={filters.date} onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value, from: "", to: "", month: "", page: 1 }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">From</span><input className={inputClass} type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value, date: "", page: 1 }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">To</span><input className={inputClass} type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value, date: "", page: 1 }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">Month</span><select className={inputClass} value={filters.month} onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value, date: "", page: 1 }))}><option value="">Month</option>{Array.from({ length: 12 }, (_, i) => <option value={i + 1} key={i + 1}>{i + 1}</option>)}</select></label><label><span className="text-xs font-bold uppercase text-slate-500">Year</span><select className={inputClass} value={filters.year} onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value, page: 1 }))}>{years.map((year) => <option key={year}>{year}</option>)}</select></label><div className="flex gap-2 self-end"><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, date: today(), from: "", to: "", month: "", page: 1 }))}>Today</button><button className="btn-primary" onClick={loadDashboard}><RefreshCw size={16} /> Refresh</button></div></div>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Filters</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-8"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onBlur={loadDashboard} /></label><input className={inputClass} placeholder="Department" value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))} onBlur={loadDashboard} /><input className={inputClass} placeholder="Designation" value={filters.designation} onChange={(e) => setFilters((f) => ({ ...f, designation: e.target.value }))} onBlur={loadDashboard} /><input className={inputClass} placeholder="Shift" value={filters.shift} onChange={(e) => setFilters((f) => ({ ...f, shift: e.target.value }))} onBlur={loadDashboard} /><select className={inputClass} value={filters.attendanceStatus} onChange={(e) => setFilters((f) => ({ ...f, attendanceStatus: e.target.value, page: 1 }))}><option value="">Attendance Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.leaveStatus} onChange={(e) => setFilters((f) => ({ ...f, leaveStatus: e.target.value, page: 1 }))}><option value="">Leave Status</option><option>Leave</option></select><select className={inputClass} value={filters.gpsStatus} onChange={(e) => setFilters((f) => ({ ...f, gpsStatus: e.target.value, page: 1 }))}><option value="">GPS Status</option><option>Logged</option><option>Pending</option></select><select className={inputClass} value={filters.approvalStatus} onChange={(e) => setFilters((f) => ({ ...f, approvalStatus: e.target.value, page: 1 }))}><option value="">Approval Status</option><option>Pending</option><option>Approved</option><option>Rejected</option></select><input className={inputClass} placeholder="Location" value={filters.location} onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))} onBlur={loadDashboard} /><select className={inputClass} value={filters.sortBy} onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}><option value="date">Sort Date</option><option value="status">Sort Status</option><option value="approvalStatus">Sort Approval</option><option value="checkIn">Sort Check-in</option></select><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort {filters.sortOrder}</button></div>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Report Table</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-[1450px] w-full border-collapse text-sm"><thead><tr className="bg-slate-100 text-left text-xs uppercase text-slate-600">{["Employee Name", "Employee ID", "Department", "Designation", "Shift", "Date", "Check-in Time", "Check-out Time", "Total Working Hours", "Attendance Status", "Leave Status", "GPS Status", "Approval Status", "Remarks", "Actions"].map((head) => <th className="border border-slate-200 px-3 py-2" key={head}>{head}</th>)}</tr></thead><tbody>{data.rows?.length ? data.rows.map((row) => <tr className="align-top" key={row.id}><td className="border border-slate-200 px-3 py-2 font-bold">{employeeName(row.employee)}</td><td className="border border-slate-200 px-3 py-2">{row.employee?.employeeId}</td><td className="border border-slate-200 px-3 py-2">{row.employee?.department?.name || "-"}</td><td className="border border-slate-200 px-3 py-2">{row.employee?.designation || "-"}</td><td className="border border-slate-200 px-3 py-2">{row.shift}</td><td className="border border-slate-200 px-3 py-2">{new Date(row.date).toLocaleDateString()}</td><td className="border border-slate-200 px-3 py-2">{row.checkIn || "-"}</td><td className="border border-slate-200 px-3 py-2">{row.checkOut || "-"}</td><td className="border border-slate-200 px-3 py-2">{row.totalHours || 0}h</td><td className="border border-slate-200 px-3 py-2"><Badge value={row.status} /></td><td className="border border-slate-200 px-3 py-2">{row.status === "Leave" ? "On Leave" : "-"}</td><td className="border border-slate-200 px-3 py-2">{row.locations?.length ? "Logged" : "Pending"}</td><td className="border border-slate-200 px-3 py-2"><Badge value={row.approvalStatus} /></td><td className="border border-slate-200 px-3 py-2">{row.hrComments || row.managerComments || "-"}</td><td className="border border-slate-200 px-3 py-2"><div className="flex flex-wrap gap-1"><button className="btn-soft px-2 py-1" onClick={() => setDetail(row)}><Eye size={14} /> View</button><button className="btn-soft px-2 py-1" onClick={() => setConfirm({ title: "Mark Present", body: "Mark this employee present?", action: () => runAction("Employee marked present", () => api.post(`/attendance/present-absent/${row.id}/mark-present`, { remarks: "Manual mark present" })) })}>Mark Present</button><button className="btn-soft px-2 py-1" onClick={() => setConfirm({ title: "Mark Absent", body: "Mark this employee absent?", action: () => runAction("Employee marked absent", () => api.post(`/attendance/present-absent/${row.id}/mark-absent`, { remarks: "Manual mark absent" })) })}>Mark Absent</button><button className="btn-soft px-2 py-1" onClick={() => setEditRow(row)}><Edit3 size={14} /> Edit</button><button className="btn-soft px-2 py-1" onClick={() => exportData("pdf")}><Download size={14} /> Download</button><button className="btn-soft px-2 py-1" onClick={() => window.print()}><Printer size={14} /> Print</button></div></td></tr>) : <tr><td className="border border-slate-200 px-3 py-8 text-center font-bold text-slate-500" colSpan={15}>No present / absent records found.</td></tr>}</tbody></table>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm font-bold"><span>Page {data.page || filters.page} of {data.pages || 1} | Total {data.total || 0}</span><div className="flex gap-2"><button className="btn-soft" disabled={filters.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: Math.max(f.page - 1, 1) }))}>Previous</button><button className="btn-soft" disabled={filters.page >= (data.pages || 1)} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></div>
        </section>

        <section className="grid gap-4 xl:grid-cols-2"><Panel title="Charts / Analytics"><Analytics rows={data.rows || []} /></Panel><Panel title="Reports"><div className="grid gap-2 sm:grid-cols-2">{["Daily Present Report", "Daily Absent Report", "Department Attendance Report", "Leave Report", "WFH Report", "Late Report", "Missing Punch Report", "Monthly Present / Absent Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => exportData("pdf")}>{item}</button>)}</div></Panel><Panel title="Notifications">{data.notifications?.length ? data.notifications.map((item) => <div className="mb-2 border border-slate-200 p-3 text-sm" key={item.id}><p className="font-black">{item.title}</p><p>{item.message}</p></div>) : <Empty text="No report notifications." />}</Panel></section>
      </div>

      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} />}
      {editRow && <EditModal row={editRow} onClose={() => setEditRow(null)} onSave={(payload) => setConfirm({ title: "Update Attendance", body: "Save manual attendance update?", action: () => runAction("Attendance updated", () => api.put(`/attendance/present-absent/${editRow.id}`, payload)) })} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-700">{confirm.body}</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Badge = ({ value }) => <span className={`inline-flex rounded-full px-2 py-1 text-xs font-black ${["Approved", "Present", "Work From Home"].includes(value) ? "bg-emerald-50 text-emerald-700" : ["Rejected", "Absent"].includes(value) ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>{value || "Pending"}</span>;
const Panel = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-3">{children}</div></section>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Info = ({ label, value }) => <div className="border border-slate-200 p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "-"}</p></div>;

const DetailModal = ({ row, onClose }) => <Modal title="Present / Absent Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${employeeName(row.employee)} (${row.employee?.employeeId || "-"})`} /><Info label="Attendance Details" value={`${new Date(row.date).toLocaleDateString()} - ${row.status}`} /><Info label="Check-in / Check-out Details" value={`${row.checkIn || "-"} / ${row.checkOut || "-"}`} /><Info label="Leave Details" value={row.status === "Leave" ? "Leave recorded for this date" : "No leave"} /><Info label="GPS Location" value={row.locations?.map((item) => item.address).join(", ") || row.location} /><Info label="Office Radius Status" value={row.locations?.length ? "GPS logged" : "Pending GPS"} /><Info label="Device Details" value={row.devices?.map((item) => item.deviceName).join(", ") || row.deviceUsed} /><Info label="Manager Comments" value={row.managerComments} /><Info label="HR Comments" value={row.hrComments} /><Info label="Status History" value={row.history?.map((item) => item.action).join(", ") || row.approvalStatus} /></div><div className="mt-5 flex justify-end"><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button></div></Modal>;

const EditModal = ({ row, onClose, onSave }) => {
  const [form, setForm] = useState({ status: row.status || "Present", checkIn: row.checkIn || "", checkOut: row.checkOut || "", location: row.location || "", approvalStatus: row.approvalStatus || "Pending", remarks: "", attachment: "" });
  const [validation, setValidation] = useState("");
  const submit = () => {
    if (!form.remarks.trim()) {
      setValidation("Remarks are required for manual marking.");
      return;
    }
    onSave(form);
  };
  return <Modal title="Manual Marking" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><select className={inputClass} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>{statuses.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={form.approvalStatus} onChange={(e) => setForm((f) => ({ ...f, approvalStatus: e.target.value }))}>{["Pending", "Approved", "Rejected"].map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} type="time" value={form.checkIn} onChange={(e) => setForm((f) => ({ ...f, checkIn: e.target.value }))} /><input className={inputClass} type="time" value={form.checkOut} onChange={(e) => setForm((f) => ({ ...f, checkOut: e.target.value }))} /><input className={inputClass} placeholder="Location" value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} /><input className={inputClass} type="file" onChange={(e) => setForm((f) => ({ ...f, attachment: e.target.files?.[0]?.name || "" }))} /><textarea className={`${inputClass} md:col-span-2`} placeholder="Remarks" value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} /></div>{validation && <p className="mt-3 text-sm font-bold text-red-700">{validation}</p>}<div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={submit}>Save History</button></div></Modal>;
};

const Analytics = ({ rows }) => <div className="grid gap-3 md:grid-cols-2">{["Present vs Absent Chart", "Department-wise Attendance", "Daily Attendance Trend", "Leave vs Absent", "WFH vs Office", "Late vs On-time"].map((label, index) => <div className="border border-slate-200 p-3" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><div className="mt-3 flex h-20 items-end gap-1">{rows.slice(0, 8).map((row, i) => { const value = index === 0 ? (row.status === "Present" ? 8 : row.status === "Absent" ? 4 : 2) : index === 3 ? (["Leave", "Absent"].includes(row.status) ? 8 : 2) : index === 4 ? (row.status === "Work From Home" ? 8 : 4) : index === 5 ? (row.status === "Late" ? 8 : 4) : 6; return <span className="w-full bg-[#0f62fe]" style={{ height: `${value * 8}px` }} key={`${label}-${row.id}-${i}`} />; })}</div></div>)}</div>;

export default PresentAbsentReport;
