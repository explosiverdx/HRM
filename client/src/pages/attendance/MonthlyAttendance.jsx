import jsPDF from "jspdf";
import { AlertTriangle, BarChart3, CalendarDays, CheckCircle2, Download, Edit3, Eye, FileDown, Loader2, Printer, RefreshCw, Search, UserCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const statuses = ["Approved", "Pending Approval", "Missing Attendance"];
const attendanceStatuses = ["Present", "Absent", "Late", "Half Day", "Leave", "Work From Home", "Holiday", "Week Off", "Overtime"];
const years = Array.from({ length: 6 }, (_, index) => 2024 + index);
const now = new Date();

const employeeName = (employee) => [employee?.firstName, employee?.lastName].filter(Boolean).join(" ") || "Employee";
const statusClass = (value) => ["Approved", "Present"].includes(value) ? "bg-emerald-50 text-emerald-700" : ["Rejected", "Absent", "Missing Attendance"].includes(value) ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700";

const MonthlyAttendance = () => {
  const [data, setData] = useState({ rows: [], notifications: [], summary: {}, page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ month: now.getMonth() + 1, year: now.getFullYear(), page: 1, limit: 10, search: "", department: "", designation: "", location: "", shift: "", attendanceStatus: "", payrollStatus: "", sortBy: "employeeId", sortOrder: "asc" });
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
      const response = await api.get(`/attendance/monthly/dashboard?${params}`);
      setData(response.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [filters.month, filters.year, filters.page, filters.shift, filters.attendanceStatus, filters.payrollStatus, filters.sortOrder]);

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
    const response = await api.post("/attendance/monthly/export", { ...filters, format });
    const rows = response.data.data.records || [];
    if (format === "pdf") {
      const pdf = new jsPDF();
      pdf.setFontSize(14);
      pdf.text("Monthly Attendance Report", 14, 16);
      pdf.setFontSize(9);
      rows.slice(0, 28).forEach((row, index) => pdf.text(`${employeeName(row.employee)} ${row.employee?.employeeId || ""} ${row.presentDays}P ${row.absentDays}A ${row.attendancePercentage}%`, 14, 28 + index * 7));
      pdf.save("monthly-attendance-report.pdf");
      return;
    }
    const lines = [["Employee Name", "Employee ID", "Department", "Designation", "Month", "Working Days", "Present", "Absent", "Leave", "Half", "Late", "WFH", "Overtime", "Paid Days", "LOP Days", "Attendance %", "Status"]];
    rows.forEach((row) => lines.push([employeeName(row.employee), row.employee?.employeeId, row.employee?.department?.name, row.employee?.designation, monthNames[row.month - 1], row.totalWorkingDays, row.presentDays, row.absentDays, row.leaveDays, row.halfDays, row.lateMarks, row.wfhDays, row.overtimeHours, row.paidDays, row.lopDays, `${row.attendancePercentage}%`, row.status]));
    const csv = lines.map((line) => line.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const excel = `<table>${lines.map((line) => `<tr>${line.map((cell) => `<td>${String(cell ?? "")}</td>`).join("")}</tr>`).join("")}</table>`;
    const blob = new Blob([format === "excel" ? excel : csv], { type: format === "excel" ? "application/vnd.ms-excel" : "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `monthly-attendance.${format === "excel" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const openDetails = async (row) => {
    try {
      const response = await api.get(`/attendance/monthly/${row.employee.id}/${filters.month}/${filters.year}`);
      setDetail(response.data.data);
    } catch (err) {
      notify(err.message, "error");
    }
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
              <p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Attendance Reports</p>
              <h1 className="mt-1 text-2xl font-black">Monthly Attendance</h1>
              <p className="mt-1 text-sm font-semibold text-slate-600">View monthly employee attendance summary, presence records, absences, late marks, overtime, leave impact, and attendance reports.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn-soft" onClick={() => exportData("excel")}><Download size={16} /> Export Excel</button>
              <button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button>
              <button className="btn-soft" onClick={() => exportData("pdf")}><FileDown size={16} /> Download PDF</button>
              <button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Monthly Attendance</button>
            </div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["Total Employees", data.summary?.totalEmployees, UserCheck],
            ["Average Attendance %", `${data.summary?.averageAttendancePercentage || 0}%`, BarChart3],
            ["Total Present Days", data.summary?.totalPresentDays, CheckCircle2],
            ["Total Absent Days", data.summary?.totalAbsentDays, AlertTriangle],
            ["Late Check-ins", data.summary?.lateCheckIns, AlertTriangle],
            ["Half Days", data.summary?.halfDays, CalendarDays],
            ["Leaves Taken", data.summary?.leavesTaken, CalendarDays],
            ["Work From Home Days", data.summary?.workFromHomeDays, UserCheck],
            ["Overtime Hours", data.summary?.overtimeHours, CheckCircle2],
            ["Payroll Impact Records", data.summary?.payrollImpactRecords, AlertTriangle],
          ].map(([label, value, Icon]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><Icon size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}
        </section>

        <section className="carbon-panel">
          <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
            <label><span className="text-xs font-bold uppercase text-slate-500">Select Month</span><select className={inputClass} value={filters.month} onChange={(e) => setFilters((f) => ({ ...f, month: Number(e.target.value), page: 1 }))}>{monthNames.map((name, index) => <option value={index + 1} key={name}>{name}</option>)}</select></label>
            <label><span className="text-xs font-bold uppercase text-slate-500">Select Year</span><select className={inputClass} value={filters.year} onChange={(e) => setFilters((f) => ({ ...f, year: Number(e.target.value), page: 1 }))}>{years.map((year) => <option key={year}>{year}</option>)}</select></label>
            <label><span className="text-xs font-bold uppercase text-slate-500">Department</span><input className={inputClass} value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))} onBlur={loadDashboard} /></label>
            <label><span className="text-xs font-bold uppercase text-slate-500">Location</span><input className={inputClass} value={filters.location} onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))} onBlur={loadDashboard} /></label>
            <label><span className="text-xs font-bold uppercase text-slate-500">Shift</span><input className={inputClass} value={filters.shift} onChange={(e) => setFilters((f) => ({ ...f, shift: e.target.value, page: 1 }))} /></label>
            <button className="btn-primary self-end" onClick={loadDashboard}><RefreshCw size={16} /> Refresh</button>
          </div>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Filters</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-7">
            <label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onBlur={loadDashboard} /></label>
            <input className={inputClass} placeholder="Designation" value={filters.designation} onChange={(e) => setFilters((f) => ({ ...f, designation: e.target.value }))} onBlur={loadDashboard} />
            <select className={inputClass} value={filters.attendanceStatus} onChange={(e) => setFilters((f) => ({ ...f, attendanceStatus: e.target.value, page: 1 }))}><option value="">Attendance Status</option>{attendanceStatuses.map((item) => <option key={item}>{item}</option>)}</select>
            <select className={inputClass} value={filters.payrollStatus} onChange={(e) => setFilters((f) => ({ ...f, payrollStatus: e.target.value, page: 1 }))}><option value="">Payroll Status</option><option>Impact</option><option>No Impact</option></select>
            <select className={inputClass} value={filters.sortBy} onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}><option value="employeeId">Sort Employee ID</option><option value="attendancePercentage">Sort Attendance %</option><option value="lopDays">Sort LOP</option><option value="overtimeHours">Sort Overtime</option></select>
            <button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort {filters.sortOrder === "asc" ? "Asc" : "Desc"}</button>
            <button className="btn-soft" onClick={() => setConfirm({ title: "Generate Monthly Attendance", message: "Generate missing monthly attendance records for active employees?", action: () => runAction("Monthly attendance generated", () => api.post("/attendance/monthly/generate", filters)) })}>Generate</button>
          </div>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Monthly Attendance Table</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-[1600px] w-full border-collapse text-sm">
              <thead><tr className="bg-slate-100 text-left text-xs uppercase text-slate-600">{["Employee Name", "Employee ID", "Department", "Designation", "Month", "Total Working Days", "Present Days", "Absent Days", "Leave Days", "Half Days", "Late Marks", "WFH Days", "Overtime Hours", "Paid Days", "LOP Days", "Attendance %", "Status", "Actions"].map((head) => <th className="border border-slate-200 px-3 py-2" key={head}>{head}</th>)}</tr></thead>
              <tbody>
                {data.rows?.length ? sortedRows(data.rows, filters).map((row) => <tr key={row.id} className="align-top">
                  <td className="border border-slate-200 px-3 py-2 font-bold">{employeeName(row.employee)}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.employee?.employeeId}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.employee?.department?.name || "-"}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.employee?.designation || "-"}</td>
                  <td className="border border-slate-200 px-3 py-2">{monthNames[row.month - 1]} {row.year}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.totalWorkingDays}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.presentDays}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.absentDays}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.leaveDays}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.halfDays}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.lateMarks}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.wfhDays}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.overtimeHours}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.paidDays}</td>
                  <td className="border border-slate-200 px-3 py-2">{row.lopDays}</td>
                  <td className="border border-slate-200 px-3 py-2 font-black">{row.attendancePercentage}%</td>
                  <td className="border border-slate-200 px-3 py-2"><span className={`rounded-full px-2 py-1 text-xs font-black ${statusClass(row.status)}`}>{row.status}</span></td>
                  <td className="border border-slate-200 px-3 py-2"><div className="flex flex-wrap gap-1"><button className="btn-soft px-2 py-1" onClick={() => openDetails(row)}><Eye size={14} /> View</button><button className="btn-soft px-2 py-1" onClick={() => setEditRow(row)}><Edit3 size={14} /> Edit</button><button className="btn-soft px-2 py-1" onClick={() => setConfirm({ title: "Approve Monthly Attendance", message: "Approve this employee monthly attendance?", action: () => runAction("Monthly attendance approved", () => api.post(`/attendance/monthly/${row.employee.id}/approve`, filters)) })}>Approve</button><button className="btn-soft px-2 py-1" onClick={() => exportData("pdf")}><Download size={14} /> Download</button><button className="btn-soft px-2 py-1" onClick={() => printRow(row)}><Printer size={14} /> Print</button></div></td>
                </tr>) : <tr><td className="border border-slate-200 px-3 py-8 text-center font-bold text-slate-500" colSpan={18}>No monthly attendance records found.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm font-bold"><span>Page {data.page || filters.page} of {data.pages || 1} | Total {data.total || 0}</span><div className="flex gap-2"><button className="btn-soft" disabled={filters.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: Math.max(f.page - 1, 1) }))}>Previous</button><button className="btn-soft" disabled={filters.page >= (data.pages || 1)} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></div>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Charts / Analytics"><MiniCharts rows={data.rows || []} /></Panel>
          <Panel title="Reports"><div className="grid gap-2 sm:grid-cols-2">{["Monthly Attendance Report", "Department Monthly Report", "Employee Monthly Report", "Payroll Attendance Report", "Late Marks Report", "LOP Report", "Overtime Report", "WFH Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => exportData("pdf")}>{item}</button>)}</div></Panel>
          <Panel title="Notifications">{data.notifications?.length ? data.notifications.map((item) => <div className="mb-2 border border-slate-200 p-3 text-sm" key={item.id}><p className="font-black">{item.title}</p><p>{item.message}</p></div>) : <Empty text="No monthly attendance notifications." />}</Panel>
          <Panel title="Monthly Approval Workflow"><Workflow /></Panel>
        </section>
      </div>

      {detail && <Modal title="Employee Monthly Attendance Details" onClose={() => setDetail(null)}><Details row={detail} /></Modal>}
      {editRow && <EditModal row={editRow} onClose={() => setEditRow(null)} onSave={(payload) => setConfirm({ title: "Update Monthly Attendance", message: "Save monthly attendance update?", action: () => runAction("Monthly attendance updated", () => api.put(`/attendance/monthly/${editRow.employee.id}`, { ...filters, ...payload })) })} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-700">{confirm.message}</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const sortedRows = (rows, filters) => [...rows].sort((a, b) => {
  const first = filters.sortBy === "employeeId" ? a.employee?.employeeId : a[filters.sortBy];
  const second = filters.sortBy === "employeeId" ? b.employee?.employeeId : b[filters.sortBy];
  return filters.sortOrder === "asc" ? String(first).localeCompare(String(second), undefined, { numeric: true }) : String(second).localeCompare(String(first), undefined, { numeric: true });
});

const Panel = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-3">{children}</div></section>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Info = ({ label, value }) => <div className="border border-slate-200 p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "-"}</p></div>;

