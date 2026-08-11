import jsPDF from "jspdf";
import { AlertTriangle, Bell, CheckCircle2, Clock3, Download, Eye, FileDown, Loader2, MapPinned, Pause, Play, Printer, Search, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const breakTypes = ["Lunch Break", "Tea Break", "Short Break", "Medical Break", "Personal Break", "Official Break", "Emergency Break", "Prayer Break", "Other"];
const correctionTypes = ["Missing Break Start", "Missing Break End", "Wrong Break Time", "Extra Break Justification", "Location Issue", "Device Issue"];

const toMinutes = (time = "00:00") => {
  const [hours = 0, minutes = 0] = String(time).split(":").map(Number);
  return hours * 60 + minutes;
};

const BreakManagement = () => {
  const [data, setData] = useState({ rows: [], corrections: [], notifications: [], breakTypes: [], employee: null, today: null, currentBreak: null, summary: {}, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: "", department: "", breakType: "", status: "", approvalStatus: "", from: "", to: "", shift: "", location: "", sortBy: "createdAt", sortOrder: "desc" });
  const [clock, setClock] = useState(new Date());
  const [location, setLocation] = useState({ latitude: "", longitude: "", accuracy: "", timestamp: "" });
  const [breakDraft, setBreakDraft] = useState({ breakType: "Lunch Break", reason: "" });
  const [correction, setCorrection] = useState({ date: new Date().toISOString().slice(0, 10), correctionType: "Missing Break End", currentTime: "", requestedTime: "", reason: "", attachmentUrl: "", status: "Pending" });
  const [detail, setDetail] = useState(null);
  const [showCorrection, setShowCorrection] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const response = await api.get(`/attendance/break/dashboard?${params}`);
      setData(response.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [filters.page, filters.breakType, filters.status, filters.approvalStatus, filters.from, filters.to, filters.shift, filters.location, filters.sortBy, filters.sortOrder]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => setLocation({ latitude: position.coords.latitude.toFixed(6), longitude: position.coords.longitude.toFixed(6), accuracy: `${Math.round(position.coords.accuracy)} meters`, timestamp: new Date(position.timestamp).toLocaleString() }),
      () => setLocation({ latitude: "17.4486", longitude: "78.3908", accuracy: "18 meters", timestamp: new Date().toLocaleString() }),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  const runAction = async (label, request) => {
    try {
      await request();
      notify(label);
      await loadDashboard();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const startBreak = () => runAction("Break Started", () => api.post("/attendance/break/start", { ...breakDraft, location: "Hyderabad HQ", latitude: location.latitude, longitude: location.longitude, accuracy: location.accuracy, deviceUsed: navigator.userAgent }));
  const endBreak = () => runAction("Break Ended", () => api.post("/attendance/break/end", {}));

  const submitCorrection = async (status = "Pending") => {
    if (!correction.date || !correction.correctionType || !correction.reason.trim()) {
      notify("Date, correction type, and reason are required", "error");
      return;
    }
    await runAction(status === "Draft" ? "Break correction draft saved" : "Break correction submitted", () => api.post("/attendance/break/correction", { ...correction, status }));
    setShowCorrection(false);
  };

  const exportData = async (format) => {
    const response = await api.post("/attendance/break/export", { ...filters, format });
    const rows = response.data.data.records || [];
    if (format === "pdf") {
      const pdf = new jsPDF();
      pdf.setFontSize(14);
      pdf.text("Break Management Report", 14, 16);
      pdf.setFontSize(9);
      rows.slice(0, 28).forEach((row, index) => pdf.text(`${row.employee?.employeeId || ""} ${row.breakType} ${row.startTime}-${row.endTime || "Open"} ${row.duration} ${row.status}`, 14, 28 + index * 7));
      pdf.save("break-report.pdf");
      return;
    }
    const content = format === "xlsx" ? toExcel(rows) : toCsv(rows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `break-report.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const timer = useMemo(() => {
    const current = data.currentBreak;
    if (!current) return { elapsed: "00:00", remaining: "00:00", over: false, minutes: 0 };
    const startMinutes = toMinutes(current.startTime);
    const currentMinutes = clock.getHours() * 60 + clock.getMinutes();
    const minutes = Math.max(currentMinutes - startMinutes, 0);
    const remaining = Math.max(Number(current.allowedDuration || 45) - minutes, 0);
    return { elapsed: `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`, remaining: `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`, over: minutes > Number(current.allowedDuration || 45), minutes };
  }, [data.currentBreak, clock]);

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel mx-auto max-w-xl text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadDashboard}>Retry</button></div></div>;

  const employee = data.employee || {};
  const today = data.today || {};
  const current = data.currentBreak;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Attendance Operations</p><h1 className="mt-1 text-2xl font-black">Break Management</h1><p className="mt-1 text-sm font-semibold text-slate-600">Manage employee break start/end time, break duration, location stamping, approvals, violations, and reports.</p></div>
            <div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => exportData("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => exportData("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button></div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Employees On Break", data.summary?.employeesOnBreak, Pause],
            ["Breaks Completed Today", data.summary?.breaksCompletedToday, CheckCircle2],
            ["Over Break Limit", data.summary?.overBreakLimit, AlertTriangle],
            ["Average Break Duration", `${data.summary?.averageBreakDuration || 0} min`, Clock3],
            ["Missed Break End", data.summary?.missedBreakEnd, XCircle],
            ["Pending Break Corrections", data.summary?.pendingBreakCorrections, Bell],
            ["Total Break Hours Today", `${data.summary?.totalBreakHoursToday || 0} hrs`, Clock3],
            ["Policy Violations", data.summary?.policyViolations, AlertTriangle],
          ].map(([label, value, Icon]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><Icon size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
          <div className="carbon-panel">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex gap-4">
                <div className="grid h-24 w-24 shrink-0 place-items-center border border-slate-200 bg-white text-3xl font-black text-[#0f62fe]">{employee.firstName?.[0] || "E"}</div>
                <div>
                  <h2 className="text-xl font-black">{employee.firstName} {employee.lastName}</h2>
                  <p className="text-sm font-bold text-slate-600">{employee.employeeId} · {employee.department?.name}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Info label="Current Shift" value={today.shift || "General"} />
                    <Info label="Current Date" value={clock.toLocaleDateString()} />
                    <Info label="Live Clock" value={clock.toLocaleTimeString()} />
                    <Info label="Attendance Status" value={today.checkOut ? "Checked Out" : today.checkIn ? "Working" : today.status || "Absent"} />
                    <Info label="Current Break Status" value={current ? (timer.over ? "Over Break" : "On Break") : "Back to Work"} />
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <select className={inputClass} value={breakDraft.breakType} onChange={(e) => setBreakDraft((draft) => ({ ...draft, breakType: e.target.value }))}>{breakTypes.map((item) => <option key={item}>{item}</option>)}</select>
                <input className={inputClass} placeholder="Break reason" value={breakDraft.reason} onChange={(e) => setBreakDraft((draft) => ({ ...draft, reason: e.target.value }))} />
                <div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={() => setConfirm({ title: "Start break?", action: startBreak })}><Pause size={16} /> Start Break</button><button className="btn-primary" onClick={() => setConfirm({ title: "End break?", action: endBreak })}><Play size={16} /> End Break</button><button className="btn-soft" onClick={() => setShowCorrection(true)}>Request Break Correction</button></div>
              </div>
            </div>
          </div>
          <div className="carbon-panel">
            <h2 className="carbon-title">Break Timer</h2>
            <div className="mt-3 grid gap-3"><Info label="Break Start Time" value={current?.startTime || "-"} /><Info label="Current Break Duration" value={timer.elapsed} /><Info label="Allowed Break Duration" value={`${current?.allowedDuration || 45} min`} /><Info label="Remaining Break Time" value={timer.remaining} /><Status label="Over Break Warning" active={timer.over} /><Info label="Auto Status" value={current ? (timer.over ? "Over Break" : "On Break") : "Back to Work"} /></div>
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-3">
          <Panel title="Break Types"><div className="flex flex-wrap gap-2">{breakTypes.map((item) => <span className="border border-slate-200 bg-white px-3 py-2 text-sm font-bold" key={item}>{item}</span>)}</div></Panel>
          <Panel title="Location Stamping"><div className="grid gap-2"><Info label="Latitude" value={location.latitude} /><Info label="Longitude" value={location.longitude} /><Info label="Address" value="Hyderabad HQ, Madhapur" /><Info label="City / State" value="Hyderabad, Telangana" /><Info label="Accuracy" value={location.accuracy} /><Info label="Timestamp" value={location.timestamp} /><Info label="Device Used" value={navigator.platform} /></div></Panel>
          <Panel title="Map Preview">{location.latitude && location.longitude ? <iframe className="h-56 w-full border border-slate-200" title="Break map preview" src={`https://maps.google.com/maps?q=${location.latitude},${location.longitude}&z=15&output=embed`} /> : <Empty text="Map preview will appear after GPS permission" />}</Panel>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Filters</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-8"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onBlur={loadDashboard} /></label><input className={inputClass} placeholder="Department" value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))} onBlur={loadDashboard} /><select className={inputClass} value={filters.breakType} onChange={(e) => setFilters((f) => ({ ...f, breakType: e.target.value, page: 1 }))}><option value="">All Break Types</option>{breakTypes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">All Status</option><option>Open</option><option>Closed</option></select><select className={inputClass} value={filters.approvalStatus} onChange={(e) => setFilters((f) => ({ ...f, approvalStatus: e.target.value, page: 1 }))}><option value="">Approval Status</option><option>Approved</option><option>Pending</option><option>Rejected</option></select><input className={inputClass} type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value, page: 1 }))} /><input className={inputClass} type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value, page: 1 }))} /><input className={inputClass} placeholder="Shift / Location" value={filters.location} onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))} onBlur={loadDashboard} /></div>
        </section>

        <BreakTable rows={data.rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onCorrection={() => setShowCorrection(true)} />
        <CorrectionTable rows={data.corrections} setDetail={setDetail} />

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Charts / Analytics"><Analytics rows={data.rows} /></Panel>
          <Panel title="Reports"><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Daily Break Report", "Monthly Break Report", "Over Break Report", "Break Correction Report", "Department Break Report", "Employee Break History"].map((item) => <button className="btn-soft" key={item} onClick={() => exportData("pdf")}>{item}</button>)}</div></Panel>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Approval Workflow"><div className="grid gap-3 md:grid-cols-4">{["Employee Submit", "Manager Approval", "HR Verification", "Attendance Updated"].map((step, index) => <div className="border border-slate-200 bg-white p-4 text-center font-black" key={step}>{index + 1}. {step}</div>)}</div></Panel>
          <Panel title="Notifications">{data.notifications?.length ? data.notifications.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id}><p className="font-bold">{item.title}</p><p className="text-sm font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No break notifications" />}</Panel>
        </section>
      </div>

      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} />}
      {showCorrection && <CorrectionModal draft={correction} setDraft={setCorrection} employee={employee} onClose={() => setShowCorrection(false)} onSubmit={submitCorrection} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this break action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => { const action = confirm.action; setConfirm(null); action(); }}>Confirm</button></div></Modal>}
    </div>
  );
};

const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Status = ({ label, active }) => <div className={`flex items-center justify-between border p-3 text-sm font-bold ${active ? "border-amber-200 bg-amber-50 text-amber-700" : "border-slate-200 bg-white text-slate-500"}`}><span>{label}</span>{active ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}</div>;
const Panel = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-3 space-y-3">{children}</div></section>;

const BreakTable = ({ rows = [], page, pages, setFilters, onView, onCorrection }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Break Logs</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Break ID", "Employee Name", "Employee ID", "Department", "Break Type", "Break Start", "Break End", "Duration", "Allowed Duration", "Extra Time", "Location", "Status", "Approval Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">BRK-{row.id}</td><td className="px-3 py-3">{row.employee?.firstName} {row.employee?.lastName}</td><td className="px-3 py-3">{row.employee?.employeeId}</td><td className="px-3 py-3">{row.employee?.department?.name}</td><td className="px-3 py-3">{row.breakType}</td><td className="px-3 py-3">{row.startTime}</td><td className="px-3 py-3">{row.endTime || "-"}</td><td className="px-3 py-3">{row.duration}</td><td className="px-3 py-3">{row.allowedDuration} min</td><td className="px-3 py-3">{row.extraMinutes} min</td><td className="px-3 py-3">{row.location || row.record?.location}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3">{row.approvalStatus}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={onCorrection}>Edit</button><button className="btn-soft px-2">Approve</button><button className="btn-soft px-2">Reject</button><button className="btn-soft px-2" onClick={onCorrection}>Correction</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="14">No break logs found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;

const CorrectionTable = ({ rows = [] }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Break Corrections</h2><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Request ID", "Date", "Correction Type", "Current Break Time", "Requested Break Time", "Reason", "Status"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.requestId}</td><td className="px-3 py-3">{new Date(row.date).toLocaleDateString()}</td><td className="px-3 py-3">{row.correctionType}</td><td className="px-3 py-3">{row.currentTime}</td><td className="px-3 py-3">{row.requestedTime}</td><td className="px-3 py-3">{row.reason}</td><td className="px-3 py-3">{row.status}</td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="7">No break corrections found</td></tr>}</tbody></table></div></section>;

const Analytics = ({ rows = [] }) => {
  const typeCounts = breakTypes.map((type) => ({ type, count: rows.filter((row) => row.breakType === type).length })).filter((item) => item.count);
  return <div className="grid gap-3 sm:grid-cols-2">{["Daily Break Trend", "Average Break Duration", "Over Break Violations", "Department-wise Breaks", "Break Type Distribution", "Missed Break End Trend"].map((label, index) => <div className="border border-slate-200 bg-white p-3" key={label}><p className="min-h-8 text-xs font-bold uppercase leading-4 text-slate-600">{label}</p><div className="mt-3 flex h-24 items-end gap-1 overflow-hidden">{(index === 4 ? typeCounts : rows.slice(0, 8)).map((row, i) => { const rawValue = index === 2 ? row.extraMinutes : index === 4 ? row.count : toMinutes(row.duration || "00:10"); return <span className="w-full bg-[#0f62fe]" style={{ height: `${Math.min(88, Math.max(12, rawValue * 2))}px` }} key={`${label}-${i}`} />; })}</div></div>)}</div>;
};

const DetailModal = ({ row, onClose }) => <Modal title="Break Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employee?.firstName} ${row.employee?.lastName} · ${row.employee?.employeeId}`} /><Info label="Shift Details" value={`${row.record?.shift} ${row.record?.shiftStart}-${row.record?.shiftEnd}`} /><Info label="Break Start Details" value={`${row.breakType} at ${row.startTime}`} /><Info label="Break End Details" value={row.endTime || "Open"} /><Info label="Duration Calculation" value={`${row.duration}, allowed ${row.allowedDuration} min, extra ${row.extraMinutes} min`} /><Info label="Location Logs" value={row.location || row.record?.locations?.map((item) => item.address).join(", ")} /><Info label="Device Information" value={row.deviceUsed || row.record?.devices?.map((item) => item.deviceName).join(", ")} /><Info label="Policy Status" value={row.extraMinutes > 0 ? "Violation" : "Within policy"} /><Info label="Manager Comments" value={row.managerComments} /><Info label="HR Comments" value={row.hrComments} /><Info label="Activity History" value={row.record?.history?.map((item) => item.action).join(", ")} /></div></Modal>;

const CorrectionModal = ({ draft, setDraft, employee, onClose, onSubmit }) => <Modal title="Break Correction Request" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Name" value={`${employee.firstName || ""} ${employee.lastName || ""}`} /><Info label="Employee ID" value={employee.employeeId} /><Info label="Department" value={employee.department?.name} /><label><span className="text-xs font-bold uppercase text-slate-500">Date</span><input className={inputClass} type="date" value={draft.date} onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">Correction Type</span><select className={inputClass} value={draft.correctionType} onChange={(e) => setDraft((d) => ({ ...d, correctionType: e.target.value }))}>{correctionTypes.map((item) => <option key={item}>{item}</option>)}</select></label><input className={inputClass} placeholder="Current Break Time" value={draft.currentTime} onChange={(e) => setDraft((d) => ({ ...d, currentTime: e.target.value }))} /><input className={inputClass} placeholder="Requested Break Time" value={draft.requestedTime} onChange={(e) => setDraft((d) => ({ ...d, requestedTime: e.target.value }))} /><input className={inputClass} type="file" onChange={(e) => setDraft((d) => ({ ...d, attachmentUrl: e.target.files?.[0]?.name || "" }))} /><textarea className={`${inputClass} md:col-span-2`} placeholder="Reason" value={draft.reason} onChange={(e) => setDraft((d) => ({ ...d, reason: e.target.value }))} /><Info label="Status" value={draft.status} /></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => onSubmit("Draft")}>Save Draft</button><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={() => onSubmit("Pending")}>Submit Request</button></div></Modal>;

const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>BRK-${row.id}</td><td>${row.employee?.employeeId || ""}</td><td>${row.breakType}</td><td>${row.startTime}</td><td>${row.endTime || ""}</td><td>${row.duration}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default BreakManagement;
