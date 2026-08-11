import { BarChart3, CalendarDays, CheckCircle2, Clock3, Download, Eye, FileDown, Loader2, LogIn, LogOut, Pause, Play, Printer, Search, X } from "lucide-react";
import jsPDF from "jspdf";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const statuses = ["Present", "Absent", "Late", "Half Day", "Leave", "Holiday", "Week Off", "Work From Home", "Overtime"];
const correctionTypes = ["Missing Punch", "Wrong Check-in Time", "Wrong Check-out Time", "Late Check-in", "Early Check-out", "Break Time Correction", "Work From Home Correction", "Overtime Correction"];
const colors = { Present: "#24a148", Absent: "#da1e28", Late: "#f1c21b", "Half Day": "#8a3ffc", Leave: "#0f62fe", Holiday: "#42be65", "Week Off": "#6f6f6f", "Work From Home": "#1192e8", Overtime: "#ff832b" };

const todayText = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "short", year: "numeric" });
const inputClass = "input min-h-[40px]";

const MyAttendance = () => {
  const [data, setData] = useState({ records: [], notifications: [], today: null, employee: null, total: 0, page: 1, pages: 1 });
  const [summary, setSummary] = useState({});
  const [calendar, setCalendar] = useState({ records: [], holidays: [] });
  const [corrections, setCorrections] = useState([]);
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: "", sortBy: "date", sortOrder: "desc", month: new Date().getMonth() + 1, year: new Date().getFullYear(), status: "", shift: "", location: "", approvalStatus: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [detail, setDetail] = useState(null);
  const [showCorrection, setShowCorrection] = useState(false);
  const [correctionDraft, setCorrectionDraft] = useState({ date: new Date().toISOString().slice(0, 10), correctionType: "Missing Punch", currentTime: "", requestedTime: "", reason: "", attachmentUrl: "", status: "Pending" });

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "" && value !== undefined)).toString();
      const [attendanceRes, summaryRes, calendarRes, correctionRes] = await Promise.all([
        api.get(`/attendance/my?${params}`),
        api.get(`/attendance/my/summary?month=${filters.month}&year=${filters.year}`),
        api.get(`/attendance/my/calendar?month=${filters.month}&year=${filters.year}`),
        api.get("/attendance/correction/my"),
      ]);
      setData(attendanceRes.data.data);
      setSummary(summaryRes.data.data);
      setCalendar(calendarRes.data.data);
      setCorrections(correctionRes.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [filters.page, filters.sortBy, filters.sortOrder, filters.month, filters.year, filters.status, filters.shift, filters.location, filters.approvalStatus]);

  const runAction = async (label, request) => {
    try {
      const response = await request();
      notify(label);
      await loadAll();
      return response;
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const submitCorrection = async (status = "Pending") => {
    if (!correctionDraft.date || !correctionDraft.correctionType || !correctionDraft.reason.trim()) {
      notify("Date, correction type, and reason are required", "error");
      return;
    }
    await runAction(status === "Draft" ? "Correction draft saved" : "Correction submitted", () => api.post("/attendance/correction", { ...correctionDraft, status }));
    setShowCorrection(false);
  };

  const exportData = async (format) => {
    const response = await runAction(`Attendance ${format.toUpperCase()} export ready`, () => api.post("/attendance/export", { ...filters, format }));
    if (response?.data?.data?.records) {
      const records = response.data.data.records;
      if (format === "pdf") {
        const pdf = new jsPDF();
        pdf.setFontSize(14);
        pdf.text(`Attendance - ${data.employee?.employeeId || ""}`, 14, 16);
        pdf.setFontSize(9);
        records.slice(0, 28).forEach((row, index) => {
          pdf.text(`${new Date(row.date).toLocaleDateString()}  ${row.day}  ${row.status}  ${row.checkIn || "-"} - ${row.checkOut || "-"}  ${row.totalHours} hrs`, 14, 28 + index * 7);
        });
        pdf.save(`attendance-${data.employee?.employeeId || "employee"}.pdf`);
        return;
      }
      const isExcel = format === "xlsx";
      const content = isExcel ? toExcelHtml(records) : toCsv(records);
      const blob = new Blob([content], { type: isExcel ? "application/vnd.ms-excel" : "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `attendance-${data.employee?.employeeId || "employee"}.${isExcel ? "xls" : "csv"}`;
      link.click();
      URL.revokeObjectURL(url);
    }
  };

  const chartData = useMemo(() => data.records.map((item) => ({ date: new Date(item.date).getDate(), hours: item.totalHours, overtime: item.overtimeHours, late: item.status === "Late" ? 1 : 0, wfh: item.status === "Work From Home" ? 1 : 0 })), [data.records]);
  const pieData = useMemo(() => statuses.map((status) => ({ name: status, value: data.records.filter((item) => item.status === status).length })).filter((item) => item.value), [data.records]);

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel mx-auto max-w-xl text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Employee Attendance</p>
              <h1 className="mt-1 text-2xl font-black text-slate-900">My Attendance</h1>
              <p className="mt-1 text-sm font-semibold text-slate-600">{data.employee?.firstName} {data.employee?.lastName} · {data.employee?.employeeId} · {data.employee?.department?.name}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn-soft" onClick={() => exportData("xlsx")}><Download size={16} /> Export Excel</button>
              <button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button>
              <button className="btn-soft" onClick={() => exportData("pdf")}><FileDown size={16} /> Download PDF</button>
              <button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Attendance</button>
            </div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Present Days", summary.presentDays, CheckCircle2],
            ["Absent Days", summary.absentDays, X],
            ["Late Check-ins", summary.lateCheckIns, Clock3],
            ["Early Check-outs", summary.earlyCheckOuts, LogOut],
            ["Half Days", summary.halfDays, CalendarDays],
            ["Overtime Hours", summary.overtimeHours, BarChart3],
            ["Work From Home Days", summary.workFromHomeDays, LogIn],
            ["Attendance Percentage", `${summary.attendancePercentage || 0}%`, CheckCircle2],
          ].map(([label, value, Icon]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><Icon size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
          <div className="carbon-panel">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <h2 className="carbon-title">Today Attendance</h2>
                <p className="mt-1 text-sm font-bold text-slate-600">{todayText}</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Info label="Shift Time" value={`${data.today?.shiftStart} - ${data.today?.shiftEnd}`} />
                  <Info label="Check-in Time" value={data.today?.checkIn || "Not checked in"} />
                  <Info label="Check-out Time" value={data.today?.checkOut || "Not checked out"} />
                  <Info label="Total Working Hours" value={`${data.today?.totalHours || 0} hrs`} />
                  <Info label="Break Time" value={data.today?.breakDuration || "00:00"} />
                  <Info label="Current Status" value={data.today?.status} />
                  <Info label="Location" value={data.today?.location} />
                  <Info label="Device Used" value={data.today?.deviceUsed} />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="btn-primary" onClick={() => setConfirm({ title: "Check in?", action: () => runAction("Checked in", () => api.post("/attendance/check-in", { location: "Hyderabad HQ", deviceUsed: "Chrome on Windows" })) })}><LogIn size={16} /> Check In</button>
                <button className="btn-primary" onClick={() => setConfirm({ title: "Check out?", action: () => runAction("Checked out", () => api.post("/attendance/check-out", { location: "Hyderabad HQ" })) })}><LogOut size={16} /> Check Out</button>
                <button className="btn-soft" onClick={() => runAction("Break started", () => api.post("/attendance/break/start", {}))}><Pause size={16} /> Start Break</button>
                <button className="btn-soft" onClick={() => runAction("Break ended", () => api.post("/attendance/break/end", { duration: "00:30" }))}><Play size={16} /> End Break</button>
                <button className="btn-soft" onClick={() => setShowCorrection(true)}>Apply Correction</button>
              </div>
            </div>
          </div>
          <div className="carbon-panel">
            <h2 className="carbon-title">Notifications</h2>
            <div className="mt-3 space-y-2">{data.notifications?.length ? data.notifications.map((item) => <div className="border border-slate-200 p-3" key={item.id}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No notifications" />}</div>
          </div>
        </section>

        <section className="carbon-panel space-y-3">
          <h2 className="carbon-title">Filters</h2>
          <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
            <input className={inputClass} type="month" value={`${filters.year}-${String(filters.month).padStart(2, "0")}`} onChange={(e) => { const [year, month] = e.target.value.split("-"); setFilters((f) => ({ ...f, year, month, page: 1 })); }} />
            <select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">All Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select>
            <select className={inputClass} value={filters.shift} onChange={(e) => setFilters((f) => ({ ...f, shift: e.target.value, page: 1 }))}><option value="">All Shifts</option><option>General</option></select>
            <input className={inputClass} placeholder="Location" value={filters.location} onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))} onBlur={loadAll} />
            <select className={inputClass} value={filters.approvalStatus} onChange={(e) => setFilters((f) => ({ ...f, approvalStatus: e.target.value, page: 1 }))}><option value="">Approval Status</option><option>Approved</option><option>Pending</option><option>Rejected</option></select>
            <label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onBlur={loadAll} /></label>
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-[360px_1fr]">
          <AttendanceCalendar records={calendar.records} holidays={calendar.holidays} month={Number(filters.month)} year={Number(filters.year)} />
          <div className="carbon-panel">
            <h2 className="carbon-title">Charts / Analytics</h2>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <Chart title="Monthly Attendance Trend"><ResponsiveContainer width="100%" height={190}><LineChart data={chartData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" /><YAxis /><Tooltip /><Line dataKey="hours" stroke="#0f62fe" /></LineChart></ResponsiveContainer></Chart>
              <Chart title="Present vs Absent"><ResponsiveContainer width="100%" height={190}><PieChart><Pie data={pieData} dataKey="value" nameKey="name">{pieData.map((entry) => <Cell key={entry.name} fill={colors[entry.name]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></Chart>
              <Chart title="Late Check-in Trend"><ResponsiveContainer width="100%" height={190}><BarChart data={chartData}><XAxis dataKey="date" /><YAxis /><Tooltip /><Bar dataKey="late" fill="#f1c21b" /></BarChart></ResponsiveContainer></Chart>
              <Chart title="Overtime / WFH / Weekly Hours"><ResponsiveContainer width="100%" height={190}><BarChart data={chartData}><XAxis dataKey="date" /><YAxis /><Tooltip /><Bar dataKey="overtime" fill="#ff832b" /><Bar dataKey="wfh" fill="#1192e8" /><Bar dataKey="hours" fill="#24a148" /></BarChart></ResponsiveContainer></Chart>
            </div>
          </div>
        </section>

        <RecordsTable data={data} filters={filters} setFilters={setFilters} onView={setDetail} onCorrection={() => setShowCorrection(true)} />
        <CorrectionsTable rows={corrections} onCancel={(row) => setConfirm({ title: "Cancel request?", action: () => runAction("Correction cancelled", () => api.post(`/attendance/correction/${row.id}/cancel`)) })} />

        <section className="carbon-panel">
          <h2 className="carbon-title">Approval Workflow</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-4">{["Employee Submit", "Manager Approval", "HR Verification", "Approved / Rejected"].map((step, index) => <div className="border border-slate-200 bg-white p-4 text-center font-black" key={step}>{index + 1}. {step}</div>)}</div>
        </section>
      </div>

      {detail && <AttendanceDetail record={detail} onClose={() => setDetail(null)} />}
      {showCorrection && <CorrectionModal draft={correctionDraft} setDraft={setCorrectionDraft} employee={data.employee} onClose={() => setShowCorrection(false)} onSubmit={submitCorrection} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this attendance action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => { const action = confirm.action; setConfirm(null); action(); }}>Confirm</button></div></Modal>}
    </div>
  );
};

const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Chart = ({ title, children }) => <div className="border border-slate-200 bg-white p-3"><p className="mb-2 text-sm font-black">{title}</p>{children}</div>;
const badge = (status) => <span className="inline-flex border px-2 py-1 text-xs font-bold" style={{ borderColor: colors[status] || "#c6c6c6", color: colors[status] || "#525252" }}>{status}</span>;

const AttendanceCalendar = ({ records, holidays, month, year }) => {
  const days = new Date(year, month, 0).getDate();
  const map = new Map(records.map((item) => [new Date(item.date).getDate(), item.status]));
  holidays.forEach((holiday) => map.set(new Date(holiday.date).getDate(), "Holiday"));
  return <div className="carbon-panel"><h2 className="carbon-title">Attendance Calendar</h2><div className="mt-4 grid grid-cols-7 gap-2">{Array.from({ length: days }, (_, index) => { const day = index + 1; const status = map.get(day) || (new Date(year, month - 1, day).getDay() === 0 ? "Week Off" : "Absent"); return <div className="min-h-16 border border-slate-200 bg-white p-2" key={day}><p className="font-black">{day}</p><p className="mt-2 truncate text-[11px] font-bold" style={{ color: colors[status] }}>{status}</p></div>; })}</div></div>;
};

const RecordsTable = ({ data, filters, setFilters, onView, onCorrection }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Daily Attendance Records</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort {filters.sortOrder}</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Date", "Day", "Shift", "Check-in", "Check-out", "Break Duration", "Total Hours", "Overtime", "Status", "Location", "Approval Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{data.records?.length ? data.records.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3">{new Date(row.date).toLocaleDateString()}</td><td className="px-3 py-3">{row.day}</td><td className="px-3 py-3">{row.shift}</td><td className="px-3 py-3">{row.checkIn || "-"}</td><td className="px-3 py-3">{row.checkOut || "-"}</td><td className="px-3 py-3">{row.breakDuration}</td><td className="px-3 py-3">{row.totalHours}</td><td className="px-3 py-3">{row.overtimeHours}</td><td className="px-3 py-3">{badge(row.status)}</td><td className="px-3 py-3">{row.location}</td><td className="px-3 py-3">{row.approvalStatus}</td><td className="px-3 py-3"><div className="flex gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={onCorrection}>Correction</button><button className="btn-soft px-2" onClick={() => window.print()}><Printer size={14} /></button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="12">No attendance records found</td></tr>}</tbody></table></div><div className="mt-4 flex items-center justify-end gap-2"><button className="btn-soft" disabled={data.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {data.page} of {data.pages}</span><button className="btn-soft" disabled={data.page >= data.pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;

const CorrectionsTable = ({ rows, onCancel }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Correction Requests</h2><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Request ID", "Date", "Correction Type", "Requested Time", "Reason", "Submitted Date", "Current Approver", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.requestId}</td><td className="px-3 py-3">{new Date(row.date).toLocaleDateString()}</td><td className="px-3 py-3">{row.correctionType}</td><td className="px-3 py-3">{row.requestedTime}</td><td className="px-3 py-3">{row.reason}</td><td className="px-3 py-3">{new Date(row.createdAt).toLocaleDateString()}</td><td className="px-3 py-3">{row.approver}</td><td className="px-3 py-3">{row.status}</td><td className="px-3 py-3"><div className="flex gap-1"><button className="btn-soft px-2">View</button><button className="btn-soft px-2">Edit</button><button className="btn-soft px-2" onClick={() => onCancel(row)}>Cancel</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="9">No correction requests found</td></tr>}</tbody></table></div></section>;

const AttendanceDetail = ({ record, onClose }) => <Modal title="Attendance Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Date" value={new Date(record.date).toLocaleDateString()} /><Info label="Shift Details" value={`${record.shift} ${record.shiftStart}-${record.shiftEnd}`} /><Info label="Check-in Details" value={record.checkIn || "-"} /><Info label="Check-out Details" value={record.checkOut || "-"} /><Info label="Break Logs" value={record.breaks?.map((item) => `${item.startTime}-${item.endTime} (${item.duration})`).join(", ")} /><Info label="Location Logs" value={record.locations?.map((item) => `${item.type}: ${item.address}`).join(", ")} /><Info label="Device Information" value={record.devices?.map((item) => item.deviceName).join(", ") || record.deviceUsed} /><Info label="Attendance Status" value={record.status} /><Info label="Late/Early Reason" value={record.lateReason || record.earlyReason} /><Info label="Manager Comments" value={record.managerComments} /><Info label="HR Comments" value={record.hrComments} /></div></Modal>;

const CorrectionModal = ({ draft, setDraft, employee, onClose, onSubmit }) => <Modal title="Attendance Correction Request" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Name" value={`${employee?.firstName} ${employee?.lastName}`} /><Info label="Employee ID" value={employee?.employeeId} /><Info label="Department" value={employee?.department?.name} /><label><span className="text-xs font-bold uppercase text-slate-500">Date</span><input className={inputClass} type="date" value={draft.date} onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">Correction Type</span><select className={inputClass} value={draft.correctionType} onChange={(e) => setDraft((d) => ({ ...d, correctionType: e.target.value }))}>{correctionTypes.map((item) => <option key={item}>{item}</option>)}</select></label><label><span className="text-xs font-bold uppercase text-slate-500">Current Time</span><input className={inputClass} value={draft.currentTime} onChange={(e) => setDraft((d) => ({ ...d, currentTime: e.target.value }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">Requested Time</span><input className={inputClass} value={draft.requestedTime} onChange={(e) => setDraft((d) => ({ ...d, requestedTime: e.target.value }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">Attachment Upload</span><input className={inputClass} type="file" onChange={(e) => setDraft((d) => ({ ...d, attachmentUrl: e.target.files?.[0]?.name || "" }))} /></label><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Reason</span><textarea className={inputClass} value={draft.reason} onChange={(e) => setDraft((d) => ({ ...d, reason: e.target.value }))} /></label><Info label="Status" value={draft.status} /></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => onSubmit("Draft")}>Save Draft</button><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={() => onSubmit("Pending")}>Submit Request</button></div></Modal>;

const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcelHtml = (rows) => {
  const headers = ["Date", "Day", "Shift", "Check In", "Check Out", "Break", "Total Hours", "Overtime", "Status", "Location", "Approval"];
  const body = rows.map((row) => `<tr><td>${new Date(row.date).toLocaleDateString()}</td><td>${row.day}</td><td>${row.shift}</td><td>${row.checkIn || ""}</td><td>${row.checkOut || ""}</td><td>${row.breakDuration}</td><td>${row.totalHours}</td><td>${row.overtimeHours}</td><td>${row.status}</td><td>${row.location}</td><td>${row.approvalStatus}</td></tr>`).join("");
  return `<html><head><meta charset="utf-8" /></head><body><table><thead><tr>${headers.map((item) => `<th>${item}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></body></html>`;
};

export default MyAttendance;