const Details = ({ row }) => (
  <div className="space-y-4">
    <div className="grid gap-2 md:grid-cols-2">
      <Info label="Employee Information" value={`${employeeName(row.employee)} (${row.employee?.employeeId || "-"})`} />
      <Info label="Month & Year" value={`${monthNames[row.month - 1]} ${row.year}`} />
      <Info label="Present / Absent Summary" value={`${row.presentDays} present, ${row.absentDays} absent`} />
      <Info label="Leave Summary" value={`${row.leaveDays} leave days`} />
      <Info label="Late / Half Day Summary" value={`${row.lateMarks} late marks, ${row.halfDays} half days`} />
      <Info label="WFH Summary" value={`${row.wfhDays} WFH days`} />
      <Info label="Overtime Summary" value={`${row.overtimeHours} hours`} />
      <Info label="Payroll Impact" value={`${row.paidDays} paid days, ${row.lopDays} LOP days`} />
      <Info label="Approval History" value={row.approvalHistory?.map((item) => `${item.stage}: ${item.status}`).join(", ") || row.status} />
      <Info label="HR Comments" value={row.hrComments} />
    </div>
    <Panel title="Daily Breakdown Calendar"><CalendarGrid row={row} /></Panel>
    <Panel title="Payroll Impact Section"><div className="grid gap-2 md:grid-cols-3"><Info label="Paid Days" value={row.paidDays} /><Info label="LOP Days" value={row.lopDays} /><Info label="Overtime Payable Hours" value={row.overtimeHours} /><Info label="Late Deduction" value={row.lateMarks ? "Applicable" : "No deduction"} /><Info label="Leave Without Pay" value={row.lopDays} /><Info label="Salary Impact Status" value={row.payrollImpact ? "Impact" : "No Impact"} /></div></Panel>
    <div className="flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button></div>
  </div>
);

const CalendarGrid = ({ row }) => {
  const date = new Date(row.year, row.month - 1, 1);
  const days = new Date(row.year, row.month, 0).getDate();
  const byDay = new Map((row.dailyBreakdown || []).map((record) => [new Date(record.date).getDate(), record]));
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">{Array.from({ length: days }, (_, index) => {
    const day = index + 1;
    const record = byDay.get(day);
    const label = record?.status || (new Date(row.year, row.month - 1, day).getDay() === 0 ? "Week Off" : "Missing");
    return <div className="border border-slate-200 p-2 text-sm" key={day}><p className="font-black">{day} {monthNames[date.getMonth()].slice(0, 3)}</p><span className={`mt-2 inline-flex rounded-full px-2 py-1 text-xs font-black ${statusClass(label)}`}>{label}</span></div>;
  })}</div>;
};

const Workflow = () => <div className="grid gap-2 md:grid-cols-5">{["Employee Attendance Generated", "Manager Review", "HR Verification", "Payroll Validation", "Finalized"].map((step, index) => <div className="border border-slate-200 p-3 text-center text-sm font-black" key={step}><span className="mx-auto mb-2 grid h-8 w-8 place-items-center rounded-full bg-[#0f62fe] text-white">{index + 1}</span>{step}</div>)}</div>;

const MiniCharts = ({ rows }) => {
  const total = Math.max(rows.length, 1);
  const charts = [
    ["Monthly Present vs Absent", rows.reduce((sum, row) => sum + row.presentDays, 0), rows.reduce((sum, row) => sum + row.absentDays, 0)],
    ["Department-wise Attendance %", Math.round(rows.reduce((sum, row) => sum + row.attendancePercentage, 0) / total), 100],
    ["Late Marks Trend", rows.reduce((sum, row) => sum + row.lateMarks, 0), total * 5],
    ["Leave Impact Trend", rows.reduce((sum, row) => sum + row.leaveDays, 0), total * 5],
    ["Overtime Trend", rows.reduce((sum, row) => sum + row.overtimeHours, 0), total * 8],
    ["Paid Days vs LOP Days", rows.reduce((sum, row) => sum + row.paidDays, 0), Math.max(rows.reduce((sum, row) => sum + row.lopDays, 0), 1)],
  ];
  return <div className="grid gap-3 md:grid-cols-2">{charts.map(([label, first, second]) => <div className="border border-slate-200 p-3" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><div className="mt-3 flex h-20 items-end gap-2"><div className="w-1/2 bg-[#0f62fe]" style={{ height: `${Math.max((Number(first) / Math.max(Number(first) + Number(second), 1)) * 100, 8)}%` }} /><div className="w-1/2 bg-[#63b995]" style={{ height: `${Math.max((Number(second) / Math.max(Number(first) + Number(second), 1)) * 100, 8)}%` }} /></div></div>)}</div>;
};

const EditModal = ({ row, onClose, onSave }) => {
  const [form, setForm] = useState({ status: row.status || "Pending", hrComments: row.hrComments || "", remarks: "" });
  const [validation, setValidation] = useState("");
  const submit = () => {
    if (!form.remarks.trim()) {
      setValidation("Remarks are required for monthly attendance update.");
      return;
    }
    onSave(form);
  };
  return <Modal title="Edit Monthly Attendance" onClose={onClose}><div className="grid gap-3"><label><span className="text-xs font-bold uppercase text-slate-500">Status</span><select className={inputClass} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></label><label><span className="text-xs font-bold uppercase text-slate-500">HR Comments</span><textarea className="input min-h-[80px]" value={form.hrComments} onChange={(e) => setForm((f) => ({ ...f, hrComments: e.target.value }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">Remarks</span><textarea className="input min-h-[80px]" value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} /></label></div>{validation && <p className="mt-3 text-sm font-bold text-red-700">{validation}</p>}<div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={submit}>Save Changes</button></div></Modal>;
};

export default MonthlyAttendance;
